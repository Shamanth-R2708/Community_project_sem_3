# Demonstration script

There are two ways to show Pustaka. Practise the one you choose from start to finish.

## A. The live simulation (about 6 minutes)

1. `npm start`, then open <http://localhost:4000>.
2. Press **Live simulation** on the login page.
3. Press **Next** when you have finished talking about a step. **Back** repeats a step, **Restart** begins again, **Exit** returns to the login page.

It shows accounts, the access code, approval, a refused photo, an upload, a quiz, photos and videos, reading, a quiz being taken, the network being cut, both colour modes and the full reset. The teacher and the student are side by side. It uses a practice school, so nothing you see is kept.

## B. By hand (about 10 minutes)

Use two browser windows side by side, and keep the terminal in view.

1. **Accounts.** Left: Teacher, Create account, your own access code. Right: Student, Create account, the same code. Point at "Waiting for your teacher".
2. **Approval.** Left: Students, Approve. The right window opens by itself. Point at "Administrator" and the initials.
3. **Shelves.** Right: a class, a subject, a book, the chapter. Change between Kannada, English and both.
4. **Upload.** Right: leave the Mathematics shelf open. Left: Upload course material. Choose a photo first, to show that it is refused. Then a PDF. It appears on the right.
5. **Quiz.** Left: Create a quiz, and paste a Kannada question. Right: open the book and take it. Left: Results.
6. **Pull the plug.** Right: Save for offline. In the terminal press **Ctrl+C**. Reload the page and open the book. Nothing is faked: the server is not running.
7. **Start again** with `npm run serve`. A score made offline arrives in Results by itself.
8. **Dark mode**, then **Full reset** in the teacher's window. Type RESET. Both windows return to the login page.

## Questions you may get

**Why not use DIKSHA?** It is far larger, but it is built around central content. Here the school's own teachers put material on the shelf the same minute, and the library can run inside a school with no internet.

**Who stops a stranger from registering as a teacher?** On the school's own network, nobody: the brief lets any teacher register. On the internet, the library asks for an invite code that only teachers are given.

**Can a student cheat?** They could find the answers on the device, because marking must work offline. They cannot send a false score, because the server marks the answers again.

**What if two children use one tablet offline?** Each has a separate record. Both are sent, each to the right child.

**What did you not finish?** Read [limitations.md](limitations.md) before the review, and answer honestly.
