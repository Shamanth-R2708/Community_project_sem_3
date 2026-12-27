# Security

## What is protected, and from whom

| Threat | Answer |
|---|---|
| A child opens a classmate's account | Picture PIN, five tries, then a five-minute lock |
| Someone guesses a teacher's password | The same lock, plus a limit on each address. Hashes use bcrypt |
| A stolen token | It sits in an httpOnly, SameSite=Strict cookie that scripts cannot read. A new PIN or password cancels it |
| Another website acts through a signed-in browser (CSRF) | SameSite=Strict, and a header that other sites cannot add |
| Script hidden in a lesson (XSS) | Lessons are data, never HTML. Drawings appear as images, where scripts do not run. A content security policy allows only our own scripts |
| A teacher looks at another class or school | The server checks every request. A class that is not yours answers "not found" |
| A dangerous upload | The type is decided from the bytes; only PDF, MP4 and MP3 pass; files are served in a sandbox |
| Changed results | The server marks the answers itself and ignores any score it is sent |
| A changed USB pack | Hashes and an Ed25519 signature. Unknown makers need a decision by the office |
| Someone denies what they did | A record that the database refuses to change |
| SQL injection | Every value is a parameter |
| A child's work appears under the next child | Every request names the child the page believes is signed in. If the cookie disagrees, the server treats the caller as a visitor |

How long a sign-in lasts: students 7 days, staff 12 hours. The token that only files a child's work lasts 60 days, for long periods offline.

## Accepted risks

These are choices, not oversights. Say them openly if asked.

- **Quiz answers are on the device.** Marks must appear without internet, so a determined student can find the answers. These are practice quizzes. Do not use them for exams.
- **Offline sign-in is a curtain, not a safe.** The device keeps a slow hash of the PIN (PBKDF2, 250,000 rounds). There are only 20,736 possible PINs, so a person with the tablet and some skill could work one out. What they would find is that child's quiz scores.
- **Data on the device is not encrypted.** The synopsis speaks of "client-side cryptographic isolation". What we have is a separate record for each child, opened by a hashed PIN. Encrypting it with a key made from so short a PIN would add little real protection.
- **The class list is public to anyone with the class code.** It shows the first name, one initial and the roll number. Change a leaked code by making a new class.
- **The school's own certificate** (LAN setup) must be trusted on each device. Its key must stay on the server.
- **The office can see everything.** There is one level of administrator, for all schools in one library.

## Privacy

Pustaka stores a child's name, class, roll number, quiz answers, pages read and times. It stores no phone number, address, photo, birth date or caste, and sends nothing to any other company: no analytics, no outside fonts, no advertisements. The record of changes keeps the network address of the person acting.

A real school should get consent from parents, as India's Digital Personal Data Protection Act, 2023 asks for children's data. The app has no screen for this.

## Checked

`tests/server/access.test.js` tries each role against what it must not do. `npm audit` reports no known faults in the packages the server runs. It reports four of moderate severity in tools used only while building (`glob` and `minimatch`, through `vite-plugin-pwa`). They never run in the school. No outside person has tested the security.
