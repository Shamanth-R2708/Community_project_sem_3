# Architecture

Three layers, as in the synopsis.

```mermaid
flowchart TB
  subgraph Device["Client tier: phone, tablet or lab PC"]
    UI["React app<br>Kannada and English"]
    SW["Service worker (Workbox)<br>keeps the app itself"]
    IDB[("IndexedDB<br>catalogue, books, files,<br>children, unsent work")]
    UI <--> IDB
    UI --> SW
  end
  subgraph Server["Application tier: Node.js and Express"]
    API["REST API<br>validation, roles, limits"]
    MARK["Marking and stamps"]
    PACK["Signed USB packs"]
  end
  subgraph Data["Data tier"]
    PG[("PostgreSQL")]
    OBJ[("Files: disk, MinIO or R2")]
  end
  SW -- "https, only when there is a line" --> API
  API --> MARK & PACK
  API --> PG & OBJ
  USB[/"USB drive"/] <--> PACK
```

| Part | Choice | Why |
|---|---|---|
| App | React, Vite, Tailwind CSS, i18next | Named in the synopsis |
| Offline app | Workbox service worker | Named in the synopsis. A new version waits until the child agrees, so a quiz is never interrupted |
| Offline data | IndexedDB | The only browser store that holds large files |
| API | Express with zod checks on every input | Small and well known |
| Database | PostgreSQL, or PGlite (PostgreSQL built into the process) | One set of SQL for both. The demonstration needs no installation, a real school gets a real server |
| Marking and stamps | One module in `shared/`, used by both sides | The device and the server cannot disagree |

Student pages, staff pages and the PDF reader are separate downloads. A student never pays for the teacher's screens.

## Offline and sync

```mermaid
flowchart TD
  A[Child opens a page] --> B[Service worker gives the app from the device]
  B --> C{Is this item saved<br>and up to date?}
  C -- yes --> D[Open it from IndexedDB]
  C -- no --> E{Does the server answer?}
  E -- yes --> F[Fetch it. Text is also kept] --> D
  E -- "no, older copy here" --> D
  E -- "no, nothing here" --> G["Say: not saved on this device"]
```

```mermaid
sequenceDiagram
  participant C as Child
  participant D as Device
  participant S as Server
  C->>D: Finishes a quiz (no internet)
  D->>D: Marks it, shows why, adds stamps
  D->>D: Puts the answers in the outbox
  Note over D: closed, switched off, used by another child
  D->>S: Knocks every 20 seconds while open
  S-->>D: Answers
  D->>S: Answers, quiz version, unique number, child's token
  S->>S: Marks again against that version
  S->>S: Ignores a number it already has
  S-->>D: The child's whole record
  D->>D: Empties the outbox
```

How it stays correct:

- **Nothing is counted twice.** Each attempt gets a random number on the device. If the reply is lost and it is sent again, the server files it once.
- **Many children, one tablet.** Each child's work carries that child's own token, which can only file work. It cannot open the account.
- **Reading never goes backwards.** The newest page wins, and "finished" stays finished.
- **Wrong clocks.** A finishing time in the future is pulled back to now.
- **Only changes travel.** Every change to the catalogue takes the next number from a counter. A device says the last number it saw and gets only what came after, including what was taken away.
- **Broken downloads carry on.** The part already received is kept, and the next try asks for the rest.

## USB packs

A pack is a zip of chapters with a list of every file's SHA-256 hash. The list is signed with the library's own Ed25519 key.

```mermaid
flowchart LR
  A[Choose a pack] --> B{Signature and<br>hashes right?}
  B -- no --> X[Refuse]
  B -- yes --> C{Known maker?}
  C -- yes --> I[Install]
  C -- no --> D[Show the maker's code] --> E{Office compared it<br>by phone and agrees?}
  E -- yes --> I
  E -- no --> X
```

A pack cannot replace a lesson the library already has from a different maker.
