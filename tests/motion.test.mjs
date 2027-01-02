/**
 * Motion is one rule, 0.23.0 (docs/kairos-ui.md, "Motion").
 *
 * Before it, a dialog settled in and a menu snapped open, a button eased its
 * fill and snapped its border, a filter chip eased nothing, and the manifest
 * said a section opens in place while the stylesheet animated it. Each was
 * right on its own line and wrong beside its neighbour, which is what a person
 * sees. So these read the stylesheet as a whole: every state rule against the
 * transition its own class declares, and every animation against the manifest.
 *
 * That the animations play, in and out, is measured in a browser by
 * `stories/components/Motion.stories.tsx`.
 */
import { readFileSync } from 'node:fs';
import { dirname, join, resolve as resolvePath } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';
import { classesIn, parse, resolve, splitTop, tokenMaps } from './helpers/css.mjs';

const ROOT = resolvePath(dirname(fileURLToPath(import.meta.url)), '..');
const read = (...parts) => readFileSync(join(ROOT, ...parts), 'utf8');
const LIGHT = tokenMaps(read('dist', 'tokens.css')).light;
const REDUCED = '@media (prefers-reduced-motion: reduce)';

/** One entry per single selector: comma lists split, `:is()` lists expanded. */
function expand(selector) {
  return splitTop(selector, ',').flatMap((part) => {
    const text = part.trim();
    const at = text.search(/:is\(/);
    if (at === -1) return [text];
    let depth = 0;
    let end = at + 3;
    do {
      if (text[end] === '(') depth += 1;
      if (text[end] === ')') depth -= 1;
      end += 1;
    } while (depth > 0);
    return splitTop(text.slice(at + 4, end - 1), ',').flatMap((option) => expand(text.slice(0, at) + option.trim() + text.slice(end)));
  });
}

const RULES = parse(read('dist', 'kairos.css')).flatMap((d) => expand(d.selector).map((selector) => ({ ...d, selector })));
const at = (d) => d.context.join(' | ');
const last = (selector, prop, context = '') => RULES.filter((d) => d.selector === selector && d.prop === prop && at(d) === context).at(-1)?.value;

/* --- What opens over the page ------------------------------------------- */

const MENUS = ['kairos-overflow-menu', 'kairos-combobox-menu', 'kairos-popover'];

test('a menu, a list and a popover open away from their trigger and fade out', () => {
  const away = { bottom: ['y', '-8px'], top: ['y', '8px'], right: ['x', '-8px'], left: ['x', '8px'] };
  for (const name of MENUS) {
    assert.equal(
      last(`.${name}[data-state='open']`, 'animation'),
      'kairos-open-from-trigger var(--kairos-duration) var(--kairos-ease)',
      `${name} arrives`,
    );
    for (const [side, [axis, offset]] of Object.entries(away)) {
      const value = last(`.${name}[data-side='${side}']`, `--open-from-${axis}`);
      assert.ok(value, `${name} placed on the ${side} starts from somewhere`);
      const start = resolve(value, LIGHT).replace(/^calc\((-?\d+)px \* -1\)$/, (_, n) => `${-n}px`);
      assert.equal(start, offset, `${name} on the ${side} settles away from its trigger`);
      const other = axis === 'x' ? 'y' : 'x';
      assert.equal(last(`.${name}[data-side='${side}']`, `--open-from-${other}`), undefined, `${name} on the ${side} moves on one axis`);
    }
  }
  const from = RULES.filter((d) => at(d) === '@keyframes kairos-open-from-trigger' && d.selector === 'from');
  assert.equal(from.find((d) => d.prop === 'opacity')?.value, '0');
  assert.match(from.find((d) => d.prop === 'transform')?.value ?? '', /--open-from-x.*--open-from-y/);
});

test('a tooltip only fades, on both of the ways Radix opens one', () => {
  for (const state of ['delayed-open', 'instant-open']) {
    assert.equal(last(`.kairos-tooltip[data-state='${state}']`, 'animation'), 'kairos-fade-in var(--kairos-duration-fast) var(--kairos-ease)');
  }
  assert.equal(RULES.some((d) => /\.kairos-tooltip\[data-side/.test(d.selector)), false, 'it does not travel');
});

test('closing holds its last frame until Radix unmounts it, and takes no second press', () => {
  for (const name of [...MENUS, 'kairos-tooltip']) {
    assert.equal(
      last(`.${name}[data-state='closed']`, 'animation'),
      'kairos-fade-out var(--kairos-duration-fast) var(--kairos-ease) forwards',
      `${name} leaves`,
    );
    assert.equal(last(`.${name}[data-state='closed']`, 'pointer-events'), 'none', `${name} ignores the pointer as it leaves`);
  }
  assert.equal(resolve('var(--kairos-duration-fast)', LIGHT), '120ms');
});

test("the animated element is Radix's content, and no class of ours positions one", () => {
  const components = {
    'OverflowMenu.tsx': 'kairos-overflow-menu',
    'AccountMenu.tsx': 'kairos-overflow-menu kairos-account-menu',
    'AppSwitcher.tsx': 'kairos-overflow-menu kairos-app-menu',
    'Popover.tsx': 'kairos-popover',
    'Select.tsx': 'kairos-combobox-menu',
    'Tooltip.tsx': 'kairos-tooltip',
  };
  for (const [file, className] of Object.entries(components)) {
    assert.match(read('dist', 'react', file), new RegExp(`<\\w+\\.Content\\s+className="${className}"`), `${file} puts the class on the content`);
  }
  for (const name of [...MENUS, 'kairos-tooltip']) assert.equal(last(`.${name}`, 'position'), undefined, `${name} leaves placing to Radix`);
  assert.equal(RULES.some((d) => /radix-popper/.test(d.selector)), false, "the wrapper's transform is Radix's");
});

/* --- State changes ------------------------------------------------------ */

const STATE =
  /:(hover|focus|focus-visible|focus-within|active|checked|disabled)(?![\w-])|\[(aria-(current|pressed|selected|expanded|sort)|data-(state|highlighted|done|disabled)|open)[^\]]*\]|\.(active|is-selected)(?![\w-])|--selected(?![\w-])/;
const STATES = new RegExp(STATE.source, 'g');
const withoutNot = (selector) => selector.replace(/:not\((?:[^()]|\([^()]*\))*\)/g, '');

/** Shorthands and the button's knobs, as the property that changes on screen. */
const PAINTS = {
  background: 'background-color',
  border: 'border-color',
  'text-decoration': 'text-decoration-color',
  '--button-bg': 'background-color',
  '--button-color': 'color',
  '--button-border': 'border-color',
};
/** What CSS can interpolate and a state rule here changes. Anything else has no in-between to show. */
const EASES = new Set(['background-color', 'border-color', 'color', 'box-shadow', 'text-decoration-color', 'transform', 'opacity', 'rotate']);

/** State rules that do not ease, and why. */
const STEPS = {
  ':focus-visible': 'the ring any element draws; the class it lands on says whether it eases',
  '::-webkit-scrollbar-thumb:hover': 'a browser runs no transition on a scrollbar part',
  ".kairos-bottom-nav-link[aria-current='page'] .kairos-bottom-nav-label": 'an underline that is not there at rest, kept out of forced-colours mode',
  ".kairos-menu-link[aria-current='page']": 'a Brand part: the current page is set by a page load',
  '.kairos-site-footer-link:hover': 'a Brand part, with the brief’s own underline',
};

/** `a.b::before` as its tag, classes and pseudo-element. A modifier also brings its block. */
function compound(text) {
  const classes = [...text.matchAll(/\.([\w-]+)/g)].map((m) => m[1]);
  return {
    tag: text.match(/^[a-z]+/)?.[0] ?? '',
    classes: new Set(classes.flatMap((name) => (name.includes('--') ? [name, name.slice(0, name.indexOf('--'))] : [name]))),
    pseudo: text.match(/::[\w-]+/)?.[0] ?? '',
  };
}
/** The element a selector paints, and the classes above it. */
function subject(selector) {
  const parts = splitTop(withoutNot(selector).replace(/\s*[>+~]\s*/g, ' '), ' ').filter(Boolean);
  return { ...compound(parts.at(-1)), above: new Set(parts.slice(0, -1).flatMap((part) => [...compound(part).classes])) };
}

const listed = (value) => splitTop(resolve(value, LIGHT), ',').map((item) => item.trim().split(/\s+/)[0]);
/** Every resting rule that says what an element eases, in source order. */
const TRANSITIONS = RULES.filter(
  (d) => (d.prop === 'transition' || d.prop === 'transition-property') && !d.context.length && !STATE.test(withoutNot(d.selector)),
).map((d) => ({ ...subject(d.selector), eases: new Set(listed(d.value).map((prop) => PAINTS[prop] ?? prop)) }));

/** What `selector` eases: the last resting rule that reaches the same element. */
function eased(selector) {
  const target = subject(selector.replace(STATES, ''));
  return TRANSITIONS.filter(
    (rule) =>
      rule.pseudo === target.pseudo &&
      (rule.tag === '' || rule.tag === target.tag) &&
      [...rule.classes].every((name) => target.classes.has(name)) &&
      [...rule.above].every((name) => target.above.has(name)),
  ).at(-1)?.eases;
}

test('the check sees a property a control changes and does not ease', () => {
  // The reader the next test is built on: it has to say no as well as yes.
  assert.equal(eased('.kairos-tab:hover').has('background-color'), true);
  assert.equal(eased('.kairos-tab:hover').has('transform'), false);
  assert.equal(eased('.kairos-table tbody tr:hover td').has('background-color'), true);
  assert.equal(eased('.kairos-panel:hover'), undefined);
});

test('every state rule changes only what its class eases', () => {
  const failures = [];
  const stepped = new Set();
  let checked = 0;
  for (const d of RULES) {
    if (/keyframes|print|starting-style|reduced-motion/.test(at(d)) || !STATE.test(withoutNot(d.selector))) continue;
    const prop = PAINTS[d.prop] ?? d.prop;
    if (!EASES.has(prop)) continue;
    // Cancels a move the class makes elsewhere, so the control stays where it is.
    if (prop === 'transform' && d.value === 'none') continue;
    if (d.selector in STEPS) {
      stepped.add(d.selector);
      continue;
    }
    checked += 1;
    if (!eased(d.selector)?.has(prop)) failures.push(`${d.selector} changes ${prop} and nothing eases it`);
  }
  assert.ok(checked > 60, `the stylesheet's state rules were read (${checked})`);
  assert.deepEqual(failures, [], failures.join('\n'));
  assert.deepEqual(Object.keys(STEPS).filter((selector) => !stepped.has(selector)), [], 'STEPS lists a rule that no longer exists');
});

/** The classes brief v3 times for itself, between the two banners that hold them. */
const BRAND_PART = /^\.kairos-(text-link|menu-link|tick-box|day-grid|time-switch|site-|accordion)/;

test('one property list and one duration, for every control', () => {
  assert.deepEqual(listed('var(--kairos-state-properties)'), ['background-color', 'border-color', 'color', 'box-shadow', 'text-decoration-color']);

  const eases = RULES.filter((d) => /^transition/.test(d.prop) && !d.context.length && !BRAND_PART.test(d.selector) && !STATE.test(d.selector));
  const families = new Map();
  for (const d of eases) families.set(d.selector, { ...families.get(d.selector), [d.prop]: d.value });
  // A caret turning and a swiped toast returning move one thing and are not state colours. Nor is a sheet carrying on from a finger.
  const sheet = ['', '[data-swiping]', '[data-starting-style]', '[data-ending-style]'].flatMap((state) => [`.kairos-bottom-sheet${state}`, `.kairos-bottom-sheet-scrim${state}`]);
  const moves = ['.kairos-disclosure-caret', ".kairos-toast[data-swipe='cancel']", ...sheet];
  for (const [selector, rule] of families) {
    if (moves.includes(selector)) continue;
    assert.equal(rule.transition, undefined, `${selector} writes a list of its own`);
    assert.match(rule['transition-property'], /^var\(--kairos-state-properties\)(, (transform|opacity))*$/, `${selector} starts from the shared list`);
    assert.match(rule['transition-duration'], /^var\(--kairos-(control-)?duration\)$/, `${selector} runs on the state duration`);
    assert.equal(rule['transition-timing-function'], 'var(--kairos-ease)', selector);
  }
  assert.ok(families.size > 35, `the families were found (${families.size})`);
  assert.equal(resolve('var(--kairos-control-duration)', LIGHT), resolve('var(--kairos-duration)', LIGHT), 'the two are one at the Product Scale');
});

test('reduced motion reaches every element that moves', () => {
  const guarded = RULES.filter((d) => at(d) === REDUCED && d.prop === 'transition-duration').map((d) => d.selector);
  assert.ok(guarded.includes("[class*='kairos-']"));
  const missed = RULES.filter((d) => /^(transition|animation)/.test(d.prop) && !/keyframes/.test(at(d)) && at(d) !== REDUCED)
    .filter((d) => !/view-transition/.test(d.selector))
    .filter((d) => ![...subject(d.selector).classes].some((name) => name.startsWith('kairos-')))
    .filter((d) => !guarded.includes(d.selector))
    .map((d) => d.selector);
  assert.deepEqual([...new Set(missed)], [], 'an element with no kairos- class has to be named in the guard');
});

test('an inert card does not tint', () => {
  const order = RULES.filter((d) => d.prop === 'background').map((d) => d.selector);
  const inert = order.indexOf('.kairos-record-card--inert:hover');
  assert.ok(inert > order.indexOf('.kairos-record-card:hover'), 'equal specificity, so the inert rule has to come second');
  assert.equal(last('.kairos-record-card--inert:hover', 'background'), last('.kairos-record-card', 'background'));
});

/* --- The manifest ------------------------------------------------------- */

const manifest = read('docs', 'kairos-ui.md');
const section = manifest.slice(manifest.indexOf('\n### Motion\n'), manifest.indexOf('\n## Shell\n'));
const rows = section.split('\n').filter((line) => line.startsWith('| ') && !/^\| (What|---)/.test(line));

test('the manifest names everything the stylesheet animates, and nothing it does not', () => {
  assert.ok(rows.length >= 8, 'the Motion section has its table');
  const animated = new Set();
  for (const d of RULES) {
    if (d.prop !== 'animation' || d.value === 'none' || /keyframes|print/.test(at(d))) continue;
    if (/view-transition|data-scale='brand'/.test(d.selector)) continue;
    animated.add(classesIn(d.selector).at(-1));
  }
  const elsewhere = [
    // Brand Scale: the brief's shake, and the entrances the section forbids by name.
    'kairos-error-line', 'kairos-motion-fade-up', 'kairos-motion-fade-in', 'kairos-motion-slide-in-right',
    // A hairline driven by scrolling, which has no duration and plays nothing.
    'kairos-dialog-actions',
  ];
  for (const name of elsewhere) assert.ok(animated.delete(name), `${name} still animates`);

  const named = new Set([...rows.join('\n').matchAll(/`(kairos-[a-z-]+)`/g)].map((m) => m[1]));
  const missing = [...animated].filter((name) => !named.has(name));
  assert.deepEqual(missing, [], 'animated in kairos.css and absent from "What moves"');

  const moves = (name) => animated.has(name) || RULES.some((d) => d.selector === `.${name}` && /^transition/.test(d.prop));
  const still = [...named].filter((name) => !/^kairos-(vt-|forward$|back$)/.test(name) && !moves(name));
  assert.deepEqual(still, [], 'named in "What moves" and still in kairos.css');
});

test('the manifest says what the stylesheet does with a section, a state and an entrance', () => {
  assert.doesNotMatch(section, /a section opening/, 'a section does not appear in place');
  const row = (needle) => rows.find((line) => line.includes(needle)) ?? '';
  assert.match(row('kairos-disclosure-body'), /caret turns/);
  assert.match(row('kairos-disclosure-body'), /[Cc]losing plays too/);
  assert.match(row('OpenCloseMotion'), /grows/);
  assert.match(row('kairos-overflow-menu'), /120ms/);
  assert.match(row('--kairos-state-properties'), /200ms/);
  for (const name of ['kairos-motion-fade-up', 'kairos-motion-fade-in', 'kairos-motion-slide-in-right']) {
    assert.ok(section.includes(`\`${name}\``), `the section names ${name}`);
    assert.ok(!rows.some((line) => line.includes(name)), `${name} is not in the Product Scale's table`);
  }
  assert.match(section, /Brand Scale\s+primitives/);
});
