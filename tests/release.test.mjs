/**
 * What 0.16.0 publishes, and how the release workflow publishes it.
 *
 * The package is the export map and the tarball, so both are pinned against
 * the 0.14.0 release: the same exports plus `./brand.css`, the same packed
 * files plus `dist/brand.css`, and no font in either. The version literal is
 * deliberately not pinned here, so a 0.16.1 fix passes the release
 * workflow's `npm test` unchanged.
 *
 * The workflow used to push the version tag before `npm publish`. A publish
 * that failed then left the tag behind, the rerun found it and said "Nothing
 * to release", and the version never shipped without a hand-deleted tag. The
 * tag now follows the publish; nothing else in the workflow moved.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';
import { parse, stripComments } from './helpers/css.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (...parts) => readFileSync(join(ROOT, ...parts), 'utf8');
const FIXTURE = join('tests', 'fixtures', 'kairos-design-0.14.0');

/** The export map of 0.14.0, as published. */
const EXPORTS_0_14 = {
  './tokens.css': './dist/tokens.css',
  './base.css': './dist/base.css',
  './kairos.css': './dist/kairos.css',
  './format/money': './dist/format/money.ts',
  './format/dates': './dist/format/dates.ts',
  './react': './dist/react/index.ts',
  './package.json': './package.json',
};

let packed;
/** The files `npm pack` would publish, sorted. Run once. */
function packedFiles() {
  if (!packed) {
    const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
    const out = execFileSync(npm, ['pack', '--dry-run', '--json', '--ignore-scripts'], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      shell: process.platform === 'win32',
    });
    const [result] = JSON.parse(out);
    packed = result.files.map((f) => f.path).sort();
  }
  return packed;
}

