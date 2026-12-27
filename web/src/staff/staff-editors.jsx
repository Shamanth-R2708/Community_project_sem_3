import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'wouter';
import { useLang } from '../lib/i18n.js';
import { toast } from '../lib/state.js';
import { api, post } from '../lib/api.js';
import { syncCatalog } from '../lib/library.js';
import { UPLOAD_LIMITS } from '../../../shared/limits.js';
import { Title, Problem, Notice, Field, useAction } from '../ui/parts.jsx';
import { Icon } from '../ui/icons.jsx';
import { useLoad, Live, Bi, tidy, ChapterPick, LicencePick, useDraft, DraftNote, Sure } from './staff-common.jsx';

/** Loads the lists, and the item itself when it already exists. */
function Editor({ id, table, children }) {
  const lists = useLoad('/teach/content');
  const item = useLoad(id === 'new' ? '/health' : `/${table}/${id}`);
  return <Live of={lists}>{(l) => <Live of={item}>{(x) => children(l, id === 'new' ? null : x)}</Live>}</Live>;
}

/** Whether the server got it, then where to go. */
function useSave(draft, path, id) {
  const act = useAction();
  const [, go] = useLocation();
  const { t } = useLang();
  const save = async (body) => {
    const ok = await act.run(() => (id === 'new' ? post(path, body) : api(`${path}/${id}`, { method: 'PUT', body })));
    if (ok) { draft.clear(); syncCatalog(); toast(t('staff.savedDraft')); go('/teach/work'); }
  };
  return { ...act, save };
}
/** Points at the first thing the server refused, in the words of the form. */
function Refused({ error }) {
  const { t, why } = useLang();
  if (error?.code !== 'invalid') return <Problem error={error} />;
  return <Notice kind="bad">{why(error)} {t('staff.checkEmpty')}</Notice>;
}

// ---- notes ----
let count = 0;
const key = () => `k${Date.now().toString(36)}${count++}`;
const blankBlock = (type) => ({ key: key(), type, ...(type === 'image' ? { src: '', caption: {} } : { text: {} }) });
const blankPage = () => ({ key: key(), title: {}, blocks: [blankBlock('p')] });

