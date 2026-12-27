import { useState } from 'react';
import { Link } from 'wouter';
import { useApp } from '../lib/state.js';
import { useLang } from '../lib/i18n.js';
import { logIn, signUp, signOut, askAgain } from '../lib/session.js';
import { SIM } from '../lib/env.js';
import { GRADES } from '../../../shared/subjects.js';
import { CODE, cleanCode } from '../../../shared/limits.js';
import { Landscape, SmallSchool } from '../ui/landscape.jsx';
import { Choice, Field, Secret, Notice, Problem, useAction, ThemeToggle, LangToggle, Art } from '../ui/parts.jsx';
import { Icon } from '../ui/icons.jsx';

const chip = 'bg-white/90 text-[#1b2a5b] hover:bg-white dark:bg-[#1a2349]/90 dark:text-[#edf1ff] dark:hover:bg-[#253059]';

/** The front door: the school in its valley, and a card to sign in on. */
export function Front({ children, wide }) {
  const { t, lang } = useLang();
  const online = useApp((s) => s.online);
  return (
    <div className="relative min-h-dvh overflow-hidden flex flex-col">
      <Landscape front className="absolute inset-x-0 top-0 w-full h-[62dvh] lg:fixed lg:h-dvh" />
      <div className="lg:hidden absolute inset-x-0 top-[61dvh] bottom-0 bg-[#2c7746] dark:bg-[#112439]" />
      <header className="relative flex items-center gap-2 px-4 sm:px-8 pt-4">
        {!online && <span role="status" className={`inline-flex items-center gap-1.5 rounded-xl min-h-11 px-3 font-semibold ${chip}`}><Icon name="offline" size={18} />{t('offline')}</span>}
        <span className="grow" />
        <LangToggle className={chip} /><ThemeToggle className={chip} />
      </header>
      <main id="main" className={`relative grow grid items-center max-lg:content-start gap-x-10 px-4 sm:px-8 pb-8 pt-2 w-full max-w-7xl mx-auto ${wide ? '' : 'lg:grid-cols-[1fr_27rem]'}`}>
        <div className="self-start lg:pt-[7vh] max-lg:text-center text-[#1b2a5b] dark:text-white lg:mb-4">
          <h1 className="!text-[clamp(2.7rem,1.8rem+4vw,5rem)] !leading-[1.05]"><span lang="kn">ಪುಸ್ತಕ</span>{lang === 'en' && <span className="block !text-[.42em] mt-[.35em] font-semibold tracking-wide">Pustaka</span>}</h1>
          <p className="text-[1.05rem] sm:text-[1.25rem] font-semibold max-w-[22ch] max-lg:max-w-[34ch] max-lg:mx-auto mt-1 leading-snug">{t('front.line')}</p>
          <SmallSchool className="lg:hidden h-[clamp(5.5rem,15dvh,9rem)] sm:h-[20dvh] mx-auto mt-3 -mb-1" />
        </div>
        {children}
      </main>
    </div>
  );
}

