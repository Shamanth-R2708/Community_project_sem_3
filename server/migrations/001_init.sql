-- Every piece of human-readable content is a JSON object keyed by language
-- ({"en": "...", "kn": "..."}), so adding a language never needs a migration.

CREATE SEQUENCE catalog_rev;

CREATE TABLE schools (
  id         text PRIMARY KEY,
  name       jsonb NOT NULL,
  place      text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE classes (
  id        text PRIMARY KEY,
  school_id text NOT NULL REFERENCES schools(id),
  grade     int  NOT NULL CHECK (grade BETWEEN 1 AND 12),
  section   text NOT NULL,
  code      text NOT NULL UNIQUE,
  UNIQUE (school_id, grade, section)
);

CREATE TABLE users (
  id            text PRIMARY KEY,
  role          text NOT NULL CHECK (role IN ('student','teacher','admin')),
  name          text NOT NULL,
  school_id     text REFERENCES schools(id),
  class_id      text REFERENCES classes(id),
  roll_no       int,
  username      text UNIQUE,
  secret_hash   text NOT NULL,
  must_change   boolean NOT NULL DEFAULT false,
  active        boolean NOT NULL DEFAULT true,
  -- Bumped on PIN/password reset or deactivation; older tokens stop working.
  token_version int NOT NULL DEFAULT 0,
  failed_logins int NOT NULL DEFAULT 0,
  locked_until  timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now(),
  CHECK (role <> 'student' OR class_id IS NOT NULL),
  CHECK (role = 'student' OR username IS NOT NULL),
  CHECK (role = 'admin' OR school_id IS NOT NULL)
);
CREATE UNIQUE INDEX users_roll ON users (class_id, roll_no) WHERE role = 'student' AND active;

CREATE TABLE class_teachers (
  class_id text NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  user_id  text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (class_id, user_id)
);

CREATE TABLE subjects (
  id    text PRIMARY KEY,
  name  jsonb NOT NULL,
  sort  int NOT NULL DEFAULT 0
);

CREATE TABLE chapters (
  id         text PRIMARY KEY,
  grade      int  NOT NULL CHECK (grade BETWEEN 1 AND 12),
  subject_id text NOT NULL REFERENCES subjects(id),
  number     int  NOT NULL,
  title      jsonb NOT NULL,
  summary    jsonb NOT NULL DEFAULT '{}',
  cover      text,
  rev        bigint NOT NULL DEFAULT nextval('catalog_rev')
);

CREATE TABLE files (
  id         text PRIMARY KEY,
  mime       text NOT NULL,
  size       int  NOT NULL,
  sha256     text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- status: draft (author only) -> published (own school) -> pending (asked to
-- share with every school) -> published + scope 'all' once an admin approves.
CREATE TABLE resources (
  id          text PRIMARY KEY,
  chapter_id  text NOT NULL REFERENCES chapters(id),
  kind        text NOT NULL CHECK (kind IN ('book','note','pdf','video','audio')),
  title       jsonb NOT NULL,
  body        jsonb,
  file_id     text REFERENCES files(id),
  size        int NOT NULL DEFAULT 0,
  licence     text NOT NULL DEFAULT '',
  author_id   text REFERENCES users(id),
  author_name text NOT NULL DEFAULT '',
  school_id   text REFERENCES schools(id),
  scope       text NOT NULL DEFAULT 'school' CHECK (scope IN ('school','all')),
  status      text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','pending','hidden')),
  review_note text NOT NULL DEFAULT '',
  origin      text,
  version     int NOT NULL DEFAULT 1,
  updated_at  timestamptz NOT NULL DEFAULT now(),
  rev         bigint NOT NULL DEFAULT nextval('catalog_rev')
);
CREATE INDEX resources_rev ON resources (rev);

CREATE TABLE quizzes (
  id          text PRIMARY KEY,
  chapter_id  text NOT NULL REFERENCES chapters(id),
  title       jsonb NOT NULL,
  questions   int NOT NULL DEFAULT 0,
  size        int NOT NULL DEFAULT 0,
  licence     text NOT NULL DEFAULT '',
  author_id   text REFERENCES users(id),
  author_name text NOT NULL DEFAULT '',
  school_id   text REFERENCES schools(id),
  scope       text NOT NULL DEFAULT 'school' CHECK (scope IN ('school','all')),
  status      text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','pending','hidden')),
  review_note text NOT NULL DEFAULT '',
  origin      text,
  version     int NOT NULL DEFAULT 1,
  updated_at  timestamptz NOT NULL DEFAULT now(),
  rev         bigint NOT NULL DEFAULT nextval('catalog_rev')
);
CREATE INDEX quizzes_rev ON quizzes (rev);

-- Old versions are kept because a phone may come back online with an attempt
-- made on the paper as it was last week.
CREATE TABLE quiz_versions (
  quiz_id   text NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  version   int NOT NULL,
  questions jsonb NOT NULL,
  PRIMARY KEY (quiz_id, version)
);

CREATE TABLE attempts (
  id          text PRIMARY KEY,
  user_id     text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  quiz_id     text NOT NULL REFERENCES quizzes(id),
  version     int NOT NULL,
  answers     jsonb NOT NULL,
  correct     int NOT NULL,
  total       int NOT NULL,
  finished_at timestamptz NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX attempts_user ON attempts (user_id, finished_at);
CREATE INDEX attempts_quiz ON attempts (quiz_id);

CREATE TABLE reading (
  user_id     text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  resource_id text NOT NULL REFERENCES resources(id),
  page        int NOT NULL DEFAULT 0,
  pages       int NOT NULL DEFAULT 1,
  done        boolean NOT NULL DEFAULT false,
  at          timestamptz NOT NULL,
  PRIMARY KEY (user_id, resource_id)
);

CREATE TABLE assignments (
  id          text PRIMARY KEY,
  class_id    text NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  chapter_id  text NOT NULL REFERENCES chapters(id),
  note        text NOT NULL DEFAULT '',
  due         date,
  created_by  text REFERENCES users(id),
  created_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (class_id, chapter_id)
);

CREATE TABLE trusted_keys (
  fingerprint text PRIMARY KEY,
  label       text NOT NULL,
  public_key  text NOT NULL,
  added_by    text REFERENCES users(id),
  added_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE audit_log (
  id         bigserial PRIMARY KEY,
  at         timestamptz NOT NULL DEFAULT now(),
  actor_id   text,
  actor_name text NOT NULL DEFAULT '',
  action     text NOT NULL,
  target     text NOT NULL DEFAULT '',
  detail     jsonb NOT NULL DEFAULT '{}',
  ip         text NOT NULL DEFAULT ''
);
CREATE INDEX audit_at ON audit_log (at DESC);
-- The application can add to the audit log but never rewrite it.
CREATE FUNCTION audit_is_append_only() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'audit_log is append-only'; END $$;
CREATE TRIGGER audit_no_change BEFORE UPDATE OR DELETE ON audit_log
  FOR EACH ROW EXECUTE FUNCTION audit_is_append_only();
