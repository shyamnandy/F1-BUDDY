"""The manual function-calling loop (spec §11.2, §11.9) against a scripted model: no network, no database."""

import json
import threading

import pytest

from app.ai.agent_loop import QUOTA_MESSAGE, AgentLoop
from app.ai.llm_client import ModelUnavailable, QuotaExceeded, parse_turn
from app.ai.tools import execute
from app.ai.tools.base import ToolOutcome

THOUGHT = {"type": "thought", "signature": "c2lnLTE=", "summary": None}
LAP_TIMES = {"drivers": [{"acronym": "VER", "fastest_clean": {"lap": 30, "time_s": 107.29}}]}


def calls(*items):
    steps = [dict(THOUGHT)] + [{"type": "function_call", "id": f"c{i}", "name": name, "arguments": args}
                               for i, (name, args) in enumerate(items, start=1)]
    return parse_turn(steps, "requires_action", {"total_input_tokens": 800, "total_output_tokens": 30})


def answer(text):
    return parse_turn([dict(THOUGHT), {"type": "model_output", "content": [{"type": "text", "text": text}]}],
                      "completed", {"total_input_tokens": 1500, "total_output_tokens": 90})


class Model:
    """Plays back scripted turns (or raises scripted errors) and records every request."""

    def __init__(self, *script):
        self.script, self.requests = list(script), []

    def create(self, *, model, system, history, tools, thinking_level):
        self.requests.append({"model": model, "system": system, "history": list(history), "tools": tools})
        item = self.script.pop(0)
        if isinstance(item, Exception):
            raise item
        return item


class Quota:
    def __init__(self, models=(("gemini-3.8-flash", False), ("gemini-3.5-flash-lite", True))):
        self.available, self.recorded, self.exhausted_models, self.overloaded_models = list(models), [], [], []

    def choose(self, exclude=None):
        return next(iter(m for m in self.available if m[0] not in self.exhausted_models and m[0] != exclude), None)

    def record(self, model, usage):
        self.recorded.append((model, usage["input_tokens"]))

    def exhausted(self, model):
        self.exhausted_models.append(model)

    def overloaded(self, model):
        self.overloaded_models.append(model)


def tool(result=None, is_error=False):
    def run(name, arguments):
        return ToolOutcome(name, arguments, result if result is not None else LAP_TIMES, 3, is_error)
    return run


def loop(model, quota=None, run_tool=None, **kwargs):
    sleeps = []
    agent = AgentLoop(model, quota or Quota(), run_tool or tool(), declarations=[{"name": "get_lap_times"}],
                      sleep=sleeps.append, **kwargs)
    return agent, sleeps


# ------------------------------------------------------------------ the round trip

def test_tools_then_answer_in_two_calls_with_the_history_kept_unchanged():
    first = calls(("get_lap_times", {"drivers": ["VER"]}))
    model = Model(first, answer("VER's fastest clean lap was 1:47.290, on lap 30."))
    quota = Quota()
    result = loop(model, quota)[0].run("What was VER's best lap?", "Session 11377: 2026 Baku Race")
    assert result.answer.startswith("VER's fastest") and result.message is None
    assert (result.model_calls, result.model, result.fallback_used, result.intent) == (2, "gemini-3.8-flash", False,
                                                                                         "lap_times")
    assert result.grounding.verified and [o.name for o in result.tool_calls] == ["get_lap_times"]
    second = model.requests[1]["history"]
    assert second[0]["type"] == "user_input" and "Question: What was VER's best lap?" in second[0]["content"][0]["text"]
    assert second[1] is first.steps[0] and second[2] is first.steps[1]  # resent exactly as received
    assert second[3] == {"type": "function_result", "name": "get_lap_times", "call_id": "c1",
                         "result": [{"type": "text", "text": json.dumps(LAP_TIMES)}], "is_error": False}
    assert quota.recorded == [("gemini-3.8-flash", 800), ("gemini-3.8-flash", 1500)]
    assert result.usage == {"input_tokens": 2300, "output_tokens": 120}


def test_parallel_calls_run_concurrently_and_return_in_call_order():
    barrier = threading.Barrier(2, timeout=5)  # deadlocks (BrokenBarrierError) if the calls ran one after another

    def run(name, arguments):
        barrier.wait()
        return ToolOutcome(name, arguments, {"for": name}, 1, False)

    model = Model(calls(("get_lap_times", {"drivers": ["VER"]}), ("lookup_knowledge", {"topic": "tyres"})),
                  answer("Done."))
    result = loop(model, run_tool=run)[0].run("q", "ctx")
    results = [s for s in model.requests[1]["history"] if s["type"] == "function_result"]
    assert [(s["call_id"], s["name"]) for s in results] == [("c1", "get_lap_times"), ("c2", "lookup_knowledge")]
    assert [o.name for o in result.tool_calls] == ["get_lap_times", "lookup_knowledge"]


