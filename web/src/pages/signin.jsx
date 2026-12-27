import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { useApp } from '../lib/state.js';
import { useLang } from '../lib/i18n.js';
import { getMeta } from '../lib/db.js';
import { findClass, signInStudent, signInStaff, changePassword } from '../lib/session.js';
import { PIN_PICTURES, PIN_LENGTH } from '../../../shared/pins.js';
import { Title, Field, Problem, Choice, Waiting, useAction } from '../ui/parts.jsx';
import { Icon, Picture } from '../ui/icons.jsx';

export function SignIn() {
  const { t } = useLang();
  const user = useApp((s) => s.user);
  const [who, setWho] = useState(user && user.role !== 'student' ? 'staff' : 'student');
  return (
    <div className="max-w-2xl mx-auto">
      <Title>{t('signIn.title')}</Title>
      <div className="mb-6"><Choice label={t('signIn.who')} value={who} onChange={setWho} options={[{ value: 'student', label: t('signIn.student') }, { value: 'staff', label: t('signIn.staff') }]} /></div>
      {who === 'student' ? <Student /> : <Staff />}
    </div>
  );
}

function Student() {
  const { t, tx, num } = useLang();
  const [, go] = useLocation();
  const [code, setCode] = useState('');
  const [room, setRoom] = useState(null);
  const [child, setChild] = useState(null);
  const [pin, setPin] = useState([]);
  const act = useAction();
  const look = (c) => act.run(async () => setRoom(await findClass(c)));
  // A classroom tablet remembers its class, so children start at the name list.
  // Nothing is shown until we know, or the code box would flash up and vanish.
  const [asking, setAsking] = useState(true);
  useEffect(() => { getMeta('classCode').then(async (c) => { if (c) { setCode(c); await look(c); } setAsking(false); }); }, []);

  const tap = async (p) => {
    const next = [...pin, p];
    setPin(next);
    if (next.length < PIN_LENGTH) return;
    const ok = await act.run(async () => { await signInStudent(child, next.join('-'), room.code); return true; });
    if (ok) go('/'); else setPin([]);
  };

  if (asking) return <Waiting />;
  if (child) return (
    <div>
      <button type="button" className="btn btn-plain -ml-2 mb-2" onClick={() => { setChild(null); setPin([]); act.setError(null); }}><Icon name="left" size={18} />{t('signIn.notMe', { name: child.name })}</button>
      <h2 className="mb-1">{t('signIn.hello', { name: child.name })}</h2>
      <p className="text-soft mb-4">{t('signIn.pin')}</p>
      <div className="flex gap-2.5 mb-5" role="status" aria-label={t('signIn.chosen', { n: pin.length, of: PIN_LENGTH })}>
        {Array.from({ length: PIN_LENGTH }, (_, i) => <span key={i} className={`size-14 rounded-lg border-2 grid place-items-center ${pin[i] ? 'border-ink bg-ink text-turmeric' : 'border-dashed border-soft'}`}>{pin[i] && <span className="size-3.5 rounded-full bg-turmeric" />}</span>)}
        {pin.length > 0 && !act.busy && <button type="button" className="btn btn-plain" onClick={() => setPin([])}>{t('signIn.clear')}</button>}
      </div>
      <div className="mb-4"><Problem error={act.error} /></div>
      <div className="grid grid-cols-4 gap-2.5 max-w-md">
        {PIN_PICTURES.map((p) => (
          <button key={p} type="button" disabled={act.busy} onClick={() => tap(p)} className="aspect-square rounded-lg border-2 border-rule bg-white grid place-items-center hover:border-ink active:bg-turmeric/40 disabled:opacity-60">
            <Picture name={p} size={52} /><span className="sr-only">{t(`pic.${p}`)}</span>
          </button>
        ))}
      </div>
      <p className="text-soft mt-4">{t('signIn.forgot')}</p>
    </div>
  );
  if (room) return (
    <div>
      <h2>{t('home.shelf', { n: `${num(room.class.grade)}${room.class.section}` })}</h2>
      <p className="text-soft mb-4">{tx(room.class.school)}{room.offline && ` · ${t('signIn.offlineList')}`}</p>
      <p className="font-semibold mb-2">{t('signIn.name')}</p>
      {room.students.length === 0 && <p>{t('signIn.noNames')}</p>}
      <ul className="grid sm:grid-cols-2 gap-2.5 mb-5">
        {room.students.map((s) => (
          <li key={s.id}><button type="button" onClick={() => setChild(s)} className="w-full flex items-center gap-3 rounded-lg border-2 border-rule bg-white px-3 min-h-14 text-left text-lg font-semibold hover:border-ink">
            <span className="w-8 text-center text-soft tabular-nums">{num(s.rollNo)}</span>{s.name}</button></li>
        ))}
      </ul>
      <button type="button" className="btn btn-plain -ml-2" onClick={() => { setRoom(null); setCode(''); }}>{t('signIn.otherClass')}</button>
    </div>
  );
  return (
    <form onSubmit={(e) => { e.preventDefault(); look(code); }} className="space-y-4 max-w-md">
      <Field label={t('signIn.code')} hint={t('signIn.codeHint')}>{(f) => <input {...f} className="field !text-2xl font-display tracking-[0.18em] uppercase" value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" autoCapitalize="characters" spellCheck="false" maxLength={12} required />}</Field>
      <Problem error={act.error} />
      <button type="submit" className="btn btn-go" disabled={act.busy || !code.trim()}>{t('next')}<Icon name="right" size={20} /></button>
    </form>
  );
}

function Staff() {
  const { t } = useLang();
  const [, go] = useLocation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const act = useAction();
  const submit = async (e) => {
    e.preventDefault();
    const user = await act.run(() => signInStaff(username, password));
    if (user) go(user.role === 'admin' ? '/admin' : '/teach');
  };
  return (
    <form onSubmit={submit} className="space-y-4 max-w-md">
      <Field label={t('signIn.username')}>{(f) => <input {...f} value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoCapitalize="none" spellCheck="false" required />}</Field>
      <Field label={t('signIn.password')}>{(f) => <input {...f} type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />}</Field>
      <Problem error={act.error} />
      <button type="submit" className="btn btn-go" disabled={act.busy}>{t('nav.signIn')}</button>
      <p className="text-soft">{t('signIn.staffForgot')}</p>
    </form>
  );
}

export function Password({ first }) {
  const { t } = useLang();
  const [, go] = useLocation();
  const role = useApp((s) => s.user.role);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const act = useAction();
  return (
    <div className="max-w-md mx-auto">
      <Title sub={first ? t('password.first') : null}>{t('password.title')}</Title>
      <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); if (await act.run(async () => { await changePassword(current, next); return true; })) go(role === 'admin' ? '/admin' : '/teach'); }}>
        <Field label={t('password.current')}>{(f) => <input {...f} type="password" value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" required />}</Field>
        <Field label={t('password.next')} hint={t('password.hint')}>{(f) => <input {...f} type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" minLength={8} required />}</Field>
        <Problem error={act.error} />
        <button type="submit" className="btn btn-go" disabled={act.busy}>{t('save')}</button>
      </form>
    </div>
  );
}
