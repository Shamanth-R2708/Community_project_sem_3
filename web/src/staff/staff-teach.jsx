import { Route, Switch, Link } from 'wouter';
import { useLang } from '../lib/i18n.js';
import { useApp } from '../lib/state.js';
import { signOut } from '../lib/session.js';
import { Title, Empty } from '../ui/parts.jsx';
import { Icon } from '../ui/icons.jsx';
import { Tabs, useLoad, Live } from './staff-common.jsx';
import { ClassPage } from './staff-class.jsx';
import { Work } from './staff-work.jsx';
import { NoteEditor, QuizEditor, FileUpload } from './staff-editors.jsx';

export default function Teach() {
  const { t } = useLang();
  return (
    <>
      <Tabs label={t('nav.teach')} items={[{ to: '/teach', exact: true, also: '/teach/class/', label: t('staff.classes') }, { to: '/teach/work', label: t('staff.myWork') }]} />
      <Switch>
        <Route path="/teach" component={Classes} />
        <Route path="/teach/class/:id">{(p) => <ClassPage key={p.id} id={p.id} />}</Route>
        <Route path="/teach/work" component={Work} />
        <Route path="/teach/work/note/:id">{(p) => <NoteEditor key={p.id} id={p.id} />}</Route>
        <Route path="/teach/work/quiz/:id">{(p) => <QuizEditor key={p.id} id={p.id} />}</Route>
        <Route path="/teach/work/file" component={FileUpload} />
        <Route><Empty title={t('missingTitle')} /></Route>
      </Switch>
    </>
  );
}

function Classes() {
  const { t, tx, num } = useLang();
  const user = useApp((s) => s.user);
  const list = useLoad('/teach/classes');
  return (
    <>
      <Title sub={user.school ? tx(user.school.name) : null}>{t('staff.welcome', { name: user.name })}</Title>
      <Live of={list}>{(classes) => (classes.length ? (
        <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {classes.map((c) => (
            <li key={c.id}><Link href={`/teach/class/${c.id}`} className="sheet block p-5 hover:border-ink">
              <span className="font-display text-2xl block">{t('class')} {num(c.grade)}{c.section}</span>
              {user.role === 'admin' && <span className="text-soft block">{tx(c.school)}</span>}
              <span className="block mt-1">{t('staff.nStudents', { count: Number(c.students) })} · {t('staff.nActive', { count: Number(c.activeThisWeek) })}</span>
              <span className="block mt-3 text-soft">{t('signIn.code')}: <strong className="font-display text-ink tracking-[0.12em] text-lg">{c.code}</strong></span>
            </Link></li>
          ))}
        </ul>
      ) : <Empty title={t('staff.noClasses')} icon="people">{t('staff.noClassesText')}</Empty>)}</Live>
      <div className="flex flex-wrap gap-3 mt-10">
        <Link href="/password" className="btn btn-line btn-small">{t('password.title')}</Link>
        <button type="button" className="btn btn-line btn-small" onClick={signOut}><Icon name="out" size={20} />{t('signOut')}</button>
      </div>
    </>
  );
}
