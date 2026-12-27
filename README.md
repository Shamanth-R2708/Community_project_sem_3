# Pustaka · ಪುಸ್ತಕ

A digital library for government schools, Classes 1 to 10, that keeps working when the internet does not. Teachers put books, quizzes, photos and videos on the shelves, and students see them at once.

| | | |
|---|---|---|
| ![The login page](docs/screenshots/01-login-light.png) | ![The Class 5 shelves](docs/screenshots/05-class-5-shelves.png) | ![The guided simulation, teacher and student side by side](docs/screenshots/19-live-simulation.png) |

Community Project (25BCBPR308), topic 39. It supports UN Sustainable Development Goal 4, Quality Education.

## Run it

You need [Node.js](https://nodejs.org) 22.12 or newer. Nothing else: the database is built in.

```
npm install
npm start
```

Open <http://localhost:4000>. There are no ready-made accounts:

1. Choose **Teacher**, then **Create account**, and make up an access code.
2. In a second window choose **Student**, then **Create account**, and type that code.
3. Approve the student in the teacher's window. The student's window opens by itself.

To show it to somebody without making accounts, press **Live simulation** on the login page. It plays the whole story in 16 steps on a practice school and never touches real data.

## What it does

**Students** go from class to subject shelf to book, read the chapter or PDF, take the quiz, and look through photos and videos. Books saved for offline open with the network off, and quiz scores made offline are sent later.

**Teachers** approve students, upload PDFs, write quizzes of 3 to 10 questions in any script, add photos and videos, and see which questions the class missed. One red button clears the school for a new year.

**Every subject in every class** starts with an example chapter, a five-question quiz and a short animated lesson, all written for this project. They are plain data files: see [content/README.md](content/README.md).

The app is in English and Kannada, with a light and a dark mode that each person keeps.

## Commands

| Command | What it does |
|---|---|
| `npm start` | Builds the app and starts it |
| `npm run serve` | Starts it without building again |
| `npm run dev` | For changing the code: page at port 5173, server at port 4000 |
| `npm test` | Server and rules: 31 tests |
| `npm run test:e2e` | The real app in Microsoft Edge: 18 tests, about 9 minutes. Run `npm run build` first. `BROWSER_CHANNEL=chrome` uses Chrome |
| `npm run reset` | Empties the library on this computer. Stop the app first. The red button inside the app does the same |

Data is kept in a folder called `.pustaka-school` in your home folder, not in this project. Set `DATA_DIR` to move it.

## Put it in a school

Other devices on the same Wi-Fi can open `http://<this computer's address>:4000` straight away and get live updates. **Save for offline** on those devices needs https, because browsers insist on it. [deploy/README.md](deploy/README.md) shows how, and also how to put it on the internet with Render.

## Documents

- [Requirements, use cases and rules](docs/requirements.md)
- [Architecture, live sync and offline](docs/architecture.md)
- [Database](docs/database.md)
- [Security](docs/security.md)
- [Tests and measurements](docs/testing.md)
- [Limits and future work](docs/limitations.md)
- [Demonstration script](docs/demo-script.md)
- [Screenshots](docs/screenshots)

## Where things are

```
server/    Express API, database, accounts, live messages, practice schools
web/src/   the app: pages, teach (teacher's tools), sim (simulation), lib (offline store and sync), ui
shared/    rules used by both sides: subjects, limits, marking, stamps
content/   the example lessons, quizzes, videos and worksheet
tests/     unit, server and browser tests
tools/     makes the media, icons, screenshots and measurements
deploy/    Docker, https and Raspberry Pi
```

## Credits

The lessons, drawings, videos and quizzes were made for this project and are shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The typefaces are Baloo Tamma 2, Baloo 2, Anek Kannada and Anek Devanagari by Ek Type (SIL Open Font License).
