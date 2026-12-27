CREATE TABLE users (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name       text NOT NULL CHECK (char_length(full_name) BETWEEN 2 AND 100),
  student_id      text CHECK (student_id ~ '^[0-9]{11}$'),
  email           text NOT NULL CHECK (char_length(email) <= 254),
  password_hash   text NOT NULL,
  role            text NOT NULL CHECK (role IN ('instructor', 'student')),
  github_username text CHECK (
    char_length(github_username) BETWEEN 1 AND 39
    AND github_username ~ '^[A-Za-z0-9][A-Za-z0-9-]*$'
  ),
  last_login_at   timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT users_role_fields_check CHECK (
    (role = 'student' AND student_id IS NOT NULL AND github_username IS NOT NULL)
    OR (role = 'instructor' AND student_id IS NULL AND github_username IS NULL)
  )
);

CREATE UNIQUE INDEX users_email_lower_uq ON users (lower(email));
CREATE UNIQUE INDEX users_student_id_uq ON users (student_id) WHERE student_id IS NOT NULL;
CREATE UNIQUE INDEX users_github_username_lower_uq ON users (lower(github_username)) WHERE github_username IS NOT NULL;

CREATE TRIGGER users_set_updated_at
BEFORE UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE course_offerings (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_code           text NOT NULL,
  title                 text NOT NULL,
  semester_label        text NOT NULL,
  start_date            date NOT NULL,
  end_date              date NOT NULL,
  allowed_sections      text[] NOT NULL DEFAULT '{7A,7B,7C}',
  team_name_pattern     text NOT NULL DEFAULT '^CSE4104-[0-9][A-Z]-T[0-9]{2}$',
  registration_code     text,
  min_team_size         integer NOT NULL DEFAULT 2,
  max_team_size         integer NOT NULL DEFAULT 6,
  exclude_merge_commits boolean NOT NULL DEFAULT true,
  exclude_bot_commits   boolean NOT NULL DEFAULT true,
  is_active             boolean NOT NULL DEFAULT true,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT course_dates_check CHECK (end_date > start_date),
  CONSTRAINT course_sections_check CHECK (cardinality(allowed_sections) >= 1),
  CONSTRAINT course_min_size_check CHECK (min_team_size >= 1),
  CONSTRAINT course_max_size_check CHECK (max_team_size BETWEEN 1 AND 10),
  CONSTRAINT course_size_order_check CHECK (min_team_size <= max_team_size)
);

CREATE UNIQUE INDEX course_offerings_one_active_uq ON course_offerings (is_active) WHERE is_active = true;

CREATE TRIGGER course_offerings_set_updated_at
BEFORE UPDATE ON course_offerings
FOR EACH ROW EXECUTE FUNCTION set_updated_at();