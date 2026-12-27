-- Pass 209: first hosted Cloud Pool preview state and append-only audit ledger.
-- This database is isolated to the Cloudflare Pages preview deployment.
CREATE TABLE IF NOT EXISTS pool_schema_migrations (
  version INTEGER PRIMARY KEY NOT NULL CHECK (version > 0),
  name TEXT NOT NULL UNIQUE,
  applied_at INTEGER NOT NULL CHECK (applied_at > 0)
);
CREATE TRIGGER IF NOT EXISTS pool_schema_migrations_no_update
BEFORE UPDATE ON pool_schema_migrations
BEGIN SELECT RAISE(ABORT, 'MIGRATION_HISTORY_IMMUTABLE'); END;
CREATE TRIGGER IF NOT EXISTS pool_schema_migrations_no_delete
BEFORE DELETE ON pool_schema_migrations
BEGIN SELECT RAISE(ABORT, 'MIGRATION_HISTORY_APPEND_ONLY'); END;
CREATE TABLE IF NOT EXISTS pool_runtime_state (
  id TEXT PRIMARY KEY NOT NULL CHECK (id = 'primary'),
  stage TEXT NOT NULL CHECK (stage IN ('preview','staging','production')),
  pool_status TEXT NOT NULL CHECK (pool_status IN ('not_running','starting','running','degraded','stopped')),
  active_runners INTEGER NOT NULL DEFAULT 0 CHECK (active_runners >= 0),
  dispatch_enabled INTEGER NOT NULL DEFAULT 0 CHECK (dispatch_enabled = 0),
  updated_at INTEGER NOT NULL CHECK (updated_at > 0),
  source_sha TEXT CHECK (source_sha IS NULL OR (length(source_sha) = 40 AND source_sha NOT GLOB '*[^0-9a-f]*'))
);
CREATE TABLE IF NOT EXISTS pool_audit_events (
  event_id TEXT PRIMARY KEY NOT NULL CHECK (length(event_id) = 36),
  event_type TEXT NOT NULL CHECK (length(trim(event_type)) BETWEEN 1 AND 96),
  actor_subject TEXT CHECK (actor_subject IS NULL OR length(trim(actor_subject)) BETWEEN 1 AND 256),
  target_id TEXT CHECK (target_id IS NULL OR length(target_id) <= 128),
  outcome TEXT NOT NULL CHECK (outcome IN ('accepted','denied','observed','failed')),
  occurred_at INTEGER NOT NULL CHECK (occurred_at > 0),
  details_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(details_json) AND length(details_json) <= 4096)
);
CREATE INDEX IF NOT EXISTS pool_audit_events_recent ON pool_audit_events(occurred_at DESC);
CREATE TRIGGER IF NOT EXISTS pool_audit_events_no_update
BEFORE UPDATE ON pool_audit_events
BEGIN SELECT RAISE(ABORT, 'AUDIT_LOG_IMMUTABLE'); END;
CREATE TRIGGER IF NOT EXISTS pool_audit_events_no_delete
BEFORE DELETE ON pool_audit_events
BEGIN SELECT RAISE(ABORT, 'AUDIT_LOG_APPEND_ONLY'); END;
INSERT OR IGNORE INTO pool_schema_migrations(version,name,applied_at)
VALUES(1,'001_cloud_pool_preview_runtime_state',unixepoch());
INSERT OR IGNORE INTO pool_runtime_state(id,stage,pool_status,active_runners,dispatch_enabled,updated_at,source_sha)
VALUES('primary','preview','not_running',0,0,unixepoch(),'648d233bf542492c04f57d52773f2ee1b914b1c5');
INSERT OR IGNORE INTO pool_audit_events(event_id,event_type,actor_subject,target_id,outcome,occurred_at,details_json)
VALUES('d8d929ca-4b8a-4fcb-96ce-2a6a73508025','cloud_pool.preview.initialized',NULL,'primary','observed',unixepoch(),'{"stage":"preview","dispatch_enabled":false}');
