# The example lessons

Every subject in every class has one. Most are in `classes/class-01.json` to `class-10.json`, one file for each class. Change a file, then restart the app: the library updates itself and devices are told.

```json
{ "subject": "maths", "title": ["Count to five", "ಐದರವರೆಗೆ ಎಣಿಸೋಣ"], "summary": ["…", "…"], "cover": "mango",
  "pages": [ { "title": ["…", "…"], "art": "mango*3", "text": [ ["First sentence.", "ಮೊದಲ ವಾಕ್ಯ."] ] } ],
  "words": [ ["पुस्तकम्", "book", "ಪುಸ್ತಕ"] ],
  "quiz": [ { "q": ["…", "…"], "right": ["…", "…"], "wrong": [["…", "…"], ["…", "…"]] } ] }
```

| Part | Meaning |
|---|---|
| `["English", "ಕನ್ನಡ"]` | The same text in both languages. A single string is shown as it is, which is what the English, Kannada and Sanskrit books use |
| `cover`, `art` | Names of drawings from `web/src/ui/art.js`, separated by spaces. `mango*3` draws three. `'ಅ'` in quotes draws a letter card |
| `words` | Optional word list: the word, its meaning in English, its meaning in Kannada |
| `quiz` | Write the right answer under `right`. The app moves it to a different place for each question |

The animated lesson is made from the same pages, so it never disagrees with the chapter.

Eight longer lessons with activities are in `chapters/`. The two videos and the worksheet in `media/` are made by the programs in `tools/media`.

`npm test` fails if a class misses a subject, a drawing does not exist, a quiz does not have five questions, or a Kannada or Sanskrit lesson is not in its own script.

**These texts still need a teacher's eye.** No fluent reader of Kannada or Sanskrit has checked them.
