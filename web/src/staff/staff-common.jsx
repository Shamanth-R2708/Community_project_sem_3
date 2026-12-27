import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'wouter';
import i18n from 'i18next';
import en from './staff-en.json';
import kn from './staff-kn.json';
import { api } from '../lib/api.js';
import { useApp } from '../lib/state.js';
import { useLang } from '../lib/i18n.js';
import { LANGUAGES } from '../../../shared/languages.js';
import { Empty, Waiting, Field } from '../ui/parts.jsx';

// Staff words travel with the staff screens, so students never download them.
i18n.addResourceBundle('en', 'translation', en, true, true);
i18n.addResourceBundle('kn', 'translation', kn, true, true);

export function useLoad(path) {
  const [state, setState] = useState({});
  const reload = useCallback(() => api(path).then((data) => setState({ data }), (error) => setState((old) => ({ ...old, error }))), [path]);
  useEffect(() => { setState({}); reload(); }, [reload]);
  return { ...state, reload };
}
/** Staff screens read live from the server, and say so plainly when they cannot. */
export function Live({ of, children }) {
  const { t, why } = useLang();
  if (of.data) return children(of.data);
  if (of.error) return <Empty title={why(of.error)} icon={of.error.code === 'offline' ? 'offline' : 'cross'}><button type="button" className="btn mt-3" onClick={of.reload}>{t('tryAgain')}</button></Empty>;
  return <Waiting />;
}

export function Tabs({ items, label }) {
  const [at] = useLocation();
  return (
    <nav aria-label={label} className="flex flex-wrap gap-x-1 gap-y-1 border-b-2 border-rule mb-7 no-print">
      {items.map((x) => {
        const on = x.exact ? at === x.to || (x.also && at.startsWith(x.also)) : at.startsWith(x.to);
        return <Link key={x.to} href={x.to} aria-current={on ? 'page' : undefined} className={`px-3 sm:px-4 min-h-12 inline-flex items-center font-semibold -mb-0.5 border-b-4 ${on ? 'border-ink' : 'border-transparent text-soft hover:text-ink'}`}>{x.label}</Link>;
      })}
    </nav>
  );
}

/** The same thing asked in every language; at least one must be filled. */
export function Bi({ label, quiet, hint, value, onChange, rows, required, max }) {
  const none = !Object.values(value ?? {}).some((v) => v?.trim());
  const { t } = useLang();
  return (
    <fieldset>
      <legend className={quiet ? 'sr-only' : 'font-semibold mb-1'}>{label}</legend>
      {hint && <p className="text-soft text-[0.93rem] mb-1.5">{hint}</p>}
      <div className="grid sm:grid-cols-2 gap-3">
        {LANGUAGES.map((l, i) => {
          const props = {
            className: 'field', lang: l.code, value: value?.[l.code] ?? '', maxLength: max, 'aria-label': `${label}, ${l.name}`, placeholder: l.name,
            required: required && none && i === 0, title: t('staff.oneLanguage'),
            onChange: (e) => onChange({ ...value, [l.code]: e.target.value }),
          };
          return rows ? <textarea key={l.code} rows={rows} {...props} /> : <input key={l.code} {...props} />;
        })}
      </div>
    </fieldset>
  );
}
export const tidy = (o) => Object.fromEntries(Object.entries(o ?? {}).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v));

/** Something that cannot be undone asks once more, in place. */
export function Sure({ label, ask, onYes, className = 'btn btn-plain btn-small', disabled }) {
  const [asking, setAsking] = useState(false);
  const { t } = useLang();
  if (!asking) return <button type="button" className={className} disabled={disabled} onClick={() => setAsking(true)}>{label}</button>;
  return (
    <span className="inline-flex flex-wrap items-center gap-2" role="group" aria-label={ask}>
      <span className="text-[0.94rem]">{ask}</span>
      <button type="button" autoFocus className="btn btn-small !bg-kumkum" onClick={() => { setAsking(false); onYes(); }}>{t('staff.yes')}</button>
      <button type="button" className="btn btn-line btn-small" onClick={() => setAsking(false)}>{t('staff.no')}</button>
    </span>
  );
}

export function ChapterPick({ chapters, subjects, value, onChange, grade, label }) {
  const { t, tx, num } = useLang();
  const name = (id) => tx(subjects.find((s) => s.id === id)?.name);
  const grades = [...new Set(chapters.map((c) => c.grade))].filter((g) => !grade || g === grade).sort();
  return (
    <Field label={label ?? t('staff.chapter')}>{(f) => (
      <select {...f} value={value} onChange={(e) => onChange(e.target.value)} required>
        <option value="">{t('staff.choose')}</option>
        {grades.map((g) => (
          <optgroup key={g} label={`${t('class')} ${num(g)}`}>
            {chapters.filter((c) => c.grade === g).map((c) => <option key={c.id} value={c.id}>{name(c.subject)}: {tx(c.title)}</option>)}
          </optgroup>
        ))}
      </select>
    )}</Field>
  );
}

const LICENCES = ['CC BY-SA 4.0', 'CC BY 4.0', 'CC0 1.0', 'Government of Karnataka textbook, used with permission'];
export function LicencePick({ value, onChange }) {
  const { t } = useLang();
  const other = !LICENCES.includes(value);
  return (
    <div className="space-y-2">
      <Field label={t('staff.licence')} hint={t('staff.licenceHint')}>{(f) => (
        <select {...f} value={other ? 'other' : value} onChange={(e) => onChange(e.target.value === 'other' ? '' : e.target.value)}>
          {LICENCES.map((l) => <option key={l}>{l}</option>)}
          <option value="other">{t('staff.licenceOther')}</option>
        </select>
      )}</Field>
      {other && <input className="field" value={value} minLength={2} maxLength={120} required aria-label={t('staff.licenceOther')} placeholder={t('staff.licencePlace')} onChange={(e) => onChange(e.target.value)} />}
    </div>
  );
}

/**
 * Form text that survives a power cut: every change is kept on this computer
 * until it is saved to the school server.
 */
export function useDraft(name, start) {
  const user = useApp((s) => s.user);
  const key = `draft:${user.id}:${name}`;
  const [value, setValue] = useState(() => {
    try { return JSON.parse(localStorage.getItem(key)) ?? start; } catch { return start; }
  });
  const [kept, setKept] = useState(() => !!localStorage.getItem(key));
  const put = (v) => {
    setValue(v);
    try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* too many pictures to keep twice; saving still works */ }
  };
  const clear = () => { localStorage.removeItem(key); setKept(false); };
  return { value, put, clear, restored: kept, restart: () => { clear(); setValue(start); } };
}
export function DraftNote({ draft }) {
  const { t } = useLang();
  return draft.restored ? (
    <p className="notice border-turmeric mb-5 flex flex-wrap items-center gap-x-3">{t('staff.draftKept')}
      <button type="button" className="btn btn-plain btn-small" onClick={draft.restart}>{t('staff.draftDrop')}</button></p>
  ) : null;
}

export function saveFile(blob, name) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30_000);
}
