import { useState } from 'react';
import { post, del } from '../lib/api.js';
import { countRequests } from '../lib/session.js';
import { useApp, toast } from '../lib/state.js';
import { useLang } from '../lib/i18n.js';
import { GRADES } from '../../../shared/subjects.js';
import { Dialog, Empty, Problem, Sure, Title, useAction } from '../ui/parts.jsx';
import { Icon } from '../ui/icons.jsx';
import { Live, useLoad } from './live-page.jsx';

export default function Students() {
  const { t } = useLang();
  const people = useLoad('/teach/people');
  return (
    <>
      <Title sub={t('students.sub')}>{t('nav.students')}</Title>
      <Live of={people}>{(d) => <><Requests list={d.requests} reload={people.reload} /><List list={d.students} reload={people.reload} /></>}</Live>
    </>
  );
}

function Requests({ list, reload }) {
  const { t, num, date } = useLang();
  const me = useApp((s) => s.user.id);
  const { busy, error, run } = useAction();
  const decide = (r, approve) => run(async () => {
    try { await post(`/teach/requests/${r.id}`, { approve }); toast(t(approve ? 'students.approved' : 'students.rejected', { name: r.name })); } finally { reload(); countRequests(); }
  });
  return (
    <section className="mb-10" aria-label={t('students.requests')}>
      <h2 className="mb-3">{t('students.requests')} {list.length > 0 && <span className="text-soft">({num(list.length)})</span>}</h2>
      <Problem error={error} />
      {list.length ? (
        <ul className="grid lg:grid-cols-2 gap-3 mt-2">{list.map((r) => (
          <li key={r.id} data-sim="request" className="rise rounded-2xl border-2 border-turmeric bg-card p-4 flex flex-wrap items-center gap-3">
            <span className="grow basis-44 min-w-0"><span className="font-display text-lg leading-tight block break-words">{r.name}</span><span className="text-soft text-[0.93rem]">{t('class', { n: num(r.grade) })} · {r.username} · {date(r.at)}<span className="block">{r.teacherId === me ? t('students.yourCode') : t('students.codeOf', { name: r.teacher ?? '?' })}</span></span></span>
            <button type="button" className="btn btn-go btn-small" disabled={busy} onClick={() => decide(r, true)} data-sim="approve" aria-label={t('students.approveName', { name: r.name })}><Icon name="done" size={20} />{t('students.approve')}</button>
            <button type="button" className="btn btn-line btn-small" disabled={busy} onClick={() => decide(r, false)} aria-label={t('students.rejectName', { name: r.name })}><Icon name="cross" size={20} />{t('students.reject')}</button>
          </li>))}
        </ul>
      ) : <Empty title={t('students.noRequests')} art="girl boy">{t('students.noRequestsText')}</Empty>}
    </section>
  );
}

function List({ list, reload }) {
  const { t, num, date } = useLang();
  const { busy, error, run, setError } = useAction();
  const [gone, setGone] = useState(null), [fresh, setFresh] = useState(null);
  if (!list.length) return null;
  return (
    <section>
      {GRADES.filter((g) => list.some((s) => s.grade === g)).map((g) => (
        <div key={g} className="mb-7"><h2 className="mb-2.5">{t('class', { n: num(g) })}</h2>
          <ul className="sheet divide-y divide-rule">{list.filter((s) => s.grade === g).map((s) => (
            <li key={s.id} className="px-4 py-3 flex flex-wrap items-center gap-x-5 gap-y-2">
              <span className="grow basis-52 min-w-0"><span className="font-semibold leading-tight block break-words">{s.name}</span><span className="text-soft text-[0.92rem]">{s.username} · {s.status === 'rejected' ? t('students.wasRejected') : t('students.by', { name: s.decidedBy ?? '?' })}</span></span>
              {s.status === 'active' && <span className="text-[0.95rem] tabular-nums basis-64">{s.quizzes ? `${t('students.quizzes', { count: s.quizzes })} · ${t('students.average', { n: num(s.average) })}` : t('students.noQuiz')}<span className="block text-soft">{t('students.books', { count: s.booksDone })}{s.lastSeen && ` · ${t('students.seen', { date: date(s.lastSeen) })}`}</span></span>}
              <span className="flex">
                {s.status === 'active' && <button type="button" className="btn btn-plain btn-small" onClick={() => run(async () => setFresh(await post(`/teach/students/${s.id}/password`)))} disabled={busy} aria-label={`${t('students.newPassword')}: ${s.name}`}><Icon name="key" size={20} />{t('students.newPassword')}</button>}
                <button type="button" className="btn btn-plain btn-small" onClick={() => { setError(null); setGone(s); }} aria-label={`${t('teach.remove')}: ${s.name}`}><Icon name="trash" size={20} /></button>
              </span>
            </li>))}
          </ul>
        </div>
      ))}
      <Sure ask={gone && { title: t('students.removeTitle'), text: t('students.removeText', { name: gone.name }) }} onClose={() => setGone(null)} yes={t('teach.remove')} busy={busy} error={error} onYes={() => run(async () => { await del(`/teach/students/${gone.id}`); setGone(null); reload(); })} />
      <Dialog open={!!fresh} onClose={() => setFresh(null)} title={t('students.newPassword')}>
        <p>{t('students.passwordText', { name: fresh?.name })}</p>
        <dl className="my-4 grid grid-cols-[auto_1fr] gap-x-5 gap-y-1 text-lg"><dt className="text-soft">{t('front.username')}</dt><dd className="font-semibold">{fresh?.username}</dd><dt className="text-soft">{t('front.password')}</dt><dd className="font-display text-2xl tracking-widest select-all">{fresh?.password}</dd></dl>
      </Dialog>
    </section>
  );
}
