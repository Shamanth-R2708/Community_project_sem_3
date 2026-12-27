import { t, p, h, tip, activity, figure, svg, page, word, ask, same, INK, SUN, RED, SKY, PALE, MUD } from '../build.js';
const line = (y, from, to, x0, step) => `<path d="M${x0 - 10} ${y}h${(to - from) * step + 20}" stroke="${INK}" stroke-width="2.5"/>` + Array.from({ length: to - from + 1 }, (_, i) => `<path d="M${x0 + i * step} ${y - 6}v12" stroke="${INK}" stroke-width="2"/><text x="${x0 + i * step}" y="${y + 24}" text-anchor="middle" font-family="sans-serif" font-size="13" fill="${from + i < 0 ? RED : INK}">${String(from + i).replace('-', '−')}</text>`).join('');
export default {
  id: 'c7-maths-integers', grade: 7, subject: 'maths', number: 1,
  title: t('Below the ground', 'ನೆಲದ ಕೆಳಗಿನ ಸಂಖ್ಯೆಗಳು'),
  summary: t('Integers: numbers on both sides of zero', 'ಪೂರ್ಣಾಂಕಗಳು: ಸೊನ್ನೆಯ ಎರಡೂ ಬದಿಯ ಸಂಖ್ಯೆಗಳು'),
  cover: svg('0 0 200 140', `<path d="M10 62h70v66h40V62h70" fill="none" stroke="${INK}" stroke-width="3"/><path d="M80 98h40v30H80z" fill="${SKY}" stroke="${INK}" stroke-width="2"/><path d="M78 62V22h44v40M100 22v52" fill="none" stroke="${INK}" stroke-width="3"/><path d="M92 74h16l-2 16H94z" fill="${SUN}" stroke="${INK}" stroke-width="2"/><g font-family="sans-serif" font-weight="700" font-size="16" fill="${INK}"><text x="140" y="42">+</text><text x="140" y="100" fill="${RED}">−</text><text x="140" y="68" font-size="13"> </text></g>`),
  book: {
    pages: [
      page('The well', 'ಬಾವಿ',
        p('Stand at the edge of a well. Ground level is 0. The top of the pulley is 3 m **above** the ground: +3. The water is 8 m **below** the ground: −8.', 'ಬಾವಿಯ ಅಂಚಿನಲ್ಲಿ ನಿಂತಿದ್ದೀರಿ. ನೆಲದ ಮಟ್ಟ 0. ರಾಟೆ ನೆಲದಿಂದ 3 ಮೀ **ಮೇಲೆ**: +3. ನೀರು ನೆಲದಿಂದ 8 ಮೀ **ಕೆಳಗೆ**: −8.'),
        p('Whole numbers, their negatives and zero together are called [[integer|integers]]: … −3, −2, −1, 0, 1, 2, 3 …', 'ಧನ ಸಂಖ್ಯೆಗಳು, ಋಣ ಸಂಖ್ಯೆಗಳು ಮತ್ತು ಸೊನ್ನೆ ಸೇರಿ [[integer|ಪೂರ್ಣಾಂಕಗಳು]]: … −3, −2, −1, 0, 1, 2, 3 …'),
        figure('0 0 340 60', line(20, -5, 5, 20, 30), 'The number line. Going right, numbers get bigger.', 'ಸಂಖ್ಯಾರೇಖೆ. ಬಲಕ್ಕೆ ಹೋದಂತೆ ಸಂಖ್ಯೆ ದೊಡ್ಡದಾಗುತ್ತದೆ.'),
        tip('−8 is smaller than −3. It is deeper in the well!', '−8 ಎಂಬುದು −3 ಕ್ಕಿಂತ ಚಿಕ್ಕದು. ಅದು ಬಾವಿಯಲ್ಲಿ ಇನ್ನೂ ಆಳದಲ್ಲಿದೆ!')),
      page('Adding on the line', 'ರೇಖೆಯ ಮೇಲೆ ಕೂಡೋಣ',
        p('A bucket is at −8. You pull it up 5 m. Where is it? Start at −8 and move 5 steps right: −8 + 5 = **−3**.', 'ಬಿಂದಿಗೆ −8 ರಲ್ಲಿದೆ. ನೀವು 5 ಮೀ ಮೇಲೆ ಎಳೆದಿರಿ. ಈಗ ಎಲ್ಲಿದೆ? −8 ರಿಂದ ಶುರುಮಾಡಿ 5 ಹೆಜ್ಜೆ ಬಲಕ್ಕೆ: −8 + 5 = **−3**.'),
        p('Adding a positive number moves right. Adding a negative number moves left.', 'ಧನ ಸಂಖ್ಯೆಯನ್ನು ಕೂಡಿದರೆ ಬಲಕ್ಕೆ. ಋಣ ಸಂಖ್ಯೆಯನ್ನು ಕೂಡಿದರೆ ಎಡಕ್ಕೆ.'),
        activity('number-line', { start: -4, move: 3 })),
      page('Taking away', 'ಕಳೆಯೋಣ',
        p('Subtracting is adding the [[opposite|opposite]]. The opposite of 4 is −4, and the opposite of −4 is 4.', 'ಕಳೆಯುವುದು ಎಂದರೆ [[opposite|ವಿರುದ್ಧ ಸಂಖ್ಯೆ]]ಯನ್ನು ಕೂಡುವುದು. 4 ರ ವಿರುದ್ಧ −4, −4 ರ ವಿರುದ್ಧ 4.'),
        p('2 − 6 = 2 + (−6) = −4', '2 − 6 = 2 + (−6) = −4'),
        p('2 − (−6) = 2 + 6 = 8', '2 − (−6) = 2 + 6 = 8'),
        p('Think of money. If a shopkeeper cancels your debt of ₹6, you are ₹6 richer. Taking away a debt is a gain.', 'ಹಣದ ಬಗ್ಗೆ ಯೋಚಿಸಿ. ಅಂಗಡಿಯವರು ನಿಮ್ಮ ₹6 ಸಾಲ ಮನ್ನಾ ಮಾಡಿದರೆ ನಿಮಗೆ ₹6 ಲಾಭ. ಸಾಲವನ್ನು ಕಳೆದರೆ ಲಾಭವೇ!')),
    ],
    glossary: {
      integer: word('integer', 'ಪೂರ್ಣಾಂಕ', 'A whole number that can be positive, negative or zero.', 'ಧನ, ಋಣ ಅಥವಾ ಸೊನ್ನೆಯಾಗಿರಬಹುದಾದ, ಭಾಗವಾಗದ ಪೂರ್ಣ ಸಂಖ್ಯೆ.'),
      opposite: word('opposite', 'ವಿರುದ್ಧ ಸಂಖ್ಯೆ', 'The number the same distance from zero on the other side.', 'ಸೊನ್ನೆಯಿಂದ ಅಷ್ಟೇ ದೂರದಲ್ಲಿ, ಇನ್ನೊಂದು ಬದಿಯಲ್ಲಿರುವ ಸಂಖ್ಯೆ.'),
    },
  },
  quiz: [
    ask('q1', t('Which is the smallest?', 'ಯಾವುದು ಅತಿ ಚಿಕ್ಕದು?'), same('−2', '0', '−9', '4'), 2, t('−9 is furthest to the left on the number line.', 'ಸಂಖ್ಯಾರೇಖೆಯಲ್ಲಿ −9 ಅತಿ ಎಡಕ್ಕಿದೆ.')),
    ask('q2', t('−6 + 4 = ?', '−6 + 4 = ?'), same('−10', '−2', '2', '10'), 1, t('Start at −6 and move 4 steps right to −2.', '−6 ರಿಂದ 4 ಹೆಜ್ಜೆ ಬಲಕ್ಕೆ ಹೋದರೆ −2.')),
    ask('q3', t('3 − 7 = ?', '3 − 7 = ?'), same('4', '−4', '−10', '10'), 1, t('3 + (−7) = −4.', '3 + (−7) = −4.')),
    ask('q4', t('5 − (−2) = ?', '5 − (−2) = ?'), same('3', '−3', '7', '−7'), 2, t('Subtracting −2 is the same as adding 2.', '−2 ಅನ್ನು ಕಳೆಯುವುದೂ 2 ಅನ್ನು ಕೂಡುವುದೂ ಒಂದೇ.')),
    ask('q5', t('The temperature in a cold place was −3 °C and fell by 5 degrees. What is it now?', 'ಒಂದು ತಂಪು ಪ್ರದೇಶದ ಉಷ್ಣತೆ −3 °C ಇತ್ತು. ಅದು 5 ಡಿಗ್ರಿ ಇಳಿಯಿತು. ಈಗ ಎಷ್ಟು?'), same('2 °C', '−2 °C', '−8 °C'), 2, t('Falling means moving left: −3 − 5 = −8.', 'ಇಳಿಯುವುದು ಎಂದರೆ ಎಡಕ್ಕೆ: −3 − 5 = −8.')),
  ],
};
