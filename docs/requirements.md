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
| F1 | Browse books by class and subject, and search in either language | O1, O2 | e2e/access, e2e/staff |
| F2 | Read a book in Kannada, in English, or in both side by side | O1, O2 | e2e/access |
| F3 | Tap a marked word to see its meaning in both languages | O1, O2 | e2e/offline |
| F4 | Do an activity inside a lesson (fractions, area, ratio, number line, magnets) | O2 | e2e/lessons |
| F5 | Watch videos and read PDFs inside the app | O2 | e2e/offline |
| F6 | Save a chapter to the device, see its size, and remove it | O1, O2 | e2e/offline |
| F7 | Use everything saved with no connection | O1 | e2e/offline, with the server process killed |
| F8 | Take a quiz and see at once whether, and why, each answer is right | O2 | e2e/offline |
| F9 | Keep results made offline and send them without being asked | O1, O4 | e2e/offline, server/sync |
| F10 | Share one device among many children, each with their own record | O1, O4 | e2e/offline, server/sync |
| F11 | Sign in as a student with a class code, a name and four pictures | O1, O4 | e2e/offline, server/access |
| F12 | Collect date stamps and seven achievement stamps | O1 | unit/shared, e2e/offline |
| F13 | Hear a page read aloud, where the device has a voice for the language | O1 | e2e/lessons, with a stand-in voice |
| F14 | Teacher: write bilingual notes with pictures, which are shrunk before sending | O3 | e2e/staff |
| F15 | Teacher: make and edit quizzes with explanations | O3 | e2e/staff |
| F16 | Teacher: upload PDF, MP4 and MP3 files within size limits | O2, O3 | e2e/staff, server/files |
| F17 | Teacher: see results by student, and the most-missed questions | O3 | e2e/staff, server/sync |
| F18 | Teacher: add and remove students and print their picture slips | O3 | e2e/staff |
| F19 | Teacher: set a chapter as work, with a date | O3 | e2e/staff |
| F20 | Teacher: share a lesson with all schools after a check by the office | O3, O4 | e2e/staff, server/access |
| F21 | Office: manage schools, classes and staff accounts | O3, O4 | e2e/staff |
| F22 | Office: read a record of every change | O4 | e2e/staff, server/access |
| F23 | Carry lessons by USB in signed packs | O2, O4 | e2e/staff, server/files |

## Non-functional requirements

| No. | Requirement | Result |
|---|---|---|
| N1 | The shelf appears in under 2 seconds (synopsis, section 7) | Met on 4G, even on the first visit (1.8 s), and on every later visit. **Not met** on the first visit over slow 3G (8.4 s). See [testing.md](testing.md) |
| N2 | The first visit downloads under 500 KB | 384 KB, including Kannada fonts |
| N3 | Usable on a 320-pixel-wide phone with no sideways scrolling | Checked on student screens; staff screens at 390 pixels |
| N4 | No WCAG 2.2 A or AA faults that axe can find, in both languages | Met |
| N5 | A quiz can be done with the keyboard alone | Met |
| N6 | 40 children can sign in at the same moment | Met: all within 2.2 s on the development laptop |
| N7 | Every word of the interface exists in Kannada and English | A test fails if one is missing |
| N8 | An interrupted download carries on from where it stopped | Met |
| N9 | Runs on a small server | Runs as one Node.js process. **Not tried** on a Raspberry Pi |

## Use cases

```mermaid
flowchart LR
  V([Visitor])
  S([Student])
  T([Teacher])
  A([Office])

  subgraph Pustaka
    B[Browse and read]
    K[Save for offline]
    Q[Take a quiz]
    C[Keep a library card]
    W[See work from the teacher]
    N[Write notes, make quizzes, upload files]
    P[Publish in the school]
    H[Ask to share with all schools]
    R[See class results]
    U[Add students, set work]
    X[Make a USB pack]
    J[Check shared lessons]
    M[Manage schools, classes, staff]
    I[Install a USB pack]
    L[Read the record]
  end

  V --> B & K & Q
  S --> B & K & Q & C & W
  T --> N & P & H & R & U & X
  A --> J & M & I & L & X
  H -.needs.-> J
  C -.uses results of.-> Q
```

The office can also do everything a teacher can. Teachers and the office can read the library like any visitor.

## Rules

**Who can see a lesson**

```mermaid
stateDiagram-v2
  [*] --> Draft: saved
  Draft --> School: publish
  School --> Draft: back to draft
  School --> Waiting: ask to share
  Waiting --> All: office approves
  Waiting --> School: office sends it back with a note
  All --> Waiting: teacher edits it
  Draft --> Deleted
  School --> Deleted
  All --> Deleted
```

- A draft is visible to its author and the office. "School" and "Waiting" lessons are visible in the author's school. "All" is visible to everybody, signed in or not.
- The office approves one exact version. If the teacher changes the lesson meanwhile, the approval is refused.
- A deleted lesson disappears from the library and, at the next sync, from devices that saved it. Results already earned stay.

**Marking**

- One mark for each right answer. A blank or invalid answer is wrong. The pass mark is 60%.
- The device marks the quiz so that the child sees the result at once. The server marks it again from the answers and keeps its own result.
- An attempt is marked against the version of the quiz the child actually saw, even if the teacher has changed it since.
- A child's average uses their best score in each quiz. "Most missed" counts only first tries on the present version, because later tries mostly show memory of the explanation.

**Stamps**

| Stamp | Earned by |
|---|---|
| First book | Finishing one book, note, PDF or video |
| First quiz | Finishing one quiz, whatever the score |
| Tried again | Beating your own best score in a quiz |
| Full marks | Getting every answer right |
| Bookworm | Finishing five |
| All-rounder | Passing quizzes in three subjects |
| Regular reader | Being active on five different days, in Indian time |

There is no ranking of children against each other, on purpose.

**Accounts**

- Five wrong tries lock an account for five minutes.
- Picture PINs and temporary passwords are shown once. Only a hash is kept.
- A new PIN or password signs that person out everywhere.
- Staff must change a temporary password before doing anything else.
- A teacher sees only the classes the office gave them.

**Files**

| Kind | Limit |
|---|---|
| PDF | 15 MB |
| Video (MP4) | 40 MB |
| Audio (MP3) | 10 MB |
| Picture in a note | shrunk to WebP on the teacher's device, about 150 KB, never above 300 KB |

The server looks at the first bytes of the file, not at its name.
