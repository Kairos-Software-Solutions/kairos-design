/**
 * The contract between the layers.
 *
 * A design system's characteristic failure is not a component that looks
 * wrong, it is a component that emits a class the stylesheet no longer has —
 * silently, because an unmatched class renders as unstyled rather than as an
 * error. These tests are cheap and catch exactly that.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const css = readFileSync(join(ROOT, 'dist', 'kairos.css'), 'utf8');
const tokens = readFileSync(join(ROOT, 'dist', 'tokens.css'), 'utf8');

/** Every class the stylesheet defines a rule for. */
const defined = new Set([...css.matchAll(/\.(kairos-[a-z0-9-]+)/g)].map((m) => m[1]));

const reactFiles = readdirSync(join(ROOT, 'dist', 'react'))
  .filter((f) => f.endsWith('.tsx'))
  .map((f) => ({ name: f, source: readFileSync(join(ROOT, 'dist', 'react', f), 'utf8') }));

test('every class a component emits exists in kairos.css', () => {
  const missing = [];

  for (const { name, source } of reactFiles) {
    // Only look inside className values, so a class named in a doc comment is
    // not mistaken for one the component actually renders.
    const values = [
      ...source.matchAll(/className=(?:"([^"]*)"|\{`([^`]*)`\}|\{'([^']*)'\}|\{\[([\s\S]*?)\])/g),
    ].map((m) => m[1] ?? m[2] ?? m[3] ?? m[4] ?? '');

    for (const value of values) {
      for (const match of value.matchAll(/kairos-[a-z0-9-]*/g)) {
        const cls = match[0];
        // `kairos-state-chip--${canonical}`: the interpolation is a closed set
        // enumerated in the component, so assert the family exists rather than
        // trying to evaluate it. The variant-specific tests below cover the
        // members.
        const isPrefix = value.slice(match.index + cls.length).startsWith('${');
        const ok = isPrefix ? [...defined].some((d) => d.startsWith(cls)) : defined.has(cls);
        if (!ok) missing.push(`${name}: ${cls}${isPrefix ? '${...}' : ''}`);
      }
    }
  }

  assert.deepEqual(missing, [], 'components emit classes the stylesheet does not define');
});

test('every state-chip variant has a rule', () => {
  const source = readFileSync(join(ROOT, 'dist', 'react', 'StateChip.tsx'), 'utf8');
  const canonical = [...source.matchAll(/^\s{2}\w+: '(\w+)',$/gm)].map((m) => m[1]);

  assert.ok(canonical.length > 0, 'the alias map was found');
  for (const variant of new Set(canonical)) {
    assert.ok(
      defined.has(`kairos-state-chip--${variant}`),
      `kairos-state-chip--${variant} has no rule, so that status renders unstyled`
    );
  }
});

test('every deprecated state alias maps to a canonical variant', () => {
  const source = readFileSync(join(ROOT, 'dist', 'react', 'StateChip.tsx'), 'utf8');
  const canonical = new Set(['settled', 'overdue', 'awaiting', 'draft', 'neutral']);
  const pairs = [...source.matchAll(/^\s{2}(\w+): '(\w+)',$/gm)];

  // Every app's old spelling has to keep working through one release, or
  // adopting the registry means changing every call site in one commit.
  for (const [, from, to] of pairs) {
    assert.ok(canonical.has(to), `${from} maps to '${to}', which is not one of the four states`);
  }
  for (const alias of ['success', 'danger', 'warning', 'complete', 'failed', 'progress']) {
    assert.ok(pairs.some(([, from]) => from === alias), `the ${alias} alias is missing`);
  }
});

/**
 * A component that attaches a handler or holds client state has to say
 * `'use client'`. Without it, an app that renders the component from a server
 * component gets a render error rather than a warning: React refuses to
 * serialise the handler. `Button` shipped that way through 0.12.0 — it always
 * attaches its own `onClick` to refuse a busy press — and every server-rendered
 * Paykit page with a filter form failed.
 */
