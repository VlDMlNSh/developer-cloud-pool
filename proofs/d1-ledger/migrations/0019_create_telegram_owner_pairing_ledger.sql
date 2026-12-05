-- Pass 206: durable, one-time Telegram identity pairing proof.
-- This is an isolated local D1 proof table; it is not mounted in the product Worker.
CREATE TABLE pool_telegram_owner_pairings (
  pairing_id TEXT PRIMARY KEY NOT NULL
    CHECK (length(pairing_id) = 36),
  owner_subject TEXT NOT NULL
    CHECK (length(trim(owner_subject)) BETWEEN 1 AND 256),
  challenge_token_sha256 TEXT NOT NULL UNIQUE
    CHECK (length(challenge_token_sha256) = 64 AND challenge_token_sha256 NOT GLOB '*[^0-9a-f]*'),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'linked', 'revoked', 'expired')),
  created_at INTEGER NOT NULL CHECK (created_at > 0),
  expires_at INTEGER NOT NULL
    CHECK (expires_at > created_at AND expires_at <= created_at + 300),
  telegram_subject TEXT
    CHECK (telegram_subject IS NULL OR (
      length(telegram_subject) BETWEEN 1 AND 20
      AND telegram_subject NOT GLOB '*[^0-9]*'
      AND substr(telegram_subject, 1, 1) <> '0'
    )),
  telegram_auth_date INTEGER,
  init_data_sha256 TEXT
    CHECK (init_data_sha256 IS NULL OR (
      length(init_data_sha256) = 64 AND init_data_sha256 NOT GLOB '*[^0-9a-f]*'
    )),
  linked_at INTEGER,
  closed_at INTEGER,
  dispatch_enabled INTEGER NOT NULL DEFAULT 0 CHECK (dispatch_enabled = 0),
  CHECK (
    (status = 'pending'
      AND telegram_subject IS NULL AND telegram_auth_date IS NULL
      AND init_data_sha256 IS NULL AND linked_at IS NULL AND closed_at IS NULL)
    OR
    (status = 'linked'
      AND telegram_subject IS NOT NULL AND telegram_auth_date IS NOT NULL
      AND init_data_sha256 IS NOT NULL AND linked_at IS NOT NULL AND closed_at IS NULL
      AND telegram_auth_date > 0
      AND telegram_auth_date <= linked_at + 30
      AND linked_at - telegram_auth_date <= 600
      AND linked_at >= created_at AND linked_at < expires_at)
    OR
    (status = 'revoked' AND closed_at IS NOT NULL AND closed_at >= created_at
      AND (
        (telegram_subject IS NULL AND telegram_auth_date IS NULL
          AND init_data_sha256 IS NULL AND linked_at IS NULL)
        OR
        (telegram_subject IS NOT NULL AND telegram_auth_date IS NOT NULL
          AND init_data_sha256 IS NOT NULL AND linked_at IS NOT NULL
          AND telegram_auth_date > 0
          AND telegram_auth_date <= linked_at + 30
          AND linked_at - telegram_auth_date <= 600
          AND linked_at >= created_at AND linked_at < expires_at
          AND closed_at >= linked_at)
      ))
    OR
    (status = 'expired' AND closed_at IS NOT NULL AND closed_at >= expires_at
      AND telegram_subject IS NULL AND telegram_auth_date IS NULL
      AND init_data_sha256 IS NULL AND linked_at IS NULL)
  )
);

-- At most one active Telegram identity per authenticated owner and vice versa.
CREATE UNIQUE INDEX pool_telegram_pairing_one_active_owner
  ON pool_telegram_owner_pairings(owner_subject) WHERE status = 'linked';
CREATE UNIQUE INDEX pool_telegram_pairing_one_active_telegram
  ON pool_telegram_owner_pairings(telegram_subject) WHERE status = 'linked';

