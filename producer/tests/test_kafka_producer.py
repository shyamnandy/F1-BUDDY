"""Kafka publishing (spec §6.3): nothing counts as sent until the broker has confirmed it."""

import uuid

import pytest
from confluent_kafka import Consumer

from app.kafka_producer import DeliveryFailed, KafkaPublisher, client_config, missing_topics


class FakeProducer:
    """Stands in for confluent_kafka.Producer: queues messages, reports delivery on poll/flush."""

    def __init__(self, fail_keys=(), stuck=0, full_once=False):
        self.fail_keys = set(fail_keys)
        self.stuck = stuck
        self.full_once = full_once
        self.pending = []
        self.delivered = []

    def produce(self, topic, key=None, value=None, on_delivery=None):
        if self.full_once:
            self.full_once = False
            raise BufferError("Local: Queue full")
        self.pending.append((topic, key, value, on_delivery))

    def poll(self, timeout=0):
        for topic, key, value, callback in self.pending:
            error = "Broker: Not enough in-sync replicas" if key in self.fail_keys else None
            if error is None:
                self.delivered.append((topic, key, value))
            callback(error, None)
        self.pending = []
        return 0

    def flush(self, timeout=None):
        self.poll()
        return self.stuck


def test_flush_passes_when_every_message_is_confirmed():
    fake = FakeProducer()
    publisher = KafkaPublisher(producer=fake)

    publisher.publish("t", "11377:3", b"a")
    publisher.publish("t", "11377:63", b"b")
    publisher.flush()

    assert [message[1] for message in fake.delivered] == ["11377:3", "11377:63"]


def test_flush_raises_when_any_delivery_failed():
    publisher = KafkaPublisher(producer=FakeProducer(fail_keys={"11377:63"}))
    publisher.publish("t", "11377:3", b"a")
    publisher.publish("t", "11377:63", b"b")

    with pytest.raises(DeliveryFailed, match="1 failed"):
        publisher.flush()


def test_flush_raises_when_messages_are_still_unconfirmed_at_the_timeout():
    publisher = KafkaPublisher(producer=FakeProducer(stuck=3))
    publisher.publish("t", "k", b"a")

    with pytest.raises(DeliveryFailed, match="3 unconfirmed"):
        publisher.flush(timeout=1)


def test_a_failure_is_not_carried_into_the_next_flush():
    fake = FakeProducer(fail_keys={"bad"})
    publisher = KafkaPublisher(producer=fake)
    publisher.publish("t", "bad", b"x")
    with pytest.raises(DeliveryFailed):
        publisher.flush()

    publisher.publish("t", "good", b"y")
    publisher.flush()


def test_a_full_local_queue_is_drained_and_the_message_still_sent():
    fake = FakeProducer(full_once=True)
    publisher = KafkaPublisher(producer=fake)

    publisher.publish("t", "k", b"a")
    publisher.flush()

    assert fake.delivered == [("t", "k", b"a")]


def test_client_config_caps_queues_and_secures_cloud_connections():
    config = client_config(bootstrap_servers="kafka-x.aivencloud.com:12345", security_protocol="SASL_SSL",
                           sasl_mechanism="SCRAM-SHA-256", sasl_username="producer", sasl_password="secret",
                           ssl_ca_pem="-----BEGIN CERTIFICATE-----\nabc\n-----END CERTIFICATE-----")

    assert config["acks"] == "all"
    assert config["enable.idempotence"] is True
    assert config["queue.buffering.max.messages"] == 10000
    assert (config["security.protocol"], config["sasl.mechanism"]) == ("SASL_SSL", "SCRAM-SHA-256")
    assert (config["sasl.username"], config["sasl.password"]) == ("producer", "secret")
    assert config["ssl.ca.pem"].startswith("-----BEGIN CERTIFICATE-----")


def test_local_plaintext_config_has_no_credentials():
    config = client_config(bootstrap_servers="kafka:29092", security_protocol="PLAINTEXT")
    assert not any(key.startswith(("sasl.", "ssl.")) for key in config)


@pytest.mark.integration
def test_messages_reach_a_real_broker_keyed_and_intact(kafka_bootstrap, kafka_topics):
    topic = kafka_topics[0]
    publisher = KafkaPublisher(client_config(bootstrap_servers=kafka_bootstrap, security_protocol="PLAINTEXT"))
    sent = [("11377:3", b'{"n":1}'), ("11377:63", b'{"n":2}'), ("11377:3", b'{"n":3}')]
    for key, value in sent:
        publisher.publish(topic, key, value)
    publisher.flush()

    consumer = Consumer({"bootstrap.servers": kafka_bootstrap, "group.id": f"test-{uuid.uuid4().hex[:8]}",
                         "auto.offset.reset": "earliest"})
    consumer.subscribe([topic])
    received = []
    for _ in range(60):
        message = consumer.poll(1.0)
        if message is not None and message.error() is None:
            received.append((message.key().decode(), message.value(), message.partition()))
        if len(received) == len(sent):
            break
    consumer.close()

    assert sorted((k, v) for k, v, _ in received) == sorted(sent)
    # One key, one partition: each driver's events stay in order.
    assert len({p for k, _, p in received if k == "11377:3"}) == 1


@pytest.mark.integration
def test_missing_topics_are_reported(kafka_bootstrap, kafka_topics):
    absent = f"test.absent.{uuid.uuid4().hex[:8]}"
    assert missing_topics({"bootstrap.servers": kafka_bootstrap}, [kafka_topics[0], absent]) == [absent]
