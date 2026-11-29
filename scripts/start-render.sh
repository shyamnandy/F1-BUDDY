#!/usr/bin/env bash
# Render start command (spec §16): runs the Kafka consumer, the producer worker and the API as
# three processes, and exits as soon as any one of them exits, so Render restarts the container.
# Locally (Docker Compose) the three run as separate services instead.
set -uo pipefail

(cd /srv/backend && exec python -m app.kafka.consumer_worker) &
(cd /srv/producer && exec python -m app.main worker) &
(cd /srv/backend && exec uvicorn app.main:app --host 0.0.0.0 --port "${PORT:-8000}" --workers 1) &

trap 'kill -TERM $(jobs -p) 2>/dev/null' TERM INT

wait -n
status=$?
echo "start-render: a process exited with status ${status}; stopping the others" >&2
kill -TERM $(jobs -p) 2>/dev/null
wait
exit "${status}"
