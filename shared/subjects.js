export const GRADES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
export const SUBJECTS = {
  english: { en: 'English', kn: 'ಇಂಗ್ಲಿಷ್' },
  kannada: { en: 'Kannada', kn: 'ಕನ್ನಡ' },
  sanskrit: { en: 'Sanskrit', kn: 'ಸಂಸ್ಕೃತ' },
  maths: { en: 'Mathematics', kn: 'ಗಣಿತ' },
  evs: { en: 'EVS', kn: 'ಪರಿಸರ ಅಧ್ಯಯನ' },
  science: { en: 'Science', kn: 'ವಿಜ್ಞಾನ' },
  social: { en: 'Social Science', kn: 'ಸಮಾಜ ವಿಜ್ಞಾನ' },
};
const LOW = ['english', 'kannada', 'sanskrit', 'maths', 'evs'];
const HIGH = ['english', 'kannada', 'sanskrit', 'maths', 'science', 'social'];
/** Karnataka State Board: EVS up to Class 5, then Science and Social Science. */
export const subjectsFor = (grade) => (grade <= 5 ? LOW : HIGH);
export const teaches = (grade, subject) => GRADES.includes(grade) && subjectsFor(grade).includes(subject);
/** First, second or third language, where it applies. */
export const LANGUAGE_PLACE = { english: 1, kannada: 2, sanskrit: 3 };
