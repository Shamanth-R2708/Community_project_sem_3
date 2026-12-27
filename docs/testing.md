# Tests and measurements

Run on 27 December 2026 on a Windows 11 laptop with Node.js 24.20 and Microsoft Edge. All data belongs to the made-up demonstration school.

| Set | Command | Result |
|---|---|---|
| Rules and server | `npm test` | 40 of 40 pass |
| The same, on a real PostgreSQL 19 server | `TEST_DATABASE_URL=… npm test` | 40 of 40 pass |
| The real app in a real browser | `npm run test:e2e` | 29 of 29 pass, counting each step |

## How offline is tested

The test does not pretend. It kills the server process, the way a power cut would, and then uses the app: opens it, reads a book, plays a video, opens a PDF, takes a quiz, reloads, and changes children. Then it starts the server and looks at the teacher's screen to see that both children's scores arrived. See [`tests/e2e/offline.test.js`](../tests/e2e/offline.test.js).

Another test cuts the line in the middle of a video, mends it, and compares the finished file with the original byte for byte.

## Speed and data

Every byte went through a program that limits the line and adds delay, with the processor slowed four times. One run each. Repeat with `node tools/measure.js`.

| Step | Slow 3G (400 kbit/s) | 4G (4 Mbit/s) | Data |
|---|---|---|---|
| First visit ever, until books appear | 8.4 s | 1.8 s | 384 KB |
| Second visit | 0.4 s | 0.5 s | 3 KB |
| Open a book for the first time | 1.0 s | 0.5 s | 6 KB |
| Open it again | 0.2 s | 0.2 s | 3 KB |
| Save a chapter with its video | 19 s | 3.1 s | 687 KB |

The synopsis asks for under 2 seconds. Opening the app and opening a book meet that, except the very first visit on slow 3G (8.4 s). Saving a video depends on its size and takes longer, once. The slowed laptop is only an estimate of an old PC with 2 GB of memory.

## A whole class at once

40 requests at the same moment, with the built-in database. Repeat with `node tools/crowd.js`.

| Step | Middle | Slowest |
|---|---|---|
| Open the catalogue | 138 ms | 139 ms |
| Sign in | 2.2 s | 2.2 s |
| Hand in a quiz | 128 ms | 129 ms |

Signing in is slow on purpose: that is the cost of hashing PINs safely. A Raspberry Pi will be slower.

## Accessibility

[axe](https://github.com/dequelabs/axe-core) checked the student screens at 320 pixels wide and the staff screens at 390, in both languages, against WCAG 2.2 A and AA. It finds no faults now. Tools like this find only part of the problems. Nobody has tried the app with a screen reader yet.

## What the tests found

Problems that were real, and are fixed:

| Found by | Problem | Now |
|---|---|---|
| Staff test | The choice boxes in the quiz editor had no name, so a screen reader said "object Object" | Named |
| axe | The PDF page had a label that screen readers ignore | Given a proper role |
| axe run | On a phone, the People page scrolled sideways | Kept inside its table |
| Slow line | A broken video download started again from the beginning | Carries on |
| Staff test | A score could wait in the tablet if the child closed it within a second | Sent at once |
| Offline test | The class-code box flashed before the names appeared | Waits until it knows |
| http test | "Save for offline" was offered at addresses where browsers forbid it | Explains why instead |
| Screenshots | The player's buttons covered the words in the videos | Words moved to the top |

Some failures were mistakes in the tests themselves, not in the app, and were corrected there. One matters: the step that waits until a child's work is sent did not really wait, so it proved less than it said. Walking through the demonstration script on a fresh copy showed this. The step now waits, touches nothing, and sees the work leave the tablet about 18 seconds after the server returns.

## Not tested

See [limitations.md](limitations.md). The main ones: real phones, a Raspberry Pi, Docker, Safari and Firefox, a screen reader, a real classroom.
