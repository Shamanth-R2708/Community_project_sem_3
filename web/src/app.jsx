import { lazy, Suspense, Component, useEffect } from 'react';
import { Link, Route, Switch, Redirect, useLocation } from 'wouter';
import { useApp, set } from './lib/state.js';
import { useLang, setLang } from './lib/i18n.js';
import { LANGUAGES } from '../../shared/languages.js';
import { Icon } from './ui/icons.jsx';
import { Empty, Waiting } from './ui/parts.jsx';
import { Home } from './pages/home.jsx';
import { Library } from './pages/library.jsx';
import { Chapter } from './pages/chapter.jsx';
import { Item } from './pages/item.jsx';
import { Quiz } from './pages/quiz.jsx';
import { Kept } from './pages/kept.jsx';
import { Card } from './pages/card.jsx';
import { SignIn, Password } from './pages/signin.jsx';

const Teach = lazy(() => import('./staff/staff-teach.jsx'));
const Admin = lazy(() => import('./staff/staff-admin.jsx'));

export function App() {
  const ready = useApp((s) => s.ready);
  const user = useApp((s) => s.user);
  const [at] = useLocation();
  useEffect(() => { scrollTo(0, 0); }, [at]);
  if (!ready) return null;
  return (
    <div className="min-h-dvh flex flex-col max-md:pb-20">
      <Top />
      <Bars />
      <main id="main" className="grow w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <Safe key={at}>
          <Suspense fallback={<Waiting />}>
            {user?.mustChange ? <Password first /> : (
              <Switch>
                <Route path="/" component={Home} />
                <Route path="/library" component={Library} />
                <Route path="/chapter/:id">{(p) => <Chapter key={p.id} id={p.id} />}</Route>
                <Route path="/item/:id">{(p) => <Item key={p.id} id={p.id} />}</Route>
                <Route path="/quiz/:id">{(p) => <Quiz key={p.id} id={p.id} />}</Route>
                <Route path="/kept" component={Kept} />
                <Route path="/card">{user?.role === 'student' ? <Card /> : <Redirect to="/" replace />}</Route>
                <Route path="/sign-in" component={SignIn} />
                <Route path="/password">{user && user.role !== 'student' ? <Password /> : <Redirect to="/" replace />}</Route>
                <Route path="/teach/*?">{user && user.role !== 'student' ? <Teach /> : <Redirect to="/sign-in" replace />}</Route>
                <Route path="/admin/*?">{user?.role === 'admin' ? <Admin /> : <Redirect to="/sign-in" replace />}</Route>
                <Route><Missing /></Route>
              </Switch>
            )}
          </Suspense>
        </Safe>
      </main>
      <Toast />
    </div>
  );
}

function useTabs() {
  const user = useApp((s) => s.user);
  const { t } = useLang();
  return [
    { to: '/', icon: 'home', label: t('nav.home') },
    { to: '/library', icon: 'shelf', label: t('nav.library') },
    { to: '/kept', icon: 'down', label: t('nav.kept') },
    ...(user?.role === 'student' ? [{ to: '/card', icon: 'card', label: t('nav.card') }] : []),
    ...(user && user.role !== 'student' ? [{ to: '/teach', icon: 'people', label: t('nav.teach') }] : []),
    ...(user?.role === 'admin' ? [{ to: '/admin', icon: 'shield', label: t('nav.admin') }] : []),
    ...(user ? [] : [{ to: '/sign-in', icon: 'person', label: t('nav.signIn') }]),
  ];
}

