-- Pass 320: durable checkpoint metadata is append-only and fenced to the
-- exact running attempt/lease generation. Artifact bytes remain outside D1.
CREATE TABLE pool_attempt_checkpoints (
  checkpoint_id TEXT PRIMARY KEY NOT NULL
    CHECK (length(checkpoint_id) BETWEEN 1 AND 160)
    CHECK (checkpoint_id NOT GLOB '*[^A-Za-z0-9._:-]*'),
  task_key TEXT NOT NULL REFERENCES pool_tasks(task_key),
  attempt_id TEXT NOT NULL REFERENCES pool_attempts(attempt_id),
  lease_generation INTEGER NOT NULL CHECK (lease_generation BETWEEN 1 AND 9007199254740991),
  sequence INTEGER NOT NULL CHECK (sequence BETWEEN 1 AND 9007199254740991),
  input_digest TEXT NOT NULL CHECK (length(input_digest) = 64 AND input_digest NOT GLOB '*[^a-f0-9]*'),
  artifact_ref TEXT NOT NULL
    CHECK (length(artifact_ref) BETWEEN 1 AND 512)
    CHECK (artifact_ref NOT GLOB '*[^A-Za-z0-9._:/-]*')
    CHECK (artifact_ref NOT LIKE '%..%'),
  artifact_digest TEXT NOT NULL
    CHECK (length(artifact_digest) = 64 AND artifact_digest NOT GLOB '*[^a-f0-9]*'),
  created_at INTEGER NOT NULL CHECK (created_at > 0),
  UNIQUE (attempt_id, lease_generation, sequence)
);

CREATE INDEX pool_attempt_checkpoints_by_task
  ON pool_attempt_checkpoints(task_key, attempt_id, lease_generation, sequence);

CREATE TRIGGER pool_attempt_checkpoints_validate_insert
BEFORE INSERT ON pool_attempt_checkpoints
BEGIN
  SELECT CASE WHEN NOT EXISTS (
    SELECT 1
      FROM pool_tasks t
      JOIN pool_attempts a
        ON a.attempt_id = NEW.attempt_id
       AND a.task_key = NEW.task_key
     WHERE t.task_key = NEW.task_key
       AND t.current_attempt_id = NEW.attempt_id
       AND t.lease_attempt_id = NEW.attempt_id
       AND t.state = 'leased'
       AND t.lease_owner IS NOT NULL
       AND t.lease_generation = NEW.lease_generation
       AND t.lease_expires_at > NEW.created_at
       AND t.lease_expires_at > unixepoch()
       AND a.status = 'running'
       AND a.lease_generation = NEW.lease_generation
       AND a.input_digest = NEW.input_digest
       AND a.started_at <= NEW.created_at
  ) THEN RAISE(ABORT, 'CHECKPOINT_NOT_BOUND_TO_CURRENT_RUNNING_LEASE') END;

  -- Permit an exact duplicate delivery to reach UNIQUE conflict handling
  -- (callers must use INSERT OR IGNORE and verify the stored row by readback).
  -- Any new sequence must be exactly the next sequence for this attempt/generation.
  SELECT CASE WHEN NOT (
    NEW.sequence = COALESCE((
      SELECT MAX(c.sequence)
        FROM pool_attempt_checkpoints c
       WHERE c.attempt_id = NEW.attempt_id
         AND c.lease_generation = NEW.lease_generation
    ), 0) + 1
    OR EXISTS (
      SELECT 1
        FROM pool_attempt_checkpoints c
       WHERE c.checkpoint_id = NEW.checkpoint_id
         AND c.task_key = NEW.task_key
         AND c.attempt_id = NEW.attempt_id
         AND c.lease_generation = NEW.lease_generation
         AND c.sequence = NEW.sequence
         AND c.input_digest = NEW.input_digest
         AND c.artifact_ref = NEW.artifact_ref
         AND c.artifact_digest = NEW.artifact_digest
         AND c.created_at = NEW.created_at
    )
  ) THEN RAISE(ABORT, 'CHECKPOINT_SEQUENCE_NOT_MONOTONIC') END;
END;

CREATE TRIGGER pool_attempt_checkpoints_no_update
BEFORE UPDATE ON pool_attempt_checkpoints
BEGIN
  SELECT RAISE(ABORT, 'ATTEMPT_CHECKPOINTS_APPEND_ONLY');
END;

CREATE TRIGGER pool_attempt_checkpoints_no_delete
BEFORE DELETE ON pool_attempt_checkpoints
BEGIN
  SELECT RAISE(ABORT, 'ATTEMPT_CHECKPOINTS_APPEND_ONLY');
END;