export function Welcome() {
  const { t } = useLang();
  const notice = useApp((s) => s.notice);
  const [role, setRole] = useState(SIM?.as ?? 'student');
  const [joining, setJoining] = useState(false);
  const [typed, setTyped] = useState({});
  return (
    <Front>
      <div className="w-full max-w-[27rem] mx-auto rise">
        {notice && <div className="mb-3"><Notice kind="warn" role="status">{t(`front.${notice}`)}</Notice></div>}
        <div role="group" aria-label={t('front.who')} className="grid grid-cols-2 gap-1.5 px-3">
          {['student', 'teacher'].map((r) => (
            <button key={r} type="button" aria-pressed={role === r} data-sim={`role-${r}`} onClick={() => setRole(r)}
              className={`flex items-center justify-center gap-2 rounded-t-2xl min-h-14 font-display text-[1.15rem] transition-colors ${role === r ? 'bg-card text-ink' : 'bg-[#1b2a5b] text-white hover:bg-[#2f4387] dark:bg-[#0a1029] dark:hover:bg-[#253059]'}`}>
              <Art of={r === 'student' ? 'girl' : 'book'} className="size-8" />{t(`role.${r}`)}
            </button>
          ))}
        </div>
        <div className="bg-card rounded-3xl p-5 sm:p-6 shadow-[0_10px_0_rgb(10_20_60/.16)]">
          <Choice wide label={t('front.what')} value={joining ? 'join' : 'login'} onChange={(v) => setJoining(v === 'join')} options={[{ value: 'login', label: t('front.login'), sim: 'login' }, { value: 'join', label: t('front.join'), sim: 'join' }]} />
          <div className="mt-4">{joining ? <Join key={role} role={role} typed={typed} /> : <LogIn role={role} setRole={setRole} onJoin={(v) => { setTyped(v); setJoining(true); }} />}</div>
        </div>
        {!SIM && <Link href="/simulation" data-sim="simulation" className="btn btn-go w-full mt-4 min-h-14 text-[1.05rem]"><Icon name="play" />{t('front.sim')}</Link>}
      </div>
    </Front>
  );
}

function LogIn({ role, setRole, onJoin }) {
  const { t, why } = useLang();
  const [f, setF] = useState({ username: '', password: '' });
  const { busy, error, run } = useAction();
  const go = (e) => { e.preventDefault(); run(() => logIn({ role, ...f })); };
  const code = error?.code;
  const other = { is_teacher: 'teacher', is_student: 'student' }[code];
  return (
    <form onSubmit={go} className="space-y-4">
      <Field label={t('front.username')} error={code === 'no_account' && why(error)}>
        {(p) => <input {...p} name="username" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} autoComplete="username" autoCapitalize="none" spellCheck="false" required maxLength={100} />}
      </Field>
      {code === 'no_account' && <button type="button" className="btn btn-line btn-small w-full" onClick={() => onJoin(f)}>{t('front.joinWith', { name: f.username })}</button>}
      <Field label={t('front.password')} error={code === 'wrong_password' && why(error)}>
        {(p) => <Secret props={p} name="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} autoComplete="current-password" required maxLength={200} />}
      </Field>
      {error && !['no_account', 'wrong_password'].includes(code) && <Problem error={error} />}
      {other && <button type="button" className="btn btn-line btn-small w-full" onClick={() => { setRole(other); run(() => logIn({ role: other, ...f })); }}>{t(`front.as_${other}`)}</button>}
      <button className="btn w-full" disabled={busy} data-sim="submit">{t(busy ? 'front.wait' : 'front.login')}</button>
      <p className="text-soft text-[0.92rem]">{t(role === 'student' ? 'front.forgotStudent' : 'front.forgotTeacher')}</p>
    </form>
  );
}

