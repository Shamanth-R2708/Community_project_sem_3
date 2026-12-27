# Architecture

Three layers, as in the synopsis.

```mermaid
flowchart TB
  subgraph Device["Client tier: phone, tablet or lab PC"]
    UI["React app<br>one session for each window"]
    SW["Service worker (Workbox)<br>keeps the app itself"]
    IDB[("IndexedDB<br>catalogue, saved books,<br>unsent work")]
    UI <--> IDB
    UI --> SW
  end
  subgraph Server["Application tier: Node.js and Express"]
    API["REST API<br>validation, roles, file checks"]
    LIVE["WebSocket<br>something changed"]
    SIM["Practice schools<br>same API, database in memory"]
  end
  subgraph Data["Data tier"]
    PG[("PostgreSQL")]
    OBJ[("Files: disk, MinIO or R2")]
  end
  UI -- "asks and sends" --> API
  LIVE -- "tells" --> UI
  API --> LIVE
  API --> PG & OBJ
```

| Part | Choice | Why |
|---|---|---|
| App | React, Vite, Tailwind CSS, i18next | Named in the synopsis |
| Offline app | Workbox service worker | Named in the synopsis. A new version waits until the child agrees, so a quiz is never interrupted |
| Offline data | IndexedDB | The only browser store that holds large files |
| API | Express with zod checks on every input | Small and well known |
| Live updates | WebSocket (`ws`) in the same process | No extra server to run |
| Database | PostgreSQL, or PGlite (PostgreSQL built into the process) | One set of SQL for both. One command starts everything, and a larger school can use a real server |
| Subjects, limits, marking | Modules in `shared/`, used by both sides | The device and the server cannot disagree |

The teacher's screens, the PDF reader and the simulation are separate downloads.

## Sessions

The token of a logged-in person is kept in the window's own storage (`sessionStorage`) and sent with each request. A cookie would be shared by all windows, and a teacher and a student could not work side by side. A new window always begins at the login page.

## Live updates

```mermaid
sequenceDiagram
  participant T as Teacher's window
  participant S as Server
  participant A as Student's window
  A->>S: opens a live line, says who it is
  T->>S: uploads a PDF
  S->>S: checks role and bytes, saves, takes number 412
  S-->>A: "the catalogue changed"
  A->>S: what is new since 411?
  S-->>A: the new book
  A->>A: puts it on the shelf
```

The live message never carries content. The window asks for it in the usual way, with the usual checks. If the line breaks, the window reconnects and asks what it missed.

Every change takes the next number from a counter, so only changes travel. A device always asks from ten numbers back, in case two saves finished out of order.

## Offline

```mermaid
sequenceDiagram
  participant C as Child
  participant D as Device
  participant S as Server
  C->>D: Finishes a quiz (no internet)
  D->>D: Marks it, shows the right answers
  D->>D: Puts the answers in the outbox
  Note over D: closed, switched off, used by another child
  D->>S: Knocks every few seconds while open
  S-->>D: Answers
  D->>S: Answers, quiz version, unique number, child's token
  S->>S: Marks again. Ignores a number it already has
  S-->>D: The child's whole record
```

- **Nothing is counted twice.** Each attempt gets a random number on the device.
- **Many children, one tablet.** Each child's work carries that child's own token, which can only hand in work.
- **Logging in offline** works on a device where that person has logged in before. The session is kept locked with a key made from the password (PBKDF2 and AES-GCM).

## Full reset

The school has an epoch: a random word that changes at every reset. Open windows are told at once. A device that was switched off compares the word at its next contact, deletes its copies and returns to the login page.

## The simulation

`/sim/<id>/api` is the same API over another database that is thrown away afterwards: in memory, or in a separate schema where there is a PostgreSQL server. The page shows two frames of the real app, and a script presses the real buttons in them. Nothing is imitated, and there is no way from a practice school to the real one. At most two exist at a time, and an idle one closes after 20 minutes.