-- One pending challenge per owner; expired challenges are closed before replacement.
CREATE UNIQUE INDEX pool_telegram_pairing_one_pending_owner
  ON pool_telegram_owner_pairings(owner_subject) WHERE status = 'pending';

-- A signed initData proof cannot be consumed by a second pairing, including after revocation.
CREATE UNIQUE INDEX pool_telegram_pairing_initdata_once
  ON pool_telegram_owner_pairings(init_data_sha256) WHERE init_data_sha256 IS NOT NULL;

CREATE TRIGGER pool_telegram_pairing_insert_pending_only
BEFORE INSERT ON pool_telegram_owner_pairings
WHEN NEW.status <> 'pending'
  OR NEW.telegram_subject IS NOT NULL
  OR NEW.telegram_auth_date IS NOT NULL
  OR NEW.init_data_sha256 IS NOT NULL
  OR NEW.linked_at IS NOT NULL
  OR NEW.closed_at IS NOT NULL
  OR NEW.dispatch_enabled <> 0
BEGIN
  SELECT RAISE(ABORT, 'TELEGRAM_PAIRING_MUST_START_PENDING');
END;

CREATE TRIGGER pool_telegram_pairing_identity_immutable
BEFORE UPDATE ON pool_telegram_owner_pairings
WHEN NEW.pairing_id IS NOT OLD.pairing_id
  OR NEW.owner_subject IS NOT OLD.owner_subject
  OR NEW.challenge_token_sha256 IS NOT OLD.challenge_token_sha256
  OR NEW.created_at IS NOT OLD.created_at
  OR NEW.expires_at IS NOT OLD.expires_at
  OR NEW.dispatch_enabled <> 0
BEGIN
  SELECT RAISE(ABORT, 'TELEGRAM_PAIRING_IDENTITY_IMMUTABLE');
END;

CREATE TRIGGER pool_telegram_pairing_state_transition_guard
BEFORE UPDATE ON pool_telegram_owner_pairings
WHEN NOT (
  (OLD.status = 'pending' AND NEW.status = 'linked'
    AND NEW.telegram_subject IS NOT NULL
    AND NEW.telegram_auth_date IS NOT NULL
    AND NEW.init_data_sha256 IS NOT NULL
    AND NEW.linked_at IS NOT NULL AND NEW.closed_at IS NULL)
  OR
  (OLD.status = 'pending' AND NEW.status = 'revoked'
    AND NEW.closed_at IS NOT NULL
    AND NEW.telegram_subject IS OLD.telegram_subject
    AND NEW.telegram_auth_date IS OLD.telegram_auth_date
    AND NEW.init_data_sha256 IS OLD.init_data_sha256
    AND NEW.linked_at IS OLD.linked_at)
  OR
  (OLD.status = 'pending' AND NEW.status = 'expired'
    AND NEW.closed_at IS NOT NULL AND NEW.closed_at >= OLD.expires_at
    AND NEW.telegram_subject IS NULL AND NEW.telegram_auth_date IS NULL
    AND NEW.init_data_sha256 IS NULL AND NEW.linked_at IS NULL)
  OR
  (OLD.status = 'linked' AND NEW.status = 'revoked'
    AND NEW.closed_at IS NOT NULL AND NEW.closed_at >= OLD.linked_at
    AND NEW.telegram_subject IS OLD.telegram_subject
    AND NEW.telegram_auth_date IS OLD.telegram_auth_date
    AND NEW.init_data_sha256 IS OLD.init_data_sha256
    AND NEW.linked_at IS OLD.linked_at)
)
BEGIN
  SELECT RAISE(ABORT, 'TELEGRAM_PAIRING_STATE_TRANSITION_INVALID');
END;

CREATE TRIGGER pool_telegram_pairing_no_delete
BEFORE DELETE ON pool_telegram_owner_pairings
BEGIN
  SELECT RAISE(ABORT, 'TELEGRAM_PAIRING_LEDGER_APPEND_ONLY');
END;
