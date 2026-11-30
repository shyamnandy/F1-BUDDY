-- AI answer cache (spec §11.8): which prompt and tool-result version produced each answer. The cache serves
-- only answers of the current version, so a fix to a prompt or a tool never leaves stale answers in use for
-- the 7 days a cached answer lives.
ALTER TABLE ai_query_log ADD COLUMN answer_version text;
