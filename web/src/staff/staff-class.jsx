import { useState } from 'react';
import { useLang } from '../lib/i18n.js';
import { useApp, toast } from '../lib/state.js';
import { api, post } from '../lib/api.js';
import { Title, Choice, Dialog, Empty, Field, Problem, useAction } from '../ui/parts.jsx';
import { Icon, Picture } from '../ui/icons.jsx';
import { useLoad, Live, Sure, ChapterPick } from './staff-common.jsx';

export function ClassPage({ id }) {
  const load = useLoad(`/teach/classes/${id}`);
  const [view, setView] = useState('results');
  const { t, num } = useLang();
  return (
    <Live of={load}>{(data) => (
      <>
        <Title back="/teach" sub={<>{t('signIn.code')}: <strong className="font-display text-ink tracking-[0.12em]">{data.class.code}</strong></>}>{t('class')} {num(data.class.grade)}{data.class.section}</Title>
        <div className="mb-6 no-print"><Choice label={t('staff.view')} value={view} onChange={setView} options={['results', 'students', 'work'].map((v) => ({ value: v, label: t(`staff.tab.${v}`) }))} /></div>
        {view === 'results' && <Results data={data} />}
        {view === 'students' && <Students data={data} reload={load.reload} />}
        {view === 'work' && <SetWork data={data} reload={load.reload} />}
      </>
    )}</Live>
  );
}

