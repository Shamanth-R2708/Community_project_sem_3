# Database

The full definition, with reasons, is [`server/migrations/001_init.sql`](../server/migrations/001_init.sql).

```mermaid
erDiagram
  schools ||--o{ classes : has
  schools ||--o{ users : "staff and students"
  classes ||--o{ users : "students"
  classes ||--o{ class_teachers : ""
  users ||--o{ class_teachers : teaches
  subjects ||--o{ chapters : ""
  chapters ||--o{ resources : "books, notes, files"
  chapters ||--o{ quizzes : ""
  files ||--o{ resources : ""
  users ||--o{ resources : writes
  users ||--o{ quizzes : writes
  quizzes ||--|{ quiz_versions : "every version kept"
  users ||--o{ attempts : ""
  quizzes ||--o{ attempts : ""
  users ||--o{ reading : ""
  resources ||--o{ reading : ""
  classes ||--o{ assignments : ""
  chapters ||--o{ assignments : ""

  users {
    text id PK
    text role "student, teacher, admin"
    text class_id FK "students"
    int roll_no
    text username "staff"
    text secret_hash "bcrypt"
    int token_version "raise it to sign out everywhere"
    timestamptz locked_until
  }
  resources {
    text id PK
    text kind "book, note, pdf, video, audio"
    jsonb title "one text per language"
    jsonb body "pages"
    text scope "school, all"
    text status "draft, published, pending, hidden"
    int version
    bigint rev "for sync"
  }
  attempts {
    text id PK "made on the device"
    int version "of the quiz"
    jsonb answers
    int correct "marked by the server"
    int total
    timestamptz finished_at
  }
```

Two tables stand alone: `trusted_keys` (makers of USB packs) and `audit_log`.

Decisions worth explaining:

- **Text is stored by language**, as `{"kn": "…", "en": "…"}`. A new language needs no change to the database.
- **Every version of a quiz is kept**, because a phone may return after weeks with answers to an old one.
- **`audit_log` can only grow.** A trigger refuses changes and deletions, even from the application itself.
- **Deleting hides.** A removed lesson keeps its row, so past results keep their meaning.
