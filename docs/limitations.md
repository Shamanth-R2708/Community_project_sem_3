# Limits and future work

## Not done, or not proved

- **No fluent reader has checked the Kannada and Sanskrit.** A teacher of each must read them before children do.
- **No school has used it yet.** There has been no pilot.
- **Tested only on a Windows laptop** with Microsoft Edge, including at phone and tablet sizes. Not on a real phone, a 2 GB lab PC or a Raspberry Pi. Safari and Firefox are untested, and so is a screen reader.
- **The Docker files have not been run.**
- **The example lessons are short**, one for each subject in each class (Mathematics and EVS in Class 5 have two). They are original and follow common topics, but nobody has checked them against the Karnataka textbooks.
- **The example videos** are animated lessons shown by the app. Two are real video files. Reading aloud uses the device's own voices, and many devices have none for Kannada or Sanskrit; then the words are shown without sound.

## Limits by design

- Saving for offline needs https, or the computer the server runs on. Browsers insist on this. At a plain `http://192.168…` address everything else works.
- The first login on a device needs the server.
- Teachers need a connection to upload, write quizzes and approve.
- Videos are not shrunk before sending. A teacher must compress a very large one first.
- PDFs are drawn as pictures, so a screen reader cannot read them inside the app. The file can be downloaded.
- Questions have one right answer among three.
- One library is one school.

## Left out of the second version

The first version had picture PINs, an office account, set work with dates, bilingual notes and USB packs. The new brief replaced the accounts and the navigation, and these did not fit it any more. They are in the Git history at commit `9afebe1`.

## What could come next

1. A pilot in one school, with the Kannada and Sanskrit checked first
2. Approval of new teachers by a head teacher
3. Recorded voices for lessons
4. Moving a class up to the next year with its records
5. More kinds of question: match, order, fill in
6. Lessons mapped to the official learning outcomes
7. A parents' consent form
