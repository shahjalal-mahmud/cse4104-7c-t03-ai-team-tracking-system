CREATE TABLE grades (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id uuid NOT NULL UNIQUE REFERENCES submissions(id) ON DELETE CASCADE,
  status        text NOT NULL DEFAULT 'draft'
                CHECK (status IN ('draft', 'approved', 'published')),
  total_score   numeric(6,2),
  feedback      text NOT NULL DEFAULT '' CHECK (char_length(feedback) <= 5000),
  approved_by   uuid REFERENCES users(id) ON DELETE RESTRICT,
  approved_at   timestamptz,
  published_by  uuid REFERENCES users(id) ON DELETE RESTRICT,
  published_at  timestamptz,
  created_by    uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  updated_by    uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER grades_set_updated_at
BEFORE UPDATE ON grades
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE grade_scores (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  grade_id     uuid NOT NULL REFERENCES grades(id) ON DELETE CASCADE,
  criterion_id uuid NOT NULL REFERENCES rubric_criteria(id) ON DELETE RESTRICT,
  score        numeric(6,2) CHECK (score >= 0),
  comment      text NOT NULL DEFAULT '' CHECK (char_length(comment) <= 1000),
  created_at   timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT grade_scores_grade_criterion_uq UNIQUE (grade_id, criterion_id)
);