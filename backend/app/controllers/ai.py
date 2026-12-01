"""POST /api/ai/query (spec §11, §12): one question about one session, answered from the tools' evidence.
GET /api/ai/examples: the example questions for a persona, each with its saved answer when there is one."""

from __future__ import annotations

from fastapi import APIRouter, Request

from app.ai.examples import saved_examples
from app.ai.service import answer_question
from app.repositories.reads import session_exists
from app.schemas.ai import AiAnswer, AiExamples, AiQuery, Persona
from app.utils.client_ip import client_ip
from app.utils.errors import not_found

router = APIRouter(prefix="/api/ai", tags=["ai"])


@router.post("/query", response_model=AiAnswer)
def query(request: Request, body: AiQuery):
    state = request.app.state
    return answer_question(state.pool, state.ai_settings, state.ai_client, state.ai_ip_limiter, state.ai_ip_hash,
                           session_key=body.session_key, question=body.question, drivers=body.drivers, laps=body.laps,
                           ip=client_ip(request), overload=state.ai_overload,
                           persona=body.persona, page=body.page, at_lap=body.at_lap)


@router.get("/examples", response_model=AiExamples)
def examples(request: Request, session_key: int, persona: Persona):
    with request.app.state.pool.connection() as conn:
        if not session_exists(conn, session_key):
            raise not_found(f"Session {session_key} is not in the database.")
        items = saved_examples(conn, session_key, persona)
    return {"session_key": session_key, "persona": persona, "items": items}
