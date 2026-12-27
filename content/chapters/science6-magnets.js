import { t, p, h, tip, activity, figure, svg, page, word, ask, INK, SUN, RED, SKY, PALE } from '../build.js';
const bar = (x, y, w = 100, hh = 28, flip = false) => `<rect x="${x}" y="${y}" width="${w / 2}" height="${hh}" fill="${flip ? SKY : RED}" stroke="${INK}" stroke-width="2"/><rect x="${x + w / 2}" y="${y}" width="${w / 2}" height="${hh}" fill="${flip ? RED : SKY}" stroke="${INK}" stroke-width="2"/><g font-family="sans-serif" font-weight="700" font-size="16" text-anchor="middle" fill="${INK}"><text x="${x + w / 4}" y="${y + hh / 2 + 6}" fill="${flip ? INK : '#fff'}">${flip ? 'S' : 'N'}</text><text x="${x + (3 * w) / 4}" y="${y + hh / 2 + 6}" fill="${flip ? '#fff' : INK}">${flip ? 'N' : 'S'}</text></g>`;
export default {
  id: 'c6-science-magnets', grade: 6, subject: 'science', number: 1,
  title: t('The invisible pull', 'ಕಣ್ಣಿಗೆ ಕಾಣದ ಸೆಳೆತ'),
  summary: t('Magnets and how to find north', 'ಕಾಂತಗಳು ಮತ್ತು ಉತ್ತರ ದಿಕ್ಕು'),
  cover: svg('0 0 200 140', `<path d="M58 24v46a42 42 0 0 0 84 0V24h-26v46a16 16 0 0 1-32 0V24z" fill="${RED}" stroke="${INK}" stroke-width="2.5"/><path d="M58 24h26v20H58zM116 24h26v20h-26z" fill="#fff" stroke="${INK}" stroke-width="2.5"/><path d="M40 20l-14-8M40 40H22M160 20l14-8M160 40h18" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`),
  book: {
    pages: [
      page('What sticks?', 'ಯಾವುದು ಅಂಟುತ್ತದೆ?',
        p('Bring a magnet near a nail, a pencil, a coin, a leaf and a pin. The nail and the pin jump to it. The leaf and pencil do not care.', 'ಒಂದು ಕಾಂತವನ್ನು ಮೊಳೆ, ಪೆನ್ಸಿಲ್, ನಾಣ್ಯ, ಎಲೆ ಮತ್ತು ಗುಂಡುಸೂಜಿಯ ಬಳಿ ತನ್ನಿ. ಮೊಳೆ ಮತ್ತು ಗುಂಡುಸೂಜಿ ಅದರತ್ತ ಜಿಗಿಯುತ್ತವೆ. ಎಲೆ, ಪೆನ್ಸಿಲ್ ಕದಲುವುದಿಲ್ಲ.'),
        p('Things that a magnet pulls are called [[magnetic|magnetic materials]]. Iron, nickel and cobalt are magnetic. Wood, plastic, copper and aluminium are not.', 'ಕಾಂತವು ಸೆಳೆಯುವ ವಸ್ತುಗಳನ್ನು [[magnetic|ಕಾಂತೀಯ ವಸ್ತುಗಳು]] ಎನ್ನುತ್ತೇವೆ. ಕಬ್ಬಿಣ, ನಿಕ್ಕಲ್, ಕೋಬಾಲ್ಟ್ ಕಾಂತೀಯ. ಮರ, ಪ್ಲಾಸ್ಟಿಕ್, ತಾಮ್ರ, ಅಲ್ಯೂಮಿನಿಯಂ ಅಲ್ಲ.'),
        tip('Not every metal is magnetic. Test it, do not guess!', 'ಎಲ್ಲಾ ಲೋಹಗಳೂ ಕಾಂತೀಯವಲ್ಲ. ಊಹಿಸಬೇಡಿ, ಪರೀಕ್ಷಿಸಿ!')),
      page('Two ends', 'ಎರಡು ತುದಿಗಳು',
        p('Dip a bar magnet in iron dust. Most of the dust sticks to the two ends. These ends are the [[pole|poles]]: north (N) and south (S).', 'ದಂಡ ಕಾಂತವನ್ನು ಕಬ್ಬಿಣದ ಪುಡಿಯಲ್ಲಿ ಅದ್ದಿ. ಹೆಚ್ಚಿನ ಪುಡಿ ಎರಡು ತುದಿಗಳಿಗೆ ಅಂಟುತ್ತದೆ. ಈ ತುದಿಗಳೇ [[pole|ಧ್ರುವಗಳು]]: ಉತ್ತರ (N) ಮತ್ತು ದಕ್ಷಿಣ (S).'),
        figure('0 0 320 130', bar(20, 16) + bar(180, 16) + bar(8, 82) + bar(196, 82, 100, 28, true) + `<g fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M126 30h16m-7-6l8 6-8 6M174 30h-16m7-6l-8 6 8 6"/><path d="M144 96h-22m8-6l-9 6 9 6M160 96h22m-8-6l9 6-9 6"/></g>`, 'Top: S and N pull together. Bottom: S and S push apart.', 'ಮೇಲೆ: S ಮತ್ತು N ಸೆಳೆಯುತ್ತವೆ. ಕೆಳಗೆ: S ಮತ್ತು S ದೂಡುತ್ತವೆ.'),
        p('Unlike poles **attract**. Like poles **repel**.', 'ವಿಜಾತಿ ಧ್ರುವಗಳು **ಆಕರ್ಷಿಸುತ್ತವೆ**. ಸಜಾತಿ ಧ್ರುವಗಳು **ವಿಕರ್ಷಿಸುತ್ತವೆ**.'),
        activity('magnets')),
      page('Finding the way', 'ದಾರಿ ಹುಡುಕೋಣ',
        p('Hang a bar magnet from a thread and let it settle. It always stops pointing north and south, because the Earth itself behaves like a giant magnet.', 'ದಂಡ ಕಾಂತವನ್ನು ದಾರದಿಂದ ತೂಗುಹಾಕಿ. ಅದು ಯಾವಾಗಲೂ ಉತ್ತರ-ದಕ್ಷಿಣ ದಿಕ್ಕಿನಲ್ಲೇ ನಿಲ್ಲುತ್ತದೆ. ಏಕೆಂದರೆ ಭೂಮಿಯೇ ಒಂದು ದೊಡ್ಡ ಕಾಂತದಂತೆ ವರ್ತಿಸುತ್ತದೆ.'),
        p('A [[compass|compass]] has a small magnet that turns freely. Sailors have used it for hundreds of years to find their way across the sea.', '[[compass|ದಿಕ್ಸೂಚಿ]]ಯಲ್ಲಿ ಸುಲಭವಾಗಿ ತಿರುಗುವ ಪುಟ್ಟ ಕಾಂತವಿರುತ್ತದೆ. ನಾವಿಕರು ನೂರಾರು ವರ್ಷಗಳಿಂದ ಸಮುದ್ರದಲ್ಲಿ ದಾರಿ ಹುಡುಕಲು ಇದನ್ನು ಬಳಸಿದ್ದಾರೆ.'),
        h('Make a compass', 'ದಿಕ್ಸೂಚಿ ಮಾಡಿ'),
        p('Rub a needle 40 times with one end of a magnet, always in the same direction. Lay it on a floating leaf in a bowl of water. Watch it turn!', 'ಒಂದು ಸೂಜಿಯನ್ನು ಕಾಂತದ ಒಂದೇ ತುದಿಯಿಂದ, ಒಂದೇ ದಿಕ್ಕಿನಲ್ಲಿ 40 ಬಾರಿ ಉಜ್ಜಿ. ಬಟ್ಟಲಿನ ನೀರಿನಲ್ಲಿ ತೇಲುವ ಎಲೆಯ ಮೇಲೆ ಇಡಿ. ಅದು ತಿರುಗುವುದನ್ನು ನೋಡಿ!'),
        tip('Keep magnets away from phones and bank cards.', 'ಕಾಂತಗಳನ್ನು ಮೊಬೈಲ್ ಮತ್ತು ಬ್ಯಾಂಕ್ ಕಾರ್ಡ್‌ಗಳಿಂದ ದೂರವಿಡಿ.')),
    ],
    glossary: {
      magnetic: word('magnetic material', 'ಕಾಂತೀಯ ವಸ್ತು', 'A material that a magnet can pull, such as iron.', 'ಕಾಂತವು ಸೆಳೆಯಬಲ್ಲ ವಸ್ತು. ಉದಾ: ಕಬ್ಬಿಣ.'),
      pole: word('pole', 'ಧ್ರುವ', 'The end of a magnet, where the pull is strongest.', 'ಕಾಂತದ ತುದಿ. ಇಲ್ಲಿ ಸೆಳೆತ ಅತಿ ಹೆಚ್ಚು.'),
      compass: word('compass', 'ದಿಕ್ಸೂಚಿ', 'A tool with a magnetic needle that points north.', 'ಉತ್ತರ ದಿಕ್ಕನ್ನು ತೋರಿಸುವ ಕಾಂತೀಯ ಸೂಜಿಯಿರುವ ಸಾಧನ.'),
    },
  },
  quiz: [
    ask('q1', t('Which of these will a magnet pull?', 'ಕಾಂತವು ಇವುಗಳಲ್ಲಿ ಯಾವುದನ್ನು ಸೆಳೆಯುತ್ತದೆ?'), [t('An iron nail', 'ಕಬ್ಬಿಣದ ಮೊಳೆ'), t('A copper wire', 'ತಾಮ್ರದ ತಂತಿ'), t('A plastic comb', 'ಪ್ಲಾಸ್ಟಿಕ್ ಬಾಚಣಿಗೆ')], 0, t('Iron is magnetic. Copper is a metal but is not.', 'ಕಬ್ಬಿಣ ಕಾಂತೀಯ. ತಾಮ್ರ ಲೋಹವಾದರೂ ಕಾಂತೀಯವಲ್ಲ.')),
    ask('q2', t('Where is a bar magnet strongest?', 'ದಂಡ ಕಾಂತದ ಶಕ್ತಿ ಎಲ್ಲಿ ಹೆಚ್ಚು?'), [t('In the middle', 'ಮಧ್ಯದಲ್ಲಿ'), t('At the two ends', 'ಎರಡು ತುದಿಗಳಲ್ಲಿ'), t('The same everywhere', 'ಎಲ್ಲೆಡೆ ಒಂದೇ')], 1, t('The poles at the ends pull the most iron dust.', 'ತುದಿಗಳಲ್ಲಿರುವ ಧ್ರುವಗಳು ಹೆಚ್ಚು ಕಬ್ಬಿಣದ ಪುಡಿ ಸೆಳೆಯುತ್ತವೆ.')),
    ask('q3', t('Two north poles are brought close. What happens?', 'ಎರಡು ಉತ್ತರ ಧ್ರುವಗಳನ್ನು ಹತ್ತಿರ ತಂದರೆ ಏನಾಗುತ್ತದೆ?'), [t('They pull together', 'ಸೆಳೆಯುತ್ತವೆ'), t('They push apart', 'ದೂಡುತ್ತವೆ'), t('Nothing', 'ಏನೂ ಆಗುವುದಿಲ್ಲ')], 1, t('Like poles repel.', 'ಸಜಾತಿ ಧ್ರುವಗಳು ವಿಕರ್ಷಿಸುತ್ತವೆ.')),
    ask('q4', t('A magnet hangs freely from a thread. How does it come to rest?', 'ದಾರದಿಂದ ತೂಗಿದ ಕಾಂತ ಯಾವ ದಿಕ್ಕಿನಲ್ಲಿ ನಿಲ್ಲುತ್ತದೆ?'), [t('East and west', 'ಪೂರ್ವ-ಪಶ್ಚಿಮ'), t('North and south', 'ಉತ್ತರ-ದಕ್ಷಿಣ'), t('Any direction', 'ಯಾವ ದಿಕ್ಕಾದರೂ')], 1, t('The Earth acts like a magnet and turns it north and south.', 'ಭೂಮಿಯೂ ಕಾಂತದಂತೆ ವರ್ತಿಸಿ ಅದನ್ನು ಉತ್ತರ-ದಕ್ಷಿಣಕ್ಕೆ ತಿರುಗಿಸುತ್ತದೆ.')),
    ask('q5', t('Pins have fallen into a heap of sand. What is the quickest way to get them out?', 'ಗುಂಡುಸೂಜಿಗಳು ಮರಳಿನ ರಾಶಿಯಲ್ಲಿ ಬಿದ್ದಿವೆ. ಬೇಗ ಹೊರತೆಗೆಯುವುದು ಹೇಗೆ?'), [t('Pour water on it', 'ನೀರು ಸುರಿಯುವುದು'), t('Move a magnet through it', 'ಕಾಂತವನ್ನು ಅದರೊಳಗೆ ಆಡಿಸುವುದು'), t('Blow on it', 'ಊದುವುದು')], 1, t('Steel pins contain iron, so the magnet picks them up and leaves the sand.', 'ಉಕ್ಕಿನ ಸೂಜಿಯಲ್ಲಿ ಕಬ್ಬಿಣವಿದೆ. ಕಾಂತ ಅವನ್ನು ಸೆಳೆದು ಮರಳನ್ನು ಬಿಡುತ್ತದೆ.')),
  ],
};