function Results({ data }) {
  const { t, tx, num } = useLang();
  if (!data.quizzes.length) return <Empty title={t('staff.noResults')} icon="quiz">{t('staff.noResultsText')}</Empty>;
  return (
    <div className="space-y-4">
      <p className="text-soft max-w-[62ch]">{t('staff.resultsHow')}</p>
      {data.quizzes.map((q, i) => (
        <details key={q.id} className="sheet group" open={i === 0}>
          <summary className="list-none flex items-center gap-4 p-4 sm:px-5">
            <Icon name="right" className="transition-transform group-open:rotate-90" />
            <span className="grow"><span className="font-display text-lg leading-tight block">{tx(q.title)}</span>
              <span className="text-soft">{t('staff.takers', { n: num(q.takers), of: num(data.students.length) })} · {t('card.tries', { count: q.tries })}</span></span>
            <span className="text-right"><span className="font-display text-2xl tabular-nums">{q.average}%</span><span className="block text-soft text-[0.85rem]">{t('staff.average')}</span></span>
          </summary>
          <div className="border-t border-rule px-4 sm:px-5 pb-4">
            {q.questions[0].asked === 0 ? <p className="py-4 text-soft">{t('staff.newVersion')}</p> : (
              <table className="table">
                <thead><tr><th scope="col">{t('staff.question')}</th><th scope="col" className="w-36 sm:w-56">{t('staff.missed')}</th></tr></thead>
                <tbody>
                  {[...q.questions].sort((a, b) => b.wrong - a.wrong).map((x) => (
                    <tr key={x.id}>
                      <td><p className="font-semibold">{tx(x.text)}</p>
                        <p className="text-[0.95rem] text-soft">{t('staff.rightAnswer')}: {tx(x.answer)}</p>
                        {x.commonSlip && <p className="text-[0.95rem]">{t('staff.slip', { count: x.commonSlip.count, option: tx(x.commonSlip.option) })}</p>}</td>
                      <td className="!pr-0"><span className="block tabular-nums">{t('staff.missedBy', { n: num(x.wrong), of: num(x.asked) })}</span>
                        <span className="block h-2 rounded-sm bg-wash mt-1.5" aria-hidden="true" title={t('staff.missedBy', { n: x.wrong, of: x.asked })}><span className="block h-2 rounded-sm bg-ink" style={{ width: `${(x.wrong / x.asked) * 100}%` }} /></span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </details>
      ))}
    </div>
  );
}

function Students({ data, reload }) {
  const { t, num, date } = useLang();
  const [adding, setAdding] = useState(false);
  const [names, setNames] = useState('');
  const [slips, setSlips] = useState(null);
  const act = useAction();
  const list = names.split('\n').map((s) => s.trim()).filter(Boolean);
  const add = async (e) => {
    e.preventDefault();
    const made = await act.run(() => post(`/teach/classes/${data.class.id}/students`, { names: list }));
    if (made) { setAdding(false); setNames(''); setSlips(made); reload(); }
  };
  const reset = async (s) => { const one = await act.run(() => post(`/teach/students/${s.id}/pin`)); if (one) setSlips([one]); };
  const remove = async (s) => { if (await act.run(() => api(`/teach/students/${s.id}`, { method: 'PATCH', body: { active: false } }))) { toast(t('staff.removed', { name: s.name })); reload(); } };
  const rename = async (s, name) => { if (name && name !== s.name) { await act.run(() => api(`/teach/students/${s.id}`, { method: 'PATCH', body: { name } })); reload(); } };

  if (slips) return <Slips slips={slips} code={data.class.code} done={() => setSlips(null)} />;
  return (
    <>
      <div className="mb-4"><Problem error={act.error} /></div>
      <button type="button" className="btn mb-5" onClick={() => setAdding(true)}><Icon name="plus" />{t('staff.addStudents')}</button>
      {data.students.length ? (
        <div role="region" className="sheet px-4 sm:px-5 overflow-x-auto relative" tabIndex={0} aria-label={t('staff.tab.students')}>
          <table className="table min-w-[46rem]">
            <thead><tr>{['roll', 'name', 'quizzes', 'books', 'averageShort', 'lastSeen', 'actions'].map((h) => <th key={h} scope="col" className={h === 'actions' ? 'sr-only' : ''}>{t(`staff.col.${h}`)}</th>)}</tr></thead>
            <tbody>
              {data.students.map((s) => (
                <tr key={s.id}>
                  <td className="tabular-nums">{num(s.rollNo)}</td>
                  <td><Rename s={s} onSave={rename} /></td>
                  <td className="tabular-nums">{num(s.quizzes)}</td>
                  <td className="tabular-nums">{num(s.booksDone)}</td>
                  <td className="tabular-nums">{s.average === null ? '–' : `${s.average}%`}</td>
                  <td>{s.lastSeen ? date(s.lastSeen) : t('staff.never')}</td>
                  <td className="!pr-0 !py-1 text-right">
                    <Sure label={t('staff.newPin')} ask={t('staff.newPinAsk')} onYes={() => reset(s)} />
                    <Sure label={t('staff.remove')} ask={t('staff.removeAsk', { name: s.name })} onYes={() => remove(s)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <Empty title={t('staff.noStudents')} icon="people">{t('staff.noStudentsText')}</Empty>}
      <Dialog open={adding} onClose={() => setAdding(false)} title={t('staff.addStudents')}>
        <form onSubmit={add} className="space-y-4">
          <Field label={t('staff.names')} hint={t('staff.namesHint')}>{(f) => <textarea {...f} rows={8} value={names} onChange={(e) => setNames(e.target.value)} required />}</Field>
          <Problem error={act.error} />
          <button type="submit" className="btn btn-go" disabled={act.busy || !list.length || list.length > 80}>{t('staff.addN', { count: list.length })}</button>
        </form>
      </Dialog>
    </>
  );
}

function Rename({ s, onSave }) {
  const { t } = useLang();
  const [name, setName] = useState(null);
  if (name === null) return <button type="button" className="font-semibold text-left inline-flex items-center gap-1.5 hover:underline" onClick={() => setName(s.name)}>{s.name}<Icon name="edit" size={16} className="text-soft" /><span className="sr-only">{t('staff.rename')}</span></button>;
  const save = () => { onSave(s, name.trim()); setName(null); };
  return <input className="field !min-h-10" autoFocus value={name} maxLength={80} aria-label={t('staff.rename')} onChange={(e) => setName(e.target.value)} onBlur={save} onKeyDown={(e) => { if (e.key === 'Enter') save(); if (e.key === 'Escape') setName(null); }} />;
}

/** Cut-out slips, one per child. The server keeps no readable copy of a PIN. */
function Slips({ slips, code, done }) {
  const { t, num } = useLang();
  return (
    <div>
      <div className="no-print notice border-turmeric mb-5">
        <p className="font-display text-xl">{t('staff.slipsTitle')}</p><p className="mb-3">{t('staff.slipsText')}</p>
        <div className="flex flex-wrap gap-3"><button type="button" className="btn btn-go" onClick={() => print()}><Icon name="print" />{t('staff.print')}</button><button type="button" className="btn btn-line" onClick={done}>{t('staff.slipsDone')}</button></div>
      </div>
      <ul className="grid sm:grid-cols-2 print:grid-cols-2 gap-4">
        {slips.map((s) => (
          <li key={s.id} className="pin-slip border-2 border-dashed border-ink rounded-lg p-4 bg-white">
            <p className="flex justify-between gap-3"><strong className="font-display text-xl">{s.name}</strong><span className="text-soft">{num(s.rollNo)}</span></p>
            <p className="mb-2">{t('signIn.code')}: <strong className="font-display tracking-[0.12em]">{code}</strong></p>
            <ol className="flex gap-3">{s.pin.split('-').map((p, i) => <li key={i} className="text-center text-[0.85rem]"><Picture name={p} size={54} />{t(`pic.${p}`)}</li>)}</ol>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SetWork({ data, reload }) {
  const { t, tx, date } = useLang();
  const catalog = useApp((s) => s.catalog);
  const [chapterId, setChapter] = useState('');
  const [note, setNote] = useState('');
  const [due, setDue] = useState('');
  const act = useAction();
  if (!catalog) return null;
  const submit = async (e) => {
    e.preventDefault();
    if (await act.run(() => post(`/teach/classes/${data.class.id}/assignments`, { chapterId, note, due: due || null }))) { setChapter(''); setNote(''); setDue(''); toast(t('staff.workSet')); reload(); }
  };
  return (
    <div className="grid lg:grid-cols-2 gap-8">
      <form onSubmit={submit} className="space-y-4">
        <h2>{t('staff.giveWork')}</h2>
        <ChapterPick chapters={catalog.chapters} subjects={catalog.subjects} grade={data.class.grade} value={chapterId} onChange={setChapter} />
        <Field label={t('staff.workNote')} hint={t('staff.workNoteHint')}>{(f) => <input {...f} value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} />}</Field>
        <Field label={t('staff.workDue')}>{(f) => <input {...f} type="date" value={due} onChange={(e) => setDue(e.target.value)} />}</Field>
        <Problem error={act.error} />
        <button type="submit" className="btn btn-go" disabled={act.busy || !chapterId}>{t('staff.giveWorkButton')}</button>
      </form>
      <section>
        <h2 className="mb-3">{t('staff.workNow')}</h2>
        {data.assignments.length ? <ul className="sheet divide-y divide-rule">{data.assignments.map((a) => (
          <li key={a.id} className="p-4 flex items-start gap-3">
            <span className="grow"><span className="font-display text-lg block leading-tight">{tx(catalog.chapters.find((c) => c.id === a.chapterId)?.title)}</span>
              {a.note && <span className="block">{a.note}</span>}{a.due && <span className="text-soft">{t('home.due', { date: date(a.due) })}</span>}</span>
            <Sure label={t('staff.takeBack')} ask={t('staff.takeBackAsk')} onYes={async () => { if (await act.run(() => api(`/teach/assignments/${a.id}`, { method: 'DELETE' }))) reload(); }} />
          </li>
        ))}</ul> : <p className="text-soft">{t('staff.noWork')}</p>}
      </section>
    </div>
  );
}
