/**
 * The memory of folded menu headings, 0.26.0 (`dist/react/navFolds.ts`).
 *
 * The script is plain text that runs before any bundle, so it repeats what the
 * module does and could drift from it. Here both run against one stand-in for
 * `<html>` and storage. That nothing moves on screen when React takes over is
 * measured in a browser by `stories/components/NavMenu.stories.tsx`.
 */
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';
import ts from 'typescript';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = readFileSync(join(ROOT, 'dist', 'react', 'navFolds.ts'), 'utf8');
const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } });
const folds = await import(`data:text/javascript,${encodeURIComponent(outputText)}`);

const KEY = 'shop.menu';

/** One page load: a fresh `<html>`, the storage that was left, and the script run or not. */
function page(storage, { script = true, refuse = false } = {}) {
  const attributes = new Map();
  const root = {
    getAttribute: (name) => attributes.get(name) ?? null,
    setAttribute: (name, value) => attributes.set(name, value),
  };
  const localStorage = {
    getItem(key) {
      if (refuse) throw new Error('blocked');
      return storage.get(key) ?? null;
    },
    setItem(key, value) {
      if (refuse) throw new Error('blocked');
      storage.set(key, value);
    },
    removeItem: (key) => storage.delete(key),
  };
  globalThis.document = { documentElement: root };
  globalThis.window = Object.assign(new EventTarget(), { localStorage });
  if (script) new Function('document', 'localStorage', folds.navFoldsScript(KEY))(globalThis.document, localStorage);
  return folds.foldedNow();
}

test('a fold is remembered, and opening it again forgets it', () => {
  const storage = new Map();
  assert.equal(page(storage), '');
  folds.toggleFold('people');
  folds.toggleFold('get-paid');
  assert.equal(folds.foldedNow(), 'people get-paid');
  assert.equal(storage.get(KEY), '["people","get-paid"]', "the list Books already stores");

  assert.equal(page(storage), 'people get-paid', 'the next load has them before anything is drawn');
  folds.toggleFold('people');
  assert.equal(page(storage), 'get-paid');
  folds.toggleFold('get-paid');
  assert.equal(storage.has(KEY), false, 'nothing folded, nothing kept');
});

test('every menu on the page hears of a fold', () => {
  page(new Map());
  let heard = 0;
  const stop = folds.subscribeToFolds(() => { heard += 1; });
  folds.toggleFold('people');
  stop();
  folds.toggleFold('people');
  assert.equal(heard, 1);
});

test('what is not a list of ids leaves every heading open', () => {
  for (const kept of ['', 'null', '{', '{"people":true}', '"people"', '7']) assert.equal(page(new Map([[KEY, kept]])), '', kept);
  assert.equal(page(new Map([[KEY, '["people",3,null,"No Spaces","a]{}","people","store2"]']])), 'people store2');
});

test('refused storage and a missing script still fold, for this page only', () => {
  page(new Map(), { refuse: true });
  folds.toggleFold('people');
  assert.equal(folds.foldedNow(), 'people');

  const storage = new Map();
  page(storage, { script: false });
  folds.toggleFold('people');
  assert.equal(folds.foldedNow(), 'people');
  assert.equal(storage.size, 0, 'no key was given, so nothing is written under a made-up one');
});

test('the script cannot end its own tag, and a server component can call it', () => {
  assert.doesNotMatch(folds.navFoldsScript('</script><b>'), /<\//);
  assert.doesNotMatch(source, /^['"]use client/m);
});