export function NoteEditor({ id }) {
  return <Editor id={id} table="resources">{(lists, item) => <Note lists={lists} item={item} id={id} />}</Editor>;
}
function Note({ lists, item, id }) {
  const { t, num } = useLang();
  const draft = useDraft(`note:${id}:${item?.version ?? 0}`, item ? {
    chapterId: item.chapterId, title: item.title, licence: item.licence, glossary: item.body.glossary ?? {},
    pages: item.body.pages.map((p) => ({ key: key(), title: p.title, blocks: p.blocks.map((b) => ({ key: key(), ...b })) })),
  } : { chapterId: '', title: {}, licence: 'CC BY-SA 4.0', glossary: {}, pages: [blankPage()] });
  const v = draft.value;
  const act = useSave(draft, '/teach/notes', id);
  const page = (i, patch) => draft.put({ ...v, pages: v.pages.map((p, j) => (j === i ? { ...p, ...patch } : p)) });
  const block = (i, j, patch) => page(i, { blocks: v.pages[i].blocks.map((b, k) => (k === j ? { ...b, ...patch } : b)) });
  const swap = (list, a, b) => { const x = [...list]; [x[a], x[b]] = [x[b], x[a]]; return x; };
  const submit = (e) => {
    e.preventDefault();
    const pages = v.pages.map((p) => ({
      title: tidy(p.title),
      blocks: p.blocks.map(({ key: _, ...b }) => (b.type === 'image' ? { ...b, caption: tidy(b.caption) } : { ...b, text: tidy(b.text) })).filter((b) => (b.type === 'image' ? b.src : Object.keys(b.text).length)),
    })).filter((p) => p.blocks.length);
    act.save({ chapterId: v.chapterId, title: tidy(v.title), licence: v.licence, body: { pages, glossary: v.glossary } });
  };
  return (
    <form onSubmit={submit} className="max-w-4xl space-y-5">
      <Title back="/teach/work" sub={t('staff.noteSub')}>{t(item ? 'staff.editNote' : 'staff.newNote')}</Title>
      <DraftNote draft={draft} />
      <Bi label={t('staff.title')} value={v.title} onChange={(title) => draft.put({ ...v, title })} max={160} required />
      <div className="grid sm:grid-cols-2 gap-4">
        <ChapterPick {...lists} value={v.chapterId} onChange={(chapterId) => draft.put({ ...v, chapterId })} />
        <LicencePick value={v.licence} onChange={(licence) => draft.put({ ...v, licence })} />
      </div>
      {v.pages.map((p, i) => (
        <section key={p.key} className="leaf pl-9 pr-4 sm:pl-[4.2rem] sm:pr-6 py-5 space-y-5" aria-label={t('staff.pageN', { n: i + 1 })}>
          <div className="flex items-center justify-between"><h2>{t('staff.pageN', { n: num(i + 1) })}</h2>
            {v.pages.length > 1 && <Sure label={t('staff.deletePage')} ask={t('staff.deletePageAsk')} onYes={() => draft.put({ ...v, pages: v.pages.filter((_, j) => j !== i) })} />}</div>
          <Bi label={t('staff.pageTitle')} value={p.title} onChange={(title) => page(i, { title })} max={200} />
          {p.blocks.map((b, j) => (
            <div key={b.key} className="border-t border-rule pt-4">
              {b.type === 'image'
                ? <Photo b={b} onChange={(patch) => block(i, j, patch)} />
                : <Bi label={t(`staff.block.${b.type}`)} value={b.text} onChange={(text) => block(i, j, { text })} rows={b.type === 'h' ? undefined : 4} max={{ p: 4000, h: 200, tip: 1000 }[b.type]} />}
              <div className="flex gap-1 mt-1">
                <button type="button" className="btn btn-plain btn-small" disabled={j === 0} onClick={() => page(i, { blocks: swap(p.blocks, j, j - 1) })}>{t('staff.moveUp')}</button>
                <button type="button" className="btn btn-plain btn-small" disabled={j === p.blocks.length - 1} onClick={() => page(i, { blocks: swap(p.blocks, j, j + 1) })}>{t('staff.moveDown')}</button>
                <button type="button" className="btn btn-plain btn-small" disabled={p.blocks.length === 1} onClick={() => page(i, { blocks: p.blocks.filter((_, k) => k !== j) })}>{t('staff.remove')}</button>
              </div>
            </div>
          ))}
          <div className="flex flex-wrap gap-2 border-t border-rule pt-4">
            {['p', 'h', 'tip', 'image'].map((type) => <button key={type} type="button" className="btn btn-line btn-small" disabled={p.blocks.length >= 40} onClick={() => page(i, { blocks: [...p.blocks, blankBlock(type)] })}><Icon name="plus" size={18} />{t(`staff.block.${type}`)}</button>)}
          </div>
        </section>
      ))}
      <button type="button" className="btn btn-line" disabled={v.pages.length >= 12} onClick={() => draft.put({ ...v, pages: [...v.pages, blankPage()] })}><Icon name="plus" />{t('staff.addPage')}</button>
      <Refused error={act.error} />
      <div><button type="submit" className="btn btn-go" disabled={act.busy}>{t('save')}</button></div>
    </form>
  );
}

