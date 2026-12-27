// Add a language here, add web/src/locales/<code>.json, and it appears in the app.
export const LANGUAGES = [
  { code: 'kn', name: 'ಕನ್ನಡ', speech: 'kn-IN' },
  { code: 'en', name: 'English', speech: 'en-IN' },
];
export const LANG_CODES = LANGUAGES.map((l) => l.code);

/** Text in the wanted language, or whatever language it does exist in. */
export function pick(text, lang) {
  if (!text) return '';
  if (typeof text === 'string') return text;
  return text[lang] || LANG_CODES.map((c) => text[c]).find(Boolean) || Object.values(text)[0] || '';
}
