/**
 * The Kairos menu's plain parts: the word list webmail and React both draw from, and the stylesheet cut out for webmail.
 * How the menu behaves is in `stories/components/KairosMenu.stories.tsx`, and how it measures in `npm run look`.
 */
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { splitTop } from './helpers/css.mjs';
import { menuCss } from '../scripts/menu-css.mjs';

const ROOT = resolve(import.meta.dirname, '..');
const read = (...parts) => readFileSync(join(ROOT, ...parts), 'utf8');
const list = JSON.parse(read('dist', 'menu.json'));
const css = read('dist', 'menu.css');

/** Every string a person can read. */
const words = [];
(function walk(value, key) {
  if (key === 'icons' || key === 'key') return;
  if (typeof value === 'string') words.push(value);
  else if (value && typeof value === 'object') for (const [name, inner] of Object.entries(value)) walk(inner, name);
})(list);

test('the rows are the owner’s, in their order', () => {
  assert.deepEqual(list.groups.map((group) => group.map((row) => row.label)), [
    ['Switch app', 'Switch business', 'Theme'],
    ['Your Kairos account', 'Switch account', 'Sign out'],
  ]);
  assert.deepEqual(list.groups.flat().filter((row) => row.opens).map((row) => row.key), ['apps', 'businesses', 'theme']);
  assert.equal(list.businesses.one, 'Switch or add a business');
});

test('the words are plain: no old product names, no dashes, a real apostrophe', () => {
  assert.ok(words.length > 25);
  for (const text of words) assert.doesNotMatch(text, /paykit|kcommerce|mailkit|roundcube|tenant|session|—|'/i, text);
});

test('the component says nothing of its own', () => {
  const source = read('dist', 'react', 'KairosMenu.tsx').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  // Text between tags, or an aria-label written out.
  assert.deepEqual([...source.matchAll(/>\s*([A-Z][a-z]+[^<>{}=;()]*)</g)].map((m) => m[1].trim()), []);
  assert.doesNotMatch(source, /aria-label="/);
  for (const key of Object.keys(list.say)) assert.ok(source.includes(`say.${key}`), `say.${key} is used`);
});

test('menu.css is what kairos.css says', () => {
  assert.equal(css, menuCss(read('dist', 'kairos.css')), 'run node scripts/menu-css.mjs');
});

test('menu.css stands alone beside tokens.css', () => {
  const known = new Set([...`${read('dist', 'tokens.css')}${css}`.matchAll(/^\s*(--[\w-]+)\s*:/gm)].map((m) => m[1]));
  const missing = [...css.matchAll(/var\(\s*(--[\w-]+)\s*(,?)/g)].filter(([, name, fallback]) => !fallback && !known.has(name)).map((m) => m[1]);
  assert.deepEqual([...new Set(missing)], []);
  // A name the browser finds no keyframes for plays nothing.
  for (const [, name] of css.matchAll(/animation: ([\w-]+)/g)) assert.ok(css.includes(`@keyframes ${name}`), name);
  // It can't restyle the page it is added to.
  for (const [, selector] of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/(?:^|[{}])\s*([^{}@%]+?)\s*\{/g)) {
    if (/^(from|to)$/.test(selector.trim())) continue;
    for (const part of splitTop(selector, ',')) assert.match(part, /kairos-/, part);
  }
});
