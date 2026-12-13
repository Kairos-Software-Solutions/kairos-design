/**
 * 0.21.0: the pop-up that fits a phone, the side panel, the toast, their
 * motion, and the stamp inside the button's box (kairos-plans
 * account-setup-onboarding D7, D8, D12, audit C).
 *
 * `product-scale.test.mjs` steps around these parts' declarations because
 * they move on purpose; this file says what they are now. The geometry itself
 * (the box on screen, the close and Save in view before and after scrolling,
 * at 1440, 390, 360 and 320px and with the keyboard up) is measured in a
 * browser by `stories/components/DialogSheet.stories.tsx`.
 */
import { readFileSync } from 'node:fs';
import { dirname, join, resolve as resolvePath } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';
import { parse, resolve, tokenMaps } from './helpers/css.mjs';

const ROOT = resolvePath(dirname(fileURLToPath(import.meta.url)), '..');
const read = (...parts) => readFileSync(join(ROOT, ...parts), 'utf8');
const RULES = parse(read('dist', 'kairos.css'));
const MAPS = tokenMaps(read('dist', 'tokens.css'));

/** The values of `prop` on exactly `selector`, in `context` ('' for none). */
const value = (selector, prop, context = '') =>
  RULES.filter((d) => d.selector === selector && d.prop === prop && d.context.join(' | ') === context).map((d) => d.value);
const one = (selector, prop, context) => {
  const values = value(selector, prop, context);
  assert.equal(values.length, 1, `${context ?? ''} ${selector} sets ${prop} once (found ${values.length})`);
  return values[0];
};

test('the dialog is centred by inset and margin, with no transform', () => {
  assert.match(one('.kairos-dialog-content', 'inset'), /var\(--kairos-viewport-top, 0px\)/);
  assert.match(one('.kairos-dialog-content', 'inset'), /env\(safe-area-inset-top, 0px\)/);
  assert.match(one('.kairos-dialog-content', 'inset'), /var\(--kairos-viewport-bottom, 0px\)/);
  assert.equal(one('.kairos-dialog-content', 'margin'), 'auto');
  assert.equal(one('.kairos-dialog-content', 'height'), 'fit-content');
  assert.deepEqual(value('.kairos-dialog-content', 'transform'), [], 'the transform is free for the animation');
  assert.deepEqual(value('.kairos-dialog-content', 'top'), []);
});

test('its height is the visible height, less safe areas and margins', () => {
  const cap = one('.kairos-dialog-content', 'max-height');
  assert.match(cap, /var\(--kairos-viewport-h, 100dvh\)/, 'the keyboard-adjusted height, 100dvh without script');
  assert.match(cap, /env\(safe-area-inset-top, 0px\)/);
  assert.match(cap, /env\(safe-area-inset-bottom, 0px\)/);
  assert.doesNotMatch(cap, /100vh/, '100vh is the height with the address bar hidden');
  assert.equal(one('.kairos-dialog-content', 'overflow'), 'hidden', 'the box does not scroll; its body does');
});

test('the head stays put and only the body scrolls', () => {
  assert.equal(one('.kairos-dialog-head', 'flex'), 'none');
  assert.equal(one('.kairos-dialog-body', 'overflow-y'), 'auto');
  assert.equal(one('.kairos-dialog-body', 'min-height'), '0');
  assert.equal(one('.kairos-dialog-body', 'overscroll-behavior'), 'contain');

  const dialog = read('dist', 'react', 'Dialog.tsx');
  const head = dialog.indexOf('className="kairos-dialog-head"');
  const body = dialog.indexOf('className="kairos-dialog-body"');
  assert.ok(head > 0 && body > head, 'the head comes first, outside the body');
  assert.match(dialog, /<div className="kairos-dialog-body">\{children\}<\/div>/, 'the children are the body');
});

test("a form's actions stick to the bottom of the body", () => {
  assert.equal(one('.kairos-dialog-body .kairos-dialog-actions', 'position'), 'sticky');
  assert.equal(one('.kairos-dialog-body .kairos-dialog-actions', 'bottom'), '0');
  assert.equal(one('.kairos-dialog-body .kairos-dialog-actions', 'background'), 'var(--kairos-surface)');
});

test('at 640px and below the dialog is a bottom sheet with a strip above it', () => {
  const phone = '@media (max-width: 640px)';
  assert.equal(one('.kairos-dialog-content', 'inset', phone), 'auto 0 var(--kairos-viewport-bottom, 0px) 0');
  assert.equal(one('.kairos-dialog-content', 'width', phone), '100%');
  assert.match(one('.kairos-dialog-content', 'max-height', phone), /- var\(--kairos-overlay-strip\)/);
  assert.equal(resolve('var(--kairos-overlay-strip)', MAPS.light), '48px');
});

