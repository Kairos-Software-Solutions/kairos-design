/**
 * 0.19.0 at the Product Scale: body text and button labels on phones, and who
 * wears the hard ink offset (a hovered button and nothing else, since 0.23.0).
 *
 * Reads `dist/` as text with the small CSS reader in `helpers/css.mjs`; the
 * guard against the published 0.18.0 is in `product-scale.test.mjs`.
 */
import { readFileSync } from 'node:fs';
import { dirname, join, resolve as resolvePath } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';
import { parse, resolve, splitTop, tokenMaps } from './helpers/css.mjs';

const ROOT = resolvePath(dirname(fileURLToPath(import.meta.url)), '..');
const read = (...parts) => readFileSync(join(ROOT, ...parts), 'utf8');
const tokens = read('dist', 'tokens.css');
const brand = read('dist', 'brand.css');

const PHONE_QUERY = '@media screen and (max-width: 899px)';
const SIZE_TOKENS = ['--kairos-text-body', '--kairos-text-button', '--kairos-text-button-sm'];
const TOKEN_RULES = parse(tokens);
const MAPS = tokenMaps(tokens);

/** The phone rule's declarations, and the light map with them applied over `:root`. */
const phone = TOKEN_RULES.filter((d) => d.context.join(' | ') === PHONE_QUERY);
function phoneMap(theme) {
  const map = new Map(MAPS[theme]);
  for (const d of phone) if (d.selector === ':root') map.set(d.prop, d.value);
  return map;
}

test('below 900px body text is 16px and button labels 14px and 13px', () => {
  // The query names `screen`, so paper keeps 14px (a printed A4 page is
  // narrower than 900px).
  assert.deepEqual(
    phone.map((d) => [d.selector, d.prop, d.value]),
    [
      [':root', '--kairos-text-body', '1rem'],
      [':root', '--kairos-text-button', '0.875rem'],
      [':root', '--kairos-text-button-sm', 'var(--kairos-text-md)'],
    ],
  );
  const map = phoneMap('light');
  assert.deepEqual(
    SIZE_TOKENS.map((name) => resolve(`var(${name})`, map)),
    ['1rem', '0.875rem', '13px'],
  );
  // The roles built from them follow with no edit of their own.
  assert.equal(resolve('var(--kairos-type-body-size)', map), '1rem');
  assert.equal(resolve('var(--kairos-type-button-size)', map), '0.875rem');
  // No other width query sets any of the three.
  const others = TOKEN_RULES.filter((d) => SIZE_TOKENS.includes(d.prop) && d.context.length && d.context.join(' | ') !== PHONE_QUERY);
  assert.deepEqual(others, []);
});

