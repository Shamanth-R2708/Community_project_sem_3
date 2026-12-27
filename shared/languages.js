// The app's own words. Add a language here with web/src/locales/<code>.json.
export const LANGUAGES = [
  { code: 'kn', name: 'ಕನ್ನಡ', speech: ['kn-IN'] },
  { code: 'en', name: 'English', speech: ['en-IN', 'en-GB', 'en-US'] },
];
export const LANG_CODES = LANGUAGES.map((l) => l.code);
// Few devices have a Sanskrit voice. A Hindi voice reads Devanagari closely.
export const SPEECH = { ...Object.fromEntries(LANGUAGES.map((l) => [l.code, l.speech])), sa: ['sa-IN', 'hi-IN'], hi: ['hi-IN'] };

/** Text in the wanted language, or in whatever language it does exist. */
export function pick(text, lang) {
  if (!text) return '';
  if (typeof text === 'string') return text;
  return text[lang] || LANG_CODES.map((c) => text[c]).find(Boolean) || Object.values(text)[0] || '';
}
/** The language of a line, from its letters. */
export function langOf(s) {
  if (/[\u0C80-\u0CFF]/.test(s)) return 'kn';
  if (/[\u0900-\u097F]/.test(s)) return 'sa';
  return 'en';
}
