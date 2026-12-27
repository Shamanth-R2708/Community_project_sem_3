# Pustaka · ಪುಸ್ತಕ

A digital library for government schools that keeps working when the internet does not. Books, videos and quizzes for Classes 1 to 8, in Kannada and English.

| | | |
|---|---|---|
| ![The Class 5 shelf in Kannada](docs/screenshots/01-home-kannada.png) | ![A quiz marked with no internet](docs/screenshots/10-quiz-offline.png) | ![Which questions the class missed](docs/screenshots/14-teacher-results.png) |

Community Project (25BCBPR308), topic 39. It supports UN Sustainable Development Goal 4, Quality Education.

## Run it

You need [Node.js](https://nodejs.org) 22.12 or newer. Nothing else: the database is built in.

```
npm install
npm run demo
```

Open <http://localhost:4000>. The demonstration school has made-up people in it:

| Sign in as | With |
|---|---|
| Student | Class code `KERE5A`, any name, then the pictures mango, fish, kite, drum |
| Teacher | `savitha`, password `pustaka-demo` |
| Office (administrator) | `headmaster`, password `pustaka-demo` |

To see it work offline: open a chapter, choose **Save for offline**, then stop the server with Ctrl+C and reload the page. [docs/demo-script.md](docs/demo-script.md) is a ten-minute tour.

## What it does

**Students** read side by side in Kannada and English, tap a word to see what it means, try things out inside the lesson, watch short videos, and take quizzes that explain each answer at once. They sign in with four pictures instead of a password, so one tablet can serve a whole class. A library card collects date stamps.

**Teachers** write notes, build quizzes in both languages, upload PDFs and videos, set work, and see which questions the class missed.

**The office** manages schools, classes and teachers, checks lessons before they go to every school, and carries lessons on a USB drive to schools with no internet at all.

## Commands

| Command | What it does |
|---|---|
| `npm run demo` | Builds the app and starts it with the demonstration school |
| `npm run build`, then `npm start` | Starts an empty library, and prints the first administrator's password |
| `npm run dev` | For changing the code: page at port 5173, server at port 4000 |
| `npm test` | Server and rules: 40 tests |
| `npm run test:e2e` | The real app in Microsoft Edge: 29 checks. Run `npm run build` first. `BROWSER_CHANNEL=chrome` uses Chrome |
| `npm run reset` | Empties the library on this computer |

Data is kept in a folder called `.pustaka` in your home folder, not in this project. Set `DATA_DIR` to move it.

## Put it in a school

[deploy/README.md](deploy/README.md) covers a school computer, a Raspberry Pi or a cloud server, with Docker, PostgreSQL and https. Browsers allow offline use only over **https** (or on the same computer), so do not skip that part.

## Documents

- [Requirements, use cases and rules](docs/requirements.md)
- [Architecture and offline sync](docs/architecture.md)
- [Database](docs/database.md)
- [Security](docs/security.md)
- [Tests and measurements](docs/testing.md)
- [Limits and future work](docs/limitations.md)
- [Demonstration script](docs/demo-script.md)
- [Screenshots](docs/screenshots)

## Where things are

```
server/    Express API, database, accounts, packs
web/src/   the app: pages (students), staff (teachers and office), lib (offline store and sync)
shared/    rules used by both sides: marking, stamps, picture PINs, languages
content/   the built-in books, quizzes, videos and worksheet
tests/     unit, server and browser tests
tools/     makes the media, icons, screenshots and measurements
deploy/    Docker, https and Raspberry Pi
```

To add a language, add it to `shared/languages.js` and add `web/src/locales/<code>.json` and `web/src/staff/staff-<code>.json`; import the second one in `web/src/staff/staff-common.jsx`. A test fails until every word is translated.

## Credits

The lessons, drawings, videos and quizzes were made for this project and are shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The typefaces are Baloo Tamma 2 and Anek Kannada by Ek Type (SIL Open Font License).
