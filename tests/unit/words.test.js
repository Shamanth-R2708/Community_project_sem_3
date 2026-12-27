import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { LANG_CODES } from '../../shared/languages.js';

const read = (p) => readFileSync(new URL(`../../web/src/${p}`, import.meta.url), 'utf8');
const flat = (o, at = '') => Object.entries(o).flatMap(([k, v]) => (typeof v === 'string' ? [[at + k, v]] : flat(v, `${at}${k}.`)));
const words = Object.fromEntries(LANG_CODES.map((l) => [l, new Map([...flat(JSON.parse(read(`locales/${l}.json`))), ...flat(JSON.parse(read(`staff/staff-${l}.json`)))])]));
const base = (k) => k.replace(/_(one|other)$/, '');

test('every language has every word, with the same blanks to fill', () => {
  const blanks = (s) => [...s.matchAll(/{{(\w+)}}/g)].map((m) => m[1]).sort().join();
  for (const l of LANG_CODES) {
    assert.deepEqual([...words[l].keys()].filter((k) => !words.en.has(k)), [], `${l} has words English lacks`);
    assert.deepEqual([...words.en.keys()].filter((k) => !words[l].has(k)), [], `${l} is missing words`);
    for (const [k, v] of words.en) assert.equal(blanks(words[l].get(k)), blanks(v), `${l} ${k}`);
  }
});

test('every word the screens ask for exists', () => {
  const files = ['app.jsx', 'main.jsx', ...['pages', 'ui', 'staff', 'lib'].flatMap((d) => readdirSync(new URL(`../../web/src/${d}/`, import.meta.url)).map((f) => `${d}/${f}`))].filter((f) => /\.jsx?$/.test(f));
  const known = new Set([...words.en.keys()].map(base));
  const missing = [];
  for (const f of files) {
    for (const m of read(f).matchAll(/\bt\(([^`()]*?)[,)]/g)) {
      const part = m[1].includes('?') ? m[1].slice(m[1].indexOf('?')) : m[1];
      for (const k of part.matchAll(/'([\w.-]+)'/g)) if (!known.has(k[1])) missing.push(`${f}: ${k[1]}`);
    }
    for (const m of read(f).matchAll(/\bt\(`([\w.]+)\$\{/g)) if (![...known].some((k) => k.startsWith(m[1]))) missing.push(`${f}: ${m[1]}…`);
  }
  assert.deepEqual(missing, []);
});

test('every error the server can send has words', () => {
  const sources = ['server/routes', 'server'].flatMap((d) => readdirSync(new URL(`../../${d}/`, import.meta.url)).filter((f) => f.endsWith('.js')).map((f) => readFileSync(new URL(`../../${d}/${f}`, import.meta.url), 'utf8'))).join('\n');
  const codes = new Set([...sources.matchAll(/fail\(\d+, '(\w+)'/g)].map((m) => m[1]));
  assert.ok(codes.size > 10);
  assert.deepEqual([...codes].filter((c) => !words.en.has(`error.${c}`)), []);
});
