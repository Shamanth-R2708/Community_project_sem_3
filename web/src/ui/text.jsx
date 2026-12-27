import { useEffect, useState } from 'react';
import { LANGUAGES, SPEECH, pick, langOf } from '../../../shared/languages.js';

/** **bold** and [[term|shown words]]; everything else is plain text. */
export function Rich({ text, onTerm }) {
  return text.split(/(\*\*.+?\*\*|\[\[[^\]]+\]\])/g).map((part, i) => {
    if (part.startsWith('**')) return <strong key={i} className="font-bold">{part.slice(2, -2)}</strong>;
    const m = /^\[\[([^|\]]+)\|([^\]]+)\]\]$/.exec(part);
    if (m) return <button key={i} type="button" className="term" onClick={() => onTerm?.(m[1])}>{m[2]}</button>;
    return part;
  });
}
export const plain = (s) => s.replace(/\*\*/g, '').replace(/\[\[[^|\]]+\|([^\]]+)\]\]/g, '$1');

/** The same passage in one language, or side by side in both. */
export function Passage({ text, mode, as: Tag = 'p', className = '', onTerm }) {
  if (typeof text === 'string') return <Tag lang={langOf(text)} className={className}><Rich text={text} onTerm={onTerm} /></Tag>;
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
  const voiceFor = (text) => {
    const code = langOf(text);
    for (const want of SPEECH[code] ?? []) { const v = voices.find((x) => x.lang.replace('_', '-') === want); if (v) return v; }
    return voices.find((v) => v.lang.startsWith(code));
  };
  return {
    speaking,
    can: (text) => !!voiceFor(plain(pick(text, lang))),
    stop() { synth?.cancel(); setSpeaking(false); },
    /** Reads each text in turn and calls `done` once, unless it was stopped. */
    say(texts, done) {
      synth.cancel();
      setSpeaking(true);
      texts.forEach((x, i) => {
        const s = plain(pick(x, lang)), voice = voiceFor(s);
        const u = new SpeechSynthesisUtterance(s);
        if (voice) Object.assign(u, { voice, lang: voice.lang });
        u.rate = 0.88;
        if (i === texts.length - 1) u.onend = () => { setSpeaking(false); done?.(); };
        u.onerror = () => setSpeaking(false);
        synth.speak(u);
      });
    },
  };
}
