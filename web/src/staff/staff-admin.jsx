import { useState } from 'react';
import { Route, Switch } from 'wouter';
import { useLang } from '../lib/i18n.js';
import { useApp, toast } from '../lib/state.js';
import { api, post } from '../lib/api.js';
import { syncCatalog } from '../lib/library.js';
import { Title, Empty, Problem, Notice, Field, Dialog, Waiting, svgUrl, useAction } from '../ui/parts.jsx';
import { Icon } from '../ui/icons.jsx';
import { Rich } from '../ui/text.jsx';
import { LANGUAGES } from '../../../shared/languages.js';
import { Tabs, useLoad, Live, Bi, tidy, Sure } from './staff-common.jsx';

export default function Admin() {
  const { t } = useLang();
  return (
    <>
      <Tabs label={t('nav.admin')} items={[
        { to: '/admin', exact: true, label: t('admin.review') }, { to: '/admin/people', label: t('admin.people') },
        { to: '/admin/packs', label: t('admin.packs') }, { to: '/admin/log', label: t('admin.log') },
      ]} />
      <Switch>
        <Route path="/admin" component={Review} />
        <Route path="/admin/people" component={People} />
        <Route path="/admin/packs" component={Packs} />
        <Route path="/admin/log" component={Log} />
        <Route><Empty title={t('missingTitle')} /></Route>
      </Switch>
    </>
  );
}

// ---- review ----
function Review() {
  const { t, tx } = useLang();
  const load = useLoad('/admin/review');
  const [open, setOpen] = useState(null);
  return (
    <>
      <Title sub={t('admin.reviewSub')}>{t('admin.review')}</Title>
      <Live of={load}>{(d) => {
        const all = [...d.resources, ...d.quizzes];
        return all.length ? <ul className="space-y-4">{all.map((x) => (
          <li key={x.id} className="sheet p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-4"><Icon name={x.kind ?? 'quiz'} size={28} />
              <div className="grow"><p className="font-display text-lg leading-tight">{tx(x.title)}</p><p className="text-soft">{x.author} · {tx(x.school)} · {x.licence}</p></div>
              {open !== x.id && <button type="button" className="btn btn-line btn-small" onClick={() => setOpen(x.id)}>{t('admin.look')}</button>}</div>
            {open === x.id && <Judge x={x} done={() => { setOpen(null); load.reload(); syncCatalog(); }} />}
          </li>
        ))}</ul> : <Empty title={t('admin.reviewNone')} icon="done" />;
      }}</Live>
    </>
  );
}
function Judge({ x, done }) {
  const { t } = useLang();
  const table = x.kind ? 'resources' : 'quizzes';
  const full = useLoad(`/${table}/${x.id}`);
  const [note, setNote] = useState('');
  const act = useAction();
  const say = async (approve) => { if (await act.run(() => post(`/admin/review/${table}/${x.id}`, { approve, version: full.data.version, note }))) { toast(t(approve ? 'admin.approvedToast' : 'admin.returnedToast')); done(); } };
  return (
    <Live of={full}>{(item) => (
      <div className="border-t border-rule mt-4 pt-4 space-y-4">
        <Everything item={item} />
        <Field label={t('admin.note')} hint={t('admin.noteHint')}>{(f) => <textarea {...f} rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />}</Field>
        <Problem error={act.error} />
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn btn-go" disabled={act.busy} onClick={() => say(true)}>{t('admin.approve')}</button>
          <button type="button" className="btn btn-line" disabled={act.busy || !note.trim()} onClick={() => say(false)}>{t('admin.return')}</button>
        </div>
      </div>
    )}</Live>
  );
}
/** All of it, in every language, so nothing is approved unseen. */
function Everything({ item }) {
  const { t } = useLang();
  const all = (o) => LANGUAGES.filter((l) => o?.[l.code]).map((l) => <p key={l.code} lang={l.code}><Rich text={o[l.code]} /></p>);
  if (item.questions) return (
    <ol className="space-y-4 list-decimal pl-6">{item.questions.map((q) => (
      <li key={q.id}><div className="font-semibold">{all(q.text)}</div>
        <ul className="my-1 space-y-1">{q.options.map((o, i) => <li key={i} className={`flex gap-2 ${i === q.answer ? 'text-leaf font-semibold' : ''}`}><span className="w-5 pt-0.5">{i === q.answer && <><Icon name="done" size={18} /><span className="sr-only">{t('staff.rightAnswer')}</span></>}</span><span>{all(o)}</span></li>)}</ul>
        <div className="text-soft">{all(q.why)}</div></li>
    ))}</ol>
  );
  if (item.body) return item.body.pages.map((p, i) => (
    <section key={i} className="space-y-3 border-l-4 border-rule pl-4"><div className="font-display text-xl">{all(p.title)}</div>
      {p.blocks.map((b, j) => <div key={j} className={b.type === 'h' ? 'font-display text-lg' : ''}>{b.text ? all(b.text) : <><img src={b.svg ? svgUrl(b.svg) : b.src} alt="" className="max-h-64" />{all(b.caption)}</>}</div>)}</section>
  ));
  const url = `/api/files/${item.fileId}`;
  if (item.kind === 'video') return <video src={url} controls className="w-full max-w-2xl rounded-lg bg-ink" />;
  if (item.kind === 'audio') return <audio src={url} controls className="w-full max-w-2xl" />;
  return <a href={url} target="_blank" rel="noreferrer" className="btn btn-line">{t('admin.openPdf')}</a>;
}

