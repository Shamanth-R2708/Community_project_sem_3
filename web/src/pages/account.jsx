import { useState } from 'react';
import { useApp, toast, set, get } from '../lib/state.js';
import { useLang } from '../lib/i18n.js';
import { post } from '../lib/api.js';
import { changePassword, signOut, confirmSession } from '../lib/session.js';
import { Field, Problem, Secret, Title, useAction, ThemeToggle, LangToggle } from '../ui/parts.jsx';
import { Icon } from '../ui/icons.jsx';

export function Account() {
  const { t, num } = useLang();
  const user = useApp((s) => s.user);
  const teacher = user.role === 'teacher';
  return (
    <div className="max-w-2xl">
      <Title sub={`${t(`role.${user.role}`)} · ${user.username}${user.grade ? ` · ${t('class', { n: num(user.grade) })}` : ''}`}>{user.name}</Title>
      <div className="space-y-5">
        {teacher && <Code user={user} />}
        <Password teacher={teacher} />
        <section className="sheet p-5 flex flex-wrap items-center gap-3"><h2 className="grow">{t('account.look')}</h2><LangToggle /><ThemeToggle /></section>
        <button type="button" className="btn btn-line" onClick={() => signOut()}><Icon name="out" />{t('signOut')}</button>
      </div>
    </div>
  );
}
function Code({ user }) {
  const { t } = useLang();
  const [code, setCode] = useState(user.code);
  const { busy, error, run } = useAction();
  const go = (e) => { e.preventDefault(); run(async () => { const { user: u } = await post('/auth/code', { code }); set({ user: u, me: { ...get().me, user: u } }); await confirmSession(); toast(t('account.codeDone')); }); };
  return (
    <form onSubmit={go} className="sheet p-5 space-y-4"><h2>{t('account.code')}</h2>
      <Field label={t('front.ownCode')} hint={t('account.codeHint')}>{(p) => <input {...p} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} required maxLength={16} className="field font-display tracking-[.12em] !max-w-64" autoComplete="off" />}</Field>
      <Problem error={error} /><button className="btn" disabled={busy || code === user.code}>{t('save')}</button>
    </form>
  );
}
function Password({ teacher }) {
  const { t } = useLang();
  const [f, setF] = useState({ current: '', next: '' });
  const { busy, error, run } = useAction();
  const go = (e) => { e.preventDefault(); run(async () => { await changePassword(f.current, f.next); setF({ current: '', next: '' }); toast(t('account.passwordDone')); }); };
  return (
    <form onSubmit={go} className="sheet p-5 space-y-4"><h2>{t('account.password')}</h2>
      <Field label={t('account.current')}>{(p) => <Secret props={p} value={f.current} onChange={(e) => setF({ ...f, current: e.target.value })} required autoComplete="current-password" />}</Field>
      <Field label={t('account.next')} hint={t(teacher ? 'error.field.short8' : 'error.field.short4')}>{(p) => <Secret props={p} value={f.next} onChange={(e) => setF({ ...f, next: e.target.value })} required minLength={teacher ? 8 : 4} autoComplete="new-password" />}</Field>
      <Problem error={error} /><button className="btn" disabled={busy}>{t('account.change')}</button>
    </form>
  );
}
