import { useState } from 'react';
import { Link } from 'wouter';
import { useLang } from '../lib/i18n.js';
import { useApp, toast } from '../lib/state.js';
import { post, api } from '../lib/api.js';
import { syncCatalog } from '../lib/library.js';
import { Title, Empty, Problem, Field, Dialog, useAction } from '../ui/parts.jsx';
import { Icon } from '../ui/icons.jsx';
import { useLoad, Live, Sure, saveFile, Bi, tidy } from './staff-common.jsx';

export function Work() {
  const { t, tx, date, size } = useLang();
  const user = useApp((s) => s.user);
  const load = useLoad('/teach/content');
  const [dialog, setDialog] = useState(null);
  const act = useAction();
  const move = async (x, step) => {
    const ok = await act.run(() => post(`/teach/${x.kind ? 'resources' : 'quizzes'}/${x.id}/status`, { move: step }));
    if (ok) { toast(t(`staff.moved.${step}`)); load.reload(); syncCatalog(); }
  };
  return (
    <>
      <Title sub={t('staff.workSub')}>{t('staff.myWork')}</Title>
      <div className="flex flex-wrap gap-3 mb-7">
        <Link href="/teach/work/note/new" className="btn"><Icon name="note" />{t('staff.newNote')}</Link>
        <Link href="/teach/work/quiz/new" className="btn"><Icon name="quiz" />{t('staff.newQuiz')}</Link>
        <Link href="/teach/work/file" className="btn"><Icon name="up" />{t('staff.newFile')}</Link>
        <button type="button" className="btn btn-line" onClick={() => setDialog('chapter')}><Icon name="plus" />{t('staff.newChapter')}</button>
        <button type="button" className="btn btn-line" onClick={() => setDialog('pack')}><Icon name="box" />{t('staff.makePack')}</button>
      </div>
      <div className="mb-4"><Problem error={act.error} /></div>
      <Live of={load}>{(data) => {
        const all = [...data.resources, ...data.quizzes].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
        const shared = (x) => x.status === 'published' && x.scope === 'all';
        return (
          <>
            {all.length ? <ul className="sheet divide-y divide-rule">{all.map((x) => {
              const chapter = data.chapters.find((c) => c.id === x.chapterId);
              const state = shared(x) ? 'everyone' : x.status;
              return (
                <li key={x.id} className="p-4 sm:px-5 flex flex-wrap items-center gap-x-4 gap-y-2">
                  <Icon name={x.kind ?? 'quiz'} size={28} />
                  <div className="grow basis-60">
                    <p className="font-display text-lg leading-tight">{tx(x.title)}</p>
                    <p className="text-soft text-[0.95rem]">{t('class')} {chapter?.grade} · {tx(chapter?.title)} · {size(x.size)} · {date(x.updatedAt)}</p>
                    <p className="font-semibold text-[0.95rem]">{t(`staff.state.${state}`)}</p>
                    {x.reviewNote && <p className="notice border-turmeric !py-2 mt-2">{t('staff.reviewSaid')} {x.reviewNote}</p>}
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    {x.status === 'draft' && <button type="button" className="btn btn-go btn-small" disabled={act.busy} onClick={() => move(x, 'publish')}>{t(user.schoolId ? 'staff.publish' : 'staff.publishAll')}</button>}
                    {x.status === 'published' && !shared(x) && <button type="button" className="btn btn-line btn-small" disabled={act.busy} onClick={() => move(x, 'share')}>{t('staff.share')}</button>}
                    {x.kind ? <Link href={`/item/${x.id}`} className={`btn btn-plain btn-small ${x.status === 'draft' ? 'hidden' : ''}`}>{t('staff.open')}</Link> : x.status !== 'draft' && <Link href={`/quiz/${x.id}`} className="btn btn-plain btn-small">{t('staff.open')}</Link>}
                    {(!x.kind || x.kind === 'note') && <Link href={`/teach/work/${x.kind ? 'note' : 'quiz'}/${x.id}`} className="btn btn-plain btn-small">{t('staff.edit')}</Link>}
                    {['published', 'pending'].includes(x.status) && user.schoolId && <button type="button" className="btn btn-plain btn-small" disabled={act.busy} onClick={() => move(x, 'unpublish')}>{t('staff.unpublish')}</button>}
                    <Sure label={t('staff.delete')} ask={t('staff.deleteAsk')} onYes={() => move(x, 'remove')} />
                  </div>
                </li>
              );
            })}</ul> : <Empty title={t('staff.noContent')} icon="note">{t('staff.noContentText')}</Empty>}
            <Dialog open={dialog === 'chapter'} onClose={() => setDialog(null)} title={t('staff.newChapter')}><NewChapter subjects={data.subjects} done={() => { setDialog(null); toast(t('staff.chapterMade')); load.reload(); }} /></Dialog>
            <Dialog open={dialog === 'pack'} onClose={() => setDialog(null)} title={t('staff.makePack')}><MakePack data={data} done={() => setDialog(null)} /></Dialog>
          </>
        );
      }}</Live>
    </>
  );
}

