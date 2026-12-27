import { t, p, h, tip, activity, figure, svg, page, word, ask, same, INK, SUN, RED, LEAF, PALE } from '../build.js';
const grid = (x, y, w, hh, s, fill) => Array.from({ length: w * hh }, (_, i) => `<rect x="${x + (i % w) * s}" y="${y + Math.floor(i / w) * s}" width="${s}" height="${s}" fill="${fill}" stroke="${INK}" stroke-width="1.5"/>`).join('');
export default {
  id: 'c5-maths-area', grade: 5, subject: 'maths', number: 2,
  title: t('The rangoli floor', 'ರಂಗೋಲಿಯ ಅಂಗಳ'),
  summary: t('Perimeter goes around. Area fills inside.', 'ಸುತ್ತಳತೆ ಸುತ್ತಲೂ. ವಿಸ್ತೀರ್ಣ ಒಳಗೆ.'),
  cover: svg('0 0 200 140', grid(40, 22, 5, 4, 24, PALE) + `<rect x="40" y="22" width="120" height="96" fill="none" stroke="${RED}" stroke-width="6"/><path d="M100 34l14 22 26 14-26 14-14 22-14-22-26-14 26-14z" fill="${SUN}" stroke="${INK}" stroke-width="2"/>`),
  book: {
    pages: [
      page('A border of flowers', 'ಹೂವಿನ ಅಂಚು',
        p('Lakshmi draws a rangoli 5 m long and 4 m wide. She wants a line of flowers all the way around it. How long must the line be?', 'ಲಕ್ಷ್ಮಿ 5 ಮೀ ಉದ್ದ, 4 ಮೀ ಅಗಲದ ರಂಗೋಲಿ ಹಾಕುತ್ತಾಳೆ. ಅದರ ಸುತ್ತಲೂ ಹೂವಿನ ಸಾಲು ಬೇಕು. ಸಾಲು ಎಷ್ಟು ಉದ್ದವಿರಬೇಕು?'),
        figure('0 0 260 180', `<rect x="55" y="25" width="150" height="120" fill="${PALE}" stroke="${RED}" stroke-width="7"/><g font-family="sans-serif" font-size="17" font-weight="700" fill="${INK}" text-anchor="middle"><text x="130" y="17">5</text><text x="130" y="170">5</text><text x="35" y="91">4</text><text x="225" y="91">4</text></g>`, 'Walk around the edge: 5 + 4 + 5 + 4', 'ಅಂಚಿನ ಸುತ್ತ ನಡೆಯಿರಿ: 5 + 4 + 5 + 4'),
        p('5 + 4 + 5 + 4 = **18 m**. The distance around a shape is its [[perimeter|perimeter]].', '5 + 4 + 5 + 4 = **18 ಮೀ**. ಒಂದು ಆಕೃತಿಯ ಸುತ್ತಲಿನ ದೂರವೇ [[perimeter|ಸುತ್ತಳತೆ]].')),
      page('Filling the inside', 'ಒಳಗೆ ತುಂಬೋಣ',
        p('Now she wants to cover the inside with tiles, each 1 m long and 1 m wide. The number of tiles is the [[area|area]].', 'ಈಗ ಒಳಭಾಗವನ್ನು ಹಾಸುಗಲ್ಲುಗಳಿಂದ ಮುಚ್ಚಬೇಕು. ಪ್ರತಿ ಕಲ್ಲು 1 ಮೀ ಉದ್ದ, 1 ಮೀ ಅಗಲ. ಕಲ್ಲುಗಳ ಸಂಖ್ಯೆಯೇ [[area|ವಿಸ್ತೀರ್ಣ]].'),
        figure('0 0 260 140', grid(55, 10, 5, 4, 30, SUN), '4 rows with 5 tiles in each row', 'ಪ್ರತಿ ಸಾಲಿನಲ್ಲಿ 5 ಕಲ್ಲುಗಳಿರುವ 4 ಸಾಲುಗಳು'),
        p('4 rows of 5 tiles is 5 × 4 = **20 tiles**. The area is 20 square metres.', '5 ಕಲ್ಲುಗಳ 4 ಸಾಲು ಎಂದರೆ 5 × 4 = **20 ಕಲ್ಲುಗಳು**. ವಿಸ್ತೀರ್ಣ 20 ಚದರ ಮೀಟರ್.'),
        tip('For a rectangle: area = length × breadth.', 'ಆಯತಕ್ಕೆ: ವಿಸ್ತೀರ್ಣ = ಉದ್ದ × ಅಗಲ.')),
      page('Same area, different fence', 'ವಿಸ್ತೀರ್ಣ ಒಂದೇ, ಬೇಲಿ ಬೇರೆ',
        p('Change the length and breadth below. Can you find two shapes with an area of 12 but different perimeters?', 'ಕೆಳಗೆ ಉದ್ದ ಮತ್ತು ಅಗಲವನ್ನು ಬದಲಿಸಿ. ವಿಸ್ತೀರ್ಣ 12 ಆಗಿದ್ದು, ಸುತ್ತಳತೆ ಬೇರೆಯಾಗಿರುವ ಎರಡು ಆಕೃತಿಗಳನ್ನು ಹುಡುಕಬಲ್ಲಿರಾ?'),
        activity('area-grid', { length: 5, breadth: 4 }),
        p('A farmer who understands this can fence the same amount of land with less wire.', 'ಇದನ್ನು ಅರಿತ ರೈತರು ಅಷ್ಟೇ ಭೂಮಿಗೆ ಕಡಿಮೆ ತಂತಿಯಿಂದ ಬೇಲಿ ಹಾಕಬಲ್ಲರು.')),
    ],
    glossary: {
      perimeter: word('perimeter', 'ಸುತ್ತಳತೆ', 'The total distance around the edge of a shape.', 'ಆಕೃತಿಯ ಅಂಚಿನ ಸುತ್ತಲಿನ ಒಟ್ಟು ದೂರ.'),
      area: word('area', 'ವಿಸ್ತೀರ್ಣ', 'How much surface a shape covers, counted in squares.', 'ಆಕೃತಿಯು ಆವರಿಸುವ ಜಾಗ. ಇದನ್ನು ಚೌಕಗಳಲ್ಲಿ ಎಣಿಸುತ್ತೇವೆ.'),
    },
  },
  quiz: [
    ask('q1', t('A garden is 6 m long and 3 m wide. What is its perimeter?', 'ಒಂದು ತೋಟ 6 ಮೀ ಉದ್ದ, 3 ಮೀ ಅಗಲ. ಅದರ ಸುತ್ತಳತೆ ಎಷ್ಟು?'), [t('9 m', '9 ಮೀ'), t('18 m', '18 ಮೀ'), t('36 m', '36 ಮೀ')], 1, t('6 + 3 + 6 + 3 = 18 m.', '6 + 3 + 6 + 3 = 18 ಮೀ.')),
    ask('q2', t('What is the area of the same garden (6 m by 3 m)?', 'ಅದೇ ತೋಟದ (6 ಮೀ × 3 ಮೀ) ವಿಸ್ತೀರ್ಣ ಎಷ್ಟು?'), [t('18 square metres', '18 ಚದರ ಮೀಟರ್'), t('9 square metres', '9 ಚದರ ಮೀಟರ್'), t('63 square metres', '63 ಚದರ ಮೀಟರ್')], 0, t('Length × breadth = 6 × 3 = 18 square metres.', 'ಉದ್ದ × ಅಗಲ = 6 × 3 = 18 ಚದರ ಮೀಟರ್.')),
    ask('q3', t('You want to put a wire fence around a field. What do you need to find?', 'ಹೊಲದ ಸುತ್ತ ತಂತಿ ಬೇಲಿ ಹಾಕಬೇಕು. ಏನನ್ನು ಕಂಡುಹಿಡಿಯಬೇಕು?'), [t('Area', 'ವಿಸ್ತೀರ್ಣ'), t('Perimeter', 'ಸುತ್ತಳತೆ'), t('Weight', 'ತೂಕ')], 1, t('A fence goes around the edge, so you need the perimeter.', 'ಬೇಲಿ ಅಂಚಿನ ಸುತ್ತ ಇರುತ್ತದೆ. ಆದ್ದರಿಂದ ಸುತ್ತಳತೆ ಬೇಕು.')),
    ask('q4', t('A square has sides of 5 cm. What is its area?', 'ಒಂದು ಚೌಕದ ಬಾಹು 5 ಸೆಂ.ಮೀ. ಅದರ ವಿಸ್ತೀರ್ಣ ಎಷ್ಟು?'), [t('10 square cm', '10 ಚದರ ಸೆಂ.ಮೀ'), t('20 square cm', '20 ಚದರ ಸೆಂ.ಮೀ'), t('25 square cm', '25 ಚದರ ಸೆಂ.ಮೀ')], 2, t('5 × 5 = 25. (20 is its perimeter.)', '5 × 5 = 25. (20 ಅದರ ಸುತ್ತಳತೆ.)')),
    ask('q5', t('Which rectangle has the same area as 6 × 2?', '6 × 2 ಆಯತದಷ್ಟೇ ವಿಸ್ತೀರ್ಣ ಇರುವುದು ಯಾವುದು?'), same('5 × 3', '4 × 3', '4 × 4'), 1, t('6 × 2 = 12 and 4 × 3 = 12.', '6 × 2 = 12 ಮತ್ತು 4 × 3 = 12.')),
  ],
};
