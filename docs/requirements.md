# Requirements, use cases and rules

## Objectives from the synopsis

| No. | Objective |
|---|---|
| O1 | An offline-capable, responsive PWA with a vernacular-first interface for different levels of digital literacy |
| O2 | Lightweight, multilingual delivery of curriculum-mapped e-books, compressed videos and quizzes |
| O3 | A secure, role-based portal for teachers to upload, organise and share resources and see class results |
| O4 | Data integrity, role-based authorisation and client-side isolation of student data |

## Functional requirements

"Checked by" names the test that proves it. Tests are in [`tests/`](../tests).

| No. | Requirement | Objective | Checked by |
|---|---|---|---|
| F1 | The app always opens on the login page, for a student or a teacher | O3, O4 | e2e/school |
| F2 | A teacher creates an account and sets their own access code | O3, O4 | e2e/school, server/accounts |
| F3 | A student signs up with a teacher's code and waits. Any teacher approves or rejects | O3, O4 | e2e/school, server/accounts |
| F4 | One approval is enough. The student sees "Administrator" and the initials of the teacher who gave it | O4 | e2e/school, server/accounts |
| F5 | Go from class (1 to 10) to subject shelf to book to chapter, quiz or photos and videos, with a back button and the path at every step | O1, O2 | e2e/school, e2e/looks |
| F6 | Every subject in every class has an example chapter, a five-question quiz and an animated lesson | O2 | server/content |
| F7 | Read chapters in Kannada, English or both, change the letter size, and read PDFs inside the app | O1, O2 | e2e/offline, e2e/looks |
| F8 | Take a quiz with Previous and Next and see the score and the right answers | O2 | e2e/school |
| F9 | Watch videos and look at photos with Previous and Next | O2 | e2e/school |
| F10 | Save a book with its quizzes, photos and videos, and open it with the network off | O1, O2 | e2e/offline, with the server process killed |
| F11 | Log in, and hand in quizzes, without a connection. The work is sent later | O1, O4 | e2e/offline, server/work |
| F12 | Teacher: upload, replace and remove course material. PDF only | O2, O3 | e2e/school, server/content |
| F13 | Teacher: create, edit and delete quizzes of 3 to 10 questions with 3 choices | O3 | e2e/school, server/content |
| F14 | Teacher: add and remove photos and videos | O2, O3 | e2e/school, server/content |
| F15 | Teacher: see each student's progress and the most-missed questions | O3 | e2e/school, server/work |
| F16 | Every change by a teacher appears in open student windows without a refresh | O2 | e2e/school, server/content |
| F17 | A teacher and a student can stay logged in side by side in one browser | O4 | e2e/school |
| F18 | Light and dark mode, remembered for each person | O1 | e2e/school, server/accounts |
| F19 | A guided simulation of the whole app that never touches real data | O1 | e2e/simulation, server/work |
| F20 | A full reset that needs the word RESET, keeps the examples and returns every window to the login page | O4 | e2e/school, server/work |

## Non-functional requirements

| No. | Requirement | Result |
|---|---|---|
| N1 | The app opens in under 2 seconds (synopsis, section 7) | Met on 4G, even on the first visit (1.2 s), and on every later visit. **Not met** on the first visit over slow 3G (6.5 s). See [testing.md](testing.md) |
| N2 | The first visit is small | About 750 KB, once, including Kannada and Sanskrit typefaces |
| N3 | Works from a 360-pixel phone to a laptop with no sideways scrolling | Met |
| N4 | No accessibility faults that axe can find, in both languages and both colour modes | Met |
| N5 | 40 children can log in at the same moment | Met: all within 2.2 s on the development laptop |
| N6 | Every word of the interface exists in Kannada and English | A test fails if one is missing |
| N7 | Runs on a small server | One Node.js process. **Not tried** on a Raspberry Pi |

## Use cases

```mermaid
flowchart LR
  S([Student])
  T([Teacher])
  P([Anyone presenting])

  subgraph Pustaka
    A[Create an account with a code]
    B[Browse and read]
    K[Save for offline]
    Q[Take a quiz]
    C[See own progress]
    V[Approve or reject students]
    U[Upload, replace, remove PDFs]
    N[Write quizzes]
    M[Add photos and videos]
    R[See results]
    X[Full reset]
    G[Run the live simulation]
  end

  S --> A & B & K & Q & C
  T --> V & U & N & M & R & X & B & K
  P --> G
  A -.waits for.-> V
```

## Rules

**A student's account**

```mermaid
stateDiagram-v2
  [*] --> Pending: signs up with a teacher's code
  Pending --> Active: any teacher approves
  Pending --> Rejected: any teacher rejects
  Rejected --> Pending: asks again with a code
  Active --> [*]: a teacher removes the account, or full reset
```

- A pending or rejected student can log in but sees only their status. The server refuses them everything else.
- Changing an access code does not affect students who already joined.
- Five wrong passwords lock an account for five minutes. Any teacher can give a student a new password, which is shown once.

**Who can change what**

- A teacher changes only their own books, quizzes and media. Any teacher can add a quiz or media to any book, including the examples.
- The example content cannot be changed from inside the app.
- When a book is removed, its quizzes and media go with it, and devices that saved it are told at the next sync.

**Files**

| Where | Accepted | Limit |
|---|---|---|
| Course material | PDF | 25 MB |
| Photos & Videos | JPEG, PNG, WebP, GIF | 10 MB. Large photos are shrunk on the teacher's device first |
| Photos & Videos | MP4, WebM | 80 MB |

The server looks at the first bytes of the file, not at its name.

**Marking**

- One mark for each right answer. A blank answer is wrong.
- The device marks the quiz so that the child sees the result at once. The server marks it again from the answers and keeps its own result.
- An attempt is marked against the version of the quiz the child saw, even if the teacher has changed it since.

There is no ranking of children against each other, on purpose.
