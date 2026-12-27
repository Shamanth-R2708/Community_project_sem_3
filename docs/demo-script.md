# Demonstration script

About ten minutes. Practise it once from start to finish.

## Before

```
npm install
npm run demo
```

- Use two browser windows side by side: a normal one for the student, narrow like a phone, and a private one for the teacher.
- Keep the terminal in view. Stopping the server there is the best moment of the show.
- To start again with fresh data: `npm run reset`, then `npm run demo`.

## 1. The shelf (1 min)

Open `http://localhost:4000`. It opens in Kannada. Choose Class 5, switch to English and back.

> "Kannada comes first. Nobody needs an account to read."

## 2. A child signs in (1 min)

**Sign in**, class code `KERE5A`, touch **Asha M.**, then mango, fish, kite, drum.

> "One tablet serves a class. A child who cannot type a password can remember four pictures."

## 3. Read (2 min)

Open **Sharing a holige**, then the book. Choose **Both**. Tap a dotted word. On page 2, change the parts and the coloured parts.

## 4. Save, then pull the plug (3 min)

1. Open **The journey of a drop** and choose **Save for offline**. Point at the size.
2. In the terminal press **Ctrl+C**. The server is now off.
3. Reload the page. It opens, and says there is no internet.
4. Play the video. Take the quiz and get one wrong on purpose, to show the explanation.
5. The result page says the score is safe on this device.
6. Start the server again: `npm start`. Within about 20 seconds the message goes away and the score is sent.

> "Nothing was faked. The server was not running."

## 5. The teacher (2 min)

In the private window sign in as `savitha`, password `pustaka-demo`. Open **Class 5A**.

- Asha's new score is there, under **Students**.
- Under **Results**, "Which is the biggest?" was missed by 4 of 6, and all four chose 1/8.

> "The teacher sees more than marks. The results show that children think 1/8 is bigger than 1/3."

## 6. Knowledge sharing (1 min)

**My lessons**, **Make a quiz**: show the two languages and the "why" box. Say that the office checks a lesson before other schools get it, and that a school with no internet gets it by USB in a signed pack.

## Questions you may get

**Why not use DIKSHA?** It is far larger, but it is built around central content. Here the school's own teachers publish to their own class the same day, and the library can run inside a school with no internet.

**Can a student cheat?** They could find the answers on the device, because marking must work offline. These are practice quizzes, not exams. They cannot send a false score, because the server marks the answers again.

**What if two children use one tablet offline?** Each has a separate record and token. Both are sent, each to the right child.

**What if the tablet is lost?** Work not yet sent is lost with it. The teacher gives new pictures and the old sign-in stops working.

**What did you not finish?** Read [limitations.md](limitations.md) before the review, and answer honestly.
