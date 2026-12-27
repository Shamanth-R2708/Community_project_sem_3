import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { useApp } from '../lib/state.js';
import { useLang } from '../lib/i18n.js';
import { Empty, Waiting } from '../ui/parts.jsx';

/** Read from the server, and again whenever it says something changed. */
export function useLoad(path) {
  const [state, setState] = useState({});
  const people = useApp((s) => s.people);
  const reload = useCallback(() => api(path).then((data) => setState({ data }), (error) => setState((old) => ({ ...old, error }))), [path]);
  useEffect(() => { reload(); }, [reload, people]);
  return { ...state, reload };
}
export function Live({ of, children }) {
  const { t, why } = useLang();
  if (of.data) return children(of.data);
  if (of.error) return <Empty title={why(of.error)} art="boat cloud"><button type="button" className="btn mt-4" onClick={of.reload}>{t('tryAgain')}</button></Empty>;
  return <Waiting />;
}
