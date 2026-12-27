import { useEffect, useRef, useState } from 'react';
import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { Icon } from './icons.jsx';
import { useLang } from '../lib/i18n.js';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
/** Keeps the PDF reader itself on this device, beside the PDFs it must open. */
export async function warm() {
  if (!self.caches) return; // plain http: no offline mode there at all
  const kept = await caches.open('extra-screens');
  for (const url of [import.meta.url, new URL(workerUrl, location.href).href]) if (!(await kept.match(url))) await kept.add(url);
}

// Android browsers cannot show a PDF inside a page, so we draw it ourselves,
// one page at a time to stay within the memory of a small tablet.
export default function PdfView({ url, onPage }) {
  const { t, num } = useLang();
  const canvas = useRef();
  const [doc, setDoc] = useState(null);
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [bad, setBad] = useState(false);

  useEffect(() => {
    const job = pdfjs.getDocument({ url, isEvalSupported: false });
    job.promise.then(setDoc, () => setBad(true));
    return () => { job.destroy(); };
  }, [url]);
  useEffect(() => {
    if (!doc) return undefined;
    let task, gone = false;
    doc.getPage(page).then((p) => {
      if (gone || !canvas.current) return;
      const el = canvas.current;
      const width = Math.min(el.parentElement.clientWidth, 900) * zoom;
      const view = p.getViewport({ scale: (width / p.getViewport({ scale: 1 }).width) * Math.min(devicePixelRatio || 1, 2) });
      el.width = view.width; el.height = view.height; el.style.width = `${width}px`;
      task = p.render({ canvas: el, viewport: view });
      task.promise.catch(() => {});
    });
    onPage?.(page, doc.numPages);
    return () => { gone = true; task?.cancel(); };
  }, [doc, page, zoom]);

  if (bad) return <p role="alert">{t('error.file')}</p>;
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <button type="button" className="btn btn-line btn-small" disabled={page <= 1} onClick={() => setPage(page - 1)}><Icon name="left" size={18} />{t('prev')}</button>
        <span className="px-2 tabular-nums" aria-live="polite">{doc ? t('pageOf', { n: num(page), of: num(doc.numPages) }) : t('loading')}</span>
        <button type="button" className="btn btn-line btn-small" disabled={!doc || page >= doc.numPages} onClick={() => setPage(page + 1)}>{t('next')}<Icon name="right" size={18} /></button>
        <button type="button" className="btn btn-line btn-small" disabled={zoom <= 1} onClick={() => setZoom(zoom - 0.5)} aria-label={t('smaller')}><Icon name="minus" size={18} /></button>
        <button type="button" className="btn btn-line btn-small" disabled={zoom >= 3} onClick={() => setZoom(zoom + 0.5)} aria-label={t('bigger')}><Icon name="plus" size={18} /></button>
        <a className="btn btn-plain btn-small" href={url} download="pustaka.pdf"><Icon name="down" size={18} />{t('downloadFile')}</a>
      </div>
      <div role="region" className="relative overflow-auto border border-rule bg-white rounded-lg" tabIndex={0} aria-label={t('kind.pdf')}><canvas ref={canvas} role="img" aria-label={t('pageOf', { n: num(page), of: num(doc?.numPages ?? 1) })} className="block mx-auto" /></div>
    </div>
  );
}
