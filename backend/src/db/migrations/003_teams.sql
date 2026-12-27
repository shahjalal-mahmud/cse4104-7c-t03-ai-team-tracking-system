CREATE TABLE teams (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_offering_id uuid NOT NULL REFERENCES course_offerings(id) ON DELETE RESTRICT,
  name               text NOT NULL,
  section            text NOT NULL,
  team_number        integer NOT NULL CHECK (team_number BETWEEN 1 AND 99),
  project_title      text NOT NULL CHECK (char_length(project_title) BETWEEN 3 AND 150),
  repository_url     text NOT NULL,
  repo_owner         text NOT NULL,
  repo_name          text NOT NULL,
  created_by         uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT teams_offering_name_uq UNIQUE (course_offering_id, name),
  CONSTRAINT teams_offering_section_number_uq UNIQUE (course_offering_id, section, team_number)
);

CREATE UNIQUE INDEX teams_offering_repo_uq
  ON teams (course_offering_id, lower(repo_owner), lower(repo_name));

CREATE TRIGGER teams_set_updated_at
BEFORE UPDATE ON teams
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE team_members (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id            uuid NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  user_id            uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  course_offering_id uuid NOT NULL REFERENCES course_offerings(id) ON DELETE RESTRICT,
  project_role       text NOT NULL CHECK (char_length(project_role) BETWEEN 2 AND 60),
  is_leader          boolean NOT NULL DEFAULT false,
  created_at         timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT team_members_team_user_uq UNIQUE (team_id, user_id),
  CONSTRAINT team_members_offering_user_uq UNIQUE (course_offering_id, user_id)
);

CREATE UNIQUE INDEX team_members_one_leader_uq ON team_members (team_id) WHERE is_leader = true;
CREATE INDEX team_members_user_id_idx ON team_members (user_id);