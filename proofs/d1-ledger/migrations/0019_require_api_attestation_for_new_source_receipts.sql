-- Pass 317: preserve historical receipts but require API-attested v1 for every new receipt.
-- Existing rows with empty sentinels remain readable; INSERTs cannot use that legacy shape.
DROP TRIGGER pool_source_comment_receipt_attestation_guard;

CREATE TRIGGER pool_source_comment_receipt_attestation_guard
BEFORE INSERT ON pool_source_comment_receipts
WHEN NOT (
  NEW.attestation_schema = 'cloud-pool.owner-next.api-attestation'
  AND NEW.attestation_version = 1
  AND length(NEW.issue_node_id) BETWEEN 1 AND 256
  AND length(NEW.comment_node_id) BETWEEN 1 AND 256
  AND NEW.observed_default_head_sha = NEW.target_sha
  AND NEW.run_head_sha = NEW.target_sha
  AND NEW.workflow_file_ref_sha = NEW.workflow_commit_sha
  AND NEW.workflow_commit_sha = NEW.workflow_sha
  AND length(NEW.workflow_id) BETWEEN 1 AND 32
  AND NEW.workflow_id NOT GLOB '*[^0-9]*'
  AND NEW.workflow_state = 'active'
  AND length(NEW.workflow_file_blob_sha) = 40
  AND NEW.workflow_file_blob_sha NOT GLOB '*[^0-9a-f]*'
)
BEGIN SELECT RAISE(ABORT, 'SOURCE_COMMENT_ATTESTATION_REQUIRED'); END;