test('a component with handlers or client state declares the client boundary', () => {
  const serverSafeHooks = new Set(['useId', 'useMemo', 'useCallback', 'useDebugValue']);
  const missing = [];

  for (const { name, source } of reactFiles) {
    const body = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    if (/^\s*['"]use client['"]/.test(body)) continue;
    const handler = /\son[A-Z][A-Za-z]*=\{/.test(body);
    const hooks = [...new Set([...body.matchAll(/\b(use[A-Z][A-Za-z]*)\(/g)].map((m) => m[1]))]
      .filter((hook) => !serverSafeHooks.has(hook));
    if (handler || hooks.length) missing.push(`${name}${handler ? ' attaches a handler' : ''}${hooks.length ? ` calls ${hooks.join(', ')}` : ''}`);
  }

  assert.deepEqual(missing, []);
});

test('every button variant the component maps has a rule', () => {
  const source = readFileSync(join(ROOT, 'dist', 'react', 'Button.tsx'), 'utf8');
  const modifiers = [...source.matchAll(/'(kairos-button--[a-z-]+)'/g)].map((m) => m[1]);

  assert.ok(modifiers.length >= 6, 'all six ranks are mapped');
  for (const modifier of modifiers) {
    assert.ok(defined.has(modifier), `${modifier} has no rule`);
  }
});

test('no custom property is referenced without a definition or a fallback', () => {
  const all = css + tokens + readFileSync(join(ROOT, 'dist', 'brand.css'), 'utf8');
  const definitions = new Set([...all.matchAll(/^\s*(--[a-zA-Z0-9-]+)\s*:/gm)].map((m) => m[1]));

  const broken = [];
  for (const m of all.matchAll(/var\(\s*(--[a-zA-Z0-9-]+)\s*(,?)/g)) {
    const [, name, hasFallback] = m;
    if (!hasFallback && !definitions.has(name)) broken.push(name);
  }

  // This is how `--button-height` shipped dead: Paykit defined it in
  // Tailwind's `@theme`, the port dropped that block, and every button
  // silently lost its height, because an invalid value is not an error.
  assert.deepEqual([...new Set(broken)], [], 'referenced with no definition and no fallback');
});

test('no bare element selector decides what a lockup shows', () => {
  // How the double logo shipped: `.kairos-sidebar-brand img { display: block }`
  // is (0,1,1) and `.kairos-lockup--dark { display: none }` is (0,1,0), so the
  // sizing rule outranked the hide and both variants rendered, one stacked on
  // the other's cream tile. The lockup pair is decided by single-class rules,
  // which any `.kairos-thing img` rule beats without naming a lockup at all.
  // So `display` on a bare element descendant is the shape to keep out.
  const body = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const offenders = [];

  for (const [, selector, declarations] of body.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const rule = selector.trim();
    if (rule.startsWith('@') || !rule.includes('.kairos-')) continue;
    // Only the last compound matters: it is what the declaration lands on,
    // and only an image can be a lockup.
    if (!/(?:^|[\s>+~])(?:img|picture|svg)$/.test(rule)) continue;
    if (/(?:^|[;{\s])display\s*:/.test(declarations)) offenders.push(rule);
  }

  assert.deepEqual(offenders, [], 'name the class, or the rule decides a lockup by accident');
});

test('no raw hex outside the token layer', () => {
  const body = css.slice(css.indexOf('*/') + 2);
  const hex = [...body.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0]);
  assert.deepEqual(hex, [], 'colour belongs in tokens.css');
});

test('components hold no styling decisions', () => {
  const offenders = [];

  for (const { name, source } of reactFiles) {
    const body = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    // An icon's own geometry is markup, not styling, so the SVG is not counted.
    const stripped = body.replace(/<svg[\s\S]*?<\/svg>/g, '');

    if (/#[0-9a-fA-F]{3,8}\b/.test(stripped)) offenders.push(`${name}: raw hex`);
    if (/\b\d+px\b/.test(stripped)) offenders.push(`${name}: pixel value`);

    /**
     * An inline style is banned for carrying a design value, not for existing.
     * `OverflowMenu` positions a portalled menu from live measurements, which
     * no stylesheet can express; those values are expressions, not literals.
     * So the rule is about what is inside the object.
     */
    for (const match of stripped.matchAll(/style=\{\{([\s\S]*?)\}\}/g)) {
      const literals = match[1].match(/(['"])[^'"]*\1/g) ?? [];
      const design = literals.filter((l) =>
        /(^|[^a-z])(\d+(\.\d+)?(px|rem|em|%|vh|vw)|#[0-9a-fA-F]{3,8})/.test(l)
      );
      if (design.length) offenders.push(`${name}: design value in a style prop — ${design.join(', ')}`);
    }
  }

  assert.deepEqual(offenders, [], 'these belong in the token or CSS layer');
});

test('every artifact is reachable through the package exports', () => {
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  const exported = new Set(Object.values(pkg.exports).map((p) => p.replace(/^\.\//, '')));

  const entries = [
    ...readdirSync(join(ROOT, 'dist'))
      .filter((f) => f.endsWith('.css'))
      .map((f) => `dist/${f}`),
    ...readdirSync(join(ROOT, 'dist', 'format'))
      .filter((f) => f.endsWith('.ts'))
      .map((f) => `dist/format/${f}`),
    'dist/react/index.ts',
  ];

  // An artifact missing from `exports` cannot be imported under any specifier,
  // so it does not exist for a consuming app. This replaces the check on the
  // old CLI's hardcoded artifact list: the failure is the same, but the list
  // that can now be wrong is the one npm actually reads.
  assert.deepEqual(
    entries.filter((f) => !exported.has(f)),
    [],
    'add these to "exports" in package.json'
  );

  assert.ok(pkg.files.includes('dist'), 'dist ships in the published tarball');
  assert.ok(!pkg.private, 'a private package cannot be installed by an app');
});

/**
 * Planning material stays out of the tarball.
 *
 * `docs/adr/` and `openspec/` are written for whoever works on this repo, not
 * for an app installing it. They are excluded today because `files` is an
 * allowlist naming three entries, which is the strictest form and needs nothing
 * else to hold. This test exists because that is a property of one line in
 * `package.json`: widening `files` to `docs` to ship one more manifest page
 * would quietly publish every proposal and every decision with it.
 */
test('planning material does not ship in the package', () => {
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));

  // An allowlist, not an ignore list. Anything not named here is already out.
  assert.ok(Array.isArray(pkg.files) && pkg.files.length > 0, '"files" must be an allowlist');

  const shipped = pkg.files.map((f) => f.replace(/^\.?\//, ''));
  const withheld = ['docs/adr', 'openspec', 'stories', 'tests', '.storybook', '.claude'];

  const leaked = withheld.filter((dir) =>
    shipped.some((entry) => entry === dir || entry.startsWith(`${dir}/`) || dir.startsWith(`${entry}/`))
  );

  assert.deepEqual(leaked, [], 'these are for this repo, not for a consuming app');

  // `docs` as a bare entry would sweep `docs/adr` in with the manifest.
  assert.ok(
    !shipped.includes('docs'),
    'name docs/kairos-ui.md rather than docs, or the ADRs ship with it'
  );
});

test('the index exports every component', () => {
  const index = readFileSync(join(ROOT, 'dist', 'react', 'index.ts'), 'utf8');
  const files = readdirSync(join(ROOT, 'dist', 'react'))
    .filter((f) => f.endsWith('.tsx'))
    .map((f) => f.replace(/\.tsx$/, ''));

  // Drawn by Dialog, Sheet and KairosMenu on a phone. An app that used it by itself would have a pop-up that is a sheet at every width.
  const inside = ['BottomSheet'];
  const unexported = files.filter((f) => !index.includes(`'./${f}'`) && !inside.includes(f));
  assert.deepEqual(unexported, [], 'not reachable from the package entry point');
});

/**
 * A bordered box whose content touches the border is the failure that shipped:
 * `.kairos-panel` paints ground and border only, and the padding lives in
 * `.kairos-pad`. The class-exists test above could not catch it, because both
 * classes exist — the component simply emitted the wrong one, and an
 * unpadded panel renders as a styled box rather than as an unstyled one.
 */
test('Panel carries padding by default and drops it when flush', () => {
  const source = readFileSync(join(ROOT, 'dist', 'react', 'Panel.tsx'), 'utf8');
  const section = source.match(/<section className=\{([^}]+)\}/)?.[1];

  assert.ok(section, 'Panel still renders a <section> with a computed className');
  assert.match(section, /kairos-pad/, 'Panel applies the padding class');
  assert.match(section, /!flush && 'kairos-pad'/, 'flush is what removes it');
  assert.doesNotMatch(
    section,
    /'kairos-flush'/,
    "`kairos-flush` is a margin reset, not a padding one — flush must drop `kairos-pad`"
  );
});

/**
 * The manifest is the only list an app reads. A class that carries a rule but
 * no row does not exist for the next agent, which is how four Uptime screens
 * were built out of `<Panel>` with no padding on any of them.
 */
test('the padding utility is documented', () => {
  const manifest = readFileSync(join(ROOT, 'docs', 'kairos-ui.md'), 'utf8');
  assert.match(manifest, /\| `kairos-pad` \|/, 'kairos-pad has a manifest row');
});

/**
 * The manifest sends page navigation to a link, and the only way to make a
 * link look like a button is to put the button class on an `<a>`. If the
 * class does not clear the UA underline, every navigation-primary in every
 * Kairos app is underlined.
 */
test('kairos-button clears the user-agent underline', () => {
  const rule = css.match(/\n\.kairos-button \{([\s\S]*?)\n\}/)?.[1];

  assert.ok(rule, '.kairos-button has a base rule');
  assert.match(rule, /text-decoration:\s*none/, 'a link wearing this class is not underlined');

  // The one rank that wants it must still set it back on itself.
  const tertiary = css.match(/\n\.kairos-button--tertiary \{([\s\S]*?)\n\}/)?.[1];
  assert.match(tertiary ?? '', /text-decoration:\s*underline/, 'tertiary reads as a link');
});

/**
 * `.kairos-panel-heading` resets the UA margin so the panel owns the spacing.
 * For three versions nothing then owned it, and a headed panel rendered its
 * title flush against its first field.
 */
test('a panel heading is separated from the content under it', () => {
  const scoped = css.match(/\.kairos-panel-heading:not\(:last-child\) \{([\s\S]*?)\n\}/)?.[1];
  assert.ok(scoped, '.kairos-panel-heading has a rule for when content follows');
  assert.match(scoped, /margin-bottom:\s*var\(--kairos-space-/, 'it pushes that content away, by a step on the scale');
});

/**
 * `kairos-page-header-description` sat in the stylesheet unrendered while every
 * app grew its own subtitle class. A styled element the component layer cannot
 * produce is an element that does not exist.
 */
test('PageHeader renders the description the stylesheet styles', () => {
  const source = readFileSync(join(ROOT, 'dist', 'react', 'Panel.tsx'), 'utf8');
  const header = source.slice(source.indexOf('export function PageHeader'));

  assert.match(header, /kairos-page-header-body/, 'title and description share a body wrapper');
  assert.match(header, /kairos-page-header-description/, 'the description element is rendered');
  assert.match(header, /description \?/, 'and is omitted when there is nothing to say');
});

/**
 * The manifest is the only list an app reads, so a class it does not name is a
 * class the next app writes for itself. These are the ones Uptime had already
 * forked as `.uptime-muted`, `.uptime-grow`, `.uptime-screen-stack` and friends
 * before they were documented.
 */
test('the layout and utility vocabulary is documented', () => {
  const manifest = readFileSync(join(ROOT, 'docs', 'kairos-ui.md'), 'utf8');

  const undocumented = [
    'kairos-stack', 'kairos-split', 'kairos-form-stack', 'kairos-grow',
    'kairos-measure', 'kairos-code', 'kairos-code-block', 'kairos-muted',
    'kairos-chip-row', 'kairos-checkbox-row', 'kairos-choice-row',
    'kairos-visually-hidden', 'kairos-align-right', 'kairos-nowrap',
    'kairos-view', 'kairos-action-row',
  ].filter((name) => !manifest.includes(`\`${name}\``));

  assert.deepEqual(undocumented, [], 'these carry a rule but no manifest row');
});

/**
 * A rule that sets `display` on something matching BOTH lockup variants
 * outranks their own light/dark selectors and paints the pair, one on the
 * other's cream tile. `.kairos-sidebar-brand img { display: block }` is exactly
 * that, and it shipped in 0.2.2. Rules that name a single variant are making a
 * deliberate choice and are fine; container rules size the artwork only.
 */
test('no rule forces display on both lockup variants at once', () => {
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '');

  const offenders = [...withoutComments.matchAll(/([^\n{}]+)\{([^}]*)\}/g)]
    .filter(([, , body]) => /display\s*:/.test(body))
    .map(([, selector]) => selector.trim())
    // Only rules that can match a lockup at all.
    .filter((selector) => /\.kairos-lockup|\.kairos-(sidebar-brand|auth-header|topbar-brand)[^,]*\bimg\b/.test(selector))
    // A selector naming one variant is choosing, not clobbering.
    .filter((selector) =>
      selector.split(',').some((part) => !/--light|--dark/.test(part) && /\.kairos-lockup|\bimg\b/.test(part)))
    // The base rule is the default the variant selectors are written against:
    // same specificity, and they come after it. Anything heavier is the bug.
    .filter((selector) => selector !== '.kairos-lockup');

  assert.deepEqual(offenders, [], 'these outrank the variant selectors and show both lockups');
});

/**
 * If base.css does not set the page, every app writes the same four
 * declarations against the same four tokens, and the one that gets a token
 * name wrong renders a white page under a dark theme.
 */
test('base.css sets the page so an app does not have to', () => {
  const base = readFileSync(join(ROOT, 'dist', 'base.css'), 'utf8');

  assert.match(base, /background:\s*var\(--kairos-bg\)/, 'the ground comes from the token');
  assert.match(base, /color:\s*var\(--kairos-text\)/, 'and so does the ink');
  assert.match(base, /min-width:\s*320px/, 'the 320px floor is the systems own');
  assert.match(base, /font:\s*var\(--kairos-text-body\)/, 'body type is set once');
  assert.match(base, /\[hidden\]\s*\{[^}]*display:\s*none\s*!important/, 'hidden beats a components display');
});

/**
 * A modifier and its block are both one class, so at equal specificity the one
 * written later wins. `.kairos-action-row--equal { display: grid }` placed
 * above `.kairos-action-row { display: flex }` set grid-template-columns on a
 * flex container: valid CSS, inert, and invisible until someone counts the
 * buttons on a sign-in form.
 */
test('a modifier that changes display comes after the block it modifies', () => {
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = [...withoutComments.matchAll(/(?:^|\n)\s*\.(kairos-[a-z0-9-]+)\s*\{([^}]*)\}/g)];

  const firstIndex = new Map();
  for (const rule of rules) {
    if (!firstIndex.has(rule[1])) firstIndex.set(rule[1], rule.index);
  }

  const misordered = [];
  for (const [, name, body] of rules) {
    const split = name.indexOf('--');
    if (split === -1 || !/display\s*:/.test(body)) continue;

    const block = name.slice(0, split);
    const blockAt = firstIndex.get(block);
    if (blockAt !== undefined && blockAt > firstIndex.get(name)) {
      misordered.push(`.${name} is declared before .${block}`);
    }
  }

  assert.deepEqual(misordered, [], 'the block will override the modifier');
});

/**
 * A button waiting on a response.
 *
 * Four claims, and the review that asked for this state is the reason each one
 * is checked rather than commented. `kairos-spin` and `kairos-progress-dot`
 * both shipped for five versions with no caller and no manifest row, which is
 * how a design system grows a spinner nobody can find and every app builds its
 * own.
 */
test('a busy button keeps its box, its rank, and its focus', () => {
  const source = readFileSync(join(ROOT, 'dist', 'react', 'Button.tsx'), 'utf8');
  const body = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');

  // Focus. `disabled` moves it to the body at the moment the answer arrives,
  // and the answer arrives on the control the user just pressed Enter on.
  assert.match(body, /aria-disabled=\{busy/, 'busy is carried by aria-disabled');
  assert.doesNotMatch(body, /(?<!aria-)disabled=\{(busy|loading)/, 'busy must not set the disabled attribute');

  // The press. Nothing else refuses it, so this handler is the only thing
  // between a held Enter and two invoices.
  assert.match(body, /if \(busy\)[\s\S]{0,120}preventDefault\(\)/, 'a busy press is refused');

  // The box. Both labels in one grid cell is what makes the width the wider of
  // the two in every state; hiding one with `display` would collapse it.
  const cells = /\.kairos-button-label,\s*\.kairos-button-pending \{([^}]*)\}/.exec(css);
  assert.ok(cells, 'the two label cells share a rule');
  assert.match(cells[1], /grid-area:\s*1 \/ 1/, 'both labels occupy one cell');

  /** The declarations of the rule whose selector list is exactly this. */
  const ruleFor = (selector) => {
    const match = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].find(
      ([, list]) => list.replace(/\/\*[\s\S]*?\*\//g, '').trim() === selector
    );
    assert.ok(match, `${selector} has a rule of its own`);
    return match[2];
  };

  for (const selector of ['.kairos-button-pending', ".kairos-button[aria-busy='true'] .kairos-button-label"]) {
    const declarations = ruleFor(selector);
    assert.match(declarations, /visibility:\s*hidden/, `${selector} hides with visibility`);
    assert.doesNotMatch(declarations, /display:\s*none/, `${selector} must keep its box`);
  }

  // The rank. A greyed-out control says "still unavailable when you look
  // back", which is the opposite of what a button mid-request is doing.
  const busyRules = [...css.matchAll(/\.kairos-button\[aria-busy='true'\][^{]*\{([^}]*)\}/g)];
  assert.ok(busyRules.length >= 3, 'the busy state has its own rules');
  for (const [, declarations] of busyRules) {
    assert.doesNotMatch(declarations, /--button-(bg|border|color)/, 'busy must not repaint the rank');
  }
});

test('hover and press are refused while a button is busy', () => {
  for (const state of ['hover', 'active']) {
    const rule = new RegExp(`\\.kairos-button:${state}([^{]*)\\{`).exec(css);
    assert.ok(rule, `the :${state} rule was found`);
    assert.match(rule[1], /:not\(\[aria-busy='true'\]\)/, `:${state} is guarded against busy`);
  }
});

/**
 * The manifest names every class, or names the block a class belongs to.
 *
 * `docs/kairos-ui.md` opens by saying a component not in the manifest does not
 * exist for the next agent, and the layout section says an undocumented class
 * is one the next agent reinvents. Both were true and neither was checked: 88
 * classes had a rule in `kairos.css`, no row, and no documented parent, and 50
 * of them were already live in Paykit, card, mailkit or uptime markup. Three
 * apps writing a vocabulary the manifest does not admit to is how the fourth
 * app writes its own.
 *
 * An element is covered by its block's row on purpose -- `kairos-record-card`
 * earns a row and `kairos-record-card-meta` is spoken for by it. That is the
 * line this test draws, so a genuinely new role fails and a new element of a
 * documented role does not.
 */
test('every class has a manifest row, or a documented block', () => {
  const manifest = readFileSync(join(ROOT, 'docs', 'kairos-ui.md'), 'utf8');
  const named = new Set([...manifest.matchAll(/kairos-[a-z0-9-]+/g)].map((m) => m[0]));

  /** `kairos-a-b-c` -> `kairos-a-b`, `kairos-a`. */
  const blocksOf = (cls) => {
    const parts = cls.split('-');
    return Array.from({ length: parts.length - 2 }, (_, i) => parts.slice(0, parts.length - 1 - i).join('-'));
  };

  const undocumented = [...defined]
    .filter((cls) => !cls.includes('--'))
    .filter((cls) => !named.has(cls) && !blocksOf(cls).some((block) => named.has(block)))
    .sort();

  assert.deepEqual(undocumented, [], 'these have a rule and no row; add one or name their block');
});

/**
 * A confirmation's message can carry a link.
 *
 * The consequence is the thing being read, and the place a person most wants
 * "What does this do?" is the dialog that is about to do it. A node is put in
 * a block, because a paragraph cannot hold the paragraphs a node may bring.
 */
test('a confirmation message is a string paragraph or a node in a block', () => {
  const source = readFileSync(join(ROOT, 'dist', 'react', 'ConfirmDialog.tsx'), 'utf8');
  assert.match(source, /message: ReactNode;/, 'message accepts a node');
  assert.match(source, /typeof message === 'string' \? <p className="kairos-body">\{withAddresses\(message\)\}<\/p> : <div className="kairos-body">\{message\}<\/div>/, 'a string stays one paragraph and a node gets a block');
});

/**
 * The gate is wired to the button that commits.
 *
 * A `typeToConfirm` prop that renders a field and does not gate the confirm is
 * worse than no prop: it puts a box on the screen that looks like a lock and
 * is not one, and the reviewer who sees the box stops looking.
 */
test('an unanswered confirmation gate holds the committing button', () => {
  const source = readFileSync(join(ROOT, 'dist', 'react', 'ConfirmDialog.tsx'), 'utf8');
  const body = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');

  assert.match(body, /confirmGateOpen\(\{/, 'the gate is evaluated rather than reimplemented here');
  assert.match(body, /disabled=\{!satisfied\}/, 'an unanswered gate renders the confirm unavailable');
  assert.match(body, /if \(pending \|\| !satisfied\) return/, 'and refuses the press as well as painting it');

  // Unavailable and busy are different states with different treatments, and
  // this is the one component that can be in either. `disabled` while pending
  // would drop focus off the control the person just pressed Enter on.
  assert.doesNotMatch(body, /disabled=\{pending \|\|/, 'pending is carried by loading, not by disabled');
  assert.match(body, /loading=\{pending\}/, 'pending keeps the rank and the box');

  // A dialog reopened after a cancelled purge must not still hold the record
  // name that was typed into it.
  assert.match(body, /function clear\(\)/, 'the gate clears');
  for (const setter of ['setTyped', 'setReason']) {
    assert.match(body, new RegExp(`clear[\\s\\S]*?${setter}\\(''\\)`), `${setter} is cleared on the way out`);
  }
});

/**
 * A copy control that only appears on hover does not exist on a phone, in a
 * screenshot attached to a support ticket, or in a sentence read down the
 * phone to whoever is standing at the registrar's control panel.
 */
test('the copy control is a control at rest', () => {
  const source = readFileSync(join(ROOT, 'dist', 'react', 'CopyField.tsx'), 'utf8');
  const rule = css.match(/\n\.kairos-copy-field-body \{([\s\S]*?)\n\}/)?.[1];

  assert.ok(rule, '.kairos-copy-field-body has a rule');
  assert.match(rule, /grid-template-columns/, 'the value and the control each own a column');
  assert.doesNotMatch(css, /\.kairos-copy-field[^{]*:hover[^{]*\{[^}]*(opacity|visibility|display)/,
    'the control is not revealed by hover');

  // Named by what it copies, so a column of these says which value each one
  // belongs to rather than repeating "Copy" eight times.
  assert.match(source, /aria-label=\{label \? `Copy \$\{label\}`/, 'the control names its value');

  // The tick is not the confirmation; the tick is what a sighted reader gets.
  assert.match(source, /role="status"/, 'a copy is announced, not only drawn');
});

/**
 * The cycling toggle drew a 38px box from its padding, under the 44px floor
 * the branding skill puts on a tap target in both dimensions.
 *
 * It can take the touch height unconditionally, rather than behind a hook or a
 * `pointer: coarse` query, because of the facts asserted below: inside a shell
 * `AppShell` renders it mobile-only, above 900px the control is `ThemeSetting`
 * instead, and an app that hangs its own toggle beside a shell gets it hidden.
 * Every way this class reaches a reader is a thumb. Break one of those and the
 * height needs rethinking rather than preserving.
 */
test('the theme toggle is a tap target on the phone screens it appears on', () => {
  // The class is also the last selector in the appearance reset, so a plain
  // match finds that four-line block instead. The base rule is the one that
  // places the button.
  const blocks = [...css.matchAll(/\n\.kairos-theme-toggle \{([\s\S]*?)\n\}/g)].map((m) => m[1]);
  const rule = blocks.find((b) => /position:\s*fixed/.test(b));

  assert.ok(rule, '.kairos-theme-toggle has a base rule');
  assert.match(rule, /min-height:\s*var\(--kairos-control-h-touch\)/,
    'it clears the tap-target floor rather than resting on its padding');

  assert.match(css, /\.kairos-app-shell ~ \.kairos-theme-toggle \{[^}]*display:\s*none/,
    'a toggle hung beside a shell is hidden rather than doubling the one inside it');

  // The shell renders it too, but only under 900px.
  const shell = readFileSync(join(ROOT, 'dist', 'react', 'AppShell.tsx'), 'utf8');
  assert.match(shell, /kairos-mobile-only"?\s*>\s*\n?\s*<ThemeToggle/,
    'inside a shell the floating toggle is mobile-only');

  // Above it, the control is a different component wearing different classes.
  const theme = readFileSync(join(ROOT, 'dist', 'react', 'theme.tsx'), 'utf8');
  const setting = theme.slice(theme.indexOf('export function ThemeSetting'));
  assert.doesNotMatch(setting.slice(0, setting.indexOf('\n}')), /kairos-theme-toggle/,
    'the desktop control is the settings row, not this button');
});

/**
 * The icon-only variant drops the word, which is the thing that was holding the
 * button open horizontally. A 44px floor in one dimension is not a tap target.
 */
test('the icon-only theme toggle keeps the tap target in both dimensions', () => {
  const rule = css.match(/\n\.kairos-theme-toggle--icon \{([\s\S]*?)\n\}/)?.[1];

  assert.ok(rule, '.kairos-theme-toggle--icon has a rule');
  assert.match(rule, /min-width:\s*var\(--kairos-control-h-touch\)/,
    'with the word gone, the width is held by the token rather than by padding');

  const theme = readFileSync(join(ROOT, 'dist', 'react', 'theme.tsx'), 'utf8');
  const toggle = theme.slice(theme.indexOf('export default function ThemeToggle'));

  assert.match(toggle, /labelled \? <span className="kairos-theme-toggle-text">/,
    'the word is what the variant drops');
  assert.match(toggle, /labelled = true/,
    'the labelled form stays the default, because a lone glyph is ambiguous');

  // The ambiguity the word carried has to be carried by something. Both
  // attributes name the current theme and the next one, in both variants.
  assert.match(toggle, /title=\{description\}/, 'the title survives the variant');
  assert.match(toggle, /aria-label=\{description\}/, 'the accessible name survives the variant');
});

/**
 * An idle loadable button's ring is hidden by `visibility`, which stops
 * nothing: a hidden element still runs its animation, so every idle button
 * kept an endless 800ms animation going. It turns only while busy.
 */
test("a loadable button's spinner turns only while busy", () => {
  const spin = css.match(/\n\.kairos-spin \{([^}]*)\}/)?.[1] ?? '';
  assert.match(spin, /animation:\s*kairos-spin 0\.8s linear infinite/, '.kairos-spin still turns');

  const idle = css.match(/\n\.kairos-button:not\(\[aria-busy='true'\]\) \.kairos-button-pending \.kairos-spin \{([^}]*)\}/)?.[1];
  assert.ok(idle, 'an idle button has a rule for the ring inside its pending label');
  assert.match(idle, /animation:\s*none/, 'the idle ring runs no animation');
  assert.ok(
    css.indexOf(".kairos-button:not([aria-busy='true']) .kairos-button-pending .kairos-spin") > css.indexOf('.kairos-spin {'),
    'it comes after the rule that turns the ring',
  );
  assert.ok(!/\.kairos-button\[aria-busy='true'\][^{]*\.kairos-spin[^{]*\{[^}]*animation:\s*none/.test(css), 'a busy button is never stilled');
});