def test_invalid_arguments_go_back_to_the_model_as_an_error_result():
    model = Model(calls(("analyze_lap", {"driver": "VER", "lap": 0})), answer("I need a valid lap number."))
    result = loop(model, run_tool=lambda name, args: execute(name, args, env=None))[0].run("q", "ctx")
    sent = next(s for s in model.requests[1]["history"] if s["type"] == "function_result")
    assert sent["is_error"] is True and "invalid_arguments" in sent["result"][0]["text"]
    assert result.answer and result.tool_calls[0].is_error


def test_a_question_needing_no_tools_is_one_call():
    result = loop(Model(answer("Blue flags tell a lapped driver to let a faster car through.")))[0].run("q", "ctx")
    assert (result.model_calls, result.intent, result.tool_calls) == (1, "general", [])


def test_the_loop_sends_the_persona_prompt():
    model = Model(answer("Russell won."))
    AgentLoop(model, Quota(), tool(), declarations=[], system_prompt="FAN PROMPT").run("Who won?", "ctx")
    assert model.requests[0]["system"] == "FAN PROMPT"


# ------------------------------------------------------------------ quota and errors

def test_a_per_minute_429_waits_once_with_its_retry_delay():
    model = Model(QuotaExceeded("minute", 3.9), answer("Fine."))
    agent, sleeps = loop(model)
    assert agent.run("q", "ctx").answer == "Fine." and sleeps == [3.9]


def test_a_second_per_minute_429_gives_up_instead_of_looping():
    model = Model(QuotaExceeded("minute", 2.0), QuotaExceeded("minute", 2.0), answer("never"))
    agent, sleeps = loop(model)
    result = agent.run("q", "ctx")
    assert result.answer is None and "busy" in result.message and sleeps == [2.0] and len(model.requests) == 2
    assert result.failure == "busy"


def test_a_long_per_minute_wait_is_not_made_inside_a_request():
    agent, sleeps = loop(Model(QuotaExceeded("minute", 45.0)))
    assert "busy" in agent.run("q", "ctx").message and sleeps == []


def test_a_daily_429_on_the_primary_restarts_the_question_on_the_fallback():
    model = Model(calls(("get_lap_times", {"drivers": ["VER"]})), QuotaExceeded("daily"),
                  calls(("get_lap_times", {"drivers": ["VER"]})), answer("VER: 1:47.290 on lap 30."))
    quota = Quota()
    result = loop(model, quota)[0].run("q", "ctx")
    assert quota.exhausted_models == ["gemini-3.8-flash"]
    assert (result.model, result.fallback_used, result.answer) == ("gemini-3.5-flash-lite", True,
                                                                    "VER: 1:47.290 on lap 30.")
    restart = model.requests[2]
    assert restart["model"] == "gemini-3.5-flash-lite" and len(restart["history"]) == 1  # fresh: signatures are per model
    assert [o.name for o in result.tool_calls] == ["get_lap_times"]  # the primary's partial work is not reported


def test_both_models_used_up_returns_the_quota_message():
    quota = Quota()
    result = loop(Model(QuotaExceeded("daily"), QuotaExceeded("daily")), quota)[0].run("q", "ctx")
    assert result.message == QUOTA_MESSAGE and quota.exhausted_models == ["gemini-3.8-flash", "gemini-3.5-flash-lite"]
    assert result.failure == "quota"


def test_no_model_left_today_makes_no_request():
    model = Model()
    result = loop(model, Quota(models=()))[0].run("q", "ctx")
    assert result.message == QUOTA_MESSAGE and model.requests == []


def test_an_unavailable_model_says_so():
    result = loop(Model(ModelUnavailable("the model is overloaded right now")))[0].run("q", "ctx")
    assert result.answer is None and "overloaded" in result.message and result.failure == "unavailable"


def test_an_overloaded_primary_hands_the_question_to_the_fallback_without_using_it_up():
    model = Model(ModelUnavailable("the model is overloaded right now", overloaded=True), answer("Fine."))
    quota = Quota()
    result = loop(model, quota)[0].run("q", "ctx")
    assert (result.answer, result.model, result.fallback_used) == ("Fine.", "gemini-3.5-flash-lite", True)
    assert quota.exhausted_models == [] and model.requests[1]["model"] == "gemini-3.5-flash-lite"
    assert quota.overloaded_models == ["gemini-3.8-flash"]  # remembered, so the next question skips the wait