// ---- schools, classes and staff ----
function People() {
  const { t, tx, num } = useLang();
  const me = useApp((s) => s.user);
  const load = useLoad('/admin/people');
  const [form, setForm] = useState(null);
  const [secret, setSecret] = useState(null);
  const act = useAction();
  const did = () => { setForm(null); load.reload(); };
  const reset = async (u) => { const r = await act.run(() => post(`/admin/staff/${u.id}/reset`)); if (r) { setSecret(r); load.reload(); } };
  const turn = async (u) => { if (await act.run(() => api(`/admin/staff/${u.id}`, { method: 'PATCH', body: { active: !u.active } }))) load.reload(); };
  return (
    <>
      <Title sub={t('admin.peopleSub')}>{t('admin.people')}</Title>
      <div className="flex flex-wrap gap-3 mb-6">{['staff', 'class', 'school'].map((k) => <button key={k} type="button" className={`btn ${k === 'staff' ? '' : 'btn-line'}`} onClick={() => setForm({ kind: k })}><Icon name="plus" />{t(`admin.add.${k}`)}</button>)}</div>
      <div className="mb-4"><Problem error={act.error} /></div>
      <Live of={load}>{(d) => {
        const Staff = ({ list }) => <ul className="divide-y divide-rule">{list.map((u) => (
          <li key={u.id} className="py-2.5 flex flex-wrap items-center gap-x-4"><span className="grow"><strong className={u.active ? '' : 'text-soft line-through'}>{u.name}</strong> <span className="text-soft">{u.username}{!u.active && ` · ${t('admin.off')}`}{u.mustChange && u.active && ` · ${t('admin.notYetIn')}`}</span></span>
            <Sure label={t('admin.reset')} ask={t('admin.resetAsk')} onYes={() => reset(u)} />
            {u.id !== me.id && (u.active ? <Sure label={t('admin.turnOff')} ask={t('admin.turnOffAsk')} onYes={() => turn(u)} /> : <button type="button" className="btn btn-plain btn-small" onClick={() => turn(u)}>{t('admin.turnOn')}</button>)}</li>
        ))}</ul>;
        return (
          <div className="space-y-6">
            {d.schools.map((s) => {
              const teachers = d.staff.filter((u) => u.schoolId === s.id);
              return (
                <section key={s.id} className="sheet p-4 sm:p-6">
                  <h2>{tx(s.name)}</h2><p className="text-soft mb-4">{s.place}</p>
                  <h3 className="mb-1">{t('admin.classes')}</h3>
                  <div role="region" className="overflow-x-auto relative mb-5" tabIndex={0} aria-label={t('admin.classes')}><table className="table min-w-[34rem]"><thead><tr><th scope="col">{t('class')}</th><th scope="col">{t('signIn.code')}</th><th scope="col">{t('staff.tab.students')}</th><th scope="col">{t('admin.teachers')}</th><th scope="col"><span className="sr-only">{t('staff.edit')}</span></th></tr></thead>
                    <tbody>{d.classes.filter((c) => c.schoolId === s.id).map((c) => {
                      const ids = d.teaching.filter((x) => x.classId === c.id).map((x) => x.userId);
                      return <tr key={c.id}><td className="font-semibold">{num(c.grade)}{c.section}</td><td className="font-display tracking-widest">{c.code}</td><td>{c.students}</td><td>{teachers.filter((u) => ids.includes(u.id)).map((u) => u.name).join(', ') || '–'}</td>
                        <td className="!py-1 text-right"><button type="button" className="btn btn-plain btn-small" onClick={() => setForm({ kind: 'teachers', c, teachers, ids })}>{t('admin.setTeachers')}</button></td></tr>;
                    })}</tbody></table></div>
                  <h3 className="mb-1">{t('admin.teachers')}</h3>
                  {teachers.length ? <Staff list={teachers} /> : <p className="text-soft">{t('admin.noTeachers')}</p>}
                </section>
              );
            })}
            <section className="sheet p-4 sm:p-6"><h2 className="mb-1">{t('admin.admins')}</h2><Staff list={d.staff.filter((u) => u.role === 'admin')} /></section>
            <Dialog open={!!form} onClose={() => setForm(null)} title={form ? t(`admin.add.${form.kind}`) : ''}>
              {form?.kind === 'school' && <SchoolForm done={did} />}
              {form?.kind === 'class' && <ClassForm schools={d.schools} done={did} />}
              {form?.kind === 'staff' && <StaffForm schools={d.schools} done={(r) => { did(); setSecret(r); }} />}
              {form?.kind === 'teachers' && <TeachersForm {...form} done={did} />}
            </Dialog>
          </div>
        );
      }}</Live>
      <Dialog open={!!secret} onClose={() => setSecret(null)} title={t('admin.secretTitle')}>
        {secret && <><p className="mb-3">{t('admin.secretText')}</p><dl className="sheet p-4 grid grid-cols-[auto_1fr] gap-x-5 gap-y-1 text-lg"><dt className="text-soft">{t('signIn.username')}</dt><dd className="font-semibold">{secret.username}</dd><dt className="text-soft">{t('signIn.password')}</dt><dd className="font-semibold select-all">{secret.password}</dd></dl></>}
      </Dialog>
    </>
  );
}
function Form({ act, onSubmit, children, button }) {
  return <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); onSubmit(); }}>{children}<Problem error={act.error} /><button type="submit" className="btn btn-go" disabled={act.busy}>{button}</button></form>;
}
function SchoolForm({ done }) {
  const { t } = useLang();
  const act = useAction();
  const [name, setName] = useState({});
  const [place, setPlace] = useState('');
  return (
    <Form act={act} button={t('staff.add')} onSubmit={async () => { if (await act.run(() => post('/admin/schools', { name: tidy(name), place }))) done(); }}>
      <Bi label={t('admin.schoolName')} value={name} onChange={setName} max={160} required />
      <Field label={t('admin.place')}>{(f) => <input {...f} value={place} maxLength={120} onChange={(e) => setPlace(e.target.value)} />}</Field>
    </Form>
  );
}
const SchoolPick = ({ schools, value, onChange }) => { const { t, tx } = useLang(); return <Field label={t('admin.school')}>{(f) => <select {...f} value={value} required onChange={(e) => onChange(e.target.value)}>{schools.map((s) => <option key={s.id} value={s.id}>{tx(s.name)}</option>)}</select>}</Field>; };
function ClassForm({ schools, done }) {
  const { t, num } = useLang();
  const act = useAction();
  const [v, setV] = useState({ schoolId: schools[0]?.id ?? '', grade: 1, section: 'A' });
  return (
    <Form act={act} button={t('staff.add')} onSubmit={async () => { if (await act.run(() => post('/admin/classes', v))) done(); }}>
      <SchoolPick schools={schools} value={v.schoolId} onChange={(schoolId) => setV({ ...v, schoolId })} />
      <div className="grid grid-cols-2 gap-3">
        <Field label={t('class')}>{(f) => <select {...f} value={v.grade} onChange={(e) => setV({ ...v, grade: Number(e.target.value) })}>{[1, 2, 3, 4, 5, 6, 7, 8].map((g) => <option key={g} value={g}>{num(g)}</option>)}</select>}</Field>
        <Field label={t('admin.section')}>{(f) => <input {...f} value={v.section} pattern="[A-Za-z]" maxLength={1} required onChange={(e) => setV({ ...v, section: e.target.value.toUpperCase() })} />}</Field>
      </div>
    </Form>
  );
}
function StaffForm({ schools, done }) {
  const { t } = useLang();
  const act = useAction();
  const [v, setV] = useState({ role: 'teacher', name: '', username: '', schoolId: schools[0]?.id ?? '' });
  return (
    <Form act={act} button={t('staff.add')} onSubmit={async () => { const r = await act.run(() => post('/admin/staff', { ...v, schoolId: v.role === 'admin' ? null : v.schoolId })); if (r) done(r); }}>
      <Field label={t('admin.role')}>{(f) => <select {...f} value={v.role} onChange={(e) => setV({ ...v, role: e.target.value })}><option value="teacher">{t('admin.teacher')}</option><option value="admin">{t('admin.adminRole')}</option></select>}</Field>
      <Field label={t('staff.col.name')}>{(f) => <input {...f} value={v.name} maxLength={80} required onChange={(e) => setV({ ...v, name: e.target.value })} />}</Field>
      <Field label={t('signIn.username')} hint={t('admin.usernameHint')}>{(f) => <input {...f} value={v.username} pattern="[A-Za-z0-9._\-]{3,40}" required autoCapitalize="none" spellCheck="false" onChange={(e) => setV({ ...v, username: e.target.value })} />}</Field>
      {v.role === 'teacher' && <SchoolPick schools={schools} value={v.schoolId} onChange={(schoolId) => setV({ ...v, schoolId })} />}
    </Form>
  );
}
function TeachersForm({ c, teachers, ids, done }) {
  const { t, num } = useLang();
  const act = useAction();
  const [on, setOn] = useState(ids);
  return (
    <Form act={act} button={t('save')} onSubmit={async () => { if (await act.run(() => api(`/admin/classes/${c.id}/teachers`, { method: 'PUT', body: { userIds: on } }))) done(); }}>
      <p>{t('class')} {num(c.grade)}{c.section}</p>
      {teachers.map((u) => <label key={u.id} className="flex items-center gap-3 min-h-11"><input type="checkbox" className="size-5 accent-ink" checked={on.includes(u.id)} onChange={(e) => setOn(e.target.checked ? [...on, u.id] : on.filter((x) => x !== u.id))} />{u.name}</label>)}
      {!teachers.length && <p className="text-soft">{t('admin.noTeachers')}</p>}
    </Form>
  );
}

