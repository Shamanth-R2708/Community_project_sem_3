-- Text that a person reads is JSON: either one string, or an object keyed by
-- language ({"en": "...", "kn": "..."}). Adding a language needs no migration.

CREATE SEQUENCE catalog_rev;

-- One row. The epoch changes at every full reset, so a device that was
-- switched off that day still learns that its copies are out of date.
CREATE TABLE school (
  only_one boolean PRIMARY KEY DEFAULT true CHECK (only_one),
  epoch    text NOT NULL
);

CREATE TABLE users (
  id            text PRIMARY KEY,
  role          text NOT NULL CHECK (role IN ('student','teacher')),
  name          text NOT NULL,
  username      text NOT NULL UNIQUE,
  secret_hash   text NOT NULL,
  status        text NOT NULL CHECK (status IN ('pending','active','rejected')),
  -- teachers: the code they give to their students
  access_code   text UNIQUE,
  -- students
  grade         int CHECK (grade BETWEEN 1 AND 10),
  asked_teacher text REFERENCES users(id) ON DELETE SET NULL,
  decided_by    text REFERENCES users(id) ON DELETE SET NULL,
  decided_at    timestamptz,
  theme         text CHECK (theme IN ('light','dark')),
  -- Raised when a password changes; older sessions stop working.
  token_version int NOT NULL DEFAULT 0,
  failed_logins int NOT NULL DEFAULT 0,
  locked_until  timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now(),
  CHECK (role = 'student' OR (access_code IS NOT NULL AND status = 'active')),
  CHECK (role = 'teacher' OR grade IS NOT NULL)
);
CREATE INDEX users_waiting ON users (created_at) WHERE status = 'pending';

CREATE TABLE files (
  id         text PRIMARY KEY,
  mime       text NOT NULL,
  size       int  NOT NULL,
  sha256     text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Things are marked removed, not deleted, so that devices can be told.
CREATE TABLE books (
  id          text PRIMARY KEY,
  grade       int  NOT NULL CHECK (grade BETWEEN 1 AND 10),
  subject     text NOT NULL,
  title       jsonb NOT NULL,
  summary     jsonb,
  cover       text NOT NULL DEFAULT '',
  kind        text NOT NULL CHECK (kind IN ('lesson','pdf')),
  body        jsonb,
  file_id     text REFERENCES files(id),
  size        int NOT NULL DEFAULT 0,
  author_id   text REFERENCES users(id),
  author_name text NOT NULL DEFAULT '',
  origin      text, -- set for the built-in example content
  version     int NOT NULL DEFAULT 1,
  removed     boolean NOT NULL DEFAULT false,
  updated_at  timestamptz NOT NULL DEFAULT now(),
  rev         bigint NOT NULL DEFAULT nextval('catalog_rev'),
  CHECK (removed OR (kind = 'lesson' AND body IS NOT NULL) OR (kind = 'pdf' AND file_id IS NOT NULL))
);
CREATE INDEX books_rev ON books (rev);

CREATE TABLE quizzes (
  id          text PRIMARY KEY,
  book_id     text NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  title       jsonb NOT NULL,
  questions   int NOT NULL,
  size        int NOT NULL DEFAULT 0,
  author_id   text REFERENCES users(id),
  author_name text NOT NULL DEFAULT '',
  origin      text,
  version     int NOT NULL DEFAULT 1,
  removed     boolean NOT NULL DEFAULT false,
  updated_at  timestamptz NOT NULL DEFAULT now(),
  rev         bigint NOT NULL DEFAULT nextval('catalog_rev')
);
CREATE INDEX quizzes_rev ON quizzes (rev);

-- Old versions stay, because a tablet may come back online with answers given
-- to the paper as it was last week.
CREATE TABLE quiz_versions (
  quiz_id   text NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  version   int NOT NULL,
  questions jsonb NOT NULL,
  PRIMARY KEY (quiz_id, version)
);

CREATE TABLE media (
  id          text PRIMARY KEY,
  book_id     text NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  kind        text NOT NULL CHECK (kind IN ('image','video','anim')),
  title       jsonb NOT NULL,
  body        jsonb,
  file_id     text REFERENCES files(id),
  size        int NOT NULL DEFAULT 0,
  author_id   text REFERENCES users(id),
  author_name text NOT NULL DEFAULT '',
  origin      text,
  version     int NOT NULL DEFAULT 1,
  removed     boolean NOT NULL DEFAULT false,
  updated_at  timestamptz NOT NULL DEFAULT now(),
  rev         bigint NOT NULL DEFAULT nextval('catalog_rev')
);
CREATE INDEX media_rev ON media (rev);

CREATE TABLE attempts (
  id          text PRIMARY KEY,
  user_id     text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  quiz_id     text NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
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
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  book_id text NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  page    int NOT NULL DEFAULT 0,
  pages   int NOT NULL DEFAULT 1,
  done    boolean NOT NULL DEFAULT false,
  at      timestamptz NOT NULL,
  PRIMARY KEY (user_id, book_id)
);

CREATE TABLE activity (
  id         bigserial PRIMARY KEY,
  at         timestamptz NOT NULL DEFAULT now(),
  actor_id   text,
  actor_name text NOT NULL DEFAULT '',
  action     text NOT NULL,
  target     text NOT NULL DEFAULT '',
  detail     jsonb NOT NULL DEFAULT '{}'
);
-- The application adds to this record and never edits it. Only a full reset
-- empties it, because by then the people in it are gone too.
CREATE FUNCTION activity_is_append_only() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'activity is append-only'; END $$;
CREATE TRIGGER activity_no_change BEFORE UPDATE OR DELETE ON activity
  FOR EACH ROW EXECUTE FUNCTION activity_is_append_only();
