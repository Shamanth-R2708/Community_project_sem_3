# Limits and future work

## Not done, or not proved

- **No fluent reader has checked the Kannada.** It must be read by a Kannada teacher before children use it.
- **No school has used it yet.** There has been no pilot with real students or teachers.
- **Tested only on a Windows laptop** with Microsoft Edge, including at phone sizes and with the processor slowed four times. Not on a real Android phone, a 2 GB lab PC, or a Raspberry Pi. Safari and Firefox are untested.
- **The Docker files have not been run.** The https configuration has.
- **S3 storage** was tested against a stand-in, not against MinIO or R2.
- **There are eight chapters**, for Classes 5 to 7, in Mathematics, Science and Environmental Studies. They are original and follow common topics for these classes, but nobody has checked them against the Karnataka textbooks chapter by chapter. The other classes are empty until teachers add lessons.
- **The videos are silent**, with words on screen in both languages.

## Limits by design

- Teachers need a connection for the staff pages. Only text they are typing is kept through a break.
- Uploads are not shrunk on the device, except pictures. A teacher must compress a video first.
- PDFs are drawn as pictures, so a screen reader cannot read them inside the app. The file can be downloaded.
- Read-aloud needs a voice on the device. Many have English and no Kannada; the button is then hidden for Kannada.
- Questions have one right answer among 2 to 5 choices. No other kinds.
- One administrator level covers all schools in a library.
- An uploaded file cannot be edited. Delete it and upload again.
- If two people save lessons in the same instant on a busy server, a device could in theory miss one of them until it is next changed. This has not been seen.

## What could come next

1. A pilot in one school, with the Kannada checked first
2. Hindi, Tamil, Telugu and Urdu. Urdu also needs the layout turned right to left
3. Recorded voices for lessons, since many devices have no Kannada voice
4. More kinds of question: match, order, fill in
5. An administrator for each school
6. Moving a class up to the next year with its records
7. Lessons mapped to the official learning outcomes
8. A parents' consent form
