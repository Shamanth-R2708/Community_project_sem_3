import i18n from 'i18next';
import { initReactI18next, useTranslation } from 'react-i18next';
import { LANG_CODES, pick, langOf } from '../../../shared/languages.js';
import { SUBJECTS } from '../../../shared/subjects.js';
import { local, SIM } from './env.js';

const files = import.meta.glob('../locales/*.json', { eager: true, import: 'default' });
const resources = Object.fromEntries(Object.entries(files).map(([p, v]) => [p.match(/(\w+)\.json$/)[1], { translation: v }]));

const saved = SIM?.lang ?? local.get('lang');
i18n.use(initReactI18next).init({
  resources, lng: LANG_CODES.includes(saved) ? saved : 'en', fallbackLng: 'en',
  interpolation: { escapeValue: false }, keySeparator: '.', returnNull: false,
});
const apply = (l) => { document.documentElement.lang = l; };
apply(i18n.language);
export function setLang(l) {
  i18n.changeLanguage(l);
  apply(l);
  local.set('lang', l);
}
export const say = (...a) => i18n.t(...a);
export const inLang = (o) => pick(o, i18n.language);

/** t() for the app's own words, tx() for text inside books and titles. */
export function useLang() {
  const { t, i18n: i } = useTranslation();
  const lang = i.language;
  return {
    t, lang, tx: (o) => pick(o, lang), subject: (s) => pick(SUBJECTS[s], lang),
    num: (n) => new Intl.NumberFormat(`${lang}-IN`, { numberingSystem: 'latn' }).format(n),
    date: (d, o = { day: 'numeric', month: 'short' }) => new Intl.DateTimeFormat(`${lang}-IN`, { ...o, numberingSystem: 'latn' }).format(new Date(d)),
    size: (b) => (b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1048576).toFixed(1)} MB`),
    /** A sentence for any error the server or the device can raise. */
    why: (e) => {
      const field = e?.detail?.fields?.map((f) => f.why).find((w) => i18n.exists(`error.field.${w}`));
      return field ? t(`error.field.${field}`) : t(`error.${e?.code}`, { defaultValue: t('error.server'), ...(e?.detail?.left != null ? { count: e.detail.left } : {}), ...(e?.detail?.minutes ? { count: e.detail.minutes } : {}) });
    },
  };
}
/** Marks text with the language its letters belong to, for fonts and screen readers. */
export const lang = (s) => { const l = langOf(typeof s === 'string' ? s : ''); return l === 'en' ? undefined : l; };
