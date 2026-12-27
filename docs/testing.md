# Tests and measurements

Run on 27 and 28 December 2026 on a Windows 11 laptop with Node.js 24.20 and Microsoft Edge. All people in the tests are made up.

| Set | Command | Result |
|---|---|---|
| Rules and server | `npm test` | 31 of 31 pass |
| The server tests on a real PostgreSQL 19 | `TEST_DATABASE_URL=… node --test tests/server/<file>`, with an empty database for each file | 22 of 22 pass |
| The real app in a real browser | `npm run test:e2e` | 18 of 18 pass |

## The acceptance steps

| Step | Result | Test |
|---|---|---|
| 1. A fresh start opens the login page, and both themes work | Pass | e2e/school |
| 2. Create a teacher, set a code, create a student with it, approve, log in twice | Pass | e2e/school |
| 3. With both windows open, a PDF, a quiz and a video each appear live | Pass | e2e/school |
| 4. An image uploaded as course material is refused | Pass | e2e/school, server/content |
| 5. Quizzes of 2 or 11 questions are refused. Kannada, Sanskrit and Hindi display correctly | Pass | e2e/school, server/content |
| 6. A saved item opens with the network off | Pass | e2e/offline |
| 7. The simulation runs from start to finish, with Back, Restart and Exit | Pass, in English on a laptop screen and in Kannada on a phone screen | e2e/simulation |
| 8. Full reset leaves a clean app | Pass | e2e/school, server/work |

## How offline is tested

The test does not pretend. It kills the server process, the way a power cut would, then reloads the app, opens a saved PDF, plays a video, takes a quiz, logs out and logs in again. Then it starts the server and looks at the teacher's screen to see that the score arrived. See [`tests/e2e/offline.test.js`](../tests/e2e/offline.test.js).

## Speed and data

Every byte went through a program that limits the line and adds delay, with the processor slowed four times. One run each. Repeat with `node tools/measure.js`.

| Step | Slow 3G (400 kbit/s) | 4G (4 Mbit/s) |
|---|---|---|
| First visit ever, until the login page | 6.5 s | 1.2 s |
| Log in, until the shelves appear | 2.5 s | 1.0 s |
| Open the app again | 0.6 s | 0.5 s |
| Open a chapter for the first time | 1.1 s | 0.5 s |
| Open it again | 0.3 s | 0.2 s |
| Save a book with its video (690 KB) | 19.5 s | 3.2 s |

The first visit takes about 750 KB in all, once. After that, opening the app takes about 7 KB.

## A whole class at once

40 requests at the same moment, with the built-in database. Repeat with `node tools/crowd.js`.

| Step | Middle | Slowest |
|---|---|---|
| Log in | 2.2 s | 2.2 s |
| Open the library | 310 ms | 320 ms |
| Hand in a quiz | 69 ms | 129 ms |

A new quiz reached all 40 open screens well within a second. Logging in is slow on purpose: that is the cost of hashing passwords safely. A Raspberry Pi will be slower.

## Accessibility and screen sizes

[axe](https://github.com/dequelabs/axe-core) checked every page in four combinations: 390 pixels in English and light, 360 in Kannada and dark, 820 in Kannada and light, and 1366 in English and dark. It finds no faults, and no page is wider than the screen. Tools like this find only part of the problems. Nobody has tried the app with a screen reader yet.

## What the tests found

Problems that were real, and are fixed:

| Found by | Problem | Now |
|---|---|---|
| The report that started this version | Logging in said "wrong password" for an account that had never existed | The app says there is no such account and offers to create it |
| Offline test | A student who was approved but had not logged in again was shown as pending when the server was off | The approval is kept on the device |
| Upgrade test | A browser with the first version installed kept showing it until the page was reloaded | The new version takes over in about three seconds |
| Two-window test | After a full reset the second window stayed logged in | Each window remembers which school it belongs to |
| Simulation, Back | Send was pressed before the PDF had been checked | It waits for the file |
| Screenshots | On a tablet the title lay over the school | The scene is arranged for each size |

## Not tested

See [limitations.md](limitations.md). The main ones: real phones, a Raspberry Pi, Docker, Safari and Firefox, a screen reader, a real classroom.