/** A workflow's steps as text blocks, each with the comment lines above it. */
function steps(workflow) {
  const body = workflow.slice(workflow.indexOf('    steps:\n') + '    steps:\n'.length);
  return body
    .split(/\n(?=(?: {6}#[^\n]*\n)* {6}- )/)
    .map((block) => block.replace(/\s+$/, ''))
    .filter(Boolean);
}

const header = (workflow) => workflow.slice(0, workflow.indexOf('    steps:\n'));
const stepName = (block) => block.match(/^ {6}- name: (.+)$/m)?.[1];
const TAG_STEP = 'Create and push the version tag';

test('brand.css is exported and every 0.14 export is unchanged', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.exports['./brand.css'], './dist/brand.css');
  for (const [key, target] of Object.entries(EXPORTS_0_14)) {
    assert.equal(pkg.exports[key], target, `export ${key} is unchanged`);
  }
  assert.deepEqual(
    Object.keys(pkg.exports).sort(),
    [...Object.keys(EXPORTS_0_14), './brand.css', './format/places', './menu.css', './menu.json'].sort(),
    'the exports are 0.14\'s plus ./brand.css, the menu for an app without React and the places an address can be in'
  );
});

test("the packed files include only the approved components, styles and tools through 0.32", () => {
  const before = read(FIXTURE, 'files.txt').split('\n').map((l) => l.trim()).filter(Boolean);
  assert.equal(before.length, 42, 'the 0.14.0 fixture lists its 42 packed files');
  // 0.31.0 adds the phone's sheet that follows the finger.
  // 0.30.0 adds what eases a part that opens, appears or closes.
  // 0.29.0 adds the address block and its towns.
  // 0.28.0 adds the one menu, and its words and styles for webmail.
  // 0.27.0 adds the picture test, the address and the tabs' widths.
  // 0.26.0 adds the menu's folding headings and the phone's Menu button.
  // 0.25.0 adds the upgrade notes, so an app can read them from node_modules.
  // 0.24.0 adds the app switcher.
  // 0.21.0 adds the side panel, the checkout parts and the visible-viewport hook.
  const expected = [
    ...before,
    'bin/look/chrome.mjs',
    'bin/look/look.mjs',
    'bin/look/png.mjs',
    'bin/look/specimen.mjs',
    'dist/brand.css',
    'dist/format/places.ts',
    'dist/menu.css',
    'dist/menu.json',
    'dist/react/Accordion.tsx',
    'dist/react/AccountMenu.tsx',
    'dist/react/Address.tsx',
    'dist/react/AddressFields.tsx',
    'dist/react/AppSwitcher.tsx',
    'dist/react/BottomSheet.tsx',
    'dist/react/KairosMenu.tsx',
    'dist/react/NavMenu.tsx',
    'dist/react/NavSection.tsx',
    'dist/react/OpenCloseMotion.tsx',
    'dist/react/OrderSummary.tsx',
    'dist/react/Sheet.tsx',
    'dist/react/navFolds.ts',
    'dist/react/openClose.ts',
    'dist/react/segments.ts',
    'dist/react/viewport.ts',
    'docs/adoption.md',
  ].sort();
  const actual = packedFiles();
  assert.deepEqual(actual, expected);
  assert.equal(actual.length, 67);
  const strays = actual.filter((path) => /^(tests|stories|\.storybook|openspec|docs\/adr)\//.test(path));
  assert.deepEqual(strays, [], 'no test, story, workshop, plan or ADR file ships');
});

test('no font file, @font-face or font URL ships', () => {
  const fonts = packedFiles().filter((path) => /\.(woff2?|ttf|otf|eot)$/i.test(path));
  assert.deepEqual(fonts, [], 'no font file in the tarball');

  const stylesheets = [];
  const walk = (dir) => {
    for (const entry of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (entry.name.endsWith('.css')) stylesheets.push(path);
    }
  };
  walk('dist');
  assert.ok(stylesheets.includes(join('dist', 'brand.css')), 'brand.css is among the stylesheets read');
  for (const path of stylesheets) {
    const source = read(path);
    assert.doesNotMatch(source, /@font-face/i, `${path} holds no @font-face`);
    assert.doesNotMatch(source, /url\(/i, `${path} holds no url(`);
  }
});

test('the tag is pushed only after the publish step', () => {
  const blocks = steps(read('.github', 'workflows', 'publish.yml'));
  const names = blocks.map(stepName);
  const publish = names.indexOf('Publish');
  const tag = names.indexOf(TAG_STEP);
  assert.ok(publish !== -1 && tag !== -1, 'both steps exist');
  assert.ok(publish < tag, 'Publish runs before the tag is pushed');
  assert.match(blocks[tag], /^ {8}if: steps\.release\.outputs\.create_tag == 'true'$/m, 'the tag step still runs only when create_tag is true');
  assert.match(blocks[publish], /^ {8}run: npm publish --access public$/m);
});

test("the release workflow differs from 0.14's only in step order", () => {
  const now = read('.github', 'workflows', 'publish.yml');
  const then = read(FIXTURE, 'publish.yml');
  assert.equal(header(now), header(then), 'everything above the steps is unchanged');

  const a = steps(now);
  const b = steps(then);
  assert.deepEqual([...a].sort(), [...b].sort(), 'the same steps with the same content');

  // Take the tag step out of both and the order is identical: it is the only
  // step that moved.
  const without = (list) => list.filter((block) => stepName(block) !== TAG_STEP);
  assert.deepEqual(without(a), without(b));
  assert.notDeepEqual(a.map(stepName), b.map(stepName), 'the tag step did move');
});

test('the docs describe 0.16.0', () => {
  const adoption = read('docs', 'adoption.md');
  const start = adoption.search(/^#+ .*Upgrading to 0\.16\.0.*$/m);
  assert.notEqual(start, -1, 'docs/adoption.md has an "Upgrading to 0.16.0" heading');
  const level = adoption.slice(start).match(/^#+/)[0].length;
  const rest = adoption.slice(start).split('\n').slice(1).join('\n');
  const end = rest.search(new RegExp(`^#{1,${level}} `, 'm'));
  const section = end === -1 ? rest : rest.slice(0, end);
  for (const needle of ['Archivo', 'Courier Prime', 'brand.css', 'data-scale="brand"', '--kairos-display', '--kairos-body', '--kairos-mono']) {
    assert.ok(section.includes(needle), `the upgrade section names ${needle}`);
  }

  assert.match(read('docs', 'decisions.md'), /^#+ .*0\.16\.0.*$/m, 'docs/decisions.md has a 0.16.0 heading');

});

test('every name the website reads is still declared', () => {
  const names = read('tests', 'fixtures', 'website-reads.txt')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'));
  assert.ok(names.length > 100, 'the fixture lists the names the website reads');

  const classes = new Set([...stripComments(read('dist', 'kairos.css')).matchAll(/\.(kairos-[a-z0-9_-]+)/g)].map((m) => m[1]));
  const tokens = new Set(
    [...parse(read('dist', 'tokens.css')), ...parse(read('dist', 'brand.css'))].filter((d) => d.prop.startsWith('--')).map((d) => d.prop),
  );
  const missing = names.filter((name) => (name.startsWith('--') ? !tokens.has(name) : !classes.has(name)));
  assert.deepEqual(missing, [], `the website reads names the package no longer declares: ${missing.join(', ')}`);
});

test('the docs describe 0.18.0', () => {
  const adoption = read('docs', 'adoption.md');
  const start = adoption.search(/^#+ .*Upgrading to 0\.18\.0.*$/m);
  assert.notEqual(start, -1, 'docs/adoption.md has an "Upgrading to 0.18.0" heading');
  const level = adoption.slice(start).match(/^#+/)[0].length;
  const rest = adoption.slice(start).split('\n').slice(1).join('\n');
  const end = rest.search(new RegExp(`^#{1,${level}} `, 'm'));
  const section = end === -1 ? rest : rest.slice(0, end);
  for (const needle of [
    'Epilogue',
    'Courier Prime',
    'next/font',
    '--kairos-display',
    '--kairos-body',
    '--kairos-mono',
    '-stretch',
    'kairos-type-title--compact',
    'kairos-type-card',
    'kairos-type-time',
    'kairos-text-link-text',
  ]) {
    assert.ok(section.includes(needle), `the upgrade section names ${needle}`);
  }

  assert.match(read('docs', 'decisions.md'), /^#+ .*0\.18\.0.*$/m, 'docs/decisions.md has a 0.18.0 heading');

  const readme = read('README.md');
  const fonts = readme.slice(readme.search(/^#+ Fonts$/m));
  assert.match(fonts.slice(0, fonts.search(/\n#+ (?!Fonts)/)), /Epilogue/, "README's Fonts section names Epilogue");

  // Both stylesheet headers name the brief's version, and not the first one.
  for (const file of ['tokens.css', 'brand.css']) {
    const source = read('dist', file);
    const header = source.slice(0, source.indexOf('*/') + 2).replace(/\s+/g, ' ');
    assert.match(header, /Kairos design brief v3/, `${file} header names brief v3`);
    assert.doesNotMatch(header, /brief v1/, `${file} header does not name brief v1`);
    assert.doesNotMatch(header, /visual-spec\.md/, `${file} header does not name the old visual spec`);
  }
});

test('the docs tell apps to load Epilogue', () => {
  const adoption = read('docs', 'adoption.md');
  const start = adoption.search(/^#+ .*Upgrading to 0\.18\.0.*$/m);
  assert.notEqual(start, -1, 'docs/adoption.md has an "Upgrading to 0.18.0" heading');
  const level = adoption.slice(start).match(/^#+/)[0].length;
  const rest = adoption.slice(start).split('\n').slice(1).join('\n');
  const end = rest.search(new RegExp(`^#{1,${level}} `, 'm'));
  const section = end === -1 ? rest : rest.slice(0, end);
  for (const needle of ['Epilogue', '100 900', 'Courier Prime', ':root', 'Archivo']) {
    assert.ok(section.includes(needle), `the upgrade section names ${needle}`);
  }

  const decisions = read('docs', 'decisions.md');
  const heading = decisions.search(/^#+ .*0\.18\.0.*$/m);
  assert.notEqual(heading, -1, 'docs/decisions.md has a 0.18.0 heading');
  const entry = decisions.slice(heading).split('\n').slice(1).join('\n');
  const next = entry.search(/^## /m);
  const text = next === -1 ? entry : entry.slice(0, next);
  assert.ok(text.includes('font-stretch'), 'the entry names font-stretch');
  assert.ok(text.includes('Epilogue'), 'the entry names Epilogue');
});

test('the docs describe 0.19.0', () => {
  const adoption = read('docs', 'adoption.md');
  const start = adoption.search(/^#+ .*Upgrading to 0\.19\.0.*$/m);
  assert.notEqual(start, -1, 'docs/adoption.md has an "Upgrading to 0.19.0" heading');
  const level = adoption.slice(start).match(/^#+/)[0].length;
  const rest = adoption.slice(start).split('\n').slice(1).join('\n');
  const end = rest.search(new RegExp(`^#{1,${level}} `, 'm'));
  const section = end === -1 ? rest : rest.slice(0, end);
  for (const needle of [
    '--kairos-text-body',
    '1rem',
    '899px',
    '--kairos-text-button',
    '--kairos-text-button-sm',
    '--kairos-shadow-stamp',
    '--kairos-shadow-stamp-hover',
    '--kairos-shadow-pressed',
    '--kairos-shadow-card',
    '--kairos-shadow-soft-card',
  ]) {
    assert.ok(section.includes(needle), `the upgrade section names ${needle}`);
  }
  assert.ok(adoption.indexOf('Upgrading to 0.19.0') < adoption.indexOf('Upgrading to 0.18.0'), '0.19.0 sits above 0.18.0');

  assert.match(read('docs', 'decisions.md'), /^#+ .*0\.19\.0.*$/m, 'docs/decisions.md has a 0.19.0 heading');

  const manifest = read('docs', 'kairos-ui.md');
  assert.ok(manifest.includes('--kairos-shadow-stamp'), 'the manifest names --kairos-shadow-stamp');
  assert.ok(manifest.includes('--kairos-shadow-stamp-hover'), 'the manifest names --kairos-shadow-stamp-hover');
  assert.ok(manifest.includes('below 900px'), 'the manifest says "below 900px"');
  const panelRow = manifest.split('\n').find((line) => line.startsWith('| `kairos-panel` |'));
  assert.ok(panelRow, 'the manifest has a kairos-panel row');
  assert.ok(!panelRow.includes('6px'), 'the kairos-panel row no longer promises a 6px stamp');
});

test('the docs describe 0.20.0', () => {
  const adoption = read('docs', 'adoption.md');
  const start = adoption.search(/^#+ .*Upgrading to 0\.20\.0.*$/m);
  assert.notEqual(start, -1, 'docs/adoption.md has an "Upgrading to 0.20.0" heading');
  const level = adoption.slice(start).match(/^#+/)[0].length;
  const rest = adoption.slice(start).split('\n').slice(1).join('\n');
  const end = rest.search(new RegExp(`^#{1,${level}} `, 'm'));
  const section = end === -1 ? rest : rest.slice(0, end);
  for (const needle of ['help: true', 'kairos-overflow-item--help', 'kairos-overflow-item--divided', 'kairos-overflow-item-glyph', 'folded']) {
    assert.ok(section.includes(needle), `the upgrade section names ${needle}`);
  }
  assert.ok(adoption.indexOf('Upgrading to 0.20.0') < adoption.indexOf('Upgrading to 0.19.0'), '0.20.0 sits above 0.19.0');

  assert.match(read('docs', 'decisions.md'), /^#+ .*0\.20\.0.*$/m, 'docs/decisions.md has a 0.20.0 heading');

  const manifest = read('docs', 'kairos-ui.md');
  const itemRow = manifest.split('\n').find((line) => line.startsWith('| `kairos-overflow-item` |'));
  assert.ok(itemRow?.includes('--help'), 'the manifest\'s kairos-overflow-item row names --help');
  assert.ok(manifest.includes('`kairos-overflow-item-glyph`'), 'the manifest names kairos-overflow-item-glyph');
});


test('the docs describe 0.21.0', () => {
  const adoption = read('docs', 'adoption.md');
  const start = adoption.search(/^#+ .*Upgrading to 0\.21\.0.*$/m);
  assert.notEqual(start, -1, 'docs/adoption.md has an "Upgrading to 0.21.0" heading');
  const level = adoption.slice(start).match(/^#+/)[0].length;
  const rest = adoption.slice(start).split('\n').slice(1).join('\n');
  const end = rest.search(new RegExp(`^#{1,${level}} `, 'm'));
  const section = end === -1 ? rest : rest.slice(0, end);
  for (const needle of [
    'description',
    'kairos-dialog-body',
    'kairos-dialog-actions',
    'interactiveWidget',
    'Sheet',
    'ToastProvider',
    'toast(',
    'kairos-vt-main',
    '--kairos-shadow-stamp-inset',
    '--kairos-stamp-offset',
    'OrderSummary',
  ]) {
    assert.ok(section.includes(needle), `the upgrade section names ${needle}`);
  }
  assert.ok(adoption.indexOf('Upgrading to 0.21.0') < adoption.indexOf('Upgrading to 0.20.0'), '0.21.0 sits above 0.20.0');

  assert.match(read('docs', 'decisions.md'), /^#+ .*0\.21\.0.*$/m, 'docs/decisions.md has a 0.21.0 heading');

  const manifest = read('docs', 'kairos-ui.md');
  for (const row of ['`kairos-sheet`', '`kairos-dialog-body`', '`kairos-order-summary`', '`kairos-summary-fold`', '`Sheet`', '`ToastProvider`']) {
    assert.ok(manifest.includes(`| ${row}`), `the manifest has a ${row} row`);
  }
  assert.match(manifest, /nothing\s+moves that the person did not cause/, 'the Motion section states the rule');
});

test('the docs describe 0.21.1', () => {
  const adoption = read('docs', 'adoption.md');
  assert.ok(adoption.includes('Upgrading to 0.21.1'), 'docs/adoption.md has an "Upgrading to 0.21.1" heading');
  assert.ok(adoption.indexOf('Upgrading to 0.21.1') < adoption.indexOf('Upgrading to 0.21.0'), '0.21.1 sits above 0.21.0');
  for (const needle of ['--kairos-dialog-actions-h', 'scroll-padding', 'type="background"']) assert.ok(adoption.includes(needle), `the upgrade section names ${needle}`);
  assert.match(read('docs', 'decisions.md'), /^#+ .*0\.21\.1.*$/m, 'docs/decisions.md has a 0.21.1 heading');
});

test('the docs describe 0.23.0', () => {
  const adoption = read('docs', 'adoption.md');
  assert.ok(adoption.includes('Upgrading to 0.23.0'), 'docs/adoption.md has an "Upgrading to 0.23.0" heading');
  assert.ok(adoption.indexOf('Upgrading to 0.23.0') < adoption.indexOf('Upgrading to 0.21.1'), '0.23.0 sits above 0.21.1');
  for (const needle of ['--kairos-state-properties', 'kairos-motion-*', 'kairos-record-card--inert', 'data-state="closed"', '--kairos-shadow-press', '--kairos-shadow-stamp-inset', '--kairos-stamp-offset', 'overflow']) assert.ok(adoption.includes(needle), `the upgrade section names ${needle}`);
  assert.match(read('docs', 'decisions.md'), /^#+ .*0\.23\.0.*$/m, 'docs/decisions.md has a 0.23.0 heading');
  assert.match(read('docs', 'decisions.md'), /^## One button at both scales, 0\.23\.0$/m, 'docs/decisions.md records the button');
  const manifest = read('docs', 'kairos-ui.md');
  assert.ok(manifest.includes('`--kairos-shadow-press`'), 'the manifest names --kairos-shadow-press');
  assert.ok(!manifest.includes('The stamp is inside the box'), 'the manifest no longer describes the inside band');
});

test('the docs describe 0.24.0', () => {
  const adoption = read('docs', 'adoption.md');
  assert.ok(adoption.includes('Upgrading to 0.24.0'), 'docs/adoption.md has an "Upgrading to 0.24.0" heading');
  assert.ok(adoption.indexOf('Upgrading to 0.24.0') < adoption.indexOf('Upgrading to 0.23.0'), '0.24.0 sits above 0.23.0');
  assert.match(read('docs', 'decisions.md'), /^#+ .*0\.24\.0.*$/m, 'docs/decisions.md has a 0.24.0 heading');
  const row = read('docs', 'kairos-ui.md').split('\n').find((line) => line.startsWith('| `AppSwitcher` |'));
  for (const needle of ['appSwitcher', 'apps', 'home', 'currentKey', '`app`']) assert.ok(row?.includes(needle), `the AppSwitcher row names ${needle}`);
  // The icon names are the contract with Account, which sends them.
  const icons = Object.keys(JSON.parse(read('dist', 'menu.json')).icons);
  for (const name of ['mail', 'books', 'store', 'calendar', 'meetings', 'home', 'app']) assert.ok(icons.includes(name), `${name} has a drawing`);
});

test('the docs describe 0.25.0', () => {
  const adoption = read('docs', 'adoption.md');
  assert.ok(adoption.includes('Upgrading to 0.25.0'), 'docs/adoption.md has an "Upgrading to 0.25.0" heading');
  assert.ok(adoption.indexOf('Upgrading to 0.25.0') < adoption.indexOf('Upgrading to 0.24.0'), '0.25.0 sits above 0.24.0');
  for (const needle of ["{ style: 'code' }", '{ unitPrice: true }', 'formatDateAtTime', '--kairos-product-name-nudge', '−TT$1,234.50', 'TTD 1,234.50']) assert.ok(adoption.includes(needle), `the upgrade section names ${needle}`);
  assert.match(read('docs', 'decisions.md'), /^#+ .*0\.25\.0.*$/m, 'docs/decisions.md has a 0.25.0 heading');
  const manifest = read('docs', 'kairos-ui.md');
  for (const needle of ['`formatDateAtTime`', '`TT$1,234.50`', '`3 Dec 2026, 2:58 pm`']) assert.ok(manifest.includes(needle), `the manifest names ${needle}`);
});

test('the docs describe 0.26.0', () => {
  const adoption = read('docs', 'adoption.md');
  assert.ok(adoption.includes('Upgrading to 0.26.0'), 'docs/adoption.md has an "Upgrading to 0.26.0" heading');
  assert.ok(adoption.indexOf('Upgrading to 0.26.0') < adoption.indexOf('Upgrading to 0.25.0'), '0.26.0 sits above 0.25.0');
  for (const needle of ['navFoldsScript(', '<NavSection id=', '<NavMenu pathname=', 'closeFrom', 'foot={(close)', 'suppressHydrationWarning']) assert.ok(adoption.includes(needle), `the upgrade section names ${needle}`);
  assert.match(read('docs', 'decisions.md'), /^#+ .*0\.26\.0.*$/m, 'docs/decisions.md has a 0.26.0 heading');
  const manifest = read('docs', 'kairos-ui.md');
  for (const row of ['`kairos-nav-section`', '`kairos-nav-menu`', '`NavSection`', '`NavMenu`', '`navFoldsScript`']) assert.ok(manifest.includes(`| ${row}`), `the manifest has a ${row} row`);
});

test('the docs describe 0.28.0', () => {
  const adoption = read('docs', 'adoption.md');
  assert.ok(adoption.indexOf('Upgrading to 0.28.0') > 0 && adoption.indexOf('Upgrading to 0.28.0') < adoption.indexOf('Upgrading to 0.27.0'), '0.28.0 sits above 0.27.0');
  for (const needle of ['<KairosMenu', 'menu=1', 'unsaved', 'switchAccountHref', 'dist/menu.css', 'dist/menu.json']) assert.ok(adoption.includes(needle), `the upgrade section names ${needle}`);
  assert.match(read('docs', 'decisions.md'), /^#+ .*0\.28\.0.*$/m, 'docs/decisions.md has a 0.28.0 heading');
  assert.ok(read('docs', 'kairos-ui.md').includes('| `KairosMenu` |'), 'the manifest has a KairosMenu row');
});
