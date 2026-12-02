# Phase 8 · AI Assistant Slice Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the assistant the product's selling point. That means six things:
- a **"Behind this answer"** pipeline view for every answer: context → tools chosen → tools run (with timings) → answer → every number checked → cached and logged, on a real timeline;
- **live progress** streamed while the agent works;
- **follow-up questions** that carry the last two answers;
- a **full-page Assistant** at `/assistant`;
- **"Ask about this"** on every card, sending the card's context;
- two new data tools (**circuit profile**, **sector benchmark**) and two knowledge topics (**classification and penalties**, **glossary**). The golden eval covers all of them.

**Architecture:**
- **Backend (Tasks 1–6).** `AgentLoop` records a timeline of its steps and reports each step as it starts through an `on_event` callback. The service stores the timeline, with the context it sent, in a new `ai_query_log.trace` column, so cached and saved answers can show their pipeline too. A new `POST /api/ai/query/stream` endpoint relays the steps as server-sent events, then sends the answer. Follow-up history and card ids join the prompt and the cache key. History is never evidence for the grounding check. The two tools are thin wrappers over pure analytics modules.
- **Frontend (Tasks 7–10).** A small SSE client feeds the assistant state. Pure helpers turn the steps into progress labels and turn an answer (live, cached or saved) into a trace view. The conversation UI is split out of the docked panel, so the full page reuses it. Each card asks through one central map of questions.
- **Task 11** runs the browser check and updates the docs. The controller then migrates, regenerates the example answers and runs the eval.

**Tech Stack:** Python 3.12, FastAPI (StreamingResponse), psycopg 3, Pydantic v2, pytest · React 19, TypeScript, Tailwind 4, TanStack Query 5, React Router 8, Vitest + RTL.

**Spec:**
- `docs/superpowers/specs/2026-11-30-phase8-frontend-design.md` (§1, §5.1, §5.6 "Assistant, full page", §5.7 group 1 "Ask about this", §7, §8);
- the agreed slice scope in `docs/superpowers/handoff.md` ("Next: the AI assistant slice", items 1–7);
- project spec §11 (assistant) in `F1_Telemetry_Intelligence_Master_Prompt_v2.md`.

## Global Constraints

**Process**
- **No commits.** The owner commits everything. Leave changes in the working tree.
- **Backend tests** (`BT`), from the repo root: `docker compose --profile tools run --rm --build backend-dev python -m pytest -p no:cacheprovider <paths> -v`.
- **Frontend tests** (`FT`), from the upper-case path: `cd C:\dev\F1-BUDDY\frontend; npx vitest run <file>`. Before finishing a frontend task, run `npm run lint; npm run typecheck; npm test; npm run build`.
- **Don't run `graphify update`;** the controller runs it at the end. When exploring code, run `graphify query "<question>"` before grep or reading source files (CLAUDE.md rule).
- **Never print or export `GEMINI_API_KEY`.** No task needs the real model: tests script the model.