def test_when_the_fallback_is_overloaded_too_the_user_is_told():
    model = Model(ModelUnavailable("overloaded", overloaded=True), ModelUnavailable("overloaded", overloaded=True))
    result = loop(model)[0].run("q", "ctx")
    assert result.failure == "unavailable" and len(model.requests) == 2


def test_a_rejected_key_is_not_retried_on_another_model():
    result = loop(Model(ModelUnavailable("the API key was rejected")))[0].run("q", "ctx")
    assert result.failure == "unavailable" and result.model == "gemini-3.8-flash"


def test_a_blocked_response_is_reported_not_shown():
    blocked = parse_turn([{"type": "model_output", "content": None, "error": {"message": "SAFETY"}}], "completed", None)
    result = loop(Model(blocked))[0].run("q", "ctx")
    assert result.answer is None and "declined" in result.message and result.failure == "no_answer"


def test_the_call_cap_stops_a_model_that_keeps_asking_for_tools():
    model = Model(*[calls(("get_lap_times", {"drivers": ["VER"]})) for _ in range(5)])
    result = loop(model)[0].run("q", "ctx")
    assert len(model.requests) == 4 and result.model_calls == 4
    assert result.answer is None and "more steps" in result.message


# ------------------------------------------------------------------ grounding

def test_unverified_numbers_get_one_regeneration_with_a_note():
    model = Model(calls(("get_lap_times", {"drivers": ["VER"]})), answer("VER's best was 1:46.900."),
                  answer("VER's best clean lap was 1:47.290 (lap 30)."))
    result = loop(model)[0].run("q", "ctx")
    note = model.requests[2]["history"][-1]
    assert note["type"] == "user_input" and "1:46.900" in note["content"][0]["text"]
    assert result.answer == "VER's best clean lap was 1:47.290 (lap 30)." and result.grounding.verified
    assert result.model_calls == 3


def test_with_the_retry_off_an_unverified_answer_is_returned_flagged():
    model = Model(calls(("get_lap_times", {"drivers": ["VER"]})), answer("VER's best was 1:46.900."))
    result = loop(model, grounding_retry=False)[0].run("q", "ctx")
    assert result.answer == "VER's best was 1:46.900." and not result.grounding.verified
    assert result.grounding.unverified_numbers == ["1:46.900"] and result.model_calls == 2


def test_the_regeneration_counts_toward_the_call_cap():
    model = Model(calls(("get_lap_times", {})), calls(("get_lap_times", {})), calls(("get_lap_times", {})),
                  answer("VER did a 1:46.900."))
    result = loop(model)[0].run("q", "ctx")
    assert len(model.requests) == 4 and result.answer == "VER did a 1:46.900." and not result.grounding.verified


@pytest.mark.parametrize(("names", "intent"), [
    (["compare_drivers"], "driver_comparison"), (["analyze_braking", "lookup_knowledge"], "telemetry_analysis"),
    (["lookup_knowledge"], "knowledge"), (["get_anomalies"], "anomalies"), (["analyze_race_event"], "race_event"),
    (["get_circuit_profile"], "circuit"), (["get_sector_benchmark"], "sectors")])
def test_the_intent_comes_from_the_tools_chosen(names, intent):
    model = Model(calls(*[(n, {}) for n in names]), answer("ok"))
    assert loop(model, run_tool=tool({}))[0].run("q", "ctx").intent == intent


# ------------------------------------------------------------------ the timeline

def fake_clock():
    ticks = iter(x / 10 for x in range(1000))
    return lambda: next(ticks)


def test_the_timeline_records_each_step_with_its_timing():
    events = []
    agent = loop(Model(calls(("get_lap_times", {"drivers": ["VER"]})), answer("VER was quickest.")),
                 on_event=events.append, clock=fake_clock())[0]
    result = agent.run("q", "ctx")
    assert [s["step"] for s in result.timeline] == ["model", "tools", "model", "grounding"]
    first, tools, second, check = result.timeline
    assert first["detail"] == {"call": 1, "model": "gemini-3.8-flash", "after_tools": False, "outcome": "tools",
                               "input_tokens": 800, "output_tokens": 30}
    assert tools["detail"] == {"tools": ["get_lap_times"], "errors": 0}
    assert second["detail"]["after_tools"] is True and second["detail"]["outcome"] == "answer"
    assert check["detail"] == {"checked": 0, "unverified": []}
    assert all(s["ms"] >= 0 for s in result.timeline) and first["at_ms"] < tools["at_ms"] < second["at_ms"]
    assert [e["step"] for e in events] == ["model", "tools", "model", "grounding"]
    assert events[0] == {"step": "model", "call": 1, "model": "gemini-3.8-flash", "after_tools": False}
    assert events[1] == {"step": "tools", "tools": ["get_lap_times"]}


