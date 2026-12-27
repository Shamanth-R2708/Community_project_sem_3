import { sample, photo } from './driver.js';

// Each step is one press of Next. `show` says whose screen matters: both when
// something travels from one to the other. `words` are [English, Kannada].
const T = 'teacher', S = 'student';
const QUIZ = [
  ['Ten rupees and fifty paise is written as', '₹10.50', '₹1050', '₹10.05'],
  ['ಒಂದು ರೂಪಾಯಿಯಲ್ಲಿ ಎಷ್ಟು ಪೈಸೆ?', '100 ಪೈಸೆ', '10 ಪೈಸೆ', '50 ಪೈಸೆ'],
  ['विद्या किं ददाति?', 'विनयम्', 'धनम्', 'फलम्'],
];
export const steps = [
  {
    show: 'both', title: ['Two people, two screens', 'ಇಬ್ಬರು, ಎರಡು ಪರದೆ'],
    words: ['One screen belongs to a teacher, the other to a student. This is the real app, working on a practice school that disappears when you leave. Nothing here touches your real data.', 'ಒಂದು ಪರದೆ ಶಿಕ್ಷಕರದು, ಇನ್ನೊಂದು ವಿದ್ಯಾರ್ಥಿಯದು. ಇದು ನಿಜವಾದ ಆ್ಯಪ್, ಆದರೆ ನೀವು ಹೊರಟಾಗ ಮಾಯವಾಗುವ ಅಭ್ಯಾಸ ಶಾಲೆಯಲ್ಲಿ ನಡೆಯುತ್ತದೆ. ನಿಮ್ಮ ನಿಜವಾದ ಮಾಹಿತಿಗೆ ಏನೂ ಆಗುವುದಿಲ್ಲ.'],
    async run(d) { await d.see(T, 'submit'); await d.see(S, 'submit'); },
  },
  {
    show: T, title: ['A teacher creates an account', 'ಶಿಕ್ಷಕರು ಖಾತೆ ತೆರೆಯುತ್ತಾರೆ'],
    words: ['The teacher chooses their own access code. Students will need it to ask for a place.', 'ಶಿಕ್ಷಕರು ತಮ್ಮದೇ ಪ್ರವೇಶ ಕೋಡ್ ಆರಿಸುತ್ತಾರೆ. ಸೇರಲು ಕೇಳುವ ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ಅದು ಬೇಕು.'],
    async run(d) {
      await d.click(T, 'role-teacher'); await d.click(T, 'join');
      await d.type(T, 'input[name=name]', 'Meera Rao'); await d.type(T, 'input[name=username]', 'meera'); await d.type(T, 'input[name=password]', 'practice-school'); await d.type(T, 'input[name=code]', 'MEERA5');
      await d.click(T, 'submit'); await d.see(T, 'my-code');
    },
  },
  {
    show: S, title: ['A student asks to join', 'ವಿದ್ಯಾರ್ಥಿ ಸೇರಲು ಕೇಳುತ್ತಾರೆ'],
    words: ['The student uses the teacher’s code and picks a class. Now they wait: nobody gets in without a teacher’s approval.', 'ವಿದ್ಯಾರ್ಥಿ ಶಿಕ್ಷಕರ ಕೋಡ್ ಬರೆದು ತರಗತಿ ಆರಿಸುತ್ತಾರೆ. ಈಗ ಕಾಯಬೇಕು: ಶಿಕ್ಷಕರ ಒಪ್ಪಿಗೆ ಇಲ್ಲದೆ ಯಾರಿಗೂ ಪ್ರವೇಶ ಇಲ್ಲ.'],
    async run(d) {
      await d.click(S, 'role-student'); await d.click(S, 'join');
      await d.type(S, 'input[name=name]', 'ಆಶಾ ಗೌಡ'); await d.type(S, 'input[name=username]', 'asha'); await d.type(S, 'input[name=password]', 'kite'); await d.type(S, 'select[name=grade]', '5'); await d.type(S, 'input[name=code]', 'MEERA5');
      await d.click(S, 'submit'); await d.see(S, 'pending');
    },
  },
  {
    show: 'both', title: ['The teacher approves', 'ಶಿಕ್ಷಕರು ಒಪ್ಪುತ್ತಾರೆ'],
    words: ['The request is already on the teacher’s screen. Watch the student’s screen when Approve is pressed. One approval is enough for good, and the student can see who gave it: Administrator: MR.', 'ಕೋರಿಕೆ ಆಗಲೇ ಶಿಕ್ಷಕರ ಪರದೆಯಲ್ಲಿದೆ. “ಒಪ್ಪಿ” ಒತ್ತಿದಾಗ ವಿದ್ಯಾರ್ಥಿಯ ಪರದೆ ನೋಡಿ. ಒಮ್ಮೆ ಒಪ್ಪಿದರೆ ಸಾಕು. ಯಾರು ಒಪ್ಪಿದರು ಎಂಬುದು ವಿದ್ಯಾರ್ಥಿಗೆ ಕಾಣುತ್ತದೆ: ನಿರ್ವಾಹಕರು: MR.'],
    async run(d) { await d.click(T, 'see-requests'); await d.click(T, 'approve'); await d.see(S, 'admin'); await d.pause(900); },
  },
  {
    show: S, title: ['Finding a book', 'ಪುಸ್ತಕ ಹುಡುಕುವುದು'],
    words: ['Class, then subject shelf, then book. Every subject has one colour everywhere. Every class from 1 to 10 already has example lessons.', 'ತರಗತಿ, ನಂತರ ವಿಷಯದ ಕಪಾಟು, ನಂತರ ಪುಸ್ತಕ. ಪ್ರತಿ ವಿಷಯಕ್ಕೂ ಎಲ್ಲೆಡೆ ಒಂದೇ ಬಣ್ಣ. 1ರಿಂದ 10ನೇ ತರಗತಿವರೆಗೂ ಮಾದರಿ ಪಾಠಗಳಿವೆ.'],
    async run(d) { await d.click(S, 'grade-5'); await d.click(S, 'shelf-maths'); await d.see(S, 'book-example'); await d.pause(700); },
  },
  {
    show: T, title: ['Only PDFs can be course material', 'ಪಠ್ಯ ಸಾಮಗ್ರಿ PDF ಮಾತ್ರ'],
    words: ['The teacher picks a class and a subject and names the document. A photo is refused, with the reason and the right place for it.', 'ಶಿಕ್ಷಕರು ತರಗತಿ, ವಿಷಯ ಆರಿಸಿ ದಾಖಲೆಗೆ ಹೆಸರು ಕೊಡುತ್ತಾರೆ. ಚಿತ್ರ ಹಾಕಿದರೆ ಒಪ್ಪುವುದಿಲ್ಲ, ಕಾರಣವನ್ನೂ ಹೇಳುತ್ತದೆ.'],
    async run(d) {
      await d.click(T, 'nav-home'); await d.click(T, 'go-upload');
      await d.type(T, 'select[name=grade]', '5'); await d.type(T, 'select[name=subject]', 'maths'); await d.type(T, 'input[name=title]', 'Decimals at the market');
      await d.files(T, 'input[type=file]', [await photo('mango*3 scale', 'market.png')]); await d.see(T, '[role=alert]'); await d.pause(900);
    },
  },
  {
    show: 'both', title: ['A book arrives by itself', 'ಪುಸ್ತಕ ತಾನಾಗಿ ಬರುತ್ತದೆ'],
    words: ['Now the teacher chooses the PDF. The student is looking at the shelf and touches nothing: the new book simply appears.', 'ಈಗ ಶಿಕ್ಷಕರು PDF ಆರಿಸುತ್ತಾರೆ. ವಿದ್ಯಾರ್ಥಿ ಕಪಾಟು ನೋಡುತ್ತಿದ್ದಾರೆ, ಏನೂ ಮುಟ್ಟುವುದಿಲ್ಲ: ಹೊಸ ಪುಸ್ತಕ ತಾನಾಗಿ ಬರುತ್ತದೆ.'],
    async run(d) { await d.files(T, 'input[type=file]', [await sample('worksheet.pdf', 'application/pdf', 'decimals.pdf')]); await d.see(T, 'chosen'); await d.click(T, 'main [data-sim=send]'); await d.see(T, 'add-quiz'); (await d.see(S, 'book-new')).scrollIntoView({ block: 'center' }); await d.pause(1200); },
  },
  {
    show: T, title: ['Making a quiz', 'ರಸಪ್ರಶ್ನೆ ಮಾಡುವುದು'],
    words: ['Three to ten questions, three choices each, one marked right. English, Kannada and Sanskrit can sit in the same quiz.', '3ರಿಂದ 10 ಪ್ರಶ್ನೆ, ಪ್ರತಿಯೊಂದಕ್ಕೂ 3 ಆಯ್ಕೆ, ಒಂದು ಸರಿ ಉತ್ತರ. ಇಂಗ್ಲಿಷ್, ಕನ್ನಡ, ಸಂಸ್ಕೃತ ಒಂದೇ ರಸಪ್ರಶ್ನೆಯಲ್ಲಿ ಇರಬಹುದು.'],
    async run(d) {
      await d.click(T, 'add-quiz');
      for (const [i, [q, ...options]] of QUIZ.entries()) {
        await d.type(T, `[name=q${i + 1}]`, q);
        for (const [j, o] of options.entries()) await d.type(T, `[name=q${i + 1}${'abc'[j]}]`, o);
        await d.click(T, 'input[type=radio]', i * 3);
      }
    },
  },
  {
    show: 'both', title: ['The quiz reaches the student', 'ರಸಪ್ರಶ್ನೆ ವಿದ್ಯಾರ್ಥಿಗೆ ತಲುಪುತ್ತದೆ'],
    words: ['The student opens the new book. The quiz drops into place as the teacher saves it.', 'ವಿದ್ಯಾರ್ಥಿ ಹೊಸ ಪುಸ್ತಕ ತೆರೆಯುತ್ತಾರೆ. ಶಿಕ್ಷಕರು ಉಳಿಸಿದ ಕೂಡಲೇ ರಸಪ್ರಶ್ನೆ ಕಾಣುತ್ತದೆ.'],
    async run(d) { await d.click(S, 'book-new'); await d.see(S, 'read'); await d.click(T, 'save-quiz'); (await d.see(S, 'quiz-new')).scrollIntoView({ block: 'center' }); await d.pause(1200); },
  },
  {
    show: 'both', title: ['Photos and videos', 'ಚಿತ್ರ ಮತ್ತು ವಿಡಿಯೊಗಳು'],
    words: ['This is the one place for pictures. The teacher adds a photo and a video to the book, and both appear on the student’s screen.', 'ಚಿತ್ರಗಳಿಗೆ ಇದೊಂದೇ ಜಾಗ. ಶಿಕ್ಷಕರು ಪುಸ್ತಕಕ್ಕೆ ಒಂದು ಚಿತ್ರ, ಒಂದು ವಿಡಿಯೊ ಸೇರಿಸುತ್ತಾರೆ. ಎರಡೂ ವಿದ್ಯಾರ್ಥಿಯ ಪರದೆಯಲ್ಲಿ ಕಾಣುತ್ತವೆ.'],
    async run(d) {
      await d.click(S, 'photos'); await d.click(T, 'photos'); await d.click(T, 'add-media');
      await d.files(T, 'dialog input[type=file]', [await photo('mango*5 people', 'Mango market.png'), await sample('fractions.mp4', 'video/mp4', 'Sharing equally.mp4')]);
      await d.click(T, 'dialog [data-sim=send]'); await d.see(S, 'media-new', 1); await d.pause(900); await d.click(S, 'media-new'); await d.click(S, 'media-next'); await d.pause(900);
    },
  },
  {
    show: S, title: ['Reading', 'ಓದುವುದು'],
    words: ['The PDF opens inside the app, on any device. Example chapters are turned page by page in Kannada, English or both.', 'PDF ಯಾವುದೇ ಸಾಧನದಲ್ಲಿ ಆ್ಯಪ್ ಒಳಗೇ ತೆರೆಯುತ್ತದೆ. ಮಾದರಿ ಪಾಠಗಳನ್ನು ಕನ್ನಡ, ಇಂಗ್ಲಿಷ್ ಅಥವಾ ಎರಡರಲ್ಲೂ ಪುಟ ತಿರುವಿ ಓದಬಹುದು.'],
    async run(d) { await d.click(S, 'back'); await d.click(S, 'back'); await d.click(S, 'read'); await d.see(S, 'canvas'); await d.pause(1300); },
  },
  {
    show: 'both', title: ['Taking the quiz', 'ರಸಪ್ರಶ್ನೆ ಆಡುವುದು'],
    words: ['The student moves with Previous and Next, and sees the score and the right answers at the end. The teacher sees the result at once, with the questions that need teaching again.', 'ವಿದ್ಯಾರ್ಥಿ “ಹಿಂದಿನದು”, “ಮುಂದೆ” ಒತ್ತಿ ಸಾಗುತ್ತಾರೆ. ಕೊನೆಯಲ್ಲಿ ಅಂಕ, ಸರಿ ಉತ್ತರ ಕಾಣುತ್ತವೆ. ಯಾವುದನ್ನು ಮತ್ತೆ ಕಲಿಸಬೇಕು ಎಂಬುದು ಶಿಕ್ಷಕರಿಗೆ ಕೂಡಲೇ ಗೊತ್ತಾಗುತ್ತದೆ.'],
    async run(d) {
      await d.click(T, 'nav-results'); await d.click(S, 'back'); await d.click(S, 'quiz-new');
      await d.click(S, 'option-0'); await d.click(S, 'next'); await d.click(S, 'option-1'); await d.click(S, 'prev'); await d.click(S, 'next'); await d.click(S, 'next'); await d.click(S, 'option-0'); await d.click(S, 'finish');
      await d.see(S, 'score'); await d.see(T, 'table'); await d.pause(1200);
    },
  },
  {
    show: S, title: ['With the network off', 'ಇಂಟರ್ನೆಟ್ ಇಲ್ಲದಾಗ'],
    words: ['The student saves the book. Then we cut the network. The book, its quiz and its video still open, marked “From this device”.', 'ವಿದ್ಯಾರ್ಥಿ ಪುಸ್ತಕ ಉಳಿಸುತ್ತಾರೆ. ಆಮೇಲೆ ನಾವು ಇಂಟರ್ನೆಟ್ ಕಡಿಯುತ್ತೇವೆ. ಆದರೂ ಪುಸ್ತಕ, ರಸಪ್ರಶ್ನೆ, ವಿಡಿಯೊ ತೆರೆಯುತ್ತವೆ.'],
    async run(d) { await d.click(S, 'back'); await d.click(S, 'save-offline'); await d.see(S, 'view-offline'); d.cut(S, true); await d.pause(1300); await d.click(S, 'view-offline'); await d.see(S, 'from-device'); await d.see(S, 'canvas'); await d.pause(1500); },
  },
  {
    show: 'both', title: ['Light and dark', 'ಬೆಳಕು ಮತ್ತು ಕತ್ತಲೆ'],
    words: ['The network is back. Each person has their own switch for bright classrooms and dim evenings, and the app remembers it for them.', 'ಇಂಟರ್ನೆಟ್ ಮರಳಿ ಬಂತು. ಬೆಳಕಿನ ತರಗತಿಗೂ ಸಂಜೆಯ ಮಂದ ಬೆಳಕಿಗೂ ಪ್ರತಿಯೊಬ್ಬರಿಗೂ ತಮ್ಮದೇ ಬಣ್ಣ. ಆ್ಯಪ್ ಅದನ್ನು ನೆನಪಿಡುತ್ತದೆ.'],
    async run(d) { d.cut(S, false); await d.click(S, 'nav-home'); await d.click(S, 'theme'); await d.click(T, 'nav-home'); await d.pause(700); await d.click(T, 'theme'); await d.pause(900); await d.click(T, 'theme'); },
  },
  {
    show: 'both', title: ['Starting a new year', 'ಹೊಸ ವರ್ಷದ ಆರಂಭ'],
    words: ['Full reset clears every upload, quiz, photo, offline copy and account, and keeps the examples. The teacher must type RESET. Both screens go back to the login page.', 'ಪೂರ್ಣ ಮರುಹೊಂದಿಕೆ ಎಲ್ಲ ಕಡತ, ರಸಪ್ರಶ್ನೆ, ಚಿತ್ರ, ಆಫ್‌ಲೈನ್ ಪ್ರತಿ, ಖಾತೆಗಳನ್ನು ಅಳಿಸುತ್ತದೆ; ಮಾದರಿ ಪಾಠಗಳು ಉಳಿಯುತ್ತವೆ. ಶಿಕ್ಷಕರು RESET ಎಂದು ಬರೆಯಲೇಬೇಕು. ಎರಡೂ ಪರದೆ ಲಾಗಿನ್ ಪುಟಕ್ಕೆ ಹೋಗುತ್ತವೆ.'],
    async run(d) { await d.click(T, 'reset'); await d.type(T, 'reset-word', 'RESET'); await d.click(T, 'reset-yes'); await d.see(T, 'submit'); await d.see(S, 'submit'); await d.pause(600); },
  },
  {
    show: 'both', title: ['That is the whole of it', 'ಇಷ್ಟೇ!'],
    words: ['Press Restart to show it again, Back to repeat a step, or Exit to begin with the real app.', 'ಮತ್ತೆ ತೋರಿಸಲು “ಮೊದಲಿನಿಂದ”, ಒಂದು ಹಂತ ಮತ್ತೆ ನೋಡಲು “ಹಿಂದೆ”, ನಿಜವಾದ ಆ್ಯಪ್ ಬಳಸಲು “ಹೊರಗೆ” ಒತ್ತಿ.'],
    async run() { /* the last word */ },
  },
];