**Product rules**
- **No new dependencies,** front or back. No component libraries. `VITE_API_BASE_URL` stays the only build-time variable.
- **Own design:** extend the existing tokens and components (`frontend/src/index.css`, `components/ui/*`, the assistant panel's classes). Use no external visual references, and copy no other product's look.
- **Honesty:**
  - "Historical replay" stays visible;
  - no "fault", "failure" or "damage" wording;
  - Python computes and the LLM explains;
  - a number in an answer counts as checked only if a tool result or the session context contains it.
- **API conventions:**
  - the error envelope `{"error": {"code", "message", "details"}}`;
  - 404 for an unknown session;
  - named directions instead of signs ("faster", "behind_field_best_s");
  - `evidence`, `limitations` and `data_used` on every tool result.
- **Prompt changes bump `ANSWER_VERSION` to `"4"`** (once, in Task 3).
- **Knowledge topics** contain no digits except years (the existing test enforces this). Write regulation numbers in words.
- **UI rules:**
  - text ≥ 4.5:1 and marks ≥ 3:1 in both themes;
  - status colours never carry meaning alone;
  - tabular numbers;
  - keyboard reachable, with visible focus rings (`focus-visible:ring-2 ring-accent`);
  - respect `motion-reduce`.

## Review Focus

1. **Follow-up history is client-supplied text.** It could be long, carry unverified numbers or try to inject numbers. Numbers that appear only in the history never pass the grounding check. The server refuses more than two turns or an answer over 4,000 characters (422), and the client truncates before sending. Tests: Task 3 `test_numbers_only_in_the_history_are_not_grounded`, `test_history_is_capped`; Task 7 `sends at most the last two answers, each cut to 4,000 characters`.
2. **A stream that breaks mid-answer** (network drop, proxy, Render restart). The turn shows the connection hint, nothing stays pending, and the next question can be asked. Test: Task 7 `a stream that ends without an answer fails like a lost connection`.
3. **An error after progress has started** (daily quota, busy, model unavailable arrive as an `error` event). The turn shows the API's own message, and the live steps disappear. Tests: Task 4 `test_a_quota_failure_after_steps_arrives_as_an_error_event`; Task 7 `an error event after progress steps shows the API's message`.
4. **Answers from before this slice** (cached or saved rows with no `trace` and no `checked`). "Behind this answer" degrades gracefully: it shows the tools and checks it has and says the pipeline timing wasn't recorded. Tests: Task 2 `test_a_cached_answer_logged_before_traces_still_serves`; Task 8 `an answer without a trace still shows its tools and checks`.
5. **The session changes, or the conversation is cleared, while an answer streams.** Late steps and the late answer are dropped, and the new conversation isn't blocked. Test: Task 7 `drops the steps and answer of a question from an earlier conversation`.

---

### Task 1: Loop timeline and live step events

**Files:**
- Modify: `backend/app/ai/agent_loop.py`
- Test: `backend/tests/unit/test_ai_loop.py`

**Interfaces:**
- **Produces:**
  - `AgentLoop.__init__(..., on_event: Callable[[dict[str, Any]], None] | None = None, clock: Callable[[], float] = time.perf_counter)` (new keyword arguments, existing ones unchanged).
  - `AgentLoop.run(question: str, context: str, *, t0: float | None = None) -> LoopResult`. `t0` is the clock origin for `at_ms` and defaults to the start of `run`.
  - `LoopResult.timeline: list[dict[str, Any]]`. Each entry is `{"step": str, "at_ms": int, "ms": int, "detail": dict}`, in the order the steps finished. The entries are:
    - `model`: `detail = {"call": n, "model": m, "after_tools": bool, "outcome": "tools"|"answer"|"problem"|"quota"|"minute_limit"|"unavailable", "input_tokens": int, "output_tokens": int}`. The token fields appear only when the call returned. `call` counts attempts, failed ones included.
    - `tools`: `detail = {"tools": [names in call order], "errors": int}`.
    - `grounding`: `detail = {"checked": int, "unverified": [str]}`.
    - `regenerate`: `ms = 0`, `detail = {"unverified": [str]}`.
    - `switch`: `ms = 0`, `detail = {"from": m1, "to": m2, "reason": "quota"|"overloaded"}`.
    - `wait`: `detail = {"seconds": s}` (the per-minute wait).
  - `on_event` is called once at the **start** of each step with `{"step": ..., **detail known at start}`. That means `model` sends call, model and after_tools; `tools` sends tools; `grounding` sends nothing more; `regenerate`, `switch` and `wait` send their whole detail. An exception raised inside `on_event` is logged and swallowed, never breaking the loop.
  - `LoopResult.grounding.checked` already exists (`Grounding.checked`). The loop just keeps it.

- [ ] **Step 1: Write the failing tests** in `test_ai_loop.py`, reusing its `Model`, `Quota`, `tool`, `calls` and `answer` helpers. Use a fake clock that advances 0.1 s per call: `ticks = iter(x / 10 for x in range(100)); clock = lambda: next(ticks)`.

```python
def test_the_timeline_records_each_step_with_its_timing():
    events = []
    result = loop(Model(calls(("get_lap_times", {"drivers": ["VER"]})), answer("VER was quickest.")),
                  on_event=events.append, clock=fake_clock()).run("q", "ctx")
    assert [s["step"] for s in result.timeline] == ["model", "tools", "model", "grounding"]
    first, tools, second, check = result.timeline
    assert first["detail"] == {"call": 1, "model": "gemini-3.8-flash", "after_tools": False, "outcome": "tools",
                               "input_tokens": 700, "output_tokens": 20}
    assert tools["detail"] == {"tools": ["get_lap_times"], "errors": 0}
    assert second["detail"]["after_tools"] is True and second["detail"]["outcome"] == "answer"
    assert check["detail"] == {"checked": 0, "unverified": []}
    assert all(s["ms"] >= 0 for s in result.timeline) and first["at_ms"] < tools["at_ms"] < second["at_ms"]
    assert [e["step"] for e in events] == ["model", "tools", "model", "grounding"]
    assert events[0] == {"step": "model", "call": 1, "model": "gemini-3.8-flash", "after_tools": False}
    assert events[1] == {"step": "tools", "tools": ["get_lap_times"]}

def test_a_regeneration_and_a_fallback_switch_appear_in_the_timeline(): ...
    # unverified first answer -> steps include "regenerate" with detail {"unverified": [...]}
    # daily 429 on the primary -> a "model" entry with outcome "quota", then "switch" {"from","to","reason": "quota"}

def test_an_event_handler_that_raises_does_not_break_the_answer():
    def boom(event): raise RuntimeError("socket gone")
    result = loop(Model(answer("Fine.")), on_event=boom).run("q", "ctx")
    assert result.answer == "Fine." and result.failure is None

def test_t0_sets_the_origin_of_the_timeline():
    clock = fake_clock()  # 0.0, 0.1, ...
    result = loop(Model(answer("Fine.")), clock=clock).run("q", "ctx", t0=-1.0)
    assert result.timeline[0]["at_ms"] >= 1000
```

- [ ] **Step 2: Run the tests to see them fail.** `BT tests/unit/test_ai_loop.py` fails: unexpected keyword `on_event`.
- [ ] **Step 3: Implement.** Use two private helpers on `AgentLoop`:
  - `_begin(step, **detail) -> float` calls `on_event` and returns the clock value;
  - `_end(step, started, **detail)` appends the entry, with `at_ms = round((started - t0) * 1000)` and `ms = round((clock() - started) * 1000)`.

  Instant steps (`regenerate`, `switch`) call both with no work in between. Keep `self.sleep` for the per-minute wait, inside a `wait` step. Every existing test must still pass unchanged.
- [ ] **Step 4: Run the tests to see them pass.** `BT tests/unit/test_ai_loop.py`.

---

### Task 2: The service records and returns the trace (live, cached and saved answers)

**Files:**
- Create: `backend/migrations/0009_ai_trace.sql`
- Modify: `backend/app/ai/service.py`, `backend/app/schemas/ai.py`, `backend/app/ai/examples.py`
- Test: `backend/tests/integration/test_api_ai.py`, `backend/tests/integration/test_api_ai_examples.py`, `backend/tests/integration/test_migrate.py` (only if it pins the migration list)

**Interfaces:**
- **Consumes:** Task 1's `on_event`, `t0` and `LoopResult.timeline`.
- **Produces:**
  - The migration: `ALTER TABLE ai_query_log ADD COLUMN trace jsonb;`, with a comment saying the trace is the answer's pipeline timeline and context, shown in "Behind this answer".
  - The stored `trace` is `{"timeline": [...], "context": str, "follow_ups": int, "card": str | None, "run_ms": int}`. `run_ms` is the wall time from the request start to the end of the loop. Task 3 fills in `follow_ups` and `card`; until then they are 0 and None.
  - The stored and returned `grounding` gains `"checked": int`.
  - `answer_question(..., on_event: Callable[[dict], None] | None = None)`. After the per-IP check passes, it emits `{"step": "context"}`, then builds the context. That step is timeline entry 0: `{"step": "context", "at_ms", "ms", "detail": {}}`, measured with the same origin (`t0 = started`) as the loop's steps. A cache hit emits no events.
  - Schemas in `app/schemas/ai.py`:
    - `TimelineStep {step: Literal["context","model","tools","grounding","regenerate","switch","wait"], at_ms: int, ms: int, detail: dict[str, Any] = {}}`;
    - `Trace {timeline: list[TimelineStep], context: str | None = None, follow_ups: int = 0, card: str | None = None, run_ms: int | None = None}`;
    - `Grounding` gains `checked: int | None = None`;
    - `AiAnswer` gains `latency_ms: int` (this request's wall time, a cache hit included) and `trace: Trace | None`;
    - `ToolCallBrief {name, arguments, duration_ms, is_error, data_used: dict[str, Any] = {}, error: str | None = None}`;
    - `SavedAnswer` gains `tool_calls: list[ToolCallBrief]`, `grounding: Grounding`, `usage: dict[str, int]` (input_tokens, output_tokens), `fallback_used: bool` and `trace: Trace | None`.
  - `_response(..., trace: dict | None = None, latency_ms: int = 0)`. A cached answer returns the stored `trace` (None for old rows) and its own `latency_ms`.
  - `examples.saved_examples` selects `grounding, input_tokens, output_tokens, fallback_used, trace` too. It builds each `ToolCallBrief` from the logged tool call: `data_used = result.get("data_used", {})`, and `error = result.get("message")` when `is_error`.

- [ ] **Step 1: Write the failing tests** (integration, with the scripted `Model` of `test_api_ai.py`).

```python
def test_an_answer_carries_its_pipeline_trace(api):
    client, model, db = api
    model.script += BEST_LAP
    body = ask(client, Q, drivers=[3]).json()
    steps = [s["step"] for s in body["trace"]["timeline"]]
    assert steps == ["context", "model", "tools", "model", "grounding"]
    assert body["trace"]["context"].startswith("Session 11377:") and body["trace"]["follow_ups"] == 0
    assert body["trace"]["run_ms"] >= 0 and body["latency_ms"] >= 0
    assert body["grounding"] == {"verified": True, "unverified_numbers": [], "checked": N}  # N: pin the real count
    with psycopg.connect(db) as conn:
        stored = conn.execute("SELECT trace FROM ai_query_log").fetchone()[0]
    assert stored["timeline"][0]["step"] == "context"

def test_the_cached_answer_returns_the_original_trace(api):  # same question twice
    ...  # second response: cached True, trace == first trace, latency_ms is its own

def test_a_cached_answer_logged_before_traces_still_serves(api):  # Review Focus 4
    ...  # insert a verified row (current ANSWER_VERSION) with trace NULL and grounding without "checked"; ask; 200, trace None, checked None

# test_api_ai_examples.py
def test_a_saved_example_brings_its_tools_checks_and_trace(...):
    ...  # saved["tool_calls"][0] == {"name": "get_race_result", "arguments": {...}, "duration_ms": ..., "is_error": False,
         #                           "data_used": {"results": 22}, "error": None}; no "result" key; trace present
```

  Pin `checked` from what `grounding.check` really returns for that answer; work it out once and write the exact count. Update the existing assertion `body["grounding"] == {...}` in `test_a_question_is_answered_with_its_tools_evidence_and_grounding` to include `checked`.
- [ ] **Step 2: Run the tests to see them fail.** `BT tests/integration/test_api_ai.py tests/integration/test_api_ai_examples.py`.
- [ ] **Step 3: Implement** the migration, the schemas, the service and the examples changes above. The test database applies migrations through the existing conftest; check that `0009` is picked up.
- [ ] **Step 4: Run the tests to see them pass.** Run the same command, plus `BT tests/integration/test_migrate.py tests/integration/test_schema.py`.

---

### Task 3: Follow-up questions and card context

**Files:**
- Modify: `backend/app/schemas/ai.py`, `backend/app/ai/prompts.py`, `backend/app/ai/context.py`, `backend/app/ai/agent_loop.py`, `backend/app/ai/service.py`, `backend/app/controllers/ai.py`
- Test: `backend/tests/unit/test_ai_prompts.py`, `backend/tests/unit/test_ai_context.py`, `backend/tests/unit/test_ai_loop.py`, `backend/tests/integration/test_api_ai.py`

**Interfaces:**
- **Consumes:** Tasks 1–2.
- **Produces:**
  - `CardId = Literal["takeaways", "result", "race_story", "running_order", "positions", "gaps", "highlights", "tyre_strategy", "teammates", "sectors", "speed_trace"]` in `schemas/ai.py`.
  - `HistoryTurn {question: str (1..500, stripped, not blank), answer: str (1..4000)}`.
  - `AiQuery` gains `history: list[HistoryTurn] = Field(default_factory=list, max_length=2)` and `card: CardId | None = None`.
  - `prompts.first_message(context: str, question: str, history: Sequence[tuple[str, str]] = ()) -> dict`. With history, the text is `"{context}\n\nEarlier in this conversation (for follow-up questions only; it is not evidence, so call the tools again for any number you use):\nQ: {q}\nA: {a}\n…\n\nQuestion: {question}"`. Each earlier answer is cut to 1,200 characters, with "…" added when cut.
  - A new rule 9 in `BASE`: `"9. Follow-ups: if the question refers to the earlier conversation (\"he\", \"that lap\", \"and Leclerc?\"), resolve the reference from it, then call the tools again. Numbers in earlier answers are not evidence."`
  - `ANSWER_VERSION = "4"`, with the comment line `# 4: follow-ups, card context, circuit-profile and sector-benchmark tools, two knowledge topics.`
  - `context.CARDS: dict[str, tuple[str, str]]` maps each card id to `(title, what it shows)`, for example `"positions": ("Positions", "each driver's position lap by lap, derived from lap times")`. Cover all 11 ids; the titles match the cards' headings in the frontend ("Key takeaways", "Result", "Race story", "Running order", "Positions", "Gap to the leader", "Highlights", "Tyre strategy", "Teammate battles", "Sector times", "Speed trace").
  - `context_block(ai, drivers=None, laps=None, page=None, at_lap=None, card: str | None = None)` adds the line `The user pressed "Ask about this" on the {title} card, which shows {what}.` before the limitations line.
  - `AgentLoop.run(question, context, history: Sequence[tuple[str, str]] = (), *, t0=None)` passes the history to `first_message`. The grounding check keeps using `context` only.
  - `answer_question(..., history: Sequence[tuple[str, str]] = (), card: str | None = None)`. The trace stores `follow_ups = len(history)` and `card`.
  - `_cache_key(question, laps, page, at_lap, history=(), card=None)` appends ` [card {card}]` when there is a card. With history, it appends ` [after {h}]`, where `h = sha256("\n".join(f"{normalise(q)}\n{a.strip()}" for q, a in history)).hexdigest()[:16]`.
  - The controller passes `[(t.question, t.answer) for t in body.history]` and `body.card`.

- [ ] **Step 1: Write the failing tests.**

```python
# unit: prompts / context / loop
def test_the_first_message_carries_earlier_turns_marked_as_not_evidence():
    text = first_message("CTX", "And Leclerc?", [("Who won?", "Russell won.")])["content"][0]["text"]
    assert text.startswith("CTX\n\nEarlier in this conversation") and "Q: Who won?\nA: Russell won." in text
    assert text.endswith("Question: And Leclerc?")

def test_a_long_earlier_answer_is_cut_to_1200_characters():
    text = first_message("C", "q", [("q0", "x" * 3000)])["content"][0]["text"]
    assert "x" * 1200 + "…" in text and "x" * 1201 not in text

def test_the_card_line_names_the_card_and_what_it_shows(ai_context):  # whichever fixture test_ai_context.py uses
    assert 'pressed "Ask about this" on the Positions card' in context_block(ai_context, card="positions")

def test_numbers_only_in_the_history_are_not_grounded():  # Review Focus 1
    model = Model(answer("He was 0.731 s behind."))  # 0.731 appears only in the history
    result = loop(model, grounding_retry=False).run("And then?", "ctx", [("Gap?", "0.731 s.")])
    assert result.grounding.unverified_numbers == ["0.731 s"]

# integration
def test_a_follow_up_sends_the_history_and_gets_its_own_cache_entry(api):
    ...  # same question with and without history -> two model runs; question_normalized ends with " [after <16 hex>]";
         # model.last["history"][0] text contains "Earlier in this conversation"; trace.follow_ups == 1

def test_a_card_question_names_the_card_and_caches_per_card(api):
    ...  # card="result" -> context contains the Result card line; question_normalized ends with " [card result]"

@pytest.mark.parametrize("extra", [{"history": [{"question": "q", "answer": "a"}] * 3},
                                   {"history": [{"question": "q", "answer": "x" * 4001}]},
                                   {"card": "weather"}])
def test_history_is_capped(api, extra):  # Review Focus 1 (also an unknown card)
    assert ask(api[0], "Why?", **extra).status_code == 422
```

  Also update `test_ai_prompts.py` if it pins `ANSWER_VERSION` or the rule count.
- [ ] **Step 2: Run the tests to see them fail.** `BT tests/unit/test_ai_prompts.py tests/unit/test_ai_context.py tests/unit/test_ai_loop.py tests/integration/test_api_ai.py`.
- [ ] **Step 3: Implement** everything above.
- [ ] **Step 4: Run the tests to see them pass.** Run the same command, plus `BT tests/integration/test_api_ai_examples.py`. The saved examples key on the plain normalised question, so they are unaffected.

---

### Task 4: Streaming endpoint `POST /api/ai/query/stream`

**Files:**
- Create: `backend/app/ai/streaming.py`
- Modify: `backend/app/controllers/ai.py`
- Test: `backend/tests/unit/test_ai_streaming.py`, `backend/tests/integration/test_api_ai_stream.py`

**Interfaces:**
- **Consumes:** `answer_question(..., on_event=..., history=..., card=...)` (Tasks 2–3).
- **Produces:**
  - `streaming.sse(event: str, data: Any) -> str` returns `f"event: {event}\ndata: {json.dumps(data, ensure_ascii=False, default=str)}\n\n"`.
  - `streaming.start_stream(run: Callable[[Callable[[dict], None]], dict], *, to_json: Callable[[dict], Any], keepalive_s: float = 10.0) -> Iterator[str]`. It runs `run(on_event)` in a daemon thread, collects events and the outcome on a `queue.Queue`, and blocks until the **first** item arrives:
    - **The first item is an exception:** it re-raises it, so the caller's `ApiError` becomes a normal HTTP error response (404, 422, 400, 429 rate_limited, 503 ai_not_configured).
    - **Otherwise:** it returns a generator that yields `sse("step", event)` for each event and finishes with `sse("answer", to_json(result))`.
    - **An `ApiError` after streaming started:** the generator yields `sse("error", {"status": exc.status_code, "error": {"code": exc.code, "message": exc.message, "details": None}})`. Use the attribute names `ApiError` really has in `app/utils/errors.py`.
    - **Any other exception after streaming started:** it is logged with `log.exception` and yields status 500, code `internal_error` and the message `"The assistant failed while answering. Try again."`.
    - **Nothing on the queue for `keepalive_s`:** it yields `": keepalive\n\n"`.
  - The route: `@router.post("/query/stream")` takes the same `AiQuery` body and returns `StreamingResponse(start_stream(...), media_type="text/event-stream", headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})`. `to_json` is `lambda r: AiAnswer.model_validate(r).model_dump(mode="json")`. `POST /api/ai/query` stays as it is.

- [ ] **Step 1: Write the failing tests.**

```python
# unit
def test_events_then_the_answer_are_framed_in_order():
    def run(emit):
        emit({"step": "context"}); emit({"step": "model", "call": 1})
        return {"answer_markdown": "Hi"}
    frames = list(start_stream(run, to_json=lambda r: r))
    assert frames == [sse("step", {"step": "context"}), sse("step", {"step": "model", "call": 1}),
                      sse("answer", {"answer_markdown": "Hi"})]

def test_an_error_before_any_event_is_raised_not_streamed():
    def run(emit): raise ApiError(429, "rate_limited", "Question limit reached for now.")
    with pytest.raises(ApiError): start_stream(run, to_json=lambda r: r)

def test_a_failure_after_steps_becomes_an_error_frame(): ...  # ApiError(429, "ai_quota", ...) after one emit
def test_an_unexpected_exception_becomes_a_generic_error_frame(): ...  # RuntimeError -> status 500, internal_error
def test_a_quiet_wait_sends_keepalive_comments(): ...  # run sleeps 0.05 s before emitting; keepalive_s=0.01

# integration (scripted Model, as in test_api_ai.py; parse frames from response.text)
def test_the_stream_relays_each_step_then_the_answer(api): ...
    # status 200, content-type text/event-stream; steps == ["context","model","tools","model","grounding"];
    # last frame is "answer" with cached False and a trace
def test_a_cached_answer_streams_just_the_answer(api): ...
def test_an_unknown_session_is_a_plain_404(api): ...  # content-type application/json, error envelope
def test_a_quota_failure_after_steps_arrives_as_an_error_event(api):  # Review Focus 3
    ...  # script QuotaExceeded("day") for both models -> frames: context, model..., then error {"status": 429, "error": {"code": "ai_quota", ...}}
```

- [ ] **Step 2: Run the tests to see them fail.** `BT tests/unit/test_ai_streaming.py tests/integration/test_api_ai_stream.py`.
- [ ] **Step 3: Implement** `streaming.py` and the route.
- [ ] **Step 4: Run the tests to see them pass.** Run the same command, plus `BT tests/integration/test_api_ai.py`.

---

### Task 5: Tools `get_circuit_profile` and `get_sector_benchmark`

**Files:**
- Create: `backend/app/analytics/circuit_profile.py`, `backend/app/ai/tools/circuit.py`
- Modify:
  - `backend/app/analytics/sectors.py` (add `race_sector_summary`);
  - `backend/app/services/race_state_service.py` (`sectors()` uses it);
  - `backend/app/ai/tools/__init__.py` (import `circuit`);
  - `backend/app/ai/agent_loop.py` (`INTENTS`);
- Test: `backend/tests/unit/test_circuit_profile.py`, `backend/tests/integration/test_ai_tools.py`

**Interfaces:**
- **Consumes:**
  - `lap_report(...)`, whose output includes `zones` (label, min_m, min_speed_kmh, min_gear), `trace` (distance_m, speed, throttle lists) and `full_throttle_share`;
  - `analysis._report(env, number, lap)` (reuse it: it runs `lap_report` and adds `samples`);
  - `sectors.racing_laps` and `sector_summary`;
  - `AiContext` (`classes`, `periods`, `analytics.laps`, `analytics.pits`).
- **Produces:**
  - `circuit_profile.SLOW_BELOW_KMH = 120.0`, `FAST_FROM_KMH = 200.0` and `MIN_STRAIGHT_M = 300.0`.
  - `speed_class(min_speed_kmh: float) -> Literal["slow", "medium", "fast"]`: slow below 120, fast from 200, medium otherwise.
  - `full_throttle_stretches(distance_m: list[float], throttle: list[float | None], speed: list[float | None], min_length_m: float = MIN_STRAIGHT_M) -> list[dict]` returns `{start_m, end_m, length_m, top_speed_kmh}`, rounded to 1 decimal, for each contiguous run with throttle ≥ `metrics.FULL_THROTTLE` lasting at least `min_length_m`, in lap order. A `None` sample ends a run.
  - `circuit_profile(report: dict) -> dict` returns:
    - `corners: [{label, at_m, min_speed_kmh, min_gear, speed_class}]` (zones without a minimum speed are skipped);
    - `counts: {slow, medium, fast}`;
    - `straights` (from `full_throttle_stretches` on `report["trace"]`), each also carrying `after` (the label of the last corner before it, or `"start"`);
    - `longest_straight` (or None);
    - `full_throttle_share` (rounded to 3 places);
    - `lap_length_m = round(trace distance_m[-1])`.
  - Tool `get_circuit_profile`:
    - **Args:** `driver: DriverRef | None = None`, `lap: int | None = Field(None, ge=1, le=200)`. A lap needs a driver, otherwise `ValueError("Give a driver with the lap.")`.
    - **Reference lap:** with no driver, the session's fastest clean lap (min `lap_duration` over `ai.classes` with `clean` and a duration). With only a driver, that driver's fastest clean lap.
    - **Result:**
      - `reference: {driver_number, acronym, lap, lap_time_s}`;
      - the `circuit_profile` fields;
      - `speed_classes: {"slow": "below 120 km/h", "medium": "120 to 200 km/h", "fast": "200 km/h and above"}`;
      - `evidence: {"lap": n, "driver": acronym}`;
      - `limitations` = the report's limitations plus `"Corners taken without braking (flat-out kinks) are not braking zones, so they are not listed."` and `"Speed classes are this product's bands, from one lap's minimum speeds."`;
      - `data_used: {"telemetry_samples": n}`.
    - **Declaration:** "The circuit's character from real telemetry of one fast lap: each braking corner's minimum speed and gear, classed slow, medium or fast, and the full-throttle straights with their length and top speed. For 'what kind of track is this' and where a car needs to be good."
  - `sectors.race_sector_summary(laps, pits, periods, total_laps) -> dict` is the `sector_summary(racing_laps(...), laps)` call that `race_state_service.sectors` makes today, with its `period_laps` and `pit_in` built inside. `periods` are `RacePeriod`s. `race_state_service.sectors()` calls it, and its behaviour doesn't change (existing `/sectors` tests stay green).
  - Tool `get_sector_benchmark`:
    - **Args:** `drivers: list[DriverRef] = Field(default_factory=list, max_length=5)`.
    - **Always in the result:**
      - `field_best: [{sector, time_s, acronym}]`;
      - `field_ideal_lap_s` (the sum of the three field bests, rounded to 3 places, or None);
      - `field_size` (drivers with at least one sector time);
      - `evidence: {"source": "official sector times and speed-trap readings"}`;
      - `limitations`: `"Sector times use racing laps only: not lap 1, pit in/out laps, or Safety Car, VSC and red-flag laps."`, `"An ideal lap adds a driver's best three sectors, which can come from different laps."` and `"The top speed is the highest speed-trap reading, at one point of the lap."`;
      - `data_used: {"laps": racing laps used}`.
    - **With drivers:** `drivers: [{driver_number, acronym, laps_used, sectors: [{sector, best_s, median_s, rank, behind_field_best_s}], ideal_lap_s, top_speed_kmh, top_speed_rank}]`. `rank = 1 + number of drivers strictly faster`; `behind_field_best_s` is rounded to 3 places, and 0.0 for the field best.
    - **Without drivers:** `leaders: {"sector_1": [top 3 {acronym, best_s}], "sector_2": [...], "sector_3": [...], "top_speed": [top 3 {acronym, kmh}]}`.
    - **Declaration:** "Sector times against the whole field: each sector's best, every chosen driver's best and median per sector with their rank and gap to the field's best, ideal laps, and speed-trap top speeds with rank. For who was quickest where."
  - `INTENTS` gains `("get_circuit_profile", "circuit")` and `("get_sector_benchmark", "sectors")`, placed before `lookup_knowledge`.

- [ ] **Step 1: Write the failing tests.**

```python
# unit (synthetic lists, no database)
def test_speed_classes_follow_the_bands():
    assert [speed_class(v) for v in (80.0, 119.9, 120.0, 199.9, 200.0, 260.0)] == \
        ["slow", "slow", "medium", "medium", "fast", "fast"]

def test_a_full_throttle_run_needs_300_m():
    d = [i * 10.0 for i in range(100)]
    thr = [100.0] * 25 + [40.0] * 5 + [100.0] * 50 + [None] + [100.0] * 19
    spd = [200.0 + i for i in range(100)]
    out = full_throttle_stretches(d, thr, spd)
    assert [(s["start_m"], s["end_m"]) for s in out] == [(300.0, 790.0)]
    assert out[0]["top_speed_kmh"] == 279.0 and out[0]["length_m"] == 490.0

def test_zones_without_turn_labels_keep_their_zone_names():
    report = {"zones": [{"label": "Zone 1", "min_m": 400.0, "min_speed_kmh": 95.0, "min_gear": 2}],
              "trace": {"distance_m": [0.0, 10.0], "speed": [100.0, 110.0], "throttle": [100.0, 100.0]},
              "full_throttle_share": 0.6}
    assert circuit_profile(report)["corners"][0] == {"label": "Zone 1", "at_m": 400.0, "min_speed_kmh": 95.0,
                                                     "min_gear": 2, "speed_class": "slow"}

# integration (recorded_race_db, through execute(), as the other tools are tested)
def test_the_circuit_profile_uses_the_fastest_clean_lap_and_finds_the_long_straight(env):
    out = execute("get_circuit_profile", {}, env)
    assert not out.is_error
    r = out.result
    assert r["reference"]["lap_time_s"] == min(c.lap_duration for c in env.ai.classes if c.clean and c.lap_duration)
    assert sum(r["counts"].values()) == len(r["corners"]) > 10
    assert any(c["label"].startswith("Turn") for c in r["corners"])
    assert r["longest_straight"]["length_m"] > 1000  # Baku's long run to Turn 1
    assert all(s["length_m"] >= 300 for s in r["straights"])

def test_a_lap_without_a_driver_is_refused(env):
    assert execute("get_circuit_profile", {"lap": 20}, env).result["error"] == "unavailable"

def test_the_sector_benchmark_matches_the_sectors_endpoint(env, client):  # same field bests as GET /sectors
    ...
def test_a_chosen_driver_gets_ranks_and_gaps_to_the_field_best(env):
    ...  # the field-best holder of sector 1 has rank 1 and behind_field_best_s 0.0 there
def test_without_drivers_the_benchmark_lists_the_top_three(env): ...
```

  Reuse the fixture names that `test_ai_tools.py` already uses.
- [ ] **Step 2: Run the tests to see them fail.** `BT tests/unit/test_circuit_profile.py tests/integration/test_ai_tools.py`.
- [ ] **Step 3: Implement** the modules and tools above.
- [ ] **Step 4: Run the tests to see them pass.** Run the same command, plus `BT tests/integration/test_api_overview.py` (sectors unchanged) and `tests/unit/test_ai_loop.py` (intents).

---

### Task 6: Knowledge topics and the golden eval

**Files:**
- Create: `backend/app/ai/knowledge/classification_and_penalties.md`, `backend/app/ai/knowledge/glossary.md`
- Modify: `backend/app/ai/knowledge/__init__.py` (the `Topic` Literal), `backend/app/ai/golden.py`, `backend/app/ai/eval.py`
- Test: `backend/tests/unit/test_ai_knowledge.py`, `backend/tests/unit/test_ai_golden.py`

**Interfaces:**
- **Consumes:** the Task 5 tool names, and Task 3's `AgentLoop.run(question, context, history)`.
- **Produces:**
  - `Topic` gains `"classification_and_penalties"` and `"glossary"` (nine topics).
  - Each new file follows the existing header format: title, `season: 2026`, `last_reviewed: 2026-12-02`, and sources (FIA Sporting Regulations 2026 on fia.com; formula1.com explainers and glossary). Each stays under the 800-token test, and neither contains digits other than years.
  - **`classification_and_penalties`** covers:
    - the official classification versus the order at the line;
    - classification needing ninety per cent of the winner's distance;
    - points for the top ten (twenty-five down to one), with no fastest-lap point since 2025;
    - time penalties (five and ten seconds, served at a stop or added to the race time), drive-through and stop-and-go;
    - track limits (lap times deleted, a black-and-white flag, then penalties);
    - investigations "noted" or "under investigation" and decisions after the race;
    - penalty points and reprimands;
    - disqualification;
    - how all this shows in this product's data: race control messages versus the classification.
  - **`glossary`** gives fan-friendly definitions:
    - Safety Car, VSC, red flag;
    - undercut, overcut, stint, box;
    - tyre deg, graining;
    - clean and dirty air;
    - lift and coast, super clipping;
    - Overtake Mode, Boost, Straight Mode, no DRS in 2026;
    - sector, speed trap;
    - braking zone, apex;
    - lapped car, blue flag;
    - DNF, DNS, DSQ;
    - and this product's terms: clean lap, derived versus official, anomaly, robust z.
  - `Golden` gains `history: tuple[tuple[str, str], ...] = ()`, and `eval.main` passes `list(g.history)` to `loop.run`. New golden questions:
    - 21 [fan] "What kind of track is Baku: twisty and slow, or fast with long straights?" Tools `get_circuit_profile`; facts `r"straight"`, `r"slow"`.
    - 22 [engineer] "Who was fastest in each sector?" Tools `get_sector_benchmark`. Facts: the three field-best acronyms (or full names), read once from `execute("get_sector_benchmark", {}, env)` on the recorded race and pinned as regexes such as `r"russell|\bRUS\b"`.
    - 23 [fan] "What does a five-second time penalty mean?" Tools `lookup_knowledge`; facts `r"pit|stop|added"`.
    - 24 [fan] "What is an undercut?" Tools `lookup_knowledge`; facts `r"pit|fresh|new tyres"`.
    - 25 [fan] Follow-up: `history=(("Who won the race, and by how much?", "George Russell won, 0.196 s ahead."),)`, question "Where did his teammate finish?" Tools `get_race_result`. The fact is the teammate's official position as `r"\b(P|)N(st|nd|rd|th)?\b"`; read it from the classification and pin it.

- [ ] **Step 1: Write the failing tests.** In `test_ai_knowledge.py`, add the two topics to `EXPECTED` and rename the count test (`test_the_nine_topics_exist`); the existing parametrised tests then cover them. In `test_ai_golden.py`, add `test_the_eval_covers_the_new_tools_and_a_follow_up` (some golden uses `get_circuit_profile`, some uses `get_sector_benchmark`, and some has a non-empty `history`) and `test_question_ids_are_unique`.
- [ ] **Step 2: Run the tests to see them fail.** `BT tests/unit/test_ai_knowledge.py tests/unit/test_ai_golden.py`.
- [ ] **Step 3: Write the topics and golden entries.** Check every regulation statement against the 2026 FIA Sporting Regulations or formula1.com; use web search if unsure.
- [ ] **Step 4: Run the tests to see them pass.** Run the same command, then the full backend suite: `python scripts/dev.py test`.

---

### Task 7: Frontend API layer: types, SSE client and assistant state

**Files:**
- Modify: `frontend/src/api/types.ts`, `frontend/src/api/client.ts`, `frontend/src/hooks/queries.ts`, `frontend/src/state/assistant.tsx`, `frontend/tests/helpers.tsx` (add `sse()`), `frontend/tests/api-fixtures.ts`, `frontend/tests/AssistantPanel.test.tsx`
- Test: `frontend/tests/apiStream.test.ts` (new), `frontend/tests/assistantState.test.tsx` (new)

**Interfaces:**
- **Consumes:** the backend shapes of Tasks 2–4.
- **Produces:**
  - Types:
    - `CardId` (the 11 ids of Task 3);
    - `HistoryTurn {question: string; answer: string}`;
    - `StepName = "context"|"model"|"tools"|"grounding"|"regenerate"|"switch"|"wait"`;
    - `TimelineStep {step: StepName; at_ms: number; ms: number; detail: Record<string, unknown>}`;
    - `AnswerTrace {timeline: TimelineStep[]; context: string | null; follow_ups: number; card: CardId | null; run_ms: number | null}`;
    - `ProgressEvent {step: StepName; call?: number; model?: string; after_tools?: boolean; tools?: string[]; unverified?: string[]; from?: string; to?: string; reason?: string; seconds?: number}`;
    - `ToolCallBrief {name; arguments; duration_ms; is_error; data_used: Record<string, number>; error: string | null}`;
    - `Grounding.checked?: number | null`;
    - `AiAnswer` gains `latency_ms: number; trace: AnswerTrace | null`;
    - `AiQuery` gains `history?: HistoryTurn[]; card?: CardId`;
    - `SavedAnswer` gains `tool_calls: ToolCallBrief[]; grounding: Grounding; usage: Record<string, number>; fallback_used: boolean; trace: AnswerTrace | null`.
  - `apiStream<T>(path: string, body: unknown, onStep: (event: ProgressEvent) => void): Promise<T>` in `client.ts`:
    - It POSTs like `apiPost`. A non-OK response goes through `readBody`, so it throws `ApiError`. A response whose `Content-Type` contains `application/json` resolves with its JSON body.
    - Otherwise it reads `response.body` with a `TextDecoder` and splits frames on blank lines, which may arrive split across chunks. Lines starting with `:` are skipped. On `step` it calls `onStep(JSON.parse(data))`; on `answer` it resolves; on `error` it throws `new ApiError(data.status, data.error.code, data.error.message)`.
    - If the stream ends without an answer, it throws `new TypeError("The answer stream ended early.")`, which the panel shows as the connection hint.
  - `useAskAssistant()` mutation variables: `{ query: AiQuery; onStep(event: ProgressEvent): void }`. It posts to `/api/ai/query/stream`.
  - `Turn` gains `steps: ProgressEvent[]` (live, reset on settle), `startedAt: number` (`Date.now()` when asked) and `card?: CardId`.
  - `AskOptions {card?: CardId; atLap?: boolean; withDrivers?: boolean; standalone?: boolean}`:
    - `ask(question, options?)` defaults to `atLap: true, withDrivers: true, standalone: false`;
    - a `card` implies `standalone: true`;
    - `atLap: false` sends no `at_lap`, and `withDrivers: false` sends no `drivers`.
  - Follow-up history: the history comes from the turns since `topicStart` that are `done` and have markdown (`answer.answer_markdown ?? saved.answer_markdown`). It takes the last two, oldest first, each answer cut to 4,000 characters. It is sent as `history`, and left out when empty or when the ask is standalone. A standalone ask moves `topicStart` to that turn, so a typed follow-up after it continues from it.
  - New `Assistant` members:
    - `followUp: { count: number; last?: string }`: what the next typed question would carry; `last` is the newest history question;
    - `newTopic(): void`: the next question carries no history;
    - `fullPage: boolean`: `pathname === "/assistant"`.

    `clear()` also resets `topicStart`.
  - `useAssistantModal()` is false when `fullPage`.
  - The examples in `AssistantPanel` call `ask(item.question, { standalone: true })`.
  - Test helper `sse(frames: [string, unknown][]): Response` builds a `text/event-stream` Response whose body is a `ReadableStream` of the encoded frames, split into two chunks mid-frame.

- [ ] **Step 1: Write the failing tests.**

```ts
// apiStream.test.ts
it("relays steps and resolves with the answer, even when a frame is split across chunks", ...);
it("skips keepalive comments", ...);
it("throws the API's error from an error event", async () => {
  // frames: step, then ["error", {status: 429, error: {code: "ai_quota", message: QUOTA}}] -> ApiError 429 ai_quota
});
it("a stream that ends without an answer fails like a lost connection", ...);  // Review Focus 2: TypeError
it("accepts a plain JSON answer", ...);
it("throws ApiError for an HTTP error before the stream", ...);  // 404 envelope

// assistantState.test.tsx (render AssistantProvider through renderApp + the docked panel)
it("shows each live step while the answer streams", ...);   // steps appended in order on the pending turn
it("sends at most the last two answers, each cut to 4,000 characters", ...);  // Review Focus 1
it("sends no history after New topic, for an example, or for a card question", ...);
it("an error event after progress steps shows the API's message", ...);  // Review Focus 3
it("drops the steps and answer of a question from an earlier conversation", ...);  // Review Focus 5
```

  Move the existing `AssistantPanel.test.tsx` route `"POST /api/ai/query"` to `"POST /api/ai/query/stream"`, answering with `sse([...steps, ["answer", fx.aiAnswer]])`. Update `fx.aiAnswer` with `latency_ms` and `trace`, and `fx.examplesFan` saved items with the new `SavedAnswer` fields. Take the values from a real local response where one exists.
- [ ] **Step 2: Run the tests to see them fail.** `FT tests/apiStream.test.ts tests/assistantState.test.tsx tests/AssistantPanel.test.tsx`.
- [ ] **Step 3: Implement** the types, `apiStream`, the hook and the state above. The panel still renders its old "Thinking…" line; Task 8 replaces it.
- [ ] **Step 4: Run the tests to see them pass.** Run the same command, then lint, typecheck, test and build.

---

### Task 8: "Behind this answer" and live progress

**Files:**
- Create:
  - `frontend/src/components/assistant/labels.ts`;
  - `frontend/src/components/assistant/trace.ts`;
  - `frontend/src/components/assistant/BehindThisAnswer.tsx`;
  - `frontend/src/components/assistant/LiveProgress.tsx`.
- Modify: `frontend/src/components/assistant/AnswerView.tsx`, `frontend/src/components/assistant/AssistantPanel.tsx` (it uses `LiveProgress`)
- Test: `frontend/tests/trace.test.ts`, `frontend/tests/BehindThisAnswer.test.tsx`, and updates to `frontend/tests/AssistantPanel.test.tsx`

**Interfaces:**
- **Consumes:** the Task 7 types and `Turn.steps` / `Turn.startedAt`.
- **Produces:**
  - `labels.ts` holds:
    - `PERSONA_LABELS` (moved from AnswerView);
    - `toolLabel(name)`, with a label for every tool: get_race_result "Race result", get_running_order "Running order", get_race_control "Race control", get_lap_times "Lap times", compare_drivers "Driver comparison", analyze_lap "Lap analysis", analyze_speed "Speed analysis", analyze_braking "Braking analysis", analyze_throttle "Throttle analysis", analyze_rpm "RPM and gears", get_anomalies "Anomalies", analyze_race_event "Safety Car impact", lookup_knowledge "F1 knowledge", get_circuit_profile "Circuit profile", get_sector_benchmark "Sector benchmark";
    - `stepLabel(event: ProgressEvent): string`, with these labels:

      | Event | Label |
      |---|---|
      | context | "Reading the race context" |
      | model, not after_tools | "Choosing the tools to run" |
      | model, after_tools | "Writing the answer" |
      | tools | "Running " + labels joined with ", " and " and " ("Running Lap times and Race result") |
      | grounding | "Checking every number against the data" |
      | regenerate | "Rewriting: N number(s) weren't in the data" |
      | switch | "Switching to {to}" + (" (model busy)" for overloaded, " (daily quota used)" for quota) |
      | wait | "Waiting {seconds} s for the per-minute limit" |
  - In `trace.ts`, `traceView(turn: Turn): TraceView | null` normalises a live answer (`turn.answer`) or a saved one (`turn.saved`). It returns null when neither has tools, grounding or trace. `TraceView` is:
    - `tools: {name, label, arguments, durationMs, isError, error?, dataUsed: Record<string, number>, result?: Record<string, unknown>}[]` (`result` only for live answers);
    - `checked: number | null; unverified: string[]; verified: boolean; regenerated: boolean`;
    - `model: string | null; fallback: boolean; modelCalls: number | null; inputTokens: number | null; outputTokens: number | null`;
    - `timeline: TimelineStep[]; runMs: number | null; context: string | null; followUps: number; card: CardId | null`;
    - `source: "live" | "cache" | "saved"; answeredAt: string | null; latencyMs: number | null`.

    `regenerated` is true when the timeline has a `regenerate` step.
  - `formatArguments(args: Record<string, unknown>): string` renders `"driver VER · lap 28"`: arrays joined with ", ", keys with underscores as spaces, at most 80 characters with "…".
  - `BehindThisAnswer({ view, expanded = false }: { view: TraceView; expanded?: boolean })` is an ordered list of six stages, each with a heading and a short body:
    1. **"Question and context":** what was sent: follow-ups ("Follow-up to 2 earlier answers") and card ("Asked from the Positions card"). A nested `<details>` "What the model was told" shows `context` in a scrollable monospace block, or "Not recorded for this answer" when there is no context.
    2. **"Tools chosen":** "Gemini picked N tools in one step", or "No tools: answered from the session context", with each tool's label and `formatArguments`.
    3. **"Tools run":** "Python analytics on the race database". Each tool shows its duration "{ms} ms", its data used ("4,512 telemetry samples", "51 laps"; key spaces; numbers via `toLocaleString("en-GB")`), and its error text if any. Live answers add a `<details>` "Data the model saw", with the result as pretty JSON capped at 4,000 characters plus "…".
    4. **"Answer written":** model, "fallback model" when used, "{n} model calls", "{in} tokens in · {out} out".
    5. **"Numbers checked":**
       - verified with checked > 0: "All {checked} numbers were found in the tool results";
       - verified with checked 0: "No numbers to check";
       - otherwise "Not found in the data: {list}" (tone approximate);
       - plus "Rewritten once to drop unchecked numbers" when regenerated.
    6. **"Cached and logged":**
       - live: "Logged. The same question is answered from the cache for 7 days";
       - cache: "Served from the answer cache in {latencyMs} ms; first answered {date}";
       - saved: "Saved example answer from {date}".

    Above the stages, when `timeline.length > 0`, a **timing bar** shows one horizontal bar of width `runMs`, segmented by timeline step: the left offset is `at_ms / runMs`, the width `max(ms / runMs, 0.5%)`. Model steps use `bg-accent-fill`, tools a second token (pick an existing one, or add `--trace-tools`), and grounding and context a muted token. A text legend lists each step as "Choosing tools 2.1 s", so the bar isn't colour-only. A11y: `role="img"` with an `aria-label` summing it up ("Answered in 5.8 s: model 2.1 s, tools 0.3 s, model 3.2 s, checks 0.0 s"). Without a timeline, it shows "Timing wasn't recorded for this answer" (Review Focus 4).
  - In `AnswerView`, the old "Evidence" fold is replaced by a fold "Behind this answer" (the same `Fold` styling) that holds `<BehindThisAnswer view={traceView(turn)} />`. The "Limitations" fold stays. On the full page (Task 9) the inspector shows it expanded, so `AnswerView` takes `onInspect?: () => void`. When `onInspect` is given, the fold becomes a button "Behind this answer" that calls it.
  - `LiveProgress({ turn }: { turn: Turn })` replaces the "Thinking…" line for the pending turn:
    - an ordered list of `stepLabel` for each step so far; earlier steps carry a check icon and the last one a pulsing dot (`motion-reduce:animate-none`);
    - "Sending your question…" before the first step;
    - an elapsed counter "{s} s" updated every second from `turn.startedAt` (`setInterval`, cleared on unmount);
    - one `aria-live="polite"` element that holds only the current step text, so screen readers hear each step once.

- [ ] **Step 1: Write the failing tests.**

```ts
// trace.test.ts
it("builds the view of a live answer", ...);   // tools with result, checked 2, source "live", regenerated false
it("marks a cached answer and a saved one", ...);  // source "cache" with latencyMs; source "saved" with answeredAt, no result
it("an answer without a trace still shows its tools and checks", ...);  // Review Focus 4: timeline [], runMs null
it("labels every step", () => {
  expect(stepLabel({ step: "tools", tools: ["get_lap_times", "get_race_result"] }))
    .toBe("Running Lap times and Race result");
  expect(stepLabel({ step: "model", call: 2, after_tools: true })).toBe("Writing the answer");
  expect(stepLabel({ step: "switch", to: "gemini-3.5-flash-lite", reason: "overloaded" }))
    .toBe("Switching to gemini-3.5-flash-lite (model busy)");
});
it("formats arguments compactly", () => expect(formatArguments({ driver: "VER", lap: 28 })).toBe("driver VER · lap 28"));

// BehindThisAnswer.test.tsx
it("walks through the six stages with timings, data used and the number check", ...);
it("shows what the model was told and the data it saw on request", ...);
it("summarises the timing bar for screen readers", ...);
// AssistantPanel.test.tsx
it("shows live steps and the elapsed time while waiting", ...);  // fake timers; replaces the THINKING assertions
```

- [ ] **Step 2: Run the tests to see them fail.** `FT tests/trace.test.ts tests/BehindThisAnswer.test.tsx tests/AssistantPanel.test.tsx`.
- [ ] **Step 3: Implement** the components above. Follow the panel's existing classes; for the timing bar, follow the `dataviz` skill's guidance on marks and labels.
- [ ] **Step 4: Run the tests to see them pass.** Run the same command, then lint, typecheck, test and build.

---

### Task 9: Full-page Assistant, shared conversation components, navigation

**Files:**
- Create:
  - `frontend/src/components/assistant/Conversation.tsx`;
  - `frontend/src/components/assistant/Composer.tsx`;
  - `frontend/src/pages/AssistantPage.tsx`.
- Modify:
  - `frontend/src/components/assistant/AssistantPanel.tsx` (uses them, and adds an "Open full page" link);
  - `frontend/src/App.tsx`;
  - `frontend/src/components/layout/Header.tsx` (nav);
  - `frontend/src/components/assistant/labels.ts` (`TOOL_CATALOGUE`).
- Test: `frontend/tests/AssistantPage.test.tsx` (new); `frontend/tests/AssistantPanel.test.tsx` and `frontend/tests/Shell.test.tsx` stay green.

**Interfaces:**
- **Consumes:** Tasks 7–8 (`useAssistant()` with `followUp`, `newTopic` and `fullPage`; `AnswerView`'s `onInspect`; `BehindThisAnswer`; `traceView`; `LiveProgress`).
- **Produces:**
  - `Conversation({ onInspect, selectedId }: { onInspect?: (turnId: string) => void; selectedId?: string })` holds:
    - the persona's example questions until the first turn, each picked with `ask(q, { standalone: true })` or `showSaved`;
    - the `role="log"` list of turns, each with `AnswerView`; the selected one is outlined (`ring-2 ring-accent`);
    - `LiveProgress` for the pending turn;
    - the scroll-to-newest behaviour.

    It reads `useAssistant()` and the examples query itself.
  - `Composer()` holds:
    - the textarea and Send button, with the existing keyboard rules (Enter sends, Shift+Enter adds a line, an IME composition does neither), the 500 cap and the counter above 400;
    - a follow-up line when `followUp.count > 0`: "Follow-up: sends your last {count} answer(s) as context", and a text button "New topic" that calls `newTopic()`;
    - the free-tier notice;
    - "Clear conversation".
  - `AssistantPanel` keeps its layout, modal and a11y code, and renders `Conversation` and `Composer`. Its header gains a link with the accessible name "Open the assistant full page" (an expand icon), pointing to `{ pathname: "/assistant", search: location.search }`.
  - `AssistantPage` spans the shell's two columns (`lg:col-span-2`):
    - **From xl:** a grid `xl:grid-cols-[minmax(0,1fr)_420px]`. The left is a Card "Race assistant" with the persona line ("Answering as: …" plus Switch), the context line, `Conversation` with `onInspect={setSelected}` and `selectedId`, and `Composer`. The right is a sticky Card "Behind this answer" showing `<BehindThisAnswer view={traceView(selectedTurn)} expanded />`. The selected turn is the newest done turn unless the user picked one; before any answer, the card shows "Ask a question or pick an example to see how the answer is built."
    - **Below xl:** no inspector column; `AnswerView` keeps its inline fold (no `onInspect`).
    - Below the conversation, a Card "What the assistant can use" lists `TOOL_CATALOGUE` (label and one line each) and notes that knowledge is "curated background, never evidence".
  - `TOOL_CATALOGUE: { name: string; label: string; what: string }[]` has all 15 tools, with `what` taken from each tool's declaration, shortened to one line.
  - In `App.tsx`, a `/assistant` route renders `AssistantPage`. The shell gets `assistant={fullPage ? undefined : <AssistantPanel />}`, read from `useAssistant().fullPage`, through a small inner component under the providers.
  - The `Header` gains `<nav aria-label="Pages">` with `NavLink`s "Overview" (`/`) and "Assistant" (`/assistant`), each keeping `location.search`. The active link has `aria-current="page"` and a filled pill style. The below-xl "Assistant" drawer button is hidden when `fullPage`.

- [ ] **Step 1: Write the failing tests.**

```ts
// AssistantPage.test.tsx
it("opens at /assistant without the docked panel", ...);  // no complementary "Assistant"; heading "Race assistant"
it("shows the newest answer's pipeline in the inspector", ...);  // ask -> inspector lists the "Tools run" stage
it("inspects an earlier answer when its Behind this answer button is pressed", ...);
it("keeps the conversation when moving between the panel and the full page", ...);  // ask on "/", follow nav link
it("keeps the race, persona, lap and drivers in the navigation links", ...);  // href contains ?session=…&drivers=3
it("lists the tools the assistant can use", ...);  // 15 items incl. "Circuit profile"
```

- [ ] **Step 2: Run the tests to see them fail.** `FT tests/AssistantPage.test.tsx`.
- [ ] **Step 3: Implement** the components above. Move logic from `AssistantPanel` instead of copying it (one `send` and one key handler, in `Composer`).
- [ ] **Step 4: Run the tests to see them pass.** `FT tests/AssistantPage.test.tsx tests/AssistantPanel.test.tsx tests/Shell.test.tsx`, then lint, typecheck, test and build.

---

### Task 10: "Ask about this" on every card

**Files:**
- Create: `frontend/src/components/assistant/cardAsks.ts`
- Modify:
  - `frontend/src/components/assistant/AskAboutThis.tsx`;
  - the cards in `frontend/src/components/overview/` (TakeawaysCard, ResultCard, RaceStoryCard, PositionChart, GapChart, HighlightsCard, TyreStrategyCard, TeammateBattlesCard, SectorHeatMap);
  - `frontend/src/components/race/RunningOrderCard.tsx`;
  - `frontend/src/pages/EngineerOverview.tsx` (the speed trace card).
- Test: `frontend/tests/FanOverview.test.tsx`, `frontend/tests/RunningOrderCard.test.tsx`, `frontend/tests/AssistantPanel.test.tsx` (the running-order ask)

**Interfaces:**
- **Consumes:** `ask(question, { card, atLap, withDrivers })` (Task 7) and `CardId`.
- **Produces:**
  - `CARD_ASKS: Record<CardId, { question: (p: { lap?: number; driver?: string }) => string; atLap: boolean; withDrivers: boolean }>`, with exactly these entries:

    | Card | Question | atLap | withDrivers |
    |---|---|---|---|
    | takeaways | "Explain the key takeaways of this race." | false | false |
    | result | "Explain the official result: who won, by how much, and who didn't finish?" | false | false |
    | race_story | "Walk me through the key moments of this race." | false | false |
    | running_order | `Explain the running order at lap ${lap}.` | true | false |
    | positions | "How did the positions change during the race?" | false | true |
    | gaps | "How did the gaps to the leader develop during the race?" | false | true |
    | highlights | "Tell me about this race's highlights: the fastest lap, the top speed and the biggest gain." | false | false |
    | tyre_strategy | "How did the tyre strategies shape the result?" | false | true |
    | teammates | "Which teammate battles were closest, and what decided them?" | false | false |
    | sectors | "Who was fastest in each sector, and where did the top drivers differ?" | false | true |
    | speed_trace | `Analyse ${driver}'s speed trace on lap ${lap}.` | true | true |
  - `AskAboutThis({ card, lap, driver }: { card: CardId; lap?: number; driver?: string })`:
    - while an answer is pending, it opens the panel (unchanged);
    - otherwise it calls `ask(CARD_ASKS[card].question({ lap, driver }), { card, atLap, withDrivers })`;
    - its accessible name is "Ask the assistant about {Card title}"; the visible text stays "Ask about this";
    - it renders nothing without an assistant.

    The title comes from a `CARD_TITLES: Record<CardId, string>` in `cardAsks.ts`, matching the backend's `CARDS` titles (Task 3).
  - Every listed card passes `actions={<AskAboutThis card="…" />}` to `Card`. RunningOrderCard passes `lap`. The speed trace passes `lap` and `driver`, and shows the button only when both are known. The button sits in the existing `actions` slot and wraps under the title on narrow cards.

- [ ] **Step 1: Write the failing tests.**

```ts
// FanOverview.test.tsx
it("puts an Ask about this button on every card", async () => {
  // for each title in ["Key takeaways","Result","Race story","Running order","Positions","Gap to the leader",
  //   "Highlights","Tyre strategy","Teammate battles","Sector times"]: within(region(title)).getByRole("button",
  //   { name: `Ask the assistant about ${title}` })
});
it("asks about the result without the lap or drivers, as a standalone question", async () => {
  // posted body: { question: CARD_ASKS.result.question({}), card: "result" }, no at_lap, no drivers, no history
});
it("asks about positions with the chosen drivers but not the lap", ...);
// AssistantPanel.test.tsx: the existing "asks about the running order from its card" now expects card "running_order"
```

- [ ] **Step 2: Run the tests to see them fail.** `FT tests/FanOverview.test.tsx tests/AssistantPanel.test.tsx`.
- [ ] **Step 3: Implement** the map, the button and the card wiring above.
- [ ] **Step 4: Run the tests to see them pass.** Run the same command, then lint, typecheck, test and build.

---

### Task 11: Browser check and docs

**Files:**
- Modify:
  - `scripts/browser_check.py` (new checks);
  - `docs/screenshots/` (new PNGs);
  - `README.md` and `frontend/README.md` (assistant section: streaming endpoint, trace, follow-ups, full page);
  - `docs/deployment.md` (migration 0009 note).

**Interfaces:**
- **Consumes:** everything above, on the local stack (`python scripts/dev.py up`, then `migrate` so 0009 applies). Before this task runs, the controller has regenerated the example answers locally (v4), so saved answers carry traces.

- [ ] **Step 1: Extend `scripts/browser_check.py`.** Follow its existing pattern: Vite and Playwright containers as in its docstring, no console errors allowed. It should:
  - load `/` and check that every Fan card has its Ask button;
  - open an example with a saved answer in the docked panel, expand "Behind this answer", and screenshot it as `docs/screenshots/phase8-ai-trace.png`;
  - go to `/assistant` through the nav, check the inspector and the tool list, and screenshot it as `phase8-ai-fullpage.png`, plus a 390 px-wide sheet screenshot `phase8-ai-mobile.png`.
- [ ] **Step 2: Run it,** with both themes for the full page. Expected: all checks green and no console errors.
- [ ] **Step 3: Update the docs** listed above: the endpoint, the event names and the answer's `trace` fields, plus the migration note "run `python scripts/dev.py migrate --cloud` after deploying". Keep each change short.
