import { t, p, h, tip, activity, figure, svg, page, word, ask, same, INK, SUN, RED, PALE } from '../build.js';

const slice = (cx, cy, r, i, n, fill) => {
  const a = (k) => (k / n) * 2 * Math.PI - Math.PI / 2;
  const at = (k) => `${(cx + r * Math.cos(a(k))).toFixed(1)} ${(cy + r * Math.sin(a(k))).toFixed(1)}`;
  return `<path d="M${cx} ${cy}L${at(i)}A${r} ${r} 0 0 1 ${at(i + 1)}Z" fill="${fill}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;
};
const roti = (cx, cy, r, n, on) => Array.from({ length: n }, (_, i) => slice(cx, cy, r, i, n, i < on ? SUN : '#fff')).join('');

export default {
  id: 'c5-maths-fractions', grade: 5, subject: 'maths', number: 1,
  title: t('Sharing a holige', 'ಹೋಳಿಗೆ ಹಂಚೋಣ'),
  summary: t('Fractions: equal parts of one whole', 'ಭಿನ್ನರಾಶಿ: ಒಂದು ಪೂರ್ಣದ ಸಮ ಭಾಗಗಳು'),
  cover: svg('0 0 200 140', roti(100, 70, 56, 8, 5)),
  book: {
    pages: [
      page('Four friends, one holige', 'ನಾಲ್ವರು ಗೆಳೆಯರು, ಒಂದು ಹೋಳಿಗೆ',
        p('It is Ugadi. Four friends have one holige. Everyone must get the same amount, or there will be a fight!', 'ಇಂದು ಯುಗಾದಿ. ನಾಲ್ವರು ಗೆಳೆಯರ ಬಳಿ ಒಂದೇ ಹೋಳಿಗೆ ಇದೆ. ಎಲ್ಲರಿಗೂ ಸಮನಾಗಿ ಸಿಗಬೇಕು, ಇಲ್ಲದಿದ್ದರೆ ಜಗಳವೇ!'),
        figure('0 0 320 150', roti(80, 75, 60, 4, 1) + `<circle cx="240" cy="75" r="60" fill="${SUN}" stroke="${INK}" stroke-width="2"/>`,
          'Left: cut into 4 equal parts. Right: the whole holige.', 'ಎಡ: 4 ಸಮ ಭಾಗಗಳು. ಬಲ: ಪೂರ್ಣ ಹೋಳಿಗೆ.'),
        p('They cut it into **4 equal parts**. Each friend gets 1 part out of 4. We write this as **1/4**. A number like this is called a [[fraction|fraction]].', 'ಅವರು ಅದನ್ನು **4 ಸಮ ಭಾಗ** ಮಾಡಿದರು. ಪ್ರತಿಯೊಬ್ಬರಿಗೂ 4 ರಲ್ಲಿ 1 ಭಾಗ. ಇದನ್ನು **1/4** ಎಂದು ಬರೆಯುತ್ತೇವೆ. ಇಂತಹ ಸಂಖ್ಯೆಯೇ [[fraction|ಭಿನ್ನರಾಶಿ]].'),
        tip('The parts must be equal. A big piece and three small pieces are 4 pieces, but not quarters.', 'ಭಾಗಗಳು ಸಮನಾಗಿರಬೇಕು. ಒಂದು ದೊಡ್ಡ ತುಂಡು ಮತ್ತು ಮೂರು ಚಿಕ್ಕ ತುಂಡುಗಳಾದರೆ ಅವು ಕಾಲು ಭಾಗಗಳಲ್ಲ.')),
      page('Top number, bottom number', 'ಮೇಲಿನ ಸಂಖ್ಯೆ, ಕೆಳಗಿನ ಸಂಖ್ಯೆ',
        p('In 3/8, the bottom number 8 is the [[denominator|denominator]]. It says how many equal parts the whole was cut into.', '3/8 ರಲ್ಲಿ ಕೆಳಗಿನ ಸಂಖ್ಯೆ 8 [[denominator|ಛೇದ]]. ಪೂರ್ಣವನ್ನು ಎಷ್ಟು ಸಮ ಭಾಗ ಮಾಡಿದ್ದೇವೆ ಎಂದು ಅದು ಹೇಳುತ್ತದೆ.'),
        p('The top number 3 is the [[numerator|numerator]]. It says how many of those parts we took.', 'ಮೇಲಿನ ಸಂಖ್ಯೆ 3 [[numerator|ಅಂಶ]]. ಅದರಲ್ಲಿ ಎಷ್ಟು ಭಾಗ ತೆಗೆದುಕೊಂಡಿದ್ದೇವೆ ಎಂದು ಅದು ಹೇಳುತ್ತದೆ.'),
        h('Make your own', 'ನೀವೇ ಮಾಡಿ ನೋಡಿ'),
        activity('fraction-bar', { parts: 8, taken: 3 })),
      page('Which is bigger?', 'ಯಾವುದು ದೊಡ್ಡದು?',
        p('Would you like 1/2 of a holige or 1/8? 8 is bigger than 2, but 1/8 is **smaller**. More parts means each part is smaller.', 'ನಿಮಗೆ ಹೋಳಿಗೆಯ 1/2 ಬೇಕೇ ಅಥವಾ 1/8 ಬೇಕೇ? 8 ಎಂಬುದು 2 ಕ್ಕಿಂತ ದೊಡ್ಡದು, ಆದರೆ 1/8 **ಚಿಕ್ಕದು**. ಭಾಗಗಳು ಹೆಚ್ಚಾದಷ್ಟೂ ಪ್ರತಿ ಭಾಗ ಚಿಕ್ಕದಾಗುತ್ತದೆ.'),
        figure('0 0 320 130', roti(80, 65, 55, 2, 1) + roti(240, 65, 55, 8, 1), 'One half and one eighth', 'ಅರ್ಧ ಮತ್ತು ಎಂಟನೇ ಒಂದು ಭಾಗ'),
        p('When the denominators are the same, compare the numerators: 5/8 is more than 3/8.', 'ಛೇದಗಳು ಒಂದೇ ಆಗಿದ್ದರೆ ಅಂಶಗಳನ್ನು ಹೋಲಿಸಿ: 5/8 ಎಂಬುದು 3/8 ಕ್ಕಿಂತ ಹೆಚ್ಚು.')),
      page('Different names, same amount', 'ಹೆಸರು ಬೇರೆ, ಪ್ರಮಾಣ ಒಂದೇ',
        p('Cut a holige into 2 and take 1. Cut another into 4 and take 2. You have the same amount! So 1/2 = 2/4. These are [[equivalent|equivalent fractions]].', 'ಒಂದು ಹೋಳಿಗೆಯನ್ನು 2 ಭಾಗ ಮಾಡಿ 1 ತೆಗೆದುಕೊಳ್ಳಿ. ಇನ್ನೊಂದನ್ನು 4 ಭಾಗ ಮಾಡಿ 2 ತೆಗೆದುಕೊಳ್ಳಿ. ಎರಡೂ ಸಮ! ಆದ್ದರಿಂದ 1/2 = 2/4. ಇವು [[equivalent|ಸಮಾನ ಭಿನ್ನರಾಶಿಗಳು]].'),
        figure('0 0 320 110', [1, 2, 4].map((k, r) => Array.from({ length: k * 2 }, (_, i) => `<rect x="${10 + i * (300 / (k * 2))}" y="${8 + r * 34}" width="${300 / (k * 2)}" height="26" fill="${i < k ? SUN : '#fff'}" stroke="${INK}" stroke-width="2"/>`).join('')).join(''),
          '1/2, 2/4 and 4/8 fill the same length', '1/2, 2/4 ಮತ್ತು 4/8 ಒಂದೇ ಉದ್ದವನ್ನು ತುಂಬುತ್ತವೆ'),
        tip('Multiply the top and the bottom by the same number and the amount does not change.', 'ಅಂಶ ಮತ್ತು ಛೇದ ಎರಡನ್ನೂ ಒಂದೇ ಸಂಖ್ಯೆಯಿಂದ ಗುಣಿಸಿದರೆ ಪ್ರಮಾಣ ಬದಲಾಗುವುದಿಲ್ಲ.')),
    ],
    glossary: {
      fraction: word('fraction', 'ಭಿನ್ನರಾಶಿ', 'A number that tells how many equal parts of a whole we have.', 'ಪೂರ್ಣದ ಎಷ್ಟು ಸಮ ಭಾಗಗಳಿವೆ ಎಂದು ಹೇಳುವ ಸಂಖ್ಯೆ.'),
      denominator: word('denominator', 'ಛೇದ', 'The bottom number: how many equal parts in all.', 'ಕೆಳಗಿನ ಸಂಖ್ಯೆ: ಒಟ್ಟು ಸಮ ಭಾಗಗಳು.'),
      numerator: word('numerator', 'ಅಂಶ', 'The top number: how many parts we are counting.', 'ಮೇಲಿನ ಸಂಖ್ಯೆ: ನಾವು ಎಣಿಸುವ ಭಾಗಗಳು.'),
      equivalent: word('equivalent fractions', 'ಸಮಾನ ಭಿನ್ನರಾಶಿಗಳು', 'Fractions that look different but are the same amount.', 'ನೋಡಲು ಬೇರೆಯಾದರೂ ಒಂದೇ ಪ್ರಮಾಣವಿರುವ ಭಿನ್ನರಾಶಿಗಳು.'),
    },
  },
  quiz: [
    ask('q1', t('A holige is cut into 6 equal parts. You eat 2. What fraction did you eat?', 'ಒಂದು ಹೋಳಿಗೆಯನ್ನು 6 ಸಮ ಭಾಗ ಮಾಡಲಾಗಿದೆ. ನೀವು 2 ತಿಂದಿರಿ. ಎಷ್ಟು ಭಾಗ ತಿಂದಿರಿ?'), same('6/2', '2/6', '2/4', '4/6'), 1,
      t('2 parts out of 6 equal parts is 2/6.', '6 ಸಮ ಭಾಗಗಳಲ್ಲಿ 2 ಭಾಗ ಎಂದರೆ 2/6.')),
    ask('q2', t('In 5/9, what does the 9 tell us?', '5/9 ರಲ್ಲಿ 9 ಏನು ಹೇಳುತ್ತದೆ?'),
      [t('How many parts we took', 'ಎಷ್ಟು ಭಾಗ ತೆಗೆದುಕೊಂಡೆವು'), t('How many equal parts in the whole', 'ಪೂರ್ಣದಲ್ಲಿ ಎಷ್ಟು ಸಮ ಭಾಗಗಳು'), t('How many are left', 'ಎಷ್ಟು ಉಳಿದಿವೆ')], 1,
      t('The bottom number, the denominator, is the number of equal parts in the whole.', 'ಕೆಳಗಿನ ಸಂಖ್ಯೆಯಾದ ಛೇದವು ಪೂರ್ಣದ ಸಮ ಭಾಗಗಳ ಸಂಖ್ಯೆ.')),
    ask('q3', t('Which is the biggest?', 'ಯಾವುದು ಅತಿ ದೊಡ್ಡದು?'), same('1/8', '1/3', '1/5', '1/10'), 1,
      t('Fewer parts means bigger parts, so 1/3 is the biggest here.', 'ಭಾಗಗಳು ಕಡಿಮೆಯಾದಷ್ಟೂ ಪ್ರತಿ ಭಾಗ ದೊಡ್ಡದು. ಆದ್ದರಿಂದ 1/3 ದೊಡ್ಡದು.')),
    ask('q4', t('Which one is equal to 1/2?', '1/2 ಕ್ಕೆ ಸಮನಾದುದು ಯಾವುದು?'), same('2/3', '3/5', '4/8', '1/4'), 2,
      t('4 is half of 8, so 4/8 = 1/2.', '8 ರ ಅರ್ಧ 4. ಆದ್ದರಿಂದ 4/8 = 1/2.')),
    ask('q5', t('Ravi ate 3/8 of a roti and Meena ate 5/8. How much was eaten in all?', 'ರವಿ ರೊಟ್ಟಿಯ 3/8 ತಿಂದ, ಮೀನಾ 5/8 ತಿಂದಳು. ಒಟ್ಟು ಎಷ್ಟು ತಿಂದರು?'),
      [t('Half the roti', 'ಅರ್ಧ ರೊಟ್ಟಿ'), t('The whole roti', 'ಪೂರ್ಣ ರೊಟ್ಟಿ'), t('Two rotis', 'ಎರಡು ರೊಟ್ಟಿ')], 1,
      t('3 parts and 5 parts make 8 parts. 8/8 is one whole.', '3 ಭಾಗ ಮತ್ತು 5 ಭಾಗ ಸೇರಿ 8 ಭಾಗ. 8/8 ಎಂದರೆ ಒಂದು ಪೂರ್ಣ.')),
  ],
};
