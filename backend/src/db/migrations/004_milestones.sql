CREATE TABLE milestones (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_offering_id uuid NOT NULL REFERENCES course_offerings(id) ON DELETE RESTRICT,
  week_number        integer NOT NULL CHECK (week_number BETWEEN 1 AND 14),
  title              text NOT NULL CHECK (char_length(title) BETWEEN 3 AND 150),
  description        text NOT NULL DEFAULT '' CHECK (char_length(description) <= 5000),
  guidelines         text NOT NULL DEFAULT '' CHECK (char_length(guidelines) <= 10000),
  deadline           timestamptz NOT NULL,
  max_marks          numeric(6,2) NOT NULL CHECK (max_marks > 0),
  require_live_url   boolean NOT NULL DEFAULT false,
  status             text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  published_at       timestamptz,
  created_by         uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT milestones_offering_week_uq UNIQUE (course_offering_id, week_number)
);

CREATE TRIGGER milestones_set_updated_at
BEFORE UPDATE ON milestones
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE milestone_document_requirements (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  milestone_id     uuid NOT NULL REFERENCES milestones(id) ON DELETE CASCADE,
  key              text NOT NULL CHECK (key ~ '^[a-z][a-z0-9_]{1,29}$'),
  label            text NOT NULL CHECK (char_length(label) BETWEEN 2 AND 80),
  filename_pattern text NOT NULL CHECK (
    char_length(filename_pattern) BETWEEN 3 AND 120
    AND filename_pattern ~ '^[A-Za-z0-9_{}.-]+$'
    AND filename_pattern ~ '\.(pdf|docx)$'
  ),
  is_required      boolean NOT NULL DEFAULT true,
  sort_order       integer NOT NULL DEFAULT 0,
  created_at       timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT doc_requirements_milestone_key_uq UNIQUE (milestone_id, key)
);

CREATE TABLE rubric_criteria (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  milestone_id uuid NOT NULL REFERENCES milestones(id) ON DELETE CASCADE,
  title        text NOT NULL CHECK (char_length(title) BETWEEN 2 AND 100),
  description  text NOT NULL DEFAULT '' CHECK (char_length(description) <= 1000),
  max_points   numeric(6,2) NOT NULL CHECK (max_points > 0),
  sort_order   integer NOT NULL DEFAULT 0,
  created_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX rubric_criteria_milestone_sort_idx ON rubric_criteria (milestone_id, sort_order);