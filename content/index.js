import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { t } from './build.js';
import fractions from './chapters/maths5-fractions.js';
import area from './chapters/maths5-area.js';
import water from './chapters/evs5-water.js';
import seeds from './chapters/evs5-seeds.js';
import ratio from './chapters/maths6-ratio.js';
import magnets from './chapters/science6-magnets.js';
import integers from './chapters/maths7-integers.js';
import leaves from './chapters/science7-leaves.js';

export const subjects = [
  { id: 'maths', name: t('Maths', 'ಗಣಿತ') },
  { id: 'science', name: t('Science', 'ವಿಜ್ಞಾನ') },
  { id: 'evs', name: t('Environment', 'ಪರಿಸರ ಅಧ್ಯಯನ') },
  { id: 'kannada', name: t('Kannada', 'ಕನ್ನಡ') },
  { id: 'english', name: t('English', 'ಇಂಗ್ಲಿಷ್') },
  { id: 'social', name: t('Social Science', 'ಸಮಾಜ ವಿಜ್ಞಾನ') },
];
export const chapters = [fractions, area, water, seeds, ratio, magnets, integers, leaves];

// Made by tools/media/make.js. Missing files are skipped, not an error.
export const media = [
  { id: 'c5-evs-water-video', chapter: 'c5-evs-water', kind: 'video', file: 'water-cycle.mp4', mime: 'video/mp4', title: t('Watch: the journey of a drop', 'ನೋಡಿ: ಒಂದು ಹನಿಯ ಪಯಣ') },
  { id: 'c5-maths-fractions-video', chapter: 'c5-maths-fractions', kind: 'video', file: 'fractions.mp4', mime: 'video/mp4', title: t('Watch: cutting the holige', 'ನೋಡಿ: ಹೋಳಿಗೆ ಕತ್ತರಿಸೋಣ') },
  { id: 'c5-maths-fractions-sheet', chapter: 'c5-maths-fractions', kind: 'pdf', file: 'fractions-worksheet.pdf', mime: 'application/pdf', title: t('Worksheet to print', 'ಮುದ್ರಿಸಲು ಅಭ್ಯಾಸ ಹಾಳೆ') },
].map((m) => ({ ...m, path: fileURLToPath(new URL(`./media/${m.file}`, import.meta.url)) })).filter((m) => existsSync(m.path));
export const readMedia = (m) => readFileSync(m.path);
