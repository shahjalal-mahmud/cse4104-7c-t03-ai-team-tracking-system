CREATE TABLE ai_reports (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id    uuid NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
  requested_by     uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  status           text NOT NULL DEFAULT 'pending'
                   CHECK (status IN ('pending', 'completed', 'failed')),
  model            text NOT NULL,
  prompt_version   text NOT NULL,
  input_hash       text,
  period_start     timestamptz NOT NULL,
  period_end       timestamptz NOT NULL,
  label_map        jsonb NOT NULL DEFAULT '{}'::jsonb,
  metrics_snapshot jsonb,
  result           jsonb,
  tokens_input     integer,
  tokens_output    integer,
  error_code       text,
  error_message    text,
  dismissed_at     timestamptz,
  dismissed_by     uuid REFERENCES users(id) ON DELETE RESTRICT,
  created_at       timestamptz NOT NULL DEFAULT now(),
  completed_at     timestamptz
);

CREATE INDEX ai_reports_submission_created_idx ON ai_reports (submission_id, created_at DESC);
CREATE INDEX ai_reports_requested_by_created_idx ON ai_reports (requested_by, created_at);
CREATE UNIQUE INDEX ai_reports_one_pending_uq ON ai_reports (submission_id) WHERE status = 'pending';

CREATE TABLE ai_flags (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ai_report_id         uuid NOT NULL REFERENCES ai_reports(id) ON DELETE CASCADE,
  flag_type            text NOT NULL CHECK (flag_type IN (
    'low_information_commit_messages', 'off_topic_commits', 'repetitive_trivial_commits'
  )),
  severity             text NOT NULL CHECK (severity IN ('low', 'medium', 'high')),
  member_user_id       uuid REFERENCES users(id) ON DELETE SET NULL,
  title                text NOT NULL,
  description          text NOT NULL,
  evidence_commit_shas text[] NOT NULL CHECK (cardinality(evidence_commit_shas) >= 1),
  created_at           timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ai_flags_report_idx ON ai_flags (ai_report_id);