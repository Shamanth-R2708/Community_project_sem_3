import { t, p, h, tip, activity, figure, svg, page, word, ask, same, INK, SUN, RED, SKY, PALE, MUD } from '../build.js';
const cup = (x, y, f) => `<path d="M${x} ${y}h28l-4 34h-20z" fill="${f}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;
export default {
  id: 'c6-maths-ratio', grade: 6, subject: 'maths', number: 1,
  title: t('The perfect lemon sherbet', 'ರುಚಿಯಾದ ನಿಂಬೆ ಪಾನಕ'),
  summary: t('Ratio: comparing by how many times', 'ಅನುಪಾತ: ಎಷ್ಟು ಪಟ್ಟು ಎಂದು ಹೋಲಿಸುವುದು'),
  cover: svg('0 0 200 140', cup(38, 24, SUN) + [0, 1, 2].map((i) => cup(88 + i * 34, 24, SKY)).join('') + `<path d="M60 78h80l-10 50H70z" fill="${SUN}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><circle cx="100" cy="102" r="13" fill="#fff" stroke="${INK}" stroke-width="2"/><path d="M100 89v26M87 102h26M91 93l18 18M109 93l-18 18" stroke="${INK}" stroke-width="1.5"/>`),
  book: {
    pages: [
      page('Too sour!', 'ಅಯ್ಯೋ, ಹುಳಿ!',
        p('For the school fair, Imran mixes 1 cup of lemon syrup with 3 cups of water. It tastes perfect. Then 10 more guests arrive.', 'ಶಾಲಾ ಜಾತ್ರೆಗೆ ಇಮ್ರಾನ್ 1 ಲೋಟ ನಿಂಬೆ ಶರಬತ್ತಿಗೆ 3 ಲೋಟ ನೀರು ಬೆರೆಸಿದ. ರುಚಿ ಅದ್ಭುತ! ಆಗ ಇನ್ನೂ 10 ಅತಿಥಿಗಳು ಬಂದರು.'),
        p('He adds 2 more cups of syrup and 2 more cups of water. Now it is too sour! What went wrong?', 'ಅವನು ಇನ್ನೂ 2 ಲೋಟ ಶರಬತ್ತು, 2 ಲೋಟ ನೀರು ಸೇರಿಸಿದ. ಈಗ ತುಂಬಾ ಹುಳಿ! ಎಲ್ಲಿ ತಪ್ಪಾಯಿತು?'),
        figure('0 0 330 110', cup(8, 8, SUN) + [0, 1, 2].map((i) => cup(56 + i * 34, 8, SKY)).join('') + `<path d="M280 24l10 12 22-26" fill="none" stroke="#2e7d4f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`
          + [0, 1, 2].map((i) => cup(8 + i * 32, 64, SUN)).join('') + [0, 1, 2, 3, 4].map((i) => cup(114 + i * 32, 64, SKY)).join('') + `<path d="M286 70l22 22m0-22l-22 22" stroke="${RED}" stroke-width="5" stroke-linecap="round"/>`,
          'Top: 1 to 3, just right. Bottom: 3 to 5, too sour.', 'ಮೇಲೆ: 1 ಕ್ಕೆ 3, ಸರಿ. ಕೆಳಗೆ: 3 ಕ್ಕೆ 5, ತುಂಬಾ ಹುಳಿ.'),
        p('For every 1 cup of syrup there must be 3 cups of water. We write **1 : 3** and say "one is to three". This is a [[ratio|ratio]].', 'ಪ್ರತಿ 1 ಲೋಟ ಶರಬತ್ತಿಗೆ 3 ಲೋಟ ನೀರು ಇರಬೇಕು. ಇದನ್ನು **1 : 3** ಎಂದು ಬರೆದು "ಒಂದಕ್ಕೆ ಮೂರು" ಎನ್ನುತ್ತೇವೆ. ಇದೇ [[ratio|ಅನುಪಾತ]].')),
      page('Keep the taste', 'ರುಚಿ ಉಳಿಸೋಣ',
        p('To make more, multiply **both** numbers by the same amount. 1 : 3 becomes 2 : 6, or 5 : 15. The taste is the same because these are [[equivalent|equivalent ratios]].', 'ಹೆಚ್ಚು ಮಾಡಲು **ಎರಡೂ** ಸಂಖ್ಯೆಗಳನ್ನು ಒಂದೇ ಸಂಖ್ಯೆಯಿಂದ ಗುಣಿಸಿ. 1 : 3 ಎಂಬುದು 2 : 6 ಅಥವಾ 5 : 15 ಆಗುತ್ತದೆ. ಇವು [[equivalent|ಸಮಾನ ಅನುಪಾತಗಳು]], ಆದ್ದರಿಂದ ರುಚಿ ಒಂದೇ.'),
        h('Mix it yourself', 'ನೀವೇ ಬೆರೆಸಿ'),
        activity('ratio-mixer', { syrup: 1, water: 3 }),
        tip('Adding the same number to both sides changes the ratio. Multiplying does not.', 'ಎರಡೂ ಕಡೆ ಒಂದೇ ಸಂಖ್ಯೆಯನ್ನು ಕೂಡಿದರೆ ಅನುಪಾತ ಬದಲಾಗುತ್ತದೆ. ಗುಣಿಸಿದರೆ ಬದಲಾಗುವುದಿಲ್ಲ.')),
      page('Simplest form', 'ಸರಳ ರೂಪ',
        p('A class has 12 girls and 18 boys. The ratio is 12 : 18. Both can be divided by 6, so the [[simplest|simplest form]] is **2 : 3**. For every 2 girls there are 3 boys.', 'ಒಂದು ತರಗತಿಯಲ್ಲಿ 12 ಹುಡುಗಿಯರು, 18 ಹುಡುಗರು. ಅನುಪಾತ 12 : 18. ಎರಡನ್ನೂ 6 ರಿಂದ ಭಾಗಿಸಬಹುದು. ಆದ್ದರಿಂದ [[simplest|ಸರಳ ರೂಪ]] **2 : 3**. ಪ್ರತಿ 2 ಹುಡುಗಿಯರಿಗೆ 3 ಹುಡುಗರು.'),
        p('Order matters. Girls to boys is 2 : 3, but boys to girls is 3 : 2.', 'ಕ್ರಮ ಮುಖ್ಯ. ಹುಡುಗಿಯರಿಗೂ ಹುಡುಗರಿಗೂ 2 : 3, ಆದರೆ ಹುಡುಗರಿಗೂ ಹುಡುಗಿಯರಿಗೂ 3 : 2.'),
        p('And the units must match: compare 50 cm with 2 m as 50 cm : 200 cm, which is 1 : 4.', 'ಮಾನಗಳೂ ಒಂದೇ ಇರಬೇಕು: 50 ಸೆಂ.ಮೀ ಮತ್ತು 2 ಮೀ ಹೋಲಿಸುವಾಗ 50 ಸೆಂ.ಮೀ : 200 ಸೆಂ.ಮೀ, ಅಂದರೆ 1 : 4.')),
    ],
    glossary: {
      ratio: word('ratio', 'ಅನುಪಾತ', 'A way to compare two amounts of the same kind by division.', 'ಒಂದೇ ಬಗೆಯ ಎರಡು ಪ್ರಮಾಣಗಳನ್ನು ಭಾಗಾಕಾರದ ಮೂಲಕ ಹೋಲಿಸುವ ವಿಧಾನ.'),
      equivalent: word('equivalent ratios', 'ಸಮಾನ ಅನುಪಾತಗಳು', 'Ratios that show the same comparison, like 1 : 3 and 2 : 6.', 'ಒಂದೇ ಹೋಲಿಕೆಯನ್ನು ತೋರಿಸುವ ಅನುಪಾತಗಳು. ಉದಾ: 1 : 3 ಮತ್ತು 2 : 6.'),
      simplest: word('simplest form', 'ಸರಳ ರೂಪ', 'When no number bigger than 1 divides both sides.', '1 ಕ್ಕಿಂತ ದೊಡ್ಡ ಯಾವ ಸಂಖ್ಯೆಯೂ ಎರಡೂ ಕಡೆಯನ್ನು ಭಾಗಿಸದ ರೂಪ.'),
    },
  },
  quiz: [
    ask('q1', t('Syrup to water is 1 : 3. How much water for 4 cups of syrup?', 'ಶರಬತ್ತು ಮತ್ತು ನೀರಿನ ಅನುಪಾತ 1 : 3. 4 ಲೋಟ ಶರಬತ್ತಿಗೆ ಎಷ್ಟು ಲೋಟ ನೀರು?'), same('6', '7', '12'), 2, t('4 times the syrup needs 4 times the water: 4 × 3 = 12.', 'ಶರಬತ್ತು 4 ಪಟ್ಟಾದರೆ ನೀರೂ 4 ಪಟ್ಟು: 4 × 3 = 12.')),
    ask('q2', t('What is 10 : 15 in simplest form?', '10 : 15 ರ ಸರಳ ರೂಪ ಯಾವುದು?'), same('2 : 3', '5 : 10', '1 : 5'), 0, t('Divide both by 5.', 'ಎರಡನ್ನೂ 5 ರಿಂದ ಭಾಗಿಸಿ.')),
    ask('q3', t('Which ratio is equal to 3 : 4?', '3 : 4 ಕ್ಕೆ ಸಮನಾದ ಅನುಪಾತ ಯಾವುದು?'), same('4 : 5', '6 : 8', '9 : 16'), 1, t('Multiply both by 2 to get 6 : 8.', 'ಎರಡನ್ನೂ 2 ರಿಂದ ಗುಣಿಸಿದರೆ 6 : 8.')),
    ask('q4', t('There are 8 cows and 2 goats. What is the ratio of goats to cows?', '8 ಹಸು, 2 ಮೇಕೆ ಇವೆ. ಮೇಕೆಗಳಿಗೂ ಹಸುಗಳಿಗೂ ಇರುವ ಅನುಪಾತ?'), same('4 : 1', '1 : 4', '1 : 6'), 1, t('Goats come first: 2 : 8, which is 1 : 4.', 'ಮೇಕೆ ಮೊದಲು: 2 : 8, ಅಂದರೆ 1 : 4.')),
    ask('q5', t('What is the ratio of 25 paise to 1 rupee?', '25 ಪೈಸೆಗೂ 1 ರೂಪಾಯಿಗೂ ಇರುವ ಅನುಪಾತ?'), same('25 : 1', '1 : 25', '1 : 4'), 2, t('Use the same unit: 25 paise : 100 paise = 1 : 4.', 'ಒಂದೇ ಮಾನ ಬಳಸಿ: 25 ಪೈಸೆ : 100 ಪೈಸೆ = 1 : 4.')),
  ],
};
