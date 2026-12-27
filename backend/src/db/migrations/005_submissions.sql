CREATE TABLE submissions (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id      uuid NOT NULL REFERENCES teams(id) ON DELETE RESTRICT,
  milestone_id uuid NOT NULL REFERENCES milestones(id) ON DELETE RESTRICT,
  status       text NOT NULL DEFAULT 'checked'
               CHECK (status IN ('checked', 'ai_reviewed', 'graded', 'published')),
  live_url     text,
  notes        text CHECK (char_length(notes) <= 2000),
  submitted_by uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  submitted_at timestamptz NOT NULL,
  is_late      boolean NOT NULL DEFAULT false,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT submissions_team_milestone_uq UNIQUE (team_id, milestone_id)
);

CREATE INDEX submissions_milestone_id_idx ON submissions (milestone_id);

CREATE TRIGGER submissions_set_updated_at
BEFORE UPDATE ON submissions
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE submission_files (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id     uuid NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
  requirement_id    uuid NOT NULL REFERENCES milestone_document_requirements(id) ON DELETE RESTRICT,
  original_filename text NOT NULL,
  storage_path      text NOT NULL,
  size_bytes        integer NOT NULL CHECK (size_bytes BETWEEN 1 AND 10485760),
  mime_type         text NOT NULL,
  sha256            text NOT NULL,
  created_at        timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT submission_files_submission_requirement_uq UNIQUE (submission_id, requirement_id)
);

CREATE TABLE validation_results (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id uuid NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
  check_type    text NOT NULL CHECK (check_type IN (
    'required_fields', 'team_name_format', 'file_names', 'file_types',
    'file_sizes', 'repository_accessible', 'live_url'
  )),
  status        text NOT NULL CHECK (status IN ('passed', 'failed', 'skipped', 'error')),
  message       text NOT NULL,
  details       jsonb NOT NULL DEFAULT '{}'::jsonb,
  checked_at    timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT validation_results_submission_check_uq UNIQUE (submission_id, check_type)
);