import i18n from 'i18next';
import { initReactI18next, useTranslation } from 'react-i18next';
import { LANG_CODES, pick } from '../../../shared/languages.js';

const files = import.meta.glob('../locales/*.json', { eager: true, import: 'default' });
const resources = Object.fromEntries(Object.entries(files).map(([p, v]) => [p.match(/(\w+)\.json$/)[1], { translation: v }]));

const saved = (() => { try { return localStorage.getItem('lang'); } catch { return null; } })();
i18n.use(initReactI18next).init({
  resources, lng: LANG_CODES.includes(saved) ? saved : 'kn', fallbackLng: 'en',
  interpolation: { escapeValue: false }, keySeparator: '.', returnNull: false,
});
const apply = (l) => { document.documentElement.lang = l; };
apply(i18n.language);
export function setLang(l) {
  i18n.changeLanguage(l);
  apply(l);
  try { localStorage.setItem('lang', l); } catch { /* private mode */ }
}

/** t() for the app's own words, tx() for text inside books and titles. */
export function useLang() {
  const { t, i18n: i } = useTranslation();
  const lang = i.language;
  return {
    t, lang, tx: (o) => pick(o, lang),
    num: (n) => new Intl.NumberFormat(`${lang}-IN`, { numberingSystem: 'latn' }).format(n),
    date: (d, o = { day: 'numeric', month: 'short' }) => new Intl.DateTimeFormat(`${lang}-IN`, { ...o, numberingSystem: 'latn' }).format(new Date(d)),
    size: (b) => (b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1048576).toFixed(1)} MB`),
    /** A sentence for any error the server or the device can raise. */
    why: (e) => t(`error.${e?.code}`, { defaultValue: t('error.server') }),
  };
}