// ---- content packs from a USB drive ----
function Packs() {
  const { t, tx, date, num } = useLang();
  const load = useLoad('/admin/packs');
  const [file, setFile] = useState(null);
  const [found, setFound] = useState(null);
  const [trust, setTrust] = useState(false);
  const [tally, setTally] = useState(null);
  const act = useAction();
  const form = (extra = {}) => { const f = new FormData(); Object.entries(extra).forEach(([k, v]) => f.append(k, v)); f.append('file', file); return f; };
  const check = async (f) => {
    setFile(f); setFound(null); setTally(null); setTrust(false);
    if (!f) return;
    const body = new FormData(); body.append('file', f);
    setFound(await act.run(() => api('/admin/packs/check', { method: 'POST', body, timeout: 0 })) ?? null);
  };
  const install = async () => {
    const r = await act.run(() => api('/admin/packs/import', { method: 'POST', body: form(found.trusted ? {} : { trust: found.fingerprint }), timeout: 0 }));
    if (r) { setTally(r); setFound(null); load.reload(); syncCatalog(); }
  };
  return (
    <div className="max-w-3xl">
      <Title sub={t('admin.packsSub')}>{t('admin.packs')}</Title>
      <Field label={t('admin.packFile')} hint={t('admin.packFileHint')}>{(f) => <input {...f} type="file" accept=".pustaka,.zip" className="field !py-2" onChange={(e) => check(e.target.files[0] ?? null)} />}</Field>
      <div className="my-4"><Problem error={act.error} />{act.busy && <Waiting />}</div>
      {found && (
        <section className="sheet p-5 space-y-3">
          <h2>{found.label}</h2><p className="text-soft">{t('admin.packMade', { date: date(found.madeAt, { dateStyle: 'medium' }) })}</p>
          <ul className="list-disc pl-6">{found.chapters.map((c) => <li key={c.id}>{t('class')} {num(c.grade)} · {tx(c.title)} ({t('admin.nItems', { count: c.items })})</li>)}</ul>
          {found.trusted ? <Notice kind="good">{t('admin.packKnown')}</Notice> : (
            <Notice kind="warn"><p className="font-display text-lg">{t('admin.packUnknown')}</p><p>{t('admin.packUnknownText')}</p>
              <p className="font-mono my-2 break-all select-all">{found.fingerprint}</p>
              <label className="flex items-start gap-3 min-h-11"><input type="checkbox" className="size-5 mt-1 accent-ink" checked={trust} onChange={(e) => setTrust(e.target.checked)} />{t('admin.packTrust')}</label></Notice>
          )}
          <button type="button" className="btn btn-go" disabled={act.busy || !(found.trusted || trust)} onClick={install}>{t('admin.packInstall')}</button>
        </section>
      )}
      {tally && <Notice kind="good"><p>{t('admin.packDone', { added: num(tally.added ?? 0), updated: num(tally.updated ?? 0), skipped: num(tally.skipped ?? 0) })}</p></Notice>}
      <Live of={load}>{(d) => (
        <section className="mt-9"><h2 className="mb-1">{t('admin.thisSigner')}</h2><p className="text-soft">{t('admin.thisSignerText')}</p><p className="font-mono break-all select-all my-2">{d.fingerprint}</p>
          {d.trusted.length > 0 && <><h3 className="mt-6">{t('admin.trusted')}</h3><ul className="divide-y divide-rule">{d.trusted.map((k) => <li key={k.fingerprint} className="py-2"><strong>{k.label}</strong> <span className="text-soft">{date(k.addedAt)}</span><span className="font-mono block text-[0.9rem] break-all">{k.fingerprint}</span></li>)}</ul></>}
        </section>
      )}</Live>
    </div>
  );
}

