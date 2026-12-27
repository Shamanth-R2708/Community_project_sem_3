-- Uploaded files, for hosts whose disk is wiped at every restart (FILES=database).
CREATE TABLE file_bytes (
  id    text PRIMARY KEY,
  bytes bytea NOT NULL
);
-- Photos and videos are compressed already. Left as they are, a part can be
-- read without unpacking the whole.
ALTER TABLE file_bytes ALTER COLUMN bytes SET STORAGE EXTERNAL;
