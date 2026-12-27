# Database

The full definition, with reasons, is [`server/migrations/001_init.sql`](../server/migrations/001_init.sql).

```mermaid
erDiagram
  users ||--o{ users : "approves"
  users ||--o{ books : uploads
  users ||--o{ quizzes : writes
  users ||--o{ media : adds
  books ||--o{ quizzes : ""
  books ||--o{ media : ""
  files ||--o{ books : ""
  files ||--o{ media : ""
  quizzes ||--|{ quiz_versions : "every version kept"
  users ||--o{ attempts : ""
  quizzes ||--o{ attempts : ""
  users ||--o{ reading : ""
  books ||--o{ reading : ""

  users {
    text id PK
    text role "student, teacher"
    text username UK
    text secret_hash "bcrypt"
    text status "pending, active, rejected"
    text access_code UK "teachers"
    int grade "students, 1 to 10"
    text decided_by FK "who approved"
    text theme "light, dark"
    int token_version "raise it to log out everywhere"
  }
  books {
    text id PK
    int grade
    text subject
    jsonb title "one text, or one per language"
    text kind "lesson, pdf"
    text origin "set for the examples"
    int version
    bigint rev "for sync"
  }
  media {
    text id PK
    text kind "image, video, anim"
    bigint rev
  }
  attempts {
    text id PK "made on the device"
    int version "of the quiz"
    jsonb answers
    int correct "marked by the server"
    timestamptz finished_at
  }
```

Two tables stand alone: `school` (one row, with the epoch that changes at a full reset) and `activity` (what teachers did).

Decisions worth explaining:

- **The database checks too.** A student without a class or a teacher without a code cannot be stored.
- **Every version of a quiz is kept**, because a tablet may return after weeks with answers to an old one.
- **Removing marks the row**, so that devices can be told. The uploaded file itself is deleted.
- **`activity` can only grow.** A trigger refuses changes, even from the application. Only the full reset empties it.
- **Text is Unicode, normalised to NFC**, so pasted Kannada, Sanskrit and Hindi compare the same however they were typed.
