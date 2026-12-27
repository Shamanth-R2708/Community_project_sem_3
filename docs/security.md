# Security

## What is protected, and from whom

| Threat | Answer |
|---|---|
| Somebody guesses a password | Five tries, then a five-minute lock, and a limit on each address. Hashes use bcrypt |
| A student calls the teacher's API directly | The server checks the role on every request, not only the screen |
| A student skips approval | A pending account can read nothing but its own status |
| A dangerous upload | The type is decided from the first bytes. Course material must be a PDF. Files are served with a policy that lets nothing in them run |
| Another website acts through a logged-in browser (CSRF) | There are no cookies to misuse. The page adds the token itself |
| Script hidden in a title or quiz (XSS) | Text is never treated as HTML. A content security policy allows only our own scripts |
| A stolen token | A new password cancels it. The token in the address of a picture or video can only read files |
| Changed results | The server marks the answers itself and ignores any score it is sent |
| SQL injection | Every value is a parameter |
| The simulation reaching real data | It runs on tables of its own and is given no way to the real one |

## Accepted risks

These are choices, not oversights. Say them openly if asked.

- **Anybody who can open the app can register as a teacher**, as the project brief asks. Such a person could approve students or press Full reset. Keep the app on the school's network, and back it up. On the internet, set `TEACHER_INVITE`: teachers must then type that secret word to register.
- **Any teacher can do the full reset.** Typing RESET guards against accidents, not against ill will.
- **The token is in the window's storage, where a script could read it.** This is the price of two people side by side in one browser. The content security policy is what keeps foreign scripts out.
- **Quiz answers are on the device**, because marks must appear without internet. These are practice quizzes, not exams.
- **Saved books on a device are not encrypted.** The locked session is, with a key made from the password. A student's password may be only four characters, so that lock is weak against somebody with the tablet and some skill.
- **A saved book can be seen only after logging in**, but a person with technical skill and the device could read it from the browser's storage.

## Privacy

Pustaka stores a name, class, username, quiz answers, pages read and times. It stores no phone number, address, birth date or caste, and sends nothing to any other company: no analytics, no outside fonts, no advertisements.

A real school should get consent from parents, as India's Digital Personal Data Protection Act, 2023 asks for children's data. The app has no screen for this.

## Checked

`tests/server/accounts.test.js` tries a student against every teacher action. `npm audit` reports no known faults in the packages the server runs. It reports four of moderate severity in tools used only while building. No outside person has tested the security.