const suggest = (name) => {
  const word = (name.normalize('NFD').match(/[A-Za-z]{3,}/)?.[0] ?? 'CLASS').toUpperCase().slice(0, 6);
  return word + String(Math.floor(100 + Math.random() * 900));
};
function Join({ role, typed }) {
  const { t, why, num } = useLang();
  const [f, setF] = useState({ name: '', username: typed.username ?? '', password: typed.password ?? '', code: '', grade: '', invite: '' });
  const invited = useApp((s) => s.invite);
  const { busy, error, run } = useAction();
  const on = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const teacher = role === 'teacher';
  const at = (field, ...codes) => (codes.includes(error?.code) || (error?.code === 'invalid' && error.detail?.fields?.some((x) => x.path === field))) && why(error?.code === 'invalid' ? { code: 'invalid', detail: { fields: error.detail.fields.filter((x) => x.path === field) } } : error);
  const go = (e) => {
    e.preventDefault();
    run(() => signUp({ role, name: f.name, username: f.username, password: f.password, code: f.code, ...(teacher ? { invite: f.invite } : { grade: Number(f.grade) }) }));
  };
  const shown = { name: at('name'), username: at('username', 'username_taken'), password: at('password'), code: at('code', 'no_code', 'code_taken'), invite: at('invite', 'bad_invite') };
  return (
    <form onSubmit={go} className="space-y-3.5">
      <Field label={t('front.name')} error={shown.name}>{(p) => <input {...p} name="name" value={f.name} onChange={on('name')} autoComplete="name" required maxLength={60} />}</Field>
      <Field label={t('front.username')} hint={t('front.usernameHint')} error={shown.username}>
        {(p) => <input {...p} name="username" value={f.username} onChange={on('username')} autoComplete="username" autoCapitalize="none" spellCheck="false" required maxLength={30} />}
      </Field>
      <Field label={t('front.password')} hint={t(teacher ? 'error.field.short8' : 'error.field.short4')} error={shown.password}>
        {(p) => <Secret props={p} name="password" value={f.password} onChange={on('password')} autoComplete="new-password" required minLength={teacher ? 8 : 4} maxLength={100} />}
      </Field>
      {!teacher && (
        <Field label={t('front.class')}>
          {(p) => <select {...p} name="grade" value={f.grade} onChange={on('grade')} required><option value="" disabled>{t('front.pickClass')}</option>{GRADES.map((g) => <option key={g} value={g}>{t('class', { n: num(g) })}</option>)}</select>}
        </Field>
      )}
      <Field label={t(teacher ? 'front.ownCode' : 'front.teacherCode')} hint={t(teacher ? 'front.ownCodeHint' : 'front.teacherCodeHint')} error={shown.code}>
        {(p) => (
          <span className="flex gap-2">
            <input {...p} name="code" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })} autoComplete="off" spellCheck="false" required maxLength={16} className="field font-display tracking-[.12em]" />
            {teacher && <button type="button" className="btn btn-line btn-small shrink-0" onClick={() => setF({ ...f, code: suggest(f.name) })}>{t('front.suggest')}</button>}
          </span>
        )}
      </Field>
      {teacher && invited && <Field label={t('front.invite')} hint={t('front.inviteHint')} error={shown.invite}>{(p) => <input {...p} name="invite" value={f.invite} onChange={on('invite')} autoComplete="off" spellCheck="false" required maxLength={200} />}</Field>}
      {error && !Object.values(shown).some(Boolean) && <Problem error={error} />}
      <button className="btn w-full" disabled={busy || (teacher && f.code && !CODE.test(cleanCode(f.code)))} data-sim="submit">{t(busy ? 'front.wait' : teacher ? 'front.makeTeacher' : 'front.askTeacher')}</button>
    </form>
  );
}

/** A student who has asked and is waiting, or who was not let in. */
export function Pending() {
  const { t } = useLang();
  const user = useApp((s) => s.user);
  const [code, setCode] = useState('');
  const { busy, error, run } = useAction();
  const refused = user.status === 'rejected';
  return (
    <Front>
      <div className="w-full max-w-[27rem] mx-auto bg-card rounded-3xl p-6 text-center rise" data-sim="pending">
        <Art of={refused ? 'letter' : 'clock'} className="h-28 mx-auto rounded-2xl p-3 bg-[#e9eff9] dark:bg-[#b9c6e8]" />
        <h2 className="mt-4" role="status">{t(refused ? 'pending.refused' : 'pending.title', { name: user.name })}</h2>
        <p className="text-soft mt-1.5 mb-5">{t(refused ? 'pending.refusedText' : 'pending.text')}</p>
        {refused && (
          <form className="text-left space-y-3 mb-4" onSubmit={(e) => { e.preventDefault(); run(() => askAgain(code)); }}>
            <Field label={t('front.teacherCode')} error={error?.code === 'no_code' && t('error.no_code')}>{(p) => <input {...p} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} required maxLength={16} autoComplete="off" />}</Field>
            {error && error.code !== 'no_code' && <Problem error={error} />}
            <button className="btn w-full" disabled={busy}>{t('pending.again')}</button>
          </form>
        )}
        <button type="button" className="btn btn-line w-full" onClick={() => signOut()}><Icon name="out" />{t('signOut')}</button>
      </div>
    </Front>
  );
}
