import { useEffect, useState } from 'react';
import { LANGUAGES, pick } from '../../../shared/languages.js';

/** **bold** and [[term|shown words]]; everything else is plain text. */
export function Rich({ text, onTerm }) {
  return text.split(/(\*\*.+?\*\*|\[\[[^\]]+\]\])/g).map((part, i) => {
    if (part.startsWith('**')) return <strong key={i} className="font-bold">{part.slice(2, -2)}</strong>;
    const m = /^\[\[([^|\]]+)\|([^\]]+)\]\]$/.exec(part);
    if (m) return <button key={i} type="button" className="term" onClick={() => onTerm?.(m[1])}>{m[2]}</button>;
    return part;
  });
}
const plain = (s) => s.replace(/\*\*/g, '').replace(/\[\[[^|\]]+\|([^\]]+)\]\]/g, '$1');

/** The same passage in one language, or side by side in both. */
export function Passage({ text, mode, as: Tag = 'p', className = '', onTerm }) {
  const langs = mode === 'both' ? LANGUAGES.map((l) => l.code).filter((c) => text[c]) : [text[mode] ? mode : Object.keys(text)[0]];
  if (langs.length < 2 || new Set(langs.map((l) => text[l])).size === 1) return <Tag lang={langs[0]} className={className}><Rich text={text[langs[0]]} onTerm={onTerm} /></Tag>;
  return (
    <div className="grid sm:grid-cols-2 gap-x-8 gap-y-1">
      {langs.map((l, i) => <Tag key={l} lang={l} className={`${className} ${i ? 'max-sm:text-soft' : ''}`}><Rich text={text[l]} onTerm={onTerm} /></Tag>)}
    </div>
  );
}

// ---- read aloud, only where the device really has a voice for the language ----
export function useVoice(lang) {
  const synth = window.speechSynthesis;
  const [voices, setVoices] = useState(() => synth?.getVoices() ?? []);
  const [speaking, setSpeaking] = useState(false);
  useEffect(() => {
    if (!synth) return undefined;
    const load = () => setVoices(synth.getVoices());
    synth.addEventListener?.('voiceschanged', load);
    return () => { synth.removeEventListener?.('voiceschanged', load); synth.cancel(); };
  }, [synth]);
  const wanted = LANGUAGES.find((l) => l.code === lang)?.speech;
  const voice = voices.find((v) => v.lang.replace('_', '-') === wanted) ?? voices.find((v) => v.lang.startsWith(lang));
  return {
    can: !!voice, speaking,
    stop() { synth?.cancel(); setSpeaking(false); },
    say(texts) {
      synth.cancel();
      setSpeaking(true);
      texts.forEach((x, i) => {
        const u = new SpeechSynthesisUtterance(plain(pick(x, lang)));
        Object.assign(u, { voice, lang: voice.lang, rate: 0.9 });
        if (i === texts.length - 1) u.onend = () => setSpeaking(false);
        u.onerror = () => setSpeaking(false);
        synth.speak(u);
      });
    },
  };
}
