import { useLang } from '../lib/i18n.js';

/** Home > Class 5 > Mathematics > Fractions: the same path everywhere. */
export function useTrail() {
  const { t, tx, num, subject } = useLang();
  return ({ grade, subject: s, book } = {}) => {
    const g = grade ?? book?.grade, sub = s ?? book?.subject;
    return [
      { to: '/', name: t('nav.home') },
      ...(g ? [{ to: `/grade/${g}`, name: t('class', { n: num(g) }) }] : []),
      ...(sub ? [{ to: `/grade/${g}/${sub}`, name: subject(sub) }] : []),
      ...(book ? [{ to: `/book/${book.id}`, name: tx(book.title) }] : []),
    ];
  };
}
