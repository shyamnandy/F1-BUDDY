"""POST /api/ai/query (spec §11, §12): one question about one session, answered from the tools' evidence."""

from __future__ import annotations

from fastapi import APIRouter, Request

from app.ai.service import answer_question
from app.schemas.ai import AiAnswer, AiQuery

router = APIRouter(prefix="/api/ai", tags=["ai"])


@router.post("/query", response_model=AiAnswer)
def query(request: Request, body: AiQuery):
    state = request.app.state
    return answer_question(state.pool, state.ai_settings, state.ai_client, state.ai_ip_limiter, state.ai_ip_hash,
                           session_key=body.session_key, question=body.question, drivers=body.drivers, laps=body.laps,
                           ip=request.client.host if request.client else "unknown", overload=state.ai_overload)
