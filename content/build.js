// Small helpers so that lesson files read like lessons.
export const t = (en, kn) => ({ en, kn });
export const p = (en, kn) => ({ type: 'p', text: t(en, kn) });
export const h = (en, kn) => ({ type: 'h', text: t(en, kn) });
export const tip = (en, kn) => ({ type: 'tip', text: t(en, kn) });
export const activity = (widget, props = {}) => ({ type: 'try', widget, props });
export const figure = (viewBox, inner, en, kn) => ({ type: 'figure', svg: svg(viewBox, inner), caption: t(en, kn) });
export const svg = (viewBox, inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${inner}</svg>`;
export const page = (en, kn, ...blocks) => ({ title: t(en, kn), blocks });
export const word = (en, kn, meanEn, meanKn) => ({ word: t(en, kn), meaning: t(meanEn, meanKn) });
export const ask = (id, text, options, answer, why) => ({ id, text, options, answer, why });
/** The same option in both languages (numbers, symbols). */
export const same = (...xs) => xs.map((x) => t(x, x));

export const INK = '#1b2a5b', SUN = '#f2b41b', RED = '#c2253b', LEAF = '#2e7d4f', SKY = '#8ec5e8', MUD = '#a9713f', PALE = '#e4ebf7';