// ---- who did what ----
function Log() {
  const { t, tx, date } = useLang();
  const load = useLoad('/admin/audit');
  const [older, setOlder] = useState([]);
  const [end, setEnd] = useState(false);
  const act = useAction();
  const about = (r) => {
    const d = r.detail ?? {};
    if (d.title || d.name) return tx(d.title ?? d.name);
    if (d.count) return `${/^[\w-]{20,}$/.test(r.target ?? '') ? '' : `${r.target} · `}${d.count}`;
    return /^[\w-]{20,}$/.test(r.target ?? '') ? '' : r.target;
  };
  return (
    <>
      <Title sub={t('admin.logSub')}>{t('admin.log')}</Title>
      <Live of={load}>{(first) => {
        const rows = [...first, ...older];
        const more = async () => { const next = await act.run(() => api(`/admin/audit?before=${rows.at(-1).id}`)); if (next) { setOlder([...older, ...next]); setEnd(next.length < 50); } };
        return (
          <>
            <div role="region" className="sheet px-4 sm:px-5 overflow-x-auto relative" tabIndex={0} aria-label={t('admin.log')}><table className="table min-w-[40rem]"><thead><tr>{['when', 'who', 'what', 'about'].map((h) => <th key={h} scope="col">{t(`admin.col.${h}`)}</th>)}</tr></thead>
              <tbody>{rows.map((r) => <tr key={r.id}><td className="whitespace-nowrap">{date(r.at, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</td><td>{r.actor || t('admin.nobody')}</td><td>{t(`audit.${r.action.replace('.', '_')}`, { defaultValue: r.action })}</td><td>{about(r)}</td></tr>)}</tbody></table></div>
            <Problem error={act.error} />
            {rows.length >= 50 && !end && <button type="button" className="btn btn-line mt-4" disabled={act.busy} onClick={more}>{t('admin.older')}</button>}
          </>
        );
      }}</Live>
    </>
  );
}