// Phone photos are 3 to 8 MB. Shrinking them here, before they are sent, saves
// the teacher's data once and every student's data for ever after.
async function shrink(file) {
  const img = await createImageBitmap(file, { imageOrientation: 'from-image' });
  for (const [side, quality] of [[1200, 0.78], [1000, 0.7], [800, 0.6], [640, 0.5]]) {
    const k = Math.min(1, side / Math.max(img.width, img.height));
    const c = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * k), height: Math.round(img.height * k) });
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const url = c.toDataURL('image/webp', quality);
    if (!url.startsWith('data:image/webp')) throw Object.assign(new Error('no webp'), { code: 'old_browser' });
    if (url.length < 200_000 || (side === 640 && url.length < 400_000)) return url;
  }
  throw Object.assign(new Error('big'), { code: 'too_big' });
}
function Photo({ b, onChange }) {
  const { t, size } = useLang();
  const act = useAction();
  const pick = (e) => { const f = e.target.files[0]; if (f) act.run(async () => onChange({ src: await shrink(f).catch((x) => { throw x.code ? x : Object.assign(x, { code: 'file_type' }); }) })); };
  return (
    <div className="space-y-3">
      <Field label={t('staff.block.image')} hint={t('staff.photoHint')}>{(f) => <input {...f} type="file" accept="image/*" onChange={pick} className="field !py-2" required={!b.src} />}</Field>
      <Problem error={act.error} />
      {b.src && <><img src={b.src} alt="" className="max-h-64 rounded" /><p className="text-soft text-[0.93rem]">{t('staff.photoSize', { size: size(b.src.length * 0.75) })}</p></>}
      <Bi label={t('staff.caption')} hint={t('staff.captionHint')} value={b.caption} onChange={(caption) => onChange({ caption })} max={300} />
    </div>
  );
}

// ---- PDF, video, audio ----
export function FileUpload() {
  const { t, size } = useLang();
  const lists = useLoad('/teach/content');
  const [, go] = useLocation();
  const [v, setV] = useState({ chapterId: '', title: {}, licence: 'CC BY-SA 4.0' });
  const [file, setFile] = useState(null);
  const act = useAction();
  const limit = file && UPLOAD_LIMITS[file.type === 'audio/mp3' ? 'audio/mpeg' : file.type];
  const problem = !file ? null : !limit || limit.kind === 'image' ? 'file_type' : file.size > limit.max ? 'too_big' : null;
  const submit = async (e) => {
    e.preventDefault();
    const form = new FormData();
    form.append('meta', JSON.stringify({ ...v, title: tidy(v.title) }));
    form.append('file', file);
    if (await act.run(() => api('/teach/files', { method: 'POST', body: form, timeout: 0 }))) { toast(t('staff.savedDraft')); go('/teach/work'); }
  };
  return (
    <Live of={lists}>{(l) => (
      <form onSubmit={submit} className="max-w-2xl space-y-5">
        <Title back="/teach/work" sub={t('staff.fileSub')}>{t('staff.newFile')}</Title>
        <Field label={t('staff.file')} hint={t('staff.fileHint')}>{(f) => <input {...f} type="file" className="field !py-2" accept=".pdf,.mp4,.mp3,application/pdf,video/mp4,audio/mpeg" onChange={(e) => setFile(e.target.files[0] ?? null)} required />}</Field>
        {problem ? <Problem error={{ code: problem }} /> : file && <p>{t('staff.fileSize', { size: size(file.size) })}{file.size > 8e6 && ` ${t('staff.fileHeavy')}`}</p>}
        <Bi label={t('staff.title')} value={v.title} onChange={(title) => setV({ ...v, title })} max={160} required />
        <ChapterPick {...l} value={v.chapterId} onChange={(chapterId) => setV({ ...v, chapterId })} />
        <LicencePick value={v.licence} onChange={(licence) => setV({ ...v, licence })} />
        <Refused error={act.error} />
        <button type="submit" className="btn btn-go" disabled={act.busy || !file || !!problem}>{t(act.busy ? 'staff.sending' : 'save')}</button>
      </form>
    )}</Live>
  );
}

