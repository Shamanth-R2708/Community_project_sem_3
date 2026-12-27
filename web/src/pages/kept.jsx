import { useEffect, useState } from 'react';
import { Link } from 'wouter';
import { useApp } from '../lib/state.js';
import { useLang } from '../lib/i18n.js';
import { removeAll, shelf, itemsOf } from '../lib/library.js';
import { Title, Empty } from '../ui/parts.jsx';
import { Icon } from '../ui/icons.jsx';

export function Kept() {
  const { t, tx, size } = useLang();
  const catalog = useApp((s) => s.catalog);
  const saved = useApp((s) => s.saved);
  const [room, setRoom] = useState(null);
  useEffect(() => { navigator.storage?.estimate?.().then((e) => setRoom(e.quota - e.usage), () => {}); }, [saved]);
  const rows = shelf(catalog).map((c) => {
    const { resources, quizzes } = itemsOf(catalog, c.id);
    const all = [...resources, ...quizzes];
    const here = all.filter((x) => saved[x.id]);
    return { c, all, here, bytes: here.reduce((n, x) => n + saved[x.id].bytes, 0) };
  }).filter((r) => r.here.length);
  const total = rows.reduce((n, r) => n + r.bytes, 0);
  return (
    <div className="max-w-3xl">
      <Title sub={t('kept.sub')}>{t('nav.kept')}</Title>
      {rows.length ? (
        <>
          <p className="mb-4">{t('kept.using', { size: size(total) })}{room > 0 && ` ${t('kept.room', { size: room > 2e9 ? '2 GB+' : size(room) })}`}</p>
          <ul className="sheet divide-y divide-rule">
            {rows.map(({ c, all, here, bytes }) => (
              <li key={c.id} className="flex items-center gap-2 pr-2">
                <Link href={`/chapter/${c.id}`} className="grow flex items-center gap-4 pl-4 py-3 hover:underline underline-offset-4">
                  <span className="w-2.5 h-12 rounded-sm border border-ink" style={{ background: `var(--color-${c.subject})` }} />
                  <span><span className="font-display text-lg leading-tight block">{tx(c.title)}</span><span className="text-soft text-[0.93rem]">{here.length === all.length ? t('kept.all') : t('kept.some', { n: here.length, of: all.length })} · {size(bytes)}</span></span>
                </Link>
                <button type="button" className="btn btn-plain btn-small" onClick={() => removeAll(here.map((x) => x.id))} aria-label={`${t('kept.remove')}: ${tx(c.title)}`}><Icon name="trash" size={20} /><span className="max-sm:sr-only">{t('kept.remove')}</span></button>
              </li>
            ))}
          </ul>
        </>
      ) : <Empty title={t('kept.none')} icon="down">{t('kept.noneText')}<div><Link href="/library" className="btn mt-4">{t('nav.library')}</Link></div></Empty>}
    </div>
  );
}