test('the sheet is a side panel from the right above 640px', () => {
  const desk = '@media (min-width: 641px)';
  assert.match(one('.kairos-sheet', 'inset', desk), /auto$/, 'anchored right, open on the left');
  assert.match(one('.kairos-sheet', 'width', desk), /var\(--kairos-sheet-w\)/);
  assert.equal(resolve('var(--kairos-sheet-w)', MAPS.light), '480px');
  const sheet = read('dist', 'react', 'Sheet.tsx');
  assert.match(sheet, /<DialogFrame \{\.\.\.props\} kind="sheet" \/>/, "the sheet is the dialog's frame");
});

test('pop-ups, sheets and toasts animate on data-state with the motion tokens', () => {
  const pairs = [
    ['.kairos-dialog-overlay[data-state=\'open\']', ''],
    ['.kairos-dialog-overlay[data-state=\'closed\']', ''],
    ['.kairos-dialog-content[data-state=\'open\']', ''],
    ['.kairos-dialog-content[data-state=\'closed\']', ''],
    ['.kairos-sheet[data-state=\'open\']', '@media (min-width: 641px)'],
    ['.kairos-sheet[data-state=\'closed\']', '@media (min-width: 641px)'],
    ['.kairos-dialog-content[data-state=\'open\']', '@media (max-width: 640px)'],
    ['.kairos-dialog-content[data-state=\'closed\']', '@media (max-width: 640px)'],
    ['.kairos-toast', ''],
    ['.kairos-toast[data-state=\'closed\']', ''],
  ];
  for (const [selector, context] of pairs) {
    const animation = one(selector, 'animation', context);
    assert.match(animation, /var\(--kairos-duration\) var\(--kairos-ease\)/, `${selector} uses the tokens`);
    if (/closed/.test(selector)) assert.match(animation, /forwards$/, `${selector} holds its last frame until Radix unmounts it`);
  }
  assert.equal(resolve('var(--kairos-motion-settle)', MAPS.light), '8px');
  assert.equal(resolve('var(--kairos-duration)', MAPS.light), '200ms');
});

test('reduced motion covers the page-change pseudo-elements', () => {
  const guard = RULES.filter((d) => d.context.join(' | ') === '@media (prefers-reduced-motion: reduce)' && d.prop === 'animation-duration');
  const selectors = guard.map((d) => d.selector).join(', ');
  for (const name of ['.kairos-vt-page', '.kairos-vt-forward', '.kairos-vt-back', 'kairos-main']) {
    assert.ok(selectors.includes(`::view-transition-old(${name})`), `the guard names ::view-transition-old(${name})`);
    assert.ok(selectors.includes(`::view-transition-new(${name})`), `the guard names ::view-transition-new(${name})`);
  }
  assert.ok(guard.every((d) => d.value === 'var(--kairos-duration-none)' && d.important));
});

test('the toast API keeps the old exports and adds the provider', () => {
  const index = read('dist', 'react', 'index.ts');
  for (const name of ['Toast', 'ToastRegion', 'TransientToast', 'ToastProvider', 'toast', 'useToast', 'Sheet', 'OrderSummary', 'PriceDisplay', 'SummaryFold']) {
    assert.match(index, new RegExp(`\\b${name}\\b`), `${name} is exported`);
  }
  const source = read('dist', 'react', 'Toast.tsx');
  assert.match(source, /Math\.min\(options\.duration \?\? DEFAULT_DURATION, MAX_DURATION\)/, 'a toast is capped');
  assert.match(source, /const MAX_DURATION = 8000;/);
});

test('rank 1 lifts by its band, not by moving its box', () => {
  const hover =
    ":root:not([data-scale='brand']) :is(.kairos-button--primary, .kairos-button--danger-solid, .kairos-page-header-primary):is(:hover, :active):not(:disabled):not([aria-busy='true'])";
  assert.equal(one(hover, 'transform'), 'none');
  const face = ":root:not([data-scale='brand']) :is(.kairos-button--primary, .kairos-button--danger-solid, .kairos-page-header-primary)";
  assert.equal(one(face, 'padding-inline-end'), 'calc(var(--kairos-button-pad-x) + var(--kairos-stamp-offset))');
  // 0.21.1: no bottom padding, so the label sits on an outline button's line.
  assert.doesNotMatch(read('dist', 'kairos.css'), /padding-block-end: var\(--kairos-stamp-offset\)/);
  assert.equal(resolve('var(--kairos-stamp-offset)', MAPS.light), '4px');
});