function Top() {
  const { t, lang } = useLang();
  const online = useApp((s) => s.online);
  const pending = useApp((s) => s.pending);
  const [at] = useLocation();
  const tabs = useTabs();
  const on = (to) => (to === '/' ? at === '/' : at.startsWith(to));
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-20 focus:bg-white focus:p-3">{t('skip')}</a>
      <header className="bg-ink text-white no-print">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 min-h-16 flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2.5 mr-auto focus-visible:!outline-turmeric">
            <img src="/icon.svg" alt="" width="38" height="38" className="rounded-lg ring-1 ring-white/25" />
            <span className={`font-display text-[1.45rem] leading-none pt-1 ${online ? '' : 'max-[359px]:sr-only'}`}>{lang === 'kn' ? 'ಪುಸ್ತಕ' : 'Pustaka'}</span>
          </Link>
          <nav aria-label={t('nav.label')} className="max-md:hidden flex">
            {tabs.map((x) => (
              <Link key={x.to} href={x.to} aria-current={on(x.to) ? 'page' : undefined}
                className={`px-3 min-h-16 inline-flex items-center font-semibold border-b-4 focus-visible:!outline-turmeric ${on(x.to) ? 'border-turmeric' : 'border-transparent hover:border-white/40'}`}>{x.label}</Link>
            ))}
          </nav>
          {!online && (
            <span className="inline-flex items-center gap-1.5 rounded bg-white/12 px-1.5 sm:px-2 py-1 text-[0.8rem] sm:text-[0.9rem] whitespace-nowrap font-semibold" role="status">
              <Icon name="offline" size={18} />{t('offline')}{pending > 0 && <span className="max-sm:sr-only">· {t('waiting', { count: pending })}</span>}
            </span>
          )}
          {LANGUAGES.filter((l) => l.code !== lang).map((l) => (
            <button key={l.code} type="button" lang={l.code} onClick={() => setLang(l.code)} className="rounded-lg border-2 border-white/60 hover:border-white min-h-10 px-3 font-semibold focus-visible:!outline-turmeric">{l.name}</button>
          ))}
        </div>
      </header>
      <nav aria-label={t('nav.label')} className="md:hidden no-print fixed inset-x-0 bottom-0 z-10 bg-white border-t-2 border-ink flex pb-[env(safe-area-inset-bottom)]">
        {tabs.map((x) => (
          <Link key={x.to} href={x.to} aria-current={on(x.to) ? 'page' : undefined}
            className={`grow basis-0 min-h-16 flex flex-col items-center justify-center gap-0.5 text-[0.8rem] leading-tight font-semibold text-center ${on(x.to) ? 'bg-turmeric' : 'text-soft'}`}>
            <Icon name={x.icon} size={24} />{x.label}
          </Link>
        ))}
      </nav>
    </>
  );
}

function Bars() {
  const { t } = useLang();
  const update = useApp((s) => s.update);
  const stale = useApp((s) => s.stale);
  const [at] = useLocation();
  return (
    <>
      {update && !at.startsWith('/quiz') && (
        <Bar text={t('updateReady')}><button type="button" className="underline font-semibold min-h-10 px-2" onClick={update}>{t('updateNow')}</button></Bar>
      )}
      {stale && at !== '/sign-in' && <Bar text={t('staleText')}><Link href="/sign-in" className="underline font-semibold min-h-10 px-2 inline-flex items-center">{t('nav.signIn')}</Link></Bar>}
    </>
  );
}
const Bar = ({ text, children }) => <div className="bg-turmeric no-print"><div className="max-w-6xl mx-auto px-4 sm:px-6 py-1 flex flex-wrap items-center gap-x-3"><span>{text}</span>{children}</div></div>;

function Toast() {
  const toast = useApp((s) => s.toast);
  const { t } = useLang();
  return (
    <div aria-live="polite" className="fixed z-20 inset-x-4 bottom-24 md:bottom-6 grid place-items-center pointer-events-none no-print">
      {toast && (
        <div className={`pointer-events-auto rounded-lg text-white pl-4 pr-1 py-1 flex items-center gap-2 max-w-lg ${toast.kind === 'bad' ? 'bg-kumkum' : 'bg-ink ring-2 ring-white'}`}>
          <span className="py-1.5">{toast.message}</span>
          <button type="button" className="size-10 grid place-items-center" aria-label={t('close')} onClick={() => set({ toast: null })}><Icon name="cross" size={18} /></button>
        </div>
      )}
    </div>
  );
}

function Missing() {
  const { t } = useLang();
  return <Empty title={t('missingTitle')}><Link href="/library" className="btn mt-3">{t('nav.library')}</Link></Empty>;
}

/** A fault on one page must not take the library down with it. */
class Safe extends Component {
  state = { bad: false };
  static getDerivedStateFromError = () => ({ bad: true });
  componentDidCatch(e) { console.error(e); }
  render() { return this.state.bad ? <Broken /> : this.props.children; }
}
function Broken() {
  const { t } = useLang();
  const online = useApp((s) => s.online);
  return <Empty title={t(online ? 'brokenTitle' : 'needsNet')} icon={online ? 'again' : 'offline'}><button type="button" className="btn mt-3" onClick={() => location.reload()}>{t('tryAgain')}</button></Empty>;
}
