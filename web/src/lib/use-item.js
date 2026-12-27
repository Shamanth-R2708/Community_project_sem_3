import { useEffect, useState } from 'react';
import { useApp } from './state.js';
import { openItem } from './library.js';

/** The whole of one lesson, quiz or film, and again when a newer one arrives. */
export function useItem(id) {
  const [state, setState] = useState({});
  const listed = useApp((s) => s.catalog && [...s.catalog.books, ...s.catalog.quizzes, ...s.catalog.media].find((x) => x.id === id));
  const ready = useApp((s) => !!s.catalog);
  useEffect(() => {
    if (!ready || !id) return undefined;
    let gone = false;
    // Removed by a teacher while it was open: say so rather than show a ghost.
    openItem(id).then((item) => !gone && setState((old) => (old.item?.version === item.version && old.item.id === item.id ? old : { item })), (error) => !gone && setState((old) => (old.item && error.code !== 'not_found' ? old : { error })));
    return () => { gone = true; };
  }, [id, listed?.version, !!listed, ready]);
  return state;
}
