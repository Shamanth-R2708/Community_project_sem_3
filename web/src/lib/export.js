import { artSvg } from '../ui/art.js';
import { SUBJECTS } from '../../../shared/subjects.js';
import { langOf } from '../../../shared/languages.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const rich = (s) => esc(s.replace(/\[\[[^|\]]+\|([^\]]+)\]\]/g, '$1')).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const each = (x, tag) => (x == null ? '' : (typeof x === 'string' ? [x] : [...new Set(Object.values(x))]).map((s) => `<${tag} lang="${langOf(s)}">${rich(s)}</${tag}>`).join(''));
const block = (b) => ({
  art: () => `<div class="art">${artSvg(b.art)}</div>`, figure: () => `<div class="art">${b.svg}</div>${each(b.caption, 'small')}`,
  p: () => each(b.text, 'p'), h: () => each(b.text, 'h3'), tip: () => `<blockquote>${each(b.text, 'p')}</blockquote>`,
}[b.type]?.() ?? '');

/** A lesson as one web page with its pictures inside, for a pen drive or a printer. */
export async function lessonFile(book) {
  const title = typeof book.title === 'string' ? book.title : Object.values(book.title).join(' / ');
  const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(title)}</title>
<style>body{font:18px/1.7 "Noto Sans Kannada","Noto Sans Devanagari","Nirmala UI",system-ui,sans-serif;color:#1b2a5b;max-width:44rem;margin:2rem auto;padding:0 1rem}.art{background:#e9eff9;border-radius:14px;padding:14px;text-align:center}.art svg{max-width:100%;max-height:260px;height:auto}section{margin:2.5rem 0;break-inside:avoid}blockquote{border-left:4px solid #f7bd2c;margin:1rem 0;padding:0 1rem}small{display:block;text-align:center}td{padding:.3rem 1.2rem .3rem 0}</style>
<p>Pustaka · Class ${book.grade} · ${esc(SUBJECTS[book.subject].en)}</p>${each(book.title, 'h1')}
${book.body.pages.map((p) => `<section>${each(p.title, 'h2')}${p.blocks.map(block).join('')}</section>`).join('')}
${book.body.words?.length ? `<table>${book.body.words.map((w) => `<tr><td><b>${esc(w.word)}</b><td>${esc(w.en ?? '')}<td>${esc(w.kn ?? '')}`).join('')}</table>` : ''}`;
  return new Blob([html], { type: 'text/html' });
}
