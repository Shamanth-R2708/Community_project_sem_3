import { t, p, h, tip, figure, svg, page, word, ask, INK, SUN, RED, SKY, LEAF, PALE, MUD } from '../build.js';
const leaf = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0C-46-26-40-82 0-112 40-82 46-26 0 0z" fill="${LEAF}" stroke="${INK}" stroke-width="2.5"/><path d="M0 16V-96M0-24l22-18M0-24l-22-18M0-52l20-16M0-52l-20-16" stroke="#fff" stroke-width="2.5" stroke-linecap="round" fill="none"/></g>`;
export default {
  id: 'c7-science-leaves', grade: 7, subject: 'science', number: 1,
  title: t('The kitchen in a leaf', 'ಎಲೆಯೊಳಗಿನ ಅಡುಗೆಮನೆ'),
  summary: t('How plants make their own food', 'ಸಸ್ಯಗಳು ಆಹಾರ ತಯಾರಿಸುವ ಬಗೆ'),
  cover: svg('0 0 200 140', `<circle cx="42" cy="36" r="18" fill="${SUN}" stroke="${INK}" stroke-width="2"/><g stroke="${INK}" stroke-width="2.5" stroke-linecap="round"><path d="M66 46l16 8M58 60l12 12M42 64v14"/></g>${leaf(122, 124, 1)}`),
  book: {
    pages: [
      page('Who feeds the tree?', 'ಮರಕ್ಕೆ ಊಟ ಯಾರು ಕೊಡುತ್ತಾರೆ?',
        p('You eat ragi mudde. The cow eats grass. But nobody feeds the honge tree by the road, and still it grows tall. How?', 'ನೀವು ರಾಗಿ ಮುದ್ದೆ ತಿನ್ನುತ್ತೀರಿ. ಹಸು ಹುಲ್ಲು ತಿನ್ನುತ್ತದೆ. ಆದರೆ ರಸ್ತೆ ಬದಿಯ ಹೊಂಗೆ ಮರಕ್ಕೆ ಯಾರೂ ಊಟ ಕೊಡುವುದಿಲ್ಲ. ಆದರೂ ಅದು ಎತ್ತರವಾಗಿ ಬೆಳೆಯುತ್ತದೆ. ಹೇಗೆ?'),
        p('Green plants make their own food. They are called [[autotroph|autotrophs]]. Animals and people, who must eat others, are heterotrophs.', 'ಹಸಿರು ಸಸ್ಯಗಳು ತಮ್ಮ ಆಹಾರವನ್ನು ತಾವೇ ತಯಾರಿಸುತ್ತವೆ. ಅವು [[autotroph|ಸ್ವಪೋಷಕಗಳು]]. ಬೇರೆಯವುಗಳನ್ನು ತಿನ್ನಬೇಕಾದ ಪ್ರಾಣಿಗಳು ಮತ್ತು ಮನುಷ್ಯರು ಪರಪೋಷಕಗಳು.')),
      page('The recipe', 'ಅಡುಗೆಯ ವಿಧಾನ',
        figure('0 0 340 190', `<rect width="340" height="190" fill="${PALE}"/><circle cx="50" cy="42" r="22" fill="${SUN}" stroke="${INK}" stroke-width="2"/>${leaf(170, 158, 1.15)}<g fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M80 56l44 24m-10-1l11 2-5-10"/><path d="M50 118h66m-9-7l10 7-10 7"/><path d="M170 188v-8"/><path d="M222 84h62m-9-7l10 7-10 7"/><path d="M222 126h62m-9-7l10 7-10 7"/></g><g font-family="sans-serif" font-size="15" font-weight="700" fill="${INK}"><text x="12" y="123">CO₂</text><text x="186" y="184">H₂O</text><text x="292" y="89">O₂</text><rect x="292" y="112" width="26" height="26" fill="#fff" stroke="${INK}" stroke-width="2"/></g>`, 'In: sunlight, carbon dioxide, water. Out: oxygen and sugar.', 'ಒಳಗೆ: ಸೂರ್ಯನ ಬೆಳಕು, ಇಂಗಾಲದ ಡೈಆಕ್ಸೈಡ್, ನೀರು. ಹೊರಗೆ: ಆಮ್ಲಜನಕ ಮತ್ತು ಸಕ್ಕರೆ.'),
        p('**Ingredients:** water from the roots, and carbon dioxide from the air, which enters through tiny holes called [[stomata|stomata]].', '**ಬೇಕಾಗುವ ಸಾಮಗ್ರಿ:** ಬೇರಿನಿಂದ ನೀರು, ಮತ್ತು ಗಾಳಿಯಿಂದ ಇಂಗಾಲದ ಡೈಆಕ್ಸೈಡ್. ಇದು [[stomata|ಪತ್ರರಂಧ್ರ]]ಗಳೆಂಬ ಪುಟ್ಟ ರಂಧ್ರಗಳ ಮೂಲಕ ಒಳಬರುತ್ತದೆ.'),
        p('**Stove:** sunlight. **Cook:** [[chlorophyll|chlorophyll]], the green colour in the leaf, which catches the light.', '**ಒಲೆ:** ಸೂರ್ಯನ ಬೆಳಕು. **ಅಡುಗೆಯವರು:** [[chlorophyll|ಪತ್ರಹರಿತ್ತು]]. ಎಲೆಯ ಈ ಹಸಿರು ಬಣ್ಣ ಬೆಳಕನ್ನು ಹಿಡಿಯುತ್ತದೆ.'),
        p('**Dish:** sugar, which the plant stores as starch. Oxygen is left over and goes into the air we breathe. The whole process is [[photosynthesis|photosynthesis]].', '**ಅಡುಗೆ:** ಸಕ್ಕರೆ. ಸಸ್ಯ ಇದನ್ನು ಪಿಷ್ಟವಾಗಿ ಸಂಗ್ರಹಿಸುತ್ತದೆ. ಉಳಿದ ಆಮ್ಲಜನಕ ನಾವು ಉಸಿರಾಡುವ ಗಾಳಿಗೆ ಸೇರುತ್ತದೆ. ಈ ಇಡೀ ಕ್ರಿಯೆಯೇ [[photosynthesis|ದ್ಯುತಿಸಂಶ್ಲೇಷಣೆ]].')),
      page('Test it', 'ಪರೀಕ್ಷಿಸಿ',
        p('Cover part of a leaf, still on the plant, with black paper. Leave it in the sun for three days. Then take the paper off. What do you see?', 'ಗಿಡದಲ್ಲೇ ಇರುವ ಎಲೆಯ ಒಂದು ಭಾಗವನ್ನು ಕಪ್ಪು ಕಾಗದದಿಂದ ಮುಚ್ಚಿ. ಮೂರು ದಿನ ಬಿಸಿಲಿನಲ್ಲಿ ಬಿಡಿ. ನಂತರ ಕಾಗದ ತೆಗೆಯಿರಿ. ಏನು ಕಾಣುತ್ತದೆ?'),
        p('The covered part is paler. Without light, the leaf could not cook there. With your teacher, you can use iodine to show that only the uncovered part has starch.', 'ಮುಚ್ಚಿದ ಭಾಗ ಮಂಕಾಗಿದೆ. ಬೆಳಕಿಲ್ಲದೆ ಅಲ್ಲಿ ಆಹಾರ ತಯಾರಾಗಲಿಲ್ಲ. ಮುಚ್ಚದ ಭಾಗದಲ್ಲಿ ಮಾತ್ರ ಪಿಷ್ಟವಿದೆ ಎಂದು ಶಿಕ್ಷಕರ ಸಹಾಯದಿಂದ ಅಯೋಡಿನ್ ಬಳಸಿ ತೋರಿಸಬಹುದು.'),
        h('Think', 'ಯೋಚಿಸಿ'),
        p('Almost everything you ate today began in a leaf. Can you trace your lunch back to sunlight?', 'ಇಂದು ನೀವು ತಿಂದ ಬಹುತೇಕ ಎಲ್ಲವೂ ಒಂದು ಎಲೆಯಲ್ಲೇ ಶುರುವಾಯಿತು. ನಿಮ್ಮ ಊಟದಿಂದ ಸೂರ್ಯನ ಬೆಳಕಿನವರೆಗಿನ ದಾರಿ ಹುಡುಕಬಲ್ಲಿರಾ?')),
    ],
    glossary: {
      autotroph: word('autotroph', 'ಸ್ವಪೋಷಕ', 'A living thing that makes its own food.', 'ತನ್ನ ಆಹಾರವನ್ನು ತಾನೇ ತಯಾರಿಸುವ ಜೀವಿ.'),
      stomata: word('stomata', 'ಪತ್ರರಂಧ್ರ', 'Tiny holes in a leaf that let gases in and out.', 'ಅನಿಲಗಳು ಒಳಹೊರ ಹೋಗಲು ಎಲೆಯಲ್ಲಿರುವ ಪುಟ್ಟ ರಂಧ್ರಗಳು.'),
      chlorophyll: word('chlorophyll', 'ಪತ್ರಹರಿತ್ತು', 'The green substance in leaves that catches sunlight.', 'ಸೂರ್ಯನ ಬೆಳಕನ್ನು ಹಿಡಿಯುವ, ಎಲೆಯಲ್ಲಿರುವ ಹಸಿರು ವಸ್ತು.'),
      photosynthesis: word('photosynthesis', 'ದ್ಯುತಿಸಂಶ್ಲೇಷಣೆ', 'Making food from water and carbon dioxide using light.', 'ಬೆಳಕನ್ನು ಬಳಸಿ ನೀರು ಮತ್ತು ಇಂಗಾಲದ ಡೈಆಕ್ಸೈಡ್‌ನಿಂದ ಆಹಾರ ತಯಾರಿಸುವುದು.'),
    },
  },
  quiz: [
    ask('q1', t('Which gas does a leaf take in to make food?', 'ಆಹಾರ ತಯಾರಿಸಲು ಎಲೆ ಯಾವ ಅನಿಲವನ್ನು ತೆಗೆದುಕೊಳ್ಳುತ್ತದೆ?'), [t('Oxygen', 'ಆಮ್ಲಜನಕ'), t('Carbon dioxide', 'ಇಂಗಾಲದ ಡೈಆಕ್ಸೈಡ್'), t('Nitrogen', 'ಸಾರಜನಕ')], 1, t('Carbon dioxide goes in; oxygen comes out.', 'ಇಂಗಾಲದ ಡೈಆಕ್ಸೈಡ್ ಒಳಗೆ, ಆಮ್ಲಜನಕ ಹೊರಗೆ.')),
    ask('q2', t('What catches the sunlight?', 'ಸೂರ್ಯನ ಬೆಳಕನ್ನು ಹಿಡಿಯುವುದು ಯಾವುದು?'), [t('Stomata', 'ಪತ್ರರಂಧ್ರ'), t('Roots', 'ಬೇರು'), t('Chlorophyll', 'ಪತ್ರಹರಿತ್ತು')], 2, t('Chlorophyll is the green substance that absorbs light.', 'ಪತ್ರಹರಿತ್ತು ಬೆಳಕನ್ನು ಹೀರುವ ಹಸಿರು ವಸ್ತು.')),
    ask('q3', t('How does carbon dioxide enter a leaf?', 'ಇಂಗಾಲದ ಡೈಆಕ್ಸೈಡ್ ಎಲೆಯೊಳಗೆ ಹೇಗೆ ಬರುತ್ತದೆ?'), [t('Through the stomata', 'ಪತ್ರರಂಧ್ರಗಳ ಮೂಲಕ'), t('Through the roots', 'ಬೇರುಗಳ ಮೂಲಕ'), t('Through the flowers', 'ಹೂಗಳ ಮೂಲಕ')], 0, t('Stomata are the tiny openings in the leaf.', 'ಪತ್ರರಂಧ್ರಗಳು ಎಲೆಯಲ್ಲಿರುವ ಪುಟ್ಟ ತೆರಪುಗಳು.')),
    ask('q4', t('Part of a leaf was covered for three days. Which part has starch?', 'ಎಲೆಯ ಒಂದು ಭಾಗವನ್ನು ಮೂರು ದಿನ ಮುಚ್ಚಲಾಗಿತ್ತು. ಪಿಷ್ಟ ಎಲ್ಲಿದೆ?'), [t('The covered part', 'ಮುಚ್ಚಿದ ಭಾಗದಲ್ಲಿ'), t('The part in the light', 'ಬೆಳಕಿನಲ್ಲಿದ್ದ ಭಾಗದಲ್ಲಿ'), t('Both the same', 'ಎರಡರಲ್ಲೂ ಒಂದೇ')], 1, t('No light, no photosynthesis, so no new starch.', 'ಬೆಳಕಿಲ್ಲದಿದ್ದರೆ ದ್ಯುತಿಸಂಶ್ಲೇಷಣೆ ಇಲ್ಲ, ಹೊಸ ಪಿಷ್ಟವೂ ಇಲ್ಲ.')),
    ask('q5', t('Which of these is an autotroph?', 'ಇವುಗಳಲ್ಲಿ ಸ್ವಪೋಷಕ ಯಾವುದು?'), [t('Cow', 'ಹಸು'), t('Honge tree', 'ಹೊಂಗೆ ಮರ'), t('Child', 'ಮಗು')], 1, t('Only the tree makes its own food.', 'ಮರ ಮಾತ್ರ ತನ್ನ ಆಹಾರವನ್ನು ತಾನೇ ತಯಾರಿಸುತ್ತದೆ.')),
  ],
};
