"""POST /api/ai/query (spec §11, §12): one question about one session, answered from the tools' evidence;
POST /api/ai/query/stream is the same with live steps.
GET /api/ai/examples: the example questions for a persona, each with its saved answer when there is one."""

from __future__ import annotations

from fastapi import APIRouter, Request
from fastapi.responses import StreamingResponse

from app.ai.examples import saved_examples
from app.ai.service import answer_question
from app.ai.streaming import start_stream
from app.repositories.reads import session_exists
from app.schemas.ai import AiAnswer, AiExamples, AiQuery, Persona
from app.utils.client_ip import client_ip
from app.utils.errors import not_found

router = APIRouter(prefix="/api/ai", tags=["ai"])


def _answer(request: Request, body: AiQuery, on_event=None) -> dict:
    state = request.app.state
    return answer_question(state.pool, state.ai_settings, state.ai_client, state.ai_ip_limiter, state.ai_ip_hash,
                           session_key=body.session_key, question=body.question, drivers=body.drivers, laps=body.laps,
                           ip=client_ip(request), overload=state.ai_overload,
                           persona=body.persona, page=body.page, at_lap=body.at_lap,
                           history=[(t.question, t.answer, t.cutoff_lap) for t in body.history], card=body.card,
                           cutoff_lap=body.cutoff_lap, on_event=on_event)


@router.post("/query", response_model=AiAnswer)
def query(request: Request, body: AiQuery):
    return _answer(request, body)


@router.post("/query/stream")
def query_stream(request: Request, body: AiQuery):
    """The same question, relayed as server-sent events: `step` for each pipeline step, then `answer` (or `error`)."""
    frames = start_stream(lambda on_event: _answer(request, body, on_event),
                          to_json=lambda r: AiAnswer.model_validate(r).model_dump(mode="json"))
    return StreamingResponse(frames, media_type="text/event-stream",
                             headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


@router.get("/examples", response_model=AiExamples)
def examples(request: Request, session_key: int, persona: Persona):
    with request.app.state.pool.connection() as conn:
        if not session_exists(conn, session_key):
            raise not_found(f"Session {session_key} is not in the database.")
        items = saved_examples(conn, session_key, persona)
    return {"session_key": session_key, "persona": persona, "items": items}
