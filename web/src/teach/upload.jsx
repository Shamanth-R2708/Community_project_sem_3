import { useState } from 'react';
import { Link, useLocation, useSearch } from 'wouter';
import { useApp, toast } from '../lib/state.js';
import { useLang } from '../lib/i18n.js';
import { send, ApiError } from '../lib/api.js';
import { syncCatalog } from '../lib/library.js';
import { GRADES, subjectsFor, teaches } from '../../../shared/subjects.js';
import { PDF_MAX } from '../../../shared/limits.js';
import { Cover, Field, Problem, Progress, Title, useAction, Waiting, Empty } from '../ui/parts.jsx';
import { Icon } from '../ui/icons.jsx';
import { useTrail } from '../pages/trail.js';

/** The same test the server makes, so that a wrong file is refused at once. */
async function checkPdf(file) {
  const head = new TextDecoder('latin1').decode(await file.slice(0, 5).arrayBuffer());
  if (head !== '%PDF-') throw new ApiError('pdf_only', 415);
  if (file.size > PDF_MAX) throw new ApiError('too_big', 413);
}

/** Class, subject, name, file: a book appears on that shelf. Also used to replace one. */
export default function Upload({ id }) {
  const catalog = useApp((s) => s.catalog);
  const { t } = useLang();
  if (!catalog) return <Waiting />;
  const old = id && catalog.books.find((b) => b.id === id);
  if (id && !old) return <Empty title={t('error.not_found')} art="magnifier book" />;
  return <Form old={old} />;
}
function Form({ old }) {
  const { t, tx, num, subject, size } = useLang();
  const trail = useTrail();
  const [, go] = useLocation();
  const from = new URLSearchParams(useSearch());
  const user = useApp((s) => s.user);
  const g0 = Number(from.get('grade')) || '';
  const [f, setF] = useState({ grade: old?.grade ?? g0, subject: old?.subject ?? (teaches(g0, from.get('subject')) ? from.get('subject') : ''), title: old ? tx(old.title) : '' });
  const [file, setFile] = useState(null);
  const [over, setOver] = useState(false);
  const [part, setPart] = useState(null);
  const { busy, error, run, setError } = useAction();
  const choose = async (x) => {
    if (!x) return;
    setError(null);
    try { await checkPdf(x); setFile(x); if (!f.title) setF((o) => ({ ...o, title: x.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').slice(0, 120) })); } catch (e) { setFile(null); setError(e); }
  };
  const submit = (e) => {
    e.preventDefault();
    run(async () => {
      if (!file && !old) throw new ApiError('no_file', 400);
      const form = new FormData();
      form.set('title', f.title);
      if (!old) { form.set('grade', f.grade); form.set('subject', f.subject); }
      if (file) form.set('file', file);
      setPart(0);
      try {
        const book = await send(old ? 'PUT' : 'POST', old ? `/teach/books/${old.id}` : '/teach/books', form, setPart);
        await syncCatalog();
        toast(t(old ? 'teach.bookChanged' : 'teach.bookAdded'));
        go(`/book/${book.id}`);
      } finally { setPart(null); }
    });
  };
  const ready = f.grade && f.subject;
  return (
    <>
      <Title trail={old ? trail({ book: old }) : trail(ready ? { grade: f.grade, subject: f.subject } : {})} sub={t('teach.uploadSub')}>{t(old ? 'teach.replace' : 'home.upload')}</Title>
      <div className="grid lg:grid-cols-[1fr_14rem] gap-8 items-start">
        <form onSubmit={submit} className="sheet p-5 sm:p-6 space-y-5">
          {!old && (
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label={t('books.class')}>{(p) => <select {...p} name="grade" required value={f.grade} onChange={(e) => { const g = Number(e.target.value); setF({ ...f, grade: g, subject: teaches(g, f.subject) ? f.subject : '' }); }}><option value="" disabled>{t('front.pickClass')}</option>{GRADES.map((g) => <option key={g} value={g}>{t('class', { n: num(g) })}</option>)}</select>}</Field>
              <Field label={t('books.subject')}>{(p) => <select {...p} name="subject" required disabled={!f.grade} value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })}><option value="" disabled>{t(f.grade ? 'teach.pickSubject' : 'teach.classFirst')}</option>{f.grade && subjectsFor(f.grade).map((s) => <option key={s} value={s}>{subject(s)}</option>)}</select>}</Field>
            </div>
          )}
          <Field label={t('teach.docName')} hint={t('teach.docNameHint')}>{(p) => <input {...p} name="title" required maxLength={120} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />}</Field>
          <div>
            <p className="font-semibold mb-1" id="pdf-label">{t(old ? 'teach.newPdf' : 'teach.pdf')}</p>
            {error && <div className="mb-2.5"><Problem error={error} /></div>}
            <label onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); choose(e.dataTransfer.files[0]); }}
              className={`relative flex flex-col items-center justify-center text-center gap-1 rounded-2xl border-2 border-dashed min-h-32 px-4 cursor-pointer has-focus-visible:outline-3 has-focus-visible:outline-ink ${over ? 'border-ink bg-wash' : 'border-soft hover:bg-wash'}`}>
              <Icon name="pdf" size={36} />
              <span className="font-semibold break-all" data-sim={file ? 'chosen' : undefined}>{file ? file.name : t('teach.choosePdf')}</span>
              <span className="text-soft text-[0.92rem]">{file ? size(file.size) : t('teach.pdfHint')}</span>
              <input type="file" name="file" accept="application/pdf,.pdf" aria-labelledby="pdf-label" className="absolute inset-0 opacity-0 cursor-pointer" onChange={(e) => { choose(e.target.files[0]); e.target.value = ''; }} />
            </label>
          </div>
          {part !== null ? <Progress value={part} label={t('teach.sending')} />
            : <div className="flex flex-wrap gap-3"><button className="btn btn-go" disabled={busy} data-sim="send"><Icon name="up" />{t(old ? 'save' : 'teach.send')}</button>{old && <Link href={`/book/${old.id}`} className="btn btn-line">{t('cancel')}</Link>}</div>}
        </form>
        <aside className="max-lg:hidden" aria-hidden="true"><p className="text-soft mb-2 text-center">{t('teach.preview')}</p>{ready ? <Cover book={{ id: '-', kind: 'pdf', grade: f.grade, subject: f.subject, title: f.title || '…', author: user.name, version: 1, size: 0 }} big /> : <div className="aspect-[3/4] rounded-xl border-2 border-dashed border-rule" />}</aside>
      </div>
    </>
  );
}
