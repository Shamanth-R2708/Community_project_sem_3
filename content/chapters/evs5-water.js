import { t, p, h, tip, figure, svg, page, word, ask, INK, SUN, LEAF, SKY, MUD, PALE } from '../build.js';
const cloud = (x, y, s, f = '#fff') => `<path transform="translate(${x} ${y}) scale(${s})" d="M12 34a12 12 0 0 1 2-24 18 18 0 0 1 34-2 13 13 0 0 1 6 26z" fill="${f}" stroke="${INK}" stroke-width="2"/>`;
const drop = (x, y) => `<path d="M${x} ${y}q-6 9 0 13q6-4 0-13" fill="${SKY}" stroke="${INK}" stroke-width="1.5"/>`;
export default {
  id: 'c5-evs-water', grade: 5, subject: 'evs', number: 1,
  title: t('The journey of a drop', 'ಒಂದು ಹನಿಯ ಪಯಣ'),
  summary: t('The water cycle, and our village lake', 'ಜಲಚಕ್ರ ಮತ್ತು ನಮ್ಮೂರ ಕೆರೆ'),
  cover: svg('0 0 200 140', `<circle cx="158" cy="30" r="16" fill="${SUN}" stroke="${INK}" stroke-width="2"/>${cloud(50, 12, 1.4, PALE)}${drop(70, 68)}${drop(90, 76)}${drop(110, 68)}<path d="M20 104q20-10 40 0t40 0 40 0 40 0v28H20z" fill="${SKY}" stroke="${INK}" stroke-width="2"/>`),
  book: {
    pages: [
      page('Where did the puddle go?', 'ಕೊಚ್ಚೆಯ ನೀರು ಎಲ್ಲಿ ಹೋಯಿತು?',
        p('It rained in the morning. There was a puddle in the school ground. By afternoon it was gone. Nobody drank it! Where did the water go?', 'ಬೆಳಿಗ್ಗೆ ಮಳೆ ಬಂತು. ಶಾಲೆಯ ಮೈದಾನದಲ್ಲಿ ನೀರು ನಿಂತಿತ್ತು. ಮಧ್ಯಾಹ್ನದ ವೇಳೆಗೆ ಅದು ಮಾಯ. ಯಾರೂ ಅದನ್ನು ಕುಡಿಯಲಿಲ್ಲ! ಹಾಗಾದರೆ ನೀರು ಎಲ್ಲಿ ಹೋಯಿತು?'),
        p('Some of it went into the soil. The rest was warmed by the sun and rose into the air as [[vapour|water vapour]], which we cannot see. This is [[evaporation|evaporation]].', 'ಸ್ವಲ್ಪ ನೀರು ಮಣ್ಣಿನೊಳಗೆ ಇಳಿಯಿತು. ಉಳಿದದ್ದು ಬಿಸಿಲಿನಿಂದ ಬಿಸಿಯಾಗಿ [[vapour|ನೀರಾವಿ]]ಯಾಗಿ ಗಾಳಿಗೆ ಸೇರಿತು. ಅದು ನಮಗೆ ಕಾಣುವುದಿಲ್ಲ. ಇದೇ [[evaporation|ಆವಿಯಾಗುವಿಕೆ]].'),
        tip('Wet clothes dry on a line for the same reason.', 'ಒದ್ದೆ ಬಟ್ಟೆ ಒಣಗುವುದೂ ಇದೇ ಕಾರಣದಿಂದ.')),
      page('Up, across and down again', 'ಮೇಲೆ, ಆಚೆ, ಮತ್ತೆ ಕೆಳಗೆ',
        figure('0 0 340 220', `<rect width="340" height="220" fill="${PALE}"/><circle cx="42" cy="38" r="20" fill="${SUN}" stroke="${INK}" stroke-width="2"/>${cloud(110, 20, 1.2)}${cloud(220, 24, 1.5)}<path d="M200 190l60-90 34 48 20-22 26 64z" fill="${LEAF}" stroke="${INK}" stroke-width="2"/><path d="M0 178q25-10 50 0t50 0 50 0 60 8v34H0z" fill="${SKY}" stroke="${INK}" stroke-width="2"/>${drop(240, 84)}${drop(262, 80)}${drop(284, 88)}${drop(305, 82)}<g fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M70 160q-8-30 6-60m-7 8l7-9 6 10"/><path d="M110 160q-8-30 6-60m-7 8l7-9 6 10"/><path d="M182 50h26m-8-7l9 7-9 7"/><path d="M236 178q-14 8-28 8m8-7l-9 7 9 6"/></g>`, 'Water rises, forms clouds, falls as rain and flows back', 'ನೀರು ಮೇಲೇರಿ, ಮೋಡವಾಗಿ, ಮಳೆಯಾಗಿ ಸುರಿದು ಮರಳಿ ಹರಿಯುತ್ತದೆ'),
        p('High up, the air is cold. There the vapour turns back into tiny drops. This is [[condensation|condensation]]. Millions of tiny drops together make a cloud.', 'ಮೇಲೆ ಎತ್ತರದಲ್ಲಿ ಗಾಳಿ ತಂಪಾಗಿರುತ್ತದೆ. ಅಲ್ಲಿ ನೀರಾವಿ ಮತ್ತೆ ಪುಟ್ಟ ಹನಿಗಳಾಗುತ್ತದೆ. ಇದು [[condensation|ಸಾಂದ್ರೀಕರಣ]]. ಲಕ್ಷಾಂತರ ಪುಟ್ಟ ಹನಿಗಳು ಸೇರಿ ಮೋಡವಾಗುತ್ತದೆ.'),
        p('When the drops join and grow heavy, they fall as rain. The rain runs into streams, lakes and the sea, and the journey begins again.', 'ಹನಿಗಳು ಸೇರಿ ಭಾರವಾದಾಗ ಮಳೆಯಾಗಿ ಬೀಳುತ್ತವೆ. ಮಳೆನೀರು ಹಳ್ಳ, ಕೆರೆ, ಸಮುದ್ರ ಸೇರುತ್ತದೆ. ಪಯಣ ಮತ್ತೆ ಶುರು!')),
      page('Our kere', 'ನಮ್ಮ ಕೆರೆ',
        p('Long ago, people in Karnataka built thousands of lakes, called **kere**, to catch the rain. A kere fills in the monsoon and gives water in summer.', 'ಬಹಳ ಹಿಂದೆಯೇ ಕರ್ನಾಟಕದ ಜನ ಮಳೆನೀರನ್ನು ಹಿಡಿದಿಡಲು ಸಾವಿರಾರು **ಕೆರೆ**ಗಳನ್ನು ಕಟ್ಟಿದರು. ಕೆರೆ ಮಳೆಗಾಲದಲ್ಲಿ ತುಂಬಿ, ಬೇಸಿಗೆಯಲ್ಲಿ ನೀರು ಕೊಡುತ್ತದೆ.'),
        p('Water from the kere also seeps slowly into the ground. This [[groundwater|groundwater]] fills the wells nearby. When a kere is filled with rubbish, the wells go dry too.', 'ಕೆರೆಯ ನೀರು ನಿಧಾನವಾಗಿ ನೆಲದೊಳಗೂ ಇಳಿಯುತ್ತದೆ. ಈ [[groundwater|ಅಂತರ್ಜಲ]] ಹತ್ತಿರದ ಬಾವಿಗಳನ್ನು ತುಂಬುತ್ತದೆ. ಕೆರೆಯಲ್ಲಿ ಕಸ ತುಂಬಿದರೆ ಬಾವಿಗಳೂ ಬತ್ತುತ್ತವೆ.'),
        h('Do this', 'ಇದನ್ನು ಮಾಡಿ'),
        p('Ask the oldest person you know: how full was our kere when you were my age? Write down the answer and share it in class.', 'ನಿಮಗೆ ಗೊತ್ತಿರುವ ಅತಿ ಹಿರಿಯರನ್ನು ಕೇಳಿ: ನೀವು ನನ್ನ ವಯಸ್ಸಿನವರಾಗಿದ್ದಾಗ ನಮ್ಮ ಕೆರೆ ಎಷ್ಟು ತುಂಬಿರುತ್ತಿತ್ತು? ಉತ್ತರ ಬರೆದುಕೊಂಡು ತರಗತಿಯಲ್ಲಿ ಹೇಳಿ.')),
    ],
    glossary: {
      vapour: word('water vapour', 'ನೀರಾವಿ', 'Water in the form of a gas. We cannot see it.', 'ಅನಿಲ ರೂಪದಲ್ಲಿರುವ ನೀರು. ಇದು ಕಣ್ಣಿಗೆ ಕಾಣುವುದಿಲ್ಲ.'),
      evaporation: word('evaporation', 'ಆವಿಯಾಗುವಿಕೆ', 'Liquid water turning into vapour.', 'ದ್ರವ ರೂಪದ ನೀರು ಆವಿಯಾಗುವುದು.'),
      condensation: word('condensation', 'ಸಾಂದ್ರೀಕರಣ', 'Vapour cooling and turning back into water.', 'ಆವಿ ತಂಪಾಗಿ ಮತ್ತೆ ನೀರಾಗುವುದು.'),
      groundwater: word('groundwater', 'ಅಂತರ್ಜಲ', 'Water stored under the ground, in soil and rock.', 'ನೆಲದೊಳಗೆ, ಮಣ್ಣು ಮತ್ತು ಬಂಡೆಗಳ ನಡುವೆ ಇರುವ ನೀರು.'),
    },
  },
  quiz: [
    ask('q1', t('What makes a puddle dry up?', 'ನಿಂತ ನೀರು ಒಣಗಲು ಮುಖ್ಯ ಕಾರಣವೇನು?'), [t('Heat from the sun', 'ಸೂರ್ಯನ ಶಾಖ'), t('Moonlight', 'ಚಂದ್ರನ ಬೆಳಕು'), t('Thunder', 'ಗುಡುಗು')], 0, t('The sun warms the water and it evaporates.', 'ಸೂರ್ಯನ ಶಾಖದಿಂದ ನೀರು ಆವಿಯಾಗುತ್ತದೆ.')),
    ask('q2', t('What is a cloud made of?', 'ಮೋಡ ಯಾವುದರಿಂದ ಆಗಿದೆ?'), [t('Smoke', 'ಹೊಗೆ'), t('Cotton', 'ಹತ್ತಿ'), t('Tiny drops of water', 'ನೀರಿನ ಪುಟ್ಟ ಹನಿಗಳು')], 2, t('Vapour cools high in the air and becomes tiny drops.', 'ಎತ್ತರದಲ್ಲಿ ನೀರಾವಿ ತಂಪಾಗಿ ಪುಟ್ಟ ಹನಿಗಳಾಗುತ್ತದೆ.')),
    ask('q3', t('Drops appear on the outside of a cold glass of water. What is this?', 'ತಣ್ಣೀರಿನ ಲೋಟದ ಹೊರಗೆ ಹನಿಗಳು ಮೂಡುತ್ತವೆ. ಇದು ಏನು?'), [t('Evaporation', 'ಆವಿಯಾಗುವಿಕೆ'), t('Condensation', 'ಸಾಂದ್ರೀಕರಣ'), t('The glass is leaking', 'ಲೋಟ ಸೋರುತ್ತಿದೆ')], 1, t('Vapour in the air touches the cold glass and turns into water.', 'ಗಾಳಿಯಲ್ಲಿರುವ ನೀರಾವಿ ತಣ್ಣನೆಯ ಲೋಟಕ್ಕೆ ತಾಗಿ ನೀರಾಗುತ್ತದೆ.')),
    ask('q4', t('How does a kere help the wells near it?', 'ಕೆರೆ ಹತ್ತಿರದ ಬಾವಿಗಳಿಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡುತ್ತದೆ?'), [t('Its water seeps into the ground', 'ಅದರ ನೀರು ನೆಲದೊಳಗೆ ಇಳಿಯುತ್ತದೆ'), t('It keeps the wells warm', 'ಬಾವಿಗಳನ್ನು ಬೆಚ್ಚಗಿಡುತ್ತದೆ'), t('It does not help', 'ಸಹಾಯ ಮಾಡುವುದಿಲ್ಲ')], 0, t('The water that seeps down becomes groundwater, which fills wells.', 'ಕೆಳಗಿಳಿದ ನೀರು ಅಂತರ್ಜಲವಾಗಿ ಬಾವಿಗಳನ್ನು ತುಂಬುತ್ತದೆ.')),
    ask('q5', t('What is the right order?', 'ಸರಿಯಾದ ಕ್ರಮ ಯಾವುದು?'), [t('Rain, evaporation, cloud', 'ಮಳೆ, ಆವಿಯಾಗುವಿಕೆ, ಮೋಡ'), t('Cloud, evaporation, rain', 'ಮೋಡ, ಆವಿಯಾಗುವಿಕೆ, ಮಳೆ'), t('Evaporation, rain, cloud', 'ಆವಿಯಾಗುವಿಕೆ, ಮಳೆ, ಮೋಡ')], 0, t('Rain falls, the water evaporates, and it forms clouds that bring rain again.', 'ಮಳೆ ಬೀಳುತ್ತದೆ, ನೀರು ಆವಿಯಾಗುತ್ತದೆ, ಮೋಡವಾಗಿ ಮತ್ತೆ ಮಳೆ ತರುತ್ತದೆ.')),
  ],
};