// ---- quizzes ----
const blankQuestion = () => ({ id: key(), text: {}, options: [{}, {}, {}, {}], answer: 0, why: {} });
export function QuizEditor({ id }) {
  return <Editor id={id} table="quizzes">{(lists, item) => <QuizForm lists={lists} item={item} id={id} />}</Editor>;
}
function QuizForm({ lists, item, id }) {
  const { t, num } = useLang();
  const draft = useDraft(`quiz:${id}:${item?.version ?? 0}`, item
    ? { chapterId: item.chapterId, title: item.title, licence: item.licence, questions: item.questions }
    : { chapterId: '', title: {}, licence: 'CC BY-SA 4.0', questions: [blankQuestion()] });
  const v = draft.value;
  const act = useSave(draft, '/teach/quizzes', id);
  const last = useRef();
  const [added, setAdded] = useState(0);
  useEffect(() => { if (added) last.current?.scrollIntoView({ block: 'start' }); }, [added]);
  const put = (i, patch) => draft.put({ ...v, questions: v.questions.map((q, j) => (j === i ? { ...q, ...patch } : q)) });
  const submit = (e) => {
    e.preventDefault();
    const questions = v.questions.map((q) => {
      // Empty choices are dropped, so the right answer may move up the list.
      const kept = q.options.map((o, i) => ({ o: tidy(o), i })).filter((x) => Object.keys(x.o).length);
      return { id: q.id, text: tidy(q.text), options: kept.map((x) => x.o), answer: kept.findIndex((x) => x.i === q.answer), why: tidy(q.why) };
    });
    if (questions.some((q) => q.answer < 0 || q.options.length < 2)) { act.setError({ code: 'answer_empty' }); return; }
    act.save({ chapterId: v.chapterId, title: tidy(v.title), licence: v.licence, questions });
  };
  return (
    <form onSubmit={submit} className="max-w-4xl space-y-5">
      <Title back="/teach/work" sub={t('staff.quizSub')}>{t(item ? 'staff.editQuiz' : 'staff.newQuiz')}</Title>
      <DraftNote draft={draft} />
      <Bi label={t('staff.title')} value={v.title} onChange={(title) => draft.put({ ...v, title })} max={160} required />
      <div className="grid sm:grid-cols-2 gap-4">
        <ChapterPick {...lists} value={v.chapterId} onChange={(chapterId) => draft.put({ ...v, chapterId })} />
        <LicencePick value={v.licence} onChange={(licence) => draft.put({ ...v, licence })} />
      </div>
      {v.questions.map((q, i) => (
        <section key={q.id} ref={i === v.questions.length - 1 ? last : null} className="sheet p-4 sm:p-6 space-y-4" aria-label={t('staff.questionN', { n: i + 1 })}>
          <div className="flex items-center justify-between"><h2>{t('staff.questionN', { n: num(i + 1) })}</h2>
            {v.questions.length > 1 && <Sure label={t('staff.remove')} ask={t('staff.removeQuestionAsk')} onYes={() => draft.put({ ...v, questions: v.questions.filter((_, j) => j !== i) })} />}</div>
          <Bi label={t('staff.questionText')} value={q.text} onChange={(text) => put(i, { text })} rows={2} max={500} required />
          <fieldset><legend className="font-semibold">{t('staff.options')}</legend><p className="text-soft text-[0.93rem] mb-2">{t('staff.optionsHint')}</p>
            <div className="space-y-2">{q.options.map((o, j) => (
              <div key={j} className={`flex items-center gap-3 rounded-lg p-2 ${q.answer === j ? 'bg-leaf/10' : ''}`}>
                <label className="size-11 grid place-items-center shrink-0"><input type="radio" className="size-6 accent-leaf" name={`right-${q.id}`} checked={q.answer === j} onChange={() => put(i, { answer: j })} /><span className="sr-only">{t('staff.thisRight', { n: j + 1 })}</span></label>
                <div className="grow"><Bi label={<span className="sr-only">{t('staff.optionN', { n: j + 1 })}</span>} value={o} onChange={(x) => put(i, { options: q.options.map((y, k) => (k === j ? x : y)) })} max={200} /></div>
              </div>
            ))}</div>
            {q.options.length < 5 && <button type="button" className="btn btn-plain btn-small mt-1" onClick={() => put(i, { options: [...q.options, {}] })}>{t('staff.addOption')}</button>}
          </fieldset>
          <Bi label={t('staff.why')} hint={t('staff.whyHint')} value={q.why} onChange={(why) => put(i, { why })} rows={2} max={600} />
        </section>
      ))}
      <button type="button" className="btn btn-line" disabled={v.questions.length >= 30} onClick={() => { draft.put({ ...v, questions: [...v.questions, blankQuestion()] }); setAdded(added + 1); }}><Icon name="plus" />{t('staff.addQuestion')}</button>
      <Refused error={act.error} />
      <div><button type="submit" className="btn btn-go" disabled={act.busy}>{t('save')}</button></div>
    </form>
  );
}
