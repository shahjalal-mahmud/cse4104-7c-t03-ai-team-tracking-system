CREATE TABLE github_sync_runs (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id        uuid NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  triggered_by   uuid REFERENCES users(id) ON DELETE RESTRICT,
  trigger        text NOT NULL CHECK (trigger IN ('submission', 'manual')),
  status         text NOT NULL DEFAULT 'queued'
                 CHECK (status IN ('queued', 'running', 'completed', 'failed')),
  repo_full_name text NOT NULL,
  started_at     timestamptz,
  finished_at    timestamptz,
  commits_found  integer NOT NULL DEFAULT 0,
  commits_new    integer NOT NULL DEFAULT 0,
  truncated      boolean NOT NULL DEFAULT false,
  error_code     text,
  error_message  text,
  created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX github_sync_runs_team_created_idx ON github_sync_runs (team_id, created_at DESC);
CREATE UNIQUE INDEX github_sync_runs_one_active_uq
  ON github_sync_runs (team_id) WHERE status IN ('queued', 'running');

CREATE TABLE commits (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id        uuid NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  repo_full_name text NOT NULL,
  sha            text NOT NULL CHECK (sha ~ '^[0-9a-f]{40}$'),
  author_login   text,
  author_name    text NOT NULL DEFAULT '',
  author_email   text NOT NULL DEFAULT '',
  authored_at    timestamptz NOT NULL,
  committed_at   timestamptz NOT NULL,
  message        text NOT NULL DEFAULT '' CHECK (char_length(message) <= 4000),
  additions      integer NOT NULL DEFAULT 0 CHECK (additions >= 0),
  deletions      integer NOT NULL DEFAULT 0 CHECK (deletions >= 0),
  files_changed  integer NOT NULL DEFAULT 0 CHECK (files_changed >= 0),
  is_merge       boolean NOT NULL DEFAULT false,
  is_bot         boolean NOT NULL DEFAULT false,
  member_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  branches       text[] NOT NULL DEFAULT '{}',
  html_url       text NOT NULL,
  fetched_at     timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT commits_team_repo_sha_uq UNIQUE (team_id, repo_full_name, sha)
);

CREATE INDEX commits_team_authored_idx ON commits (team_id, authored_at);
CREATE INDEX commits_team_member_idx ON commits (team_id, member_user_id);