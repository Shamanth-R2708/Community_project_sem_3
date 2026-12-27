import { lazy, Suspense, Component, useEffect, useRef, useState } from 'react';
import { Link, Route, Router, Switch, Redirect, useLocation } from 'wouter';
import { memoryLocation } from 'wouter/memory-location';
import { useApp, set, get } from './lib/state.js';
import { useLang } from './lib/i18n.js';
import { signOut } from './lib/session.js';
import { SIM } from './lib/env.js';
import { Icon } from './ui/icons.jsx';
import { Empty, Waiting, ThemeToggle, LangToggle } from './ui/parts.jsx';
import { Welcome, Pending } from './pages/welcome.jsx';
import { Home } from './pages/home.jsx';
import { Grade, Subject } from './pages/shelves.jsx';
import { Book } from './pages/book.jsx';
import { Reader } from './pages/reader.jsx';
import { Quiz } from './pages/quiz.jsx';
import { Photos, MediaView } from './pages/photos.jsx';
import { AllBooks, SavedBooks } from './pages/books.jsx';
import { Progress } from './pages/progress.jsx';
import { Account } from './pages/account.jsx';

const Students = lazy(() => import('./teach/students.jsx'));
const Results = lazy(() => import('./teach/results.jsx'));
const Upload = lazy(() => import('./teach/upload.jsx'));
const QuizForm = lazy(() => import('./teach/quiz-form.jsx'));
const Simulation = lazy(() => import('./sim/simulation.jsx'));

// A frame of the simulation keeps its place in memory; the address stays put.
const inFrame = SIM && memoryLocation({ path: '/' });
export const App = () => <Router hook={inFrame?.hook}><Pages /></Router>;

function Pages() {
  const ready = useApp((s) => s.ready);
  const user = useApp((s) => s.user);
  const [at, go] = useLocation();
  const show = at === '/simulation' && !SIM;
  // Whoever is not signed in is at the front door, whatever the address says.
  useEffect(() => { if (ready && !user && at !== '/' && !show) go('/', { replace: true }); }, [ready, user, at]);
  useEffect(() => { scrollTo(0, 0); }, [at]);
  if (show) return <Suspense fallback={null}><Simulation /></Suspense>;
  if (!ready) return null;
  if (!user) return <><Welcome /><Toast /></>;
  if (user.status !== 'active') return <Pending />;
  const T = ({ children }) => (user.role === 'teacher' ? children : <Redirect to="/" replace />);
  return (
    <div className="min-h-dvh flex flex-col max-md:pb-20">
      <Top at={at} />
      <Update at={at} />
      <main id="main" className="grow w-full max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-7">
        <Safe key={at}>
          <Suspense fallback={<Waiting />}>
            <Switch>
              <Route path="/" component={Home} />
              <Route path="/grade/:g">{(p) => <Grade grade={Number(p.g)} />}</Route>
              <Route path="/grade/:g/:s">{(p) => <Subject grade={Number(p.g)} subject={p.s} />}</Route>
              <Route path="/book/:id">{(p) => <Book id={p.id} />}</Route>
              <Route path="/book/:id/read">{(p) => <Reader id={p.id} />}</Route>
              <Route path="/book/:id/photos">{(p) => <Photos id={p.id} />}</Route>
              <Route path="/media/:id">{(p) => <MediaView key={p.id} id={p.id} />}</Route>
              <Route path="/quiz/:id">{(p) => <Quiz key={p.id} id={p.id} />}</Route>
              <Route path="/books" component={AllBooks} />
              <Route path="/saved" component={SavedBooks} />
              <Route path="/progress">{user.role === 'student' ? <Progress /> : <Redirect to="/" replace />}</Route>
              <Route path="/account" component={Account} />
              <Route path="/students"><T><Students /></T></Route>
              <Route path="/results"><T><Results /></T></Route>
              <Route path="/upload"><T><Upload /></T></Route>
              <Route path="/upload/:id">{(p) => <T><Upload id={p.id} /></T>}</Route>
              <Route path="/book/:id/quiz">{(p) => <T><QuizForm bookId={p.id} /></T>}</Route>
              <Route path="/quiz/:id/edit">{(p) => <T><QuizForm id={p.id} /></T>}</Route>
              <Route><Missing /></Route>
            </Switch>
          </Suspense>
        </Safe>
      </main>
      <Toast />
    </div>
  );
}

function Top({ at }) {
  const { t, lang } = useLang();
  const user = useApp((s) => s.user);
  const online = useApp((s) => s.online);
  const pending = useApp((s) => s.pending);
  const requests = useApp((s) => s.requests);
  const teacher = user.role === 'teacher';
  const tabs = [
    { to: '/', icon: 'home', label: t('nav.home') }, { to: '/books', icon: 'shelf', label: t('nav.books') }, { to: '/saved', icon: 'device', label: t('nav.saved') },
    ...(teacher ? [{ to: '/students', icon: 'people', label: t('nav.students'), n: requests }, { to: '/results', icon: 'chart', label: t('nav.results') }] : [{ to: '/progress', icon: 'card', label: t('nav.progress') }]),
  ];
  const on = (to) => (to === '/' ? at === '/' || /^\/(grade|book|quiz|media)\//.test(at) : at === to);
  const badge = (n) => n > 0 && <span className="rounded-full bg-[#b81f36] text-white text-[0.78rem] leading-5 min-w-5 px-1.5 text-center font-bold">{n}<span className="sr-only"> {t('nav.waiting')}</span></span>;
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-20 focus:bg-card focus:p-3">{t('skip')}</a>
      <header className="bg-card border-b-2 border-rule no-print sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 min-h-16 flex items-center gap-1.5 sm:gap-2">
          <Link href="/" className="flex items-center gap-2.5 mr-auto min-w-0">
            <img src="/icon.svg" alt="" width="38" height="38" className="rounded-lg dark:ring-1 dark:ring-white/40" />
            <span className="font-display text-[1.4rem] leading-none pt-1 max-[479px]:sr-only" lang={lang}>{lang === 'kn' ? 'ಪುಸ್ತಕ' : 'Pustaka'}</span>
          </Link>
          <nav aria-label={t('nav.label')} className="max-md:hidden flex mr-auto">
            {tabs.map((x) => (
              <Link key={x.to} href={x.to} aria-current={on(x.to) ? 'page' : undefined} data-sim={`nav-${x.to.slice(1) || 'home'}`}
                className={`px-2.5 lg:px-3.5 min-h-16 inline-flex items-center gap-1.5 font-semibold border-b-4 -mb-0.5 ${on(x.to) ? 'border-turmeric' : 'border-transparent text-soft hover:text-ink'}`}>{x.label}{badge(x.n)}</Link>
            ))}
          </nav>
          {!online && (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-turmeric text-night px-2 py-1 text-[0.86rem] whitespace-nowrap font-semibold" role="status" title={t('offline')}>
              <Icon name="offline" size={18} /><span className="max-lg:sr-only">{t('offline')}{pending > 0 && ` · ${t('toSend', { count: pending })}`}</span>
            </span>
          )}
          <LangToggle /><ThemeToggle />
          <Me user={user} />
        </div>
      </header>
      <nav aria-label={t('nav.label')} className="md:hidden no-print fixed inset-x-0 bottom-0 z-10 bg-card border-t-2 border-rule flex pb-[env(safe-area-inset-bottom)]">
        {tabs.map((x) => (
          <Link key={x.to} href={x.to} aria-current={on(x.to) ? 'page' : undefined} data-sim={`nav-${x.to.slice(1) || 'home'}`}
            className={`relative grow basis-0 min-h-16 flex flex-col items-center justify-center gap-0.5 text-[0.76rem] leading-tight font-semibold text-center ${on(x.to) ? 'bg-turmeric text-night' : 'text-soft'}`}>
            <Icon name={x.icon} size={24} />{x.label}<span className="absolute top-1 right-[18%]">{badge(x.n)}</span>
          </Link>
        ))}
      </nav>
    </>
  );
}
function Me({ user }) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const box = useRef();
  useEffect(() => {
    if (!open) return undefined;
    const shut = (e) => { if (e.key === 'Escape' || (e.type === 'pointerdown' && !box.current?.contains(e.target))) setOpen(false); };
    document.addEventListener('pointerdown', shut); document.addEventListener('keydown', shut);
    return () => { document.removeEventListener('pointerdown', shut); document.removeEventListener('keydown', shut); };
  }, [open]);
  const row = 'flex items-center gap-2 w-full min-h-12 px-4 font-semibold hover:bg-wash text-left';
  return (
    <div className="relative" ref={box}>
      <button type="button" aria-expanded={open} aria-label={t('nav.me', { name: user.name })} data-sim="me" onClick={() => setOpen(!open)} className="size-11 rounded-full bg-ink text-card font-display text-[1.1rem] grid place-items-center pt-0.5">{[...new Intl.Segmenter().segment(user.name)][0].segment.toUpperCase()}</button>
      {open && (
        <div className="absolute right-0 top-[3.3rem] w-64 sheet overflow-hidden shadow-xl rise">
          <p className="px-4 pt-3 pb-2 border-b border-rule"><span className="font-display text-lg block leading-tight">{user.name}</span><span className="text-soft text-[0.92rem]">{t(`role.${user.role}`)}</span></p>
          <Link href="/account" onClick={() => setOpen(false)} className={row}><Icon name="gear" size={20} />{t('nav.account')}</Link>
          <button type="button" data-sim="sign-out" onClick={() => signOut()} className={row}><Icon name="out" size={20} />{t('signOut')}</button>
        </div>
      )}
    </div>
  );
}

function Update({ at }) {
  const { t } = useLang();
  const update = useApp((s) => s.update);
  if (!update || /^\/quiz|^\/upload/.test(at)) return null;
  return <div className="bg-turmeric text-night no-print"><div className="max-w-6xl mx-auto px-4 sm:px-6 py-1 flex flex-wrap items-center gap-x-3">{t('updateReady')}<button type="button" className="underline font-semibold min-h-11 px-2" onClick={update}>{t('updateNow')}</button></div></div>;
}
function Toast() {
  const toast = useApp((s) => s.toast);
  const { t } = useLang();
  return (
    <div aria-live="polite" className="fixed z-20 inset-x-4 bottom-24 md:bottom-auto md:top-20 grid place-items-center md:justify-items-end pointer-events-none no-print">
      {toast && (
        <div key={toast.n} data-sim="toast" className={`rise pointer-events-auto rounded-xl pl-4 pr-1 py-1 flex items-center gap-2 max-w-xl shadow-xl ${toast.kind === 'bad' ? 'bg-[#b81f36] text-white' : 'bg-ink text-card'}`}>
          <span className="py-2">{toast.message}</span>
          {toast.href && <Link href={toast.href} className="underline underline-offset-4 font-semibold min-h-11 px-2 inline-flex items-center" onClick={() => set({ toast: null })}>{t('open')}</Link>}
          <button type="button" className="size-11 grid place-items-center" aria-label={t('close')} onClick={() => set({ toast: null })}><Icon name="cross" size={18} /></button>
        </div>
      )}
    </div>
  );
}

function Missing() {
  const { t } = useLang();
  return <Empty title={t('missing')} art="magnifier book"><Link href="/" className="btn mt-4">{t('nav.home')}</Link></Empty>;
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
  return <Empty title={t(get().online ? 'broken' : 'needsNet')} art="stone stick"><button type="button" className="btn mt-4" onClick={() => location.reload()}>{t('tryAgain')}</button></Empty>;
}