function NewChapter({ subjects, done }) {
  const { t, tx, num } = useLang();
  const [v, setV] = useState({ grade: 5, subject: subjects[0].id, title: {}, summary: {} });
  const act = useAction();
  return (
    <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); if (await act.run(() => post('/teach/chapters', { ...v, title: tidy(v.title), summary: tidy(v.summary) }))) done(); }}>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t('class')}>{(f) => <select {...f} value={v.grade} onChange={(e) => setV({ ...v, grade: Number(e.target.value) })}>{[1, 2, 3, 4, 5, 6, 7, 8].map((g) => <option key={g} value={g}>{num(g)}</option>)}</select>}</Field>
        <Field label={t('staff.subject')}>{(f) => <select {...f} value={v.subject} onChange={(e) => setV({ ...v, subject: e.target.value })}>{subjects.map((s) => <option key={s.id} value={s.id}>{tx(s.name)}</option>)}</select>}</Field>
      </div>
      <Bi label={t('staff.chapterTitle')} value={v.title} onChange={(title) => setV({ ...v, title })} max={160} required />
      <Bi label={t('staff.chapterSummary')} value={v.summary} onChange={(summary) => setV({ ...v, summary })} rows={2} max={400} />
      <Problem error={act.error} />
      <button type="submit" className="btn btn-go" disabled={act.busy}>{t('staff.add')}</button>
    </form>
  );
}

function MakePack({ data, done }) {
  const { t, tx, num, size } = useLang();
  const catalog = useApp((s) => s.catalog);
  const [label, setLabel] = useState('');
  const [picked, setPicked] = useState([]);
  const act = useAction();
  const items = [...(catalog?.resources ?? []), ...(catalog?.quizzes ?? [])];
  const chapters = data.chapters.filter((c) => items.some((x) => x.chapterId === c.id));
  const bytes = items.filter((x) => picked.includes(x.chapterId)).reduce((n, x) => n + x.size, 0);
  const make = async (e) => {
    e.preventDefault();
    const blob = await act.run(async () => (await api('/admin/packs/export', { method: 'POST', body: { chapterIds: picked, label }, raw: true, timeout: 0 })).blob());
    if (blob) { saveFile(blob, `${label.replace(/[^\p{L}\p{M}\p{N}]+/gu, '-')}.pustaka`); toast(t('staff.packMade')); done(); }
  };
  return (
    <form onSubmit={make} className="space-y-4">
      <p className="text-soft">{t('staff.packText')}</p>
      <Field label={t('staff.packLabel')}>{(f) => <input {...f} value={label} maxLength={120} required onChange={(e) => setLabel(e.target.value)} />}</Field>
      <fieldset><legend className="font-semibold mb-1">{t('staff.packChapters')}</legend>
        <div className="max-h-64 overflow-auto border-2 border-rule rounded-lg divide-y divide-rule">{chapters.map((c) => (
          <label key={c.id} className="flex items-center gap-3 px-3 min-h-11 hover:bg-wash"><input type="checkbox" className="size-5 accent-ink" checked={picked.includes(c.id)} onChange={(e) => setPicked(e.target.checked ? [...picked, c.id] : picked.filter((x) => x !== c.id))} /><span>{num(c.grade)} · {tx(c.title)}</span></label>
        ))}</div></fieldset>
      <Problem error={act.error} />
      <button type="submit" className="btn btn-go" disabled={act.busy || !picked.length}><Icon name="down" />{t('staff.packButton', { size: size(bytes) })}</button>
    </form>
  );
}
