-- The answer's pipeline timeline and context (Phase 8 AI slice), shown in "Behind this answer": the steps the
-- assistant took with their timings, the session context it was given, follow-up count and card. Null for answers
-- logged before this column existed.
ALTER TABLE ai_query_log ADD COLUMN trace jsonb;