test('from 900px body text and button labels keep their 0.18.0 sizes', () => {
  for (const theme of ['light', 'dark']) {
    assert.deepEqual(
      SIZE_TOKENS.map((name) => resolve(`var(${name})`, MAPS[theme])),
      ['0.875rem', '12px', '11px'],
      theme,
    );
  }
  const widened = TOKEN_RULES.filter((d) => SIZE_TOKENS.includes(d.prop) && d.context.some((c) => /\bmin-width\b/.test(c)));
  assert.deepEqual(widened, [], 'no min-width query sets a body or button size');
  assert.ok(!/@media[^{]*\bmin-width\b[^{]*\{[^}]*--kairos-text-(body|button)/.test(tokens), 'no min-width rule in the source text either');
});

test('the Brand Scale keeps its body and button sizes on phones', () => {
  // `:root[data-scale='brand']` is (0,2,0) and the phone rule's `:root` is
  // (0,1,0), so the brand rule wins at every width.
  const rules = parse(brand);
  assert.deepEqual([...new Set(rules.map((d) => d.selector))], [":root[data-scale='brand']"]);
  assert.ok(rules.every((d) => d.context.length === 0), 'the Brand rule sits outside every at-rule');
  const brandValue = (name) => rules.filter((d) => d.prop === name).map((d) => d.value);
  assert.deepEqual(brandValue('--kairos-text-body'), ['17px']);
  assert.deepEqual(brandValue('--kairos-text-button'), ['16px']);
  assert.deepEqual(brandValue('--kairos-text-button-sm'), ['16px']);
  assert.ok(phone.length > 0 && phone.every((d) => d.selector === ':root'), "the phone rule's selector is exactly :root");
});

const KAIROS_RULES = parse(read('dist', 'kairos.css'));
const RANK_1 = ['.kairos-button--primary', '.kairos-button--danger-solid', '.kairos-page-header-primary'];
const SURFACES = [
  '.kairos-skip-link', '.kairos-disclosure', '.kairos-disclosure-group', '.kairos-panel', '.kairos-card',
  '.kairos-dialog-content', '.kairos-overflow-menu', '.kairos-combobox-menu', '.kairos-popover', '.kairos-toast',
];
const SOFT = { light: '0 14px 30px -20px rgba(71, 55, 40, 0.32)', dark: '0 14px 30px -20px rgba(0, 0, 0, 0.5)' };
// A visible ink offset, outside the box (`4px 4px 0 0 ink`) or inside it, which
// is how a rank-1 button wore it from 0.21.0 to 0.22.1.
const INK_OFFSET = /(\b\d+px \d+px 0 (0 )?|inset calc\(\d+px \* -[\d.]+\) calc\(\d+px \* -[\d.]+\) 0 )#(16110b|f5f1e8)\b/;
const FLAT = '0 0 0 0 transparent';
const isShadowProp = (prop) => prop === 'box-shadow' || /^--button-shadow/.test(prop) || /^--kairos-[a-z-]*shadow/.test(prop);

test('only a hovered button wears the ink offset at the Product Scale', () => {
  for (const theme of ['light', 'dark']) {
    const offset = `4px 4px 0 0 ${theme === 'light' ? '#16110b' : '#f5f1e8'}`;
    const found = [];
    for (const d of KAIROS_RULES) {
      if (!isShadowProp(d.prop)) continue;
      if (INK_OFFSET.test(resolve(d.value, MAPS[theme]))) found.push(`${d.context.join(' | ')}${d.selector} ${d.prop}`);
    }
    // The three rank-1 classes and the outline button, on hover and nowhere else.
    assert.deepEqual(found.sort(), [...RANK_1, '.kairos-button--secondary'].map((s) => `${s} --button-shadow-hover`).sort(), theme);

    // Flat at rest, the offset under the pointer, flat again when pressed.
    const own = (selector, prop) => KAIROS_RULES.filter((d) => d.selector === selector && d.context.length === 0 && d.prop === prop).map((d) => resolve(d.value, MAPS[theme]));
    for (const selector of RANK_1) {
      assert.deepEqual(own(selector, '--button-shadow'), [FLAT], `${theme}: ${selector} at rest`);
      assert.deepEqual(own(selector, '--button-shadow-hover'), [offset], `${theme}: ${selector} on hover`);
      assert.deepEqual(own(selector, '--button-shadow-active'), [FLAT], `${theme}: ${selector} held`);
    }
    assert.deepEqual(own('.kairos-button--secondary', '--button-shadow-hover'), [offset], `${theme}: the outline button on hover`);
  }
});

test('the outline button takes its hover offset after the rule that keeps the other ranks flat', () => {
  // Same specificity, so the later one wins.
  const flat = KAIROS_RULES.findIndex((d) => d.selector === '.kairos-button--secondary, .kairos-button--tertiary, .kairos-button--ghost, .kairos-button--danger' && d.prop === '--button-shadow-hover');
  const lifted = KAIROS_RULES.findIndex((d) => d.selector === '.kairos-button--secondary' && d.prop === '--button-shadow-hover');
  assert.ok(flat > -1 && lifted > flat, 'the shared rule first, then the outline button');
  assert.equal(KAIROS_RULES[flat].value, 'none', 'tertiary, ghost and outline danger wear no shadow');

  // ActionSet puts a primary and outline buttons in the page header's group. A
  // rule on the group outranks a rank's class, so it must not set a shadow.
  const group = KAIROS_RULES.filter((d) => d.selector.startsWith('.kairos-page-header-actions') && /^--button-shadow/.test(d.prop));
  assert.deepEqual(group, []);
});

test('surfaces wear the soft card shadow at the Product Scale', () => {
  for (const theme of ['light', 'dark']) {
    for (const selector of SURFACES) {
      const own = KAIROS_RULES.filter((d) => d.selector === selector && d.context.length === 0 && d.prop === 'box-shadow');
      assert.ok(own.length > 0, `${selector} sets a box-shadow`);
      for (const d of own) assert.equal(resolve(d.value, MAPS[theme]), SOFT[theme], `${theme}: ${selector}`);
    }
  }
  // A panel or card nested in a panel stays flat: one rule, nine selectors.
  const nested = KAIROS_RULES.filter((d) => d.prop === 'box-shadow' && d.value === 'none' && d.context.length === 0 && d.selector.includes('.kairos-panel--flat'));
  assert.equal(nested.length, 1);
  assert.deepEqual(splitTop(nested[0].selector, ',').map((part) => part.trim()).sort(), [
    '.kairos-disclosure .kairos-disclosure',
    '.kairos-disclosure .kairos-panel',
    '.kairos-dialog-content .kairos-panel',
    '.kairos-panel .kairos-card',
    '.kairos-panel .kairos-disclosure',
    '.kairos-panel .kairos-panel',
    '.kairos-panel .kairos-subpanel',
    '.kairos-panel--flat',
    '.kairos-subpanel',
  ].sort());
});

test("the page header's primary reads the button shadow knobs", () => {
  const own = (prop) => KAIROS_RULES.filter((d) => d.selector === '.kairos-page-header-primary' && d.context.length === 0 && d.prop === prop).map((d) => d.value);
  assert.deepEqual(own('--button-shadow'), ['var(--kairos-button-shadow-rest)']);
  assert.deepEqual(own('--button-shadow-hover'), ['var(--kairos-button-shadow-hover)']);
  assert.deepEqual(own('--button-shadow-active'), ['var(--kairos-button-shadow-active)']);
});
