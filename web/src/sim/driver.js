import { artSvg } from '../ui/art.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export class Stopped extends Error {}

/** Presses the buttons of the real app, in two frames, where everyone can see it. */
export class Driver {
  /** frames: { teacher, student } iframes. point(as, spot|null) moves the drawn cursor. */
  constructor({ frames, point }) { Object.assign(this, { frames, point, fast: false, stopped: false }); }
  stop() { this.stopped = true; }
  async pause(ms) {
    for (let left = this.fast ? 0 : ms; left > 0; left -= 60) { if (this.stopped) throw new Stopped(); if (this.fast) return; await wait(60); }
    if (this.stopped) throw new Stopped();
  }
  /** The first one that can be seen, once there is one. */
  async see(as, what, nth = 0) {
    const css = /^[a-z0-9-]+$/.test(what) && !['main', 'table', 'canvas'].includes(what) ? `[data-sim="${what}"]` : what;
    for (const end = Date.now() + 15_000; Date.now() < end;) {
      if (this.stopped) throw new Stopped();
      const all = [...(this.frames[as].contentDocument?.querySelectorAll(css) ?? [])];
      const el = all.filter((e) => e.type === 'file' || e.type === 'radio' || e.getClientRects().length)[nth];
      if (el && !el.disabled) return el;
      await wait(this.fast ? 20 : 60);
    }
    throw new Error(`simulation: "${what}" did not appear for the ${as}`);
  }
  async move(as, el) {
    if (this.fast) return;
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    await this.pause(420);
    const r = (el.type === 'radio' || el.type === 'file' ? el.parentElement : el).getBoundingClientRect();
    this.point(as, { x: r.left + Math.min(r.width / 2, 260), y: r.top + r.height / 2 });
    await this.pause(620);
  }
  async click(as, what, nth) {
    const el = await this.see(as, what, nth);
    await this.move(as, el);
    if (!this.fast) { this.point(as, { press: true }); await this.pause(180); }
    el.click();
    await this.pause(420);
  }
  async type(as, what, text) {
    const el = await this.see(as, what);
    await this.move(as, el);
    const w = this.frames[as].contentWindow;
    const proto = { TEXTAREA: w.HTMLTextAreaElement, SELECT: w.HTMLSelectElement, INPUT: w.HTMLInputElement }[el.tagName].prototype;
    const put = (v) => { Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v); el.dispatchEvent(new w.Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); };
    if (el.tagName !== 'SELECT' && !this.fast) {
      const letters = [...new Intl.Segmenter().segment(text)].map((x) => x.segment);
      for (let i = 1; i < letters.length && !this.fast; i++) { put(letters.slice(0, i).join('')); await this.pause(Math.min(38, 900 / letters.length)); }
    }
    put(text);
    await this.pause(180);
  }
  async files(as, what, list) {
    const el = await this.see(as, what);
    await this.move(as, el);
    const w = this.frames[as].contentWindow, dt = new w.DataTransfer();
    for (const f of list) dt.items.add(f);
    el.files = dt.files;
    el.dispatchEvent(new w.Event('change', { bubbles: true }));
    await this.pause(700);
  }
  cut(as, off) { this.frames[as].contentWindow.sim.cut(off); }
}

export async function sample(name, type, title) {
  const r = await fetch(`/sim/sample/${name}`);
  return new File([await r.blob()], title, { type });
}
/** A picture made on the spot, standing in for a photo from a teacher's phone. */
export async function photo(art, title) {
  const svg = artSvg(art).replace('<svg ', '<svg width="960" height="300" ');
  const img = new Image();
  img.src = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  await img.decode();
  const c = Object.assign(document.createElement('canvas'), { width: 1200, height: 800 }), g = c.getContext('2d');
  g.fillStyle = '#cfeafb'; g.fillRect(0, 0, 1200, 800);
  g.fillStyle = '#8fcf9a'; g.fillRect(0, 560, 1200, 240);
  g.drawImage(img, 120, 330);
  return new File([await new Promise((r) => c.toBlob(r, 'image/png'))], title, { type: 'image/png' });
}
