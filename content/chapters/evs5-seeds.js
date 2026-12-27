import { t, p, h, tip, figure, svg, page, word, ask, INK, SUN, LEAF, SKY, MUD, RED, PALE } from '../build.js';
const fluff = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"><path d="M0 0L0-26M0-26L-14-38M0-26L-7-42M0-26L0-44M0-26L7-42M0-26L14-38"/><ellipse cx="0" cy="5" rx="4" ry="7" fill="${MUD}"/></g>`;
export default {
  id: 'c5-evs-seeds', grade: 5, subject: 'evs', number: 2,
  title: t('Seeds that travel', 'ಊರೂರು ಸುತ್ತುವ ಬೀಜಗಳು'),
  summary: t('How plants without legs move to new places', 'ಕಾಲಿಲ್ಲದ ಗಿಡಗಳು ಹೊಸ ಜಾಗಕ್ಕೆ ಹೋಗುವುದು ಹೇಗೆ?'),
  cover: svg('0 0 200 140', fluff(60, 100, 1.5) + fluff(112, 72, 1.2) + fluff(152, 112, 1) + `<path d="M20 40q20-10 40 0m-26 14q16-8 30 0" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`),
  book: {
    pages: [
      page('Why leave home?', 'ಮನೆ ಬಿಟ್ಟು ಏಕೆ ಹೋಗಬೇಕು?',
        p('If all the seeds of a mango tree fell and grew right below it, they would fight for sunlight, water and space. Most would die.', 'ಮಾವಿನ ಮರದ ಎಲ್ಲಾ ಬೀಜಗಳೂ ಅದರ ಕೆಳಗೇ ಬಿದ್ದು ಬೆಳೆದರೆ, ಬಿಸಿಲು, ನೀರು, ಜಾಗಕ್ಕಾಗಿ ಜಗಳ. ಹೆಚ್ಚಿನವು ಸಾಯುತ್ತವೆ.'),
        p('So seeds need to travel. The spreading of seeds to new places is called [[dispersal|seed dispersal]]. Plants cannot walk, so they get help.', 'ಆದ್ದರಿಂದ ಬೀಜಗಳು ಪ್ರಯಾಣ ಮಾಡಬೇಕು. ಬೀಜಗಳು ಹೊಸ ಜಾಗಗಳಿಗೆ ಹರಡುವುದೇ [[dispersal|ಬೀಜ ಪ್ರಸರಣ]]. ಗಿಡಗಳು ನಡೆಯಲಾರವು, ಅದಕ್ಕೆ ಬೇರೆಯವರ ಸಹಾಯ ಪಡೆಯುತ್ತವೆ.')),
      page('Wind, water, animals', 'ಗಾಳಿ, ನೀರು, ಪ್ರಾಣಿಗಳು',
        figure('0 0 340 130', `<rect width="110" height="130" fill="${PALE}"/><rect x="115" width="110" height="130" fill="${PALE}"/><rect x="230" width="110" height="130" fill="${PALE}"/>${fluff(55, 80, 1.3)}<path d="M115 88q14-8 27 0t28 0 27 0 28 0v42H115z" fill="${SKY}" stroke="${INK}" stroke-width="2"/><ellipse cx="170" cy="80" rx="26" ry="20" fill="${MUD}" stroke="${INK}" stroke-width="2"/><path d="M150 72q20-12 40 0" stroke="${INK}" stroke-width="2" fill="none"/><circle cx="285" cy="66" r="24" fill="${LEAF}" stroke="${INK}" stroke-width="2"/><g stroke="${INK}" stroke-width="2.5" stroke-linecap="round" fill="none">${Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6, c = Math.cos(a), s = Math.sin(a); return `<path d="M${(285 + 24 * c).toFixed(1)} ${(66 + 24 * s).toFixed(1)}L${(285 + 38 * c).toFixed(1)} ${(66 + 38 * s).toFixed(1)}"/>`; }).join('')}</g>`, 'A cotton-like seed, a coconut, a seed with hooks', 'ಹತ್ತಿಯಂತಹ ಬೀಜ, ತೆಂಗಿನಕಾಯಿ, ಕೊಕ್ಕೆಗಳಿರುವ ಬೀಜ'),
        p('**Wind** carries light seeds. The seeds of ekka (calotropis) have silky hair and float like tiny umbrellas.', '**ಗಾಳಿ** ಹಗುರವಾದ ಬೀಜಗಳನ್ನು ಒಯ್ಯುತ್ತದೆ. ಎಕ್ಕದ ಬೀಜಗಳಿಗೆ ರೇಷ್ಮೆಯಂತಹ ಕೂದಲಿದ್ದು, ಪುಟ್ಟ ಕೊಡೆಗಳಂತೆ ತೇಲುತ್ತವೆ.'),
        p('**Water** carries coconuts. The thick [[husk|husk]] is full of air, so a coconut floats, even across the sea.', '**ನೀರು** ತೆಂಗಿನಕಾಯಿಯನ್ನು ಒಯ್ಯುತ್ತದೆ. ದಪ್ಪ [[husk|ಸಿಪ್ಪೆ]]ಯಲ್ಲಿ ಗಾಳಿ ತುಂಬಿರುವುದರಿಂದ ಅದು ಸಮುದ್ರದಲ್ಲೂ ತೇಲುತ್ತದೆ.'),
        p('**Animals** eat sweet fruits and drop the seeds far away. Some seeds have hooks that catch on fur, or on your school uniform!', '**ಪ್ರಾಣಿಗಳು** ಸಿಹಿ ಹಣ್ಣು ತಿಂದು ಬೀಜಗಳನ್ನು ದೂರದಲ್ಲಿ ಬೀಳಿಸುತ್ತವೆ. ಕೆಲವು ಬೀಜಗಳಿಗೆ ಕೊಕ್ಕೆಗಳಿದ್ದು, ಪ್ರಾಣಿಗಳ ತುಪ್ಪಳಕ್ಕೆ ಅಥವಾ ನಿಮ್ಮ ಸಮವಸ್ತ್ರಕ್ಕೆ ಅಂಟಿಕೊಳ್ಳುತ್ತವೆ!')),
      page('Pop!', 'ಪಟ್!',
        p('Some plants need no help. When a balsam pod is ripe, it bursts and throws its seeds out. Touch a ripe pod gently and see.', 'ಕೆಲವು ಗಿಡಗಳಿಗೆ ಯಾರ ಸಹಾಯವೂ ಬೇಡ. ಕರ್ಣಕುಂಡಲದ ಕಾಯಿ ಬಲಿತಾಗ ಪಟ್ ಎಂದು ಸಿಡಿದು ಬೀಜಗಳನ್ನು ಎಸೆಯುತ್ತದೆ. ಬಲಿತ ಕಾಯನ್ನು ಮೆಲ್ಲನೆ ಮುಟ್ಟಿ ನೋಡಿ.'),
        h('Seed hunt', 'ಬೀಜ ಬೇಟೆ'),
        p('Collect five kinds of seeds on your way home. For each, ask: is it light, does it float, does it stick, or is the fruit tasty? Guess how it travels.', 'ಮನೆಗೆ ಹೋಗುವ ದಾರಿಯಲ್ಲಿ ಐದು ಬಗೆಯ ಬೀಜ ಸಂಗ್ರಹಿಸಿ. ಪ್ರತಿಯೊಂದಕ್ಕೂ ಕೇಳಿ: ಇದು ಹಗುರವೇ, ತೇಲುತ್ತದೆಯೇ, ಅಂಟಿಕೊಳ್ಳುತ್ತದೆಯೇ, ಹಣ್ಣು ರುಚಿಯೇ? ಅದು ಹೇಗೆ ಪ್ರಯಾಣಿಸುತ್ತದೆ ಎಂದು ಊಹಿಸಿ.'),
        tip('Do not taste seeds or fruits you do not know. Ekka sap hurts the eyes.', 'ಗೊತ್ತಿಲ್ಲದ ಬೀಜ ಅಥವಾ ಹಣ್ಣನ್ನು ತಿನ್ನಬೇಡಿ. ಎಕ್ಕದ ಹಾಲು ಕಣ್ಣಿಗೆ ಅಪಾಯ.')),
    ],
    glossary: {
      dispersal: word('seed dispersal', 'ಬೀಜ ಪ್ರಸರಣ', 'The spreading of seeds away from the parent plant.', 'ತಾಯಿ ಗಿಡದಿಂದ ದೂರಕ್ಕೆ ಬೀಜಗಳು ಹರಡುವುದು.'),
      husk: word('husk', 'ಸಿಪ್ಪೆ', 'The thick, fibrous outer cover of a coconut.', 'ತೆಂಗಿನಕಾಯಿಯ ದಪ್ಪ ನಾರಿನ ಹೊರ ಹೊದಿಕೆ.'),
    },
  },
  quiz: [
    ask('q1', t('Why is it bad if all seeds grow under the parent tree?', 'ಎಲ್ಲಾ ಬೀಜಗಳೂ ತಾಯಿ ಮರದ ಕೆಳಗೇ ಬೆಳೆದರೆ ಏನು ತೊಂದರೆ?'), [t('They fight for light, water and space', 'ಬೆಳಕು, ನೀರು, ಜಾಗಕ್ಕಾಗಿ ಪೈಪೋಟಿ'), t('They get too much sunlight', 'ಬಿಸಿಲು ಹೆಚ್ಚಾಗುತ್ತದೆ'), t('The tree falls', 'ಮರ ಬೀಳುತ್ತದೆ')], 0, t('Crowded plants cannot all get what they need.', 'ಒತ್ತಾಗಿರುವ ಗಿಡಗಳಿಗೆ ಬೇಕಾದಷ್ಟು ಸಿಗುವುದಿಲ್ಲ.')),
    ask('q2', t('A seed is light and has silky hair. What carries it?', 'ಒಂದು ಬೀಜ ಹಗುರವಾಗಿದ್ದು ರೇಷ್ಮೆಯಂತಹ ಕೂದಲಿದೆ. ಅದನ್ನು ಯಾವುದು ಒಯ್ಯುತ್ತದೆ?'), [t('Water', 'ನೀರು'), t('Wind', 'ಗಾಳಿ'), t('Fish', 'ಮೀನು')], 1, t('The hair catches the wind, like the seeds of ekka.', 'ಎಕ್ಕದ ಬೀಜದಂತೆ, ಕೂದಲು ಗಾಳಿಯಲ್ಲಿ ತೇಲಲು ನೆರವಾಗುತ್ತದೆ.')),
    ask('q3', t('Why does a coconut float?', 'ತೆಂಗಿನಕಾಯಿ ಏಕೆ ತೇಲುತ್ತದೆ?'), [t('It is round', 'ಅದು ದುಂಡಗಿದೆ'), t('Its husk holds air', 'ಅದರ ಸಿಪ್ಪೆಯಲ್ಲಿ ಗಾಳಿ ಇದೆ'), t('It has wings', 'ಅದಕ್ಕೆ ರೆಕ್ಕೆ ಇದೆ')], 1, t('The air in the fibrous husk makes it light for its size.', 'ನಾರಿನ ಸಿಪ್ಪೆಯಲ್ಲಿರುವ ಗಾಳಿಯಿಂದ ಅದು ಗಾತ್ರಕ್ಕೆ ಹೋಲಿಸಿದರೆ ಹಗುರ.')),
    ask('q4', t('How does a balsam plant spread its seeds?', 'ಕರ್ಣಕುಂಡಲ ಗಿಡ ಬೀಜಗಳನ್ನು ಹೇಗೆ ಹರಡುತ್ತದೆ?'), [t('Its pod bursts', 'ಅದರ ಕಾಯಿ ಸಿಡಿಯುತ್ತದೆ'), t('Birds carry the pod', 'ಹಕ್ಕಿಗಳು ಕಾಯನ್ನು ಒಯ್ಯುತ್ತವೆ'), t('Rivers carry it', 'ನದಿ ಒಯ್ಯುತ್ತದೆ')], 0, t('The ripe pod bursts and throws the seeds.', 'ಬಲಿತ ಕಾಯಿ ಸಿಡಿದು ಬೀಜಗಳನ್ನು ಎಸೆಯುತ್ತದೆ.')),
    ask('q5', t('A plant makes sweet, bright fruit. How does that help its seeds?', 'ಒಂದು ಗಿಡ ಸಿಹಿಯಾದ, ಬಣ್ಣದ ಹಣ್ಣು ಬಿಡುತ್ತದೆ. ಇದರಿಂದ ಬೀಜಗಳಿಗೇನು ಲಾಭ?'), [t('Fruit keeps the seeds cold', 'ಹಣ್ಣು ಬೀಜಗಳನ್ನು ತಂಪಾಗಿಡುತ್ತದೆ'), t('Animals eat it and drop the seeds far away', 'ಪ್ರಾಣಿಗಳು ತಿಂದು ಬೀಜಗಳನ್ನು ದೂರ ಬೀಳಿಸುತ್ತವೆ'), t('It does not help', 'ಲಾಭವಿಲ್ಲ')], 1, t('The fruit is the payment; the animal is the bus.', 'ಹಣ್ಣು ಟಿಕೆಟ್ ಹಣ, ಪ್ರಾಣಿಯೇ ಬಸ್ಸು!')),
  ],
};
