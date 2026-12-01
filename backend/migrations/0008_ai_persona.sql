-- AI assistant personas (Phase 8 design §5.1, §7): each answer is written for a fan or for a race engineer, so the
-- answer cache keeps them apart. Earlier answers came from the single race-engineer prompt.
ALTER TABLE ai_query_log ADD COLUMN persona text NOT NULL DEFAULT 'engineer' CHECK (persona IN ('fan', 'engineer'));
