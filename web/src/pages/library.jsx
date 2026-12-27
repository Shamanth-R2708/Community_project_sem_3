import { useSearch, useLocation } from 'wouter';
import { useApp } from '../lib/state.js';
import { useLang } from '../lib/i18n.js';
import { shelf, search } from '../lib/library.js';
import { Title, Shelf, Empty, Waiting } from '../ui/parts.jsx';
import { Icon } from '../ui/icons.jsx';

export function Library() {
  const { t, tx, num } = useLang();
  const catalog = useApp((s) => s.catalog);
  const params = new URLSearchParams(useSearch());
  const [, go] = useLocation();
  if (!catalog) return <Waiting />;
  const q = params.get('q') ?? '';
  const subject = params.get('subject') ?? '';
  // Filters live in the address, so Back works and a shelf can be linked to.
  const put = (k, v) => { if (v) params.set(k, v); else params.delete(k); go(`/library?${params}`, { replace: true }); };
  const found = (q ? search(catalog, q) : shelf(catalog)).filter((c) => !subject || c.subject === subject);
  const inUse = new Set(shelf(catalog).map((c) => c.subject));
  const grades = [...new Set(found.map((c) => c.grade))];
  return (
    <>
      <Title>{t('nav.library')}</Title>
      <div className="relative mb-4 max-w-xl">
        <Icon name="search" className="absolute left-3 top-3 text-soft" />
        <input type="search" className="field !pl-11" value={q} onChange={(e) => put('q', e.target.value)} placeholder={t('library.search')} aria-label={t('library.search')} />
      </div>
      <div className="flex flex-wrap gap-2 mb-8" role="group" aria-label={t('library.subjects')}>
        {[{ id: '', name: null }, ...catalog.subjects.filter((s) => inUse.has(s.id))].map((s) => (
          <button key={s.id} type="button" aria-pressed={subject === s.id} onClick={() => put('subject', s.id)}
            style={{ background: subject === s.id ? undefined : s.id ? `var(--color-${s.id})` : '#fff' }}
            className={`rounded-lg border-2 border-ink px-4 min-h-11 font-semibold ${subject === s.id ? 'bg-ink text-white' : ''}`}>{s.name ? tx(s.name) : t('library.all')}</button>
        ))}
      </div>
      <p className="sr-only" role="status">{t('library.found', { count: found.length })}</p>
      {grades.map((g) => <Shelf key={g} chapters={found.filter((c) => c.grade === g)} label={t('home.shelf', { n: num(g) })} />)}
      {!found.length && <Empty title={t('library.none')} icon="search">{t('library.noneText')}</Empty>}
    </>
  );
}
