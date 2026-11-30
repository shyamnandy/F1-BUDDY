-- AI assistant quota (spec §11.8): when a model answers with a daily-quota 429, it is marked exhausted for that
-- Pacific day, and questions go to the fallback model until Google's midnight-Pacific reset.
ALTER TABLE ai_usage ADD COLUMN exhausted_at timestamptz;