def test_a_regeneration_and_a_fallback_switch_appear_in_the_timeline():
    regen = Model(calls(("get_lap_times", {"drivers": ["VER"]})), answer("VER's best was 1:46.900."),
                  answer("VER's best clean lap was 1:47.290 (lap 30)."))
    steps = loop(regen)[0].run("q", "ctx").timeline
    assert [s["step"] for s in steps] == ["model", "tools", "model", "grounding", "regenerate", "model", "grounding"]
    assert steps[4]["detail"] == {"unverified": ["1:46.900"]} and steps[4]["ms"] == 0
    assert steps[3]["detail"]["unverified"] == ["1:46.900"]

    switched = Model(QuotaExceeded("daily"), answer("Fine."))
    steps = loop(switched)[0].run("q", "ctx").timeline
    assert [s["step"] for s in steps] == ["model", "switch", "model", "grounding"]
    assert steps[0]["detail"] == {"call": 1, "model": "gemini-3.8-flash", "after_tools": False, "outcome": "quota"}
    assert steps[1]["detail"] == {"from": "gemini-3.8-flash", "to": "gemini-3.5-flash-lite", "reason": "quota"}
    assert steps[2]["detail"]["call"] == 2  # failed attempts count

    busy = Model(ModelUnavailable("overloaded", overloaded=True), answer("Fine."))
    steps = loop(busy)[0].run("q", "ctx").timeline
    assert steps[0]["detail"]["outcome"] == "unavailable" and steps[1]["detail"]["reason"] == "overloaded"


def test_a_per_minute_wait_is_a_timeline_step():
    steps = loop(Model(QuotaExceeded("minute", 3.9), answer("Fine.")))[0].run("q", "ctx").timeline
    assert [s["step"] for s in steps] == ["model", "wait", "model", "grounding"]
    assert steps[0]["detail"]["outcome"] == "minute_limit" and steps[1]["detail"] == {"seconds": 3.9}


def test_a_blocked_response_is_a_problem_outcome_and_a_failed_tool_is_counted():
    blocked = parse_turn([{"type": "model_output", "content": None, "error": {"message": "SAFETY"}}], "completed", None)
    assert loop(Model(blocked))[0].run("q", "ctx").timeline[0]["detail"]["outcome"] == "problem"
    steps = loop(Model(calls(("get_lap_times", {})), answer("ok")), run_tool=tool({"error": "x"}, is_error=True)
                 )[0].run("q", "ctx").timeline
    assert steps[1]["detail"] == {"tools": ["get_lap_times"], "errors": 1}


def test_an_event_handler_that_raises_does_not_break_the_answer():
    def boom(event):
        raise RuntimeError("socket gone")
    result = loop(Model(answer("Fine.")), on_event=boom)[0].run("q", "ctx")
    assert result.answer == "Fine." and result.failure is None


def test_t0_sets_the_origin_of_the_timeline():
    result = loop(Model(answer("Fine.")), clock=fake_clock())[0].run("q", "ctx", t0=-1.0)
    assert result.timeline[0]["at_ms"] >= 1000


def test_numbers_only_in_the_history_are_not_grounded():
    model = Model(answer("He was 0.731 s behind."))  # 0.731 appears only in the earlier conversation
    agent, _ = loop(model, grounding_retry=False)
    result = agent.run("And then?", "ctx", [("Gap?", "0.731 s.")])
    assert result.grounding.unverified_numbers == ["0.731 s"]
    assert "Earlier in this conversation" in model.requests[0]["history"][0]["content"][0]["text"]


def test_knowledge_metadata_does_not_ground_numbers():
    note = {"topic": "penalties", "text": "Penalty points accumulate.", "last_reviewed": "2026-12-02", "season": 2026}
    model = Model(calls(("lookup_knowledge", {"topic": "penalties"})), answer("Twelve points is a ban: 12 penalty points."))
    agent, _ = loop(model, run_tool=tool(note), grounding_retry=False)
    result = agent.run("What happens at 12 penalty points?", "ctx", [])
    assert result.grounding.verified is False
    assert "12" in " ".join(result.grounding.unverified_numbers)


def test_instant_steps_record_zero_ms_whatever_the_clock_reads():
    regen = Model(calls(("get_lap_times", {"drivers": ["VER"]})), answer("VER's best was 1:46.900."),
                  answer("VER's best clean lap was 1:47.290 (lap 30)."))
    steps = loop(regen, clock=fake_clock())[0].run("q", "ctx").timeline
    assert [s["ms"] for s in steps if s["step"] == "regenerate"] == [0]
    switched = Model(QuotaExceeded("daily"), answer("Fine."))
    steps = loop(switched, clock=fake_clock())[0].run("q", "ctx").timeline
    assert [s["ms"] for s in steps if s["step"] == "switch"] == [0]
