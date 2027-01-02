# Canonical naming decisions

The Kairos vocabulary exists three times today, under three sets of names. This
file records which name wins for each role and why, so the merge is reviewable
and so a later agent does not "fix" a deliberate choice back to its old repo's
spelling.

Measured 26 Aug 2026 against `internal-tools`: Paykit ships 242 `kairos-*`
classes, Mailkit 112, Uptime 48. Only **36 are common to Paykit and Mailkit**.
The shared layer is therefore a merge, not an extraction — Paykit contributes
the most and the best-reasoned code, but it is missing three roles the skill's
canonical component set requires, and loses two names to the majority spelling.

## Rule used

In order:

1. The name in the branding skill's Canonical Component Set wins outright.
2. Otherwise, the spelling used by two of the three tools wins.
3. Otherwise, the best-reasoned implementation wins, and the reasoning moves
   into this repo with the code.

## Distribution

**0.2.0 replaced vendoring with a published package, and the repo went
public.** Recorded here rather than left to a commit message, because the
reasoning against it is written down in `0.1.0`'s README and a later reader
will otherwise reinstate it.

`0.1.0` copied the artifacts into each app, committed the copies, and ran
`kairos-design check` in CI to catch one that had been edited or had fallen
behind. Its two stated reasons:

**"Tokens have to apply before first paint."** This held against a CDN
stylesheet in the critical path, but a CDN was never the alternative. An app
that depends on the package and writes `@import "kairos-design/tokens.css"`
gets those bytes inlined into its own stylesheet by the bundler, with no
request and no flash — the same first paint the copy produced.

**"`npm ci` runs with no GitHub credentials."** This one was real. Paykit and
Mailkit build with `build: .` and `COPY . .`, so a private dependency cannot
resolve inside the image without a build secret. But it was a consequence of
the repo being private, and nothing here is confidential: a colour palette, 220
class names, and a Button. Public, it resolves with nothing added to any
Dockerfile.

Three things were wrong with the vendored scheme beyond the cost of running it:

- `check` compared each app against whatever commit the local registry checkout
  was on, and the CI snippet cloned the default branch unpinned. Merging
  anything to the registry turned every app's CI red at once, and the
  prescribed fix — re-run `sync` — pulled in whatever else had landed.
- `sync` warned but still wrote when the registry checkout was dirty, so an app
  could commit bytes that existed in no commit of the registry anywhere.
- Copying components into an app is the shadcn model, which works because the
  app owns and edits the copies. This copied them and then failed the build if
  you edited one — the duplication without the ownership.

`sync` and `check` are gone. `emit` remains for Uptime, Card, and Mailclient,
which have no bundler and so cannot import anything; what it writes is a build
artifact and is gitignored, which is why nothing checks it. `ARTIFACTS` is
derived from `dist/` rather than hand-listed, so adding a component no longer
means editing the CLI.

## Tokens

Canonical prefix is `--kairos-*`: it is what the visual spec's Shipping Tokens
block specifies and what Uptime already ships.

| App | Today | Migration |
| --- | --- | --- |
| Uptime | `--kairos-*` | none needed |
| Paykit | `--k-*` plus a `--color-*` Tailwind alias | keep `--k-*` as a one-line alias block (`--k-bg: var(--kairos-bg)`). Rewriting 3,529 lines of CSS and 420 inline style blocks to chase a prefix is churn with no user-visible result. |
| Mailkit | `--color-*` | same alias approach, dropping the pre-Kairos `@theme` layer at the same time |
| Card | bare `--bg`, `--ink`, `--accent` | alias block; the file is small enough to rename outright later |

Three token roles are new here because no app had a name for them and all four
drifted on the value: `--kairos-radius-panel`, `--kairos-border-w-strong`, and
`--kairos-track-button`.

## Classes

| Role | Paykit | Mailkit | Uptime | Canonical | Rule |
| --- | --- | --- | --- | --- | --- |
| Status chip | `kairos-state-chip` | `kairos-badge` | `kairos-state-chip` | **`kairos-state-chip`** | 1, 2 |
| Sortable header cell | `kairos-table-sort` | `kairos-sort-header` | `kairos-sort-header` | **`kairos-sort-header`** | 1, 2 |
| Table scroll wrapper | `kairos-scroll-x` | `kairos-table-wrap` | `kairos-table-wrap` | **`kairos-table-wrap`** | 2 |
| Empty list or table | — | `kairos-empty-state` | `kairos-empty-state` | **`kairos-empty-state`** | 1 |
| Page-level notice | `kairos-notice`, `kairos-callout` | `kairos-banner` | `kairos-banner` | **`kairos-banner`** | 1, 2 |
| Transient confirmation | — | — | `kairos-toast` | **`kairos-toast`** | 1 |
| Row and detail overflow | `kairos-overflow-menu` | `kairos-row-actions` | `kairos-overflow-menu` | **`kairos-overflow-menu`** | 1, 2 |
| Theme control | `kairos-theme-toggle` | `kairos-theme-toggle` | `kairos-theme-control` | **`kairos-theme-toggle`** | 1, 2 |
| CDN lockup | `kairos-lockup--light/--dark` | `kairos-logo-light/-dark` | `kairos-brand-logo--light/--dark` | **`kairos-lockup--light/--dark`** | 3 — BEM modifier form, per the skill's naming convention |

Paykit is missing `kairos-empty-state`, `kairos-banner`, and `kairos-toast`
entirely. Those three come from Uptime and Mailkit.

### Section tag, 0.2.7

Card drew a label-plus-rule section opener in its own stylesheet, and the
website draws the same pattern on every page. Neither Paykit, Mailkit, nor
Uptime had a class for it, because it is Brand Scale and all three are tools.
It is in the registry now as `kairos-section-tag`.

The name collides visually with the `kairos-section` family, whose elements are
`-lede`, `-glyph`, `-title`, `-body`, and `-meta`. Rule 1 settles it: the
branding skill calls this the section tag, so the skill's name wins outright.
The manifest's "Do not use for" cell carries the distinction, which is where an
agent about to make the mistake is actually reading.

The block styles its own label rather than taking a type class from the call
site. A rule paired with the wrong type rank is the only way to get this
pattern visibly wrong, and Card had already paired it with `kairos-label-caps`,
which is the muted metadata rank rather than the section rank. Making the
pairing a decision a screen gets to make is how that happens twice.

## State variants

The same four record states carry three vocabularies today. Canonical names are
the State Palette's own rows.

| Canonical | Paykit | Uptime | Mailkit |
| --- | --- | --- | --- |
| `--settled` | `--settled` | `--complete` | `success` |
| `--overdue` | `--overdue` | `--failed` | `danger` |
| `--awaiting` | `--awaiting` | `--progress` | `warning` |
| `--draft` | `--draft` | `--draft` | — (no draft variant at all) |
| `--neutral` | `--neutral` | — | `neutral` |

Mailkit's `accent` variant does not map. Amber is the action colour and is not
available to status; call sites using it are re-pointed to the state the record
is actually in.

Each app keeps its old names as deprecated aliases through one release, the way
Paykit's `Badge.tsx` already does, so no call site has to change in the same
commit that changes the CSS.

## Button ranks

The variants lived in Paykit's React `Button` as inline `style={{}}` objects
setting `--button-*` properties. That is why `kairos.css` shipped a button with
no ranks at all, and why Uptime had to invent `--secondary`, `--tertiary`, and
`--destructive` of its own. They are modifiers now, so the three apps with no
React get the same six.

| Canonical | Paykit | Uptime | Note |
| --- | --- | --- | --- |
| `--primary` | `primary` | (base) | Amber, stamped. One per screen. |
| `--secondary` | `ghost` | `--secondary` | The outline. Paykit's `ghost` was this, not a borderless button. |
| `--tertiary` | — | `--tertiary` | Borderless, underlined |
| `--ghost` | — | — | Borderless, not underlined. New; the skill's canonical set names it. |
| `--danger` | `danger` | `--destructive` | The outline form |
| `--danger-solid` | `dangerSolid` | — | Confirm button of a confirmation dialog and nothing else |

## Sorting

`sortRows` handles empty values before it applies the direction, rather than
multiplying the comparator's result by `-1`.

Paykit's `use-table-sort` does the multiplication, and its own comment says
blanks should sort last in both directions. They do not: a descending sort on a
column with blanks returns them first, so sorting an invoices table by Due
descending puts a block of dashes at the top. The registry keeps the comment's
intent and drops the shortcut that broke it.

Paykit's three-state cycle is better than a two-state flip and is adopted here:
ascending, descending, then back to the screen's own default. A user who sorted
by mistake otherwise has no way back short of reloading. Its handling of a
first press on the already-default column is adopted too — that press starts
descending, or it appears to do nothing.

## Typography and geometry

Values where the apps disagreed and the registry settles it:

| Property | Registry | Was |
| --- | --- | --- |
| Button tracking | `0.14em` | Paykit `0.18em`, Uptime `0.12em` — Product Scale calls for `0.14em`, so all three tools were divergent, not just Uptime |
| Input border | `2px` | Uptime `1px` |
| Panel radius | `10px` | Uptime `8px` |
| Chip case and tracking | uppercase, `0.08em` | Uptime sentence case untracked, Mailkit sentence case `0.04em` |
| Form label case | uppercase, tracked | Uptime sentence case |

### Two conflicts inside the skill itself

Recorded here because the registry had to pick, and the next reader will hit
the same contradiction.

**Input border weight.** `visual-spec.md` → Shadow Rank says inputs take a
`1px` border. `component-patterns.md` → Component Defaults says `2px solid`.
The visual spec explicitly delegates per-component weight to Component
Defaults, so **2px** wins. The Shadow Rank sentence is about shadow, and its
border figure is incidental.

**Chip radius.** `SKILL.md` puts badges at radius `0`. `visual-spec.md` → State
Palette puts chips at `2px`. These are different objects: a badge is an eyebrow
label or content tag, a state chip is a status marker. The registry keeps
badges at `0` and state chips at `2px`, which is what Paykit already ships.


## The workshop, 0.3.0

Everything below was found by rendering the registry for the first time. None
of it could have been found any other way, and all of it had shipped.

`docs/preview.html` was 239 hand-written lines checked by hand, and this file's
own "Not yet built" table said so: *"The preview is checked by hand. A
screenshot diff per commit would catch what a reviewer will not."* The five
Node test files parse CSS as text and grep TSX as strings. They are good tests
and they caught real things, but a class that exists and paints nothing is
invisible to all of them, because an unmatched class and an empty rule look the
same to a parser and completely different to a person.

`npm run storybook` is now the answer. Every component, every class, both
themes, four viewports, and — the part that matters most — whole screens.

### What rendering found

**`kairos-table-panel` painted nothing.** No border, no ground, no radius, no
shadow. `DataTable` used it as its only wrapper, so every table in every
consuming app rendered with no container. Paykit's own call sites wrote
`kairos-panel kairos-table-panel kairos-desktop-table`, three classes, and the
extraction into `DataTable` kept two. This is the defect that started the
review: Uptime, a well-behaved consumer with an 85-line stylesheet doing
everything right, had a naked table on its Monitors screen and no way to see
why.

**Five heading classes rendered in Bebas outside the app shell.** The only rule
dropping Bebas for `h2`–`h6` was scoped to `.kairos-app-shell`, so a dialog, a
sign-in page, a hosted invoice, and a toast all drew uppercase condensed
section headings. `.kairos-dialog-title` set `font-family` on itself, which is
somebody hitting this once and patching one class; the other five were never
found. Every named heading class sets its own family now.

**The same rule outranked the classes it was a default for.**
`.kairos-app-shell :is(h2…)` scores (0,1,1) and `.kairos-panel-heading` scores
(0,1,0), so inside the shell — which is to say on every screen — a panel
heading rendered at 13px while its own class asked for 1.05rem. `:where()`
drops it to zero specificity. A default has to lose to the thing it is a
default for.

**`.kairos-nav-link` keyed off `.active` alone.** An app marking its current
destination with `aria-current="page"`, which is what the rest of this
stylesheet reads on `.kairos-view-toggle` and `.kairos-segmented`, got no
active state at all. Uptime writes both and looked right. Both work now, and
the attribute is the canonical one.

**A disabled field was indistinguishable from an enabled one.** No rule
existed. `.kairos-button:disabled` had its reasoning worked out three versions
ago and the input never got the same treatment.

### The token layer was documentary

The headline finding, and the answer to why two apps that both use this package
look different.

Of the 29 geometry and type tokens, **17 were referenced zero times** by the
stylesheet they were written for. `tokens.css` says the geometry values are
tokens "because they are exactly what drifted between the four apps" — and then
`--kairos-sidebar-w: 220px` and `.kairos-sidebar { width: 244px }` shipped in
the same release, in the same package.

Measured on `kairos.css` before this change:

| | Distinct values | Tokens that named them | Times a token was read |
| --- | --- | --- | --- |
| `padding` | 38 | `panel-pad`, `section-pad` | 0 |
| `gap` | 13 | `gap` | 1 |
| `font-size` | 33 | 7 | 3 |
| `letter-spacing` | 11 | 3 | 1 |
| border width | 3 | 2 | 1 |
| duration | 4 | 1 | 0 |

The spacing values included `7px 11px`, `10px 10px 4px`, and gaps of 5, 7, and
9px. The font sizes included 0.8, 0.8125, 0.82, 0.84, 0.85, and 0.86rem — six
ranks inside one pixel of each other, which is six guesses at the same rank and
six values a later screen can copy.

Worst of all, `.kairos-stack--*` and `.kairos-pad--*` — the spacing classes an
app writes on every screen — ran on a private scale of 6/10/14/18/20px through
their own custom properties, so the most-used spacing utility in the system was
the one place the tokens never reached.

Nine space steps, eight type steps, four tracking ranks, four stamp ranks. 171
declarations converted in the first pass, 48 border widths, 58 font sizes, and
every utility scale after that.

### The mechanism

Documentation was doing a job only a test can do. `tests/scale.test.mjs` fails
on:

- a padding, margin, or gap that is not a step
- a font size that is not a step
- a hand-written tracking, radius, border width, duration, easing, or stamp
- a geometry or type token that nothing reads
- a `kairos-table-panel` with no `kairos-panel`
- a heading class outside the Product Scale rank
- the shell heading default carrying specificity

The last three are regression guards for the specific defects above. The first
four are what stop the next one.

A token that nothing reads is a comment. That is the whole of it.

### Two things to fix at the source

**`dist/` holds hand-edited source.** The package has no build step and the
export map points there, so a directory named `dist` contains the files a
person edits. Vite's dev server does not watch it, which meant every stylesheet
edit needed a server restart before it reached the browser — the workshop had
to add a `node:fs.watch` plugin to work at all. This is the second thing the
naming has broken and it will keep tripping tools that assume the conventional
meaning. `src/` with an unchanged export map costs one commit.

**`--kairos-elevated` and `--kairos-sidebar` hold the same value in both
themes**, as do `--kairos-text-on-dark` and `--kairos-invert-fg` in light. Two
names for one value is a value that will drift the first time somebody moves
one of them on purpose. Either the roles are genuinely different, in which case
say so in the token comment, or one of them goes.


## Remediation, 0.3.1

### `:has()` is safe, and the one engine that is not clears the bar anyway

The field fix hangs on `.kairos-field:has(.kairos-field-error:not(:empty))`,
which is the only `:has()` in the package. Support, from `caniuse-lite`:

| Engine | `:has()` shipped | Declared floor | Clears |
| --- | --- | --- | --- |
| Chrome | 105 | 111 | yes |
| Edge | 105 | 111 | yes |
| Safari | 15.4 | 16.4 | yes |
| iOS Safari | 15.4 | 16.4 | yes |
| Firefox | 121 | 114 | **no, by seven versions** |

The floor is Vite 8's `baseline-widely-available` default, which is what Uptime
builds against: it declares no `browserslist` and sets no `build.target`, so it
inherits `chrome111, edge111, firefox114, safari16.4, ios16.4`. Paykit and
Mailkit are not in this working tree and their floors were not read. Neither
declares one as far as this repo knows, and a Next app that declares none
inherits a far older list, so assume both are at least as loose as Uptime's.

Firefox 114 to 120 is a real gap and it does not matter, because the rule
degrades to the behaviour it replaces. Measured by deleting the rule from the
rendered page:

| Field | With `:has()` | Without |
| --- | --- | --- |
| Neither hint nor error | 83.4px | 83.4px |
| Hint only | 83.4px | 83.4px |
| Error only | 83.4px | 106.8px |
| Hint and error | 83.4px | 106.8px |

106.8px is `0.3.0`'s height to within a rounding step. An engine without
`:has()` puts the error one row lower on the fields that carry one, which is
exactly what every engine did before this change, and still gets the shorter
field everywhere else — the `:empty` rule that collapses the error row carries
that on its own and is supported everywhere. The failure mode is the current
state, not a broken one, so no fallback is warranted.

### The disabled primary desaturates rather than dropping

`--kairos-accent-disabled` is new: amber carried 70% of the way to the page in
each theme, `#ffd278` on light and `#ba8e36` on dark. Every other rank drops its
ground to the page and its border to `--kairos-border-subtle`, which is the
treatment `.kairos-input-field:disabled` has had since it was written and whose
comment has claimed the button shared it ever since. It did not. The button had
`opacity: 0.7`, which is one signal, and on the borderless ranks close to none.

The primary cannot drop its ground, because a disabled rank 1 that repaints
itself cream is a disabled rank 2, and the screen then shows no primary at the
moment somebody is looking for the way forward. It desaturates and keeps its ink
label, which reads at 13.17:1 on the light fill and 6.26:1 on the dark one.

70% rather than 50% or 80% because the value is pulled two ways: more
desaturation separates it from an *enabled* primary, less keeps it ahead of an
*enabled* secondary. At 70% both hold, and the other two signals — the ink
border dropping to subtle, and the stamp coming off — carry the first
comparison, so the fill only has to win the second. Light is the tighter of the
two themes; on dark the filled amber against an outlined secondary is not close.

The value is a hex per theme rather than a `color-mix()` of `--kairos-accent`
and `--kairos-bg`, which would say the relationship in one line. `color-mix()`
landed in Chrome 111 and the declared floor is Chrome 111, so there is no
margin, and its failure mode is worse than `:has()`: an unsupported value makes
the declaration invalid at computed-value time and the disabled primary renders
with no fill at all. Two hex values in the file that already holds every other
hex value cost nothing and cannot fail.

`opacity` is no longer the mechanism on any rank. It stays available on a label
alone where a rank needs more separation, never on a whole control.

### `--kairos-border-subtle` lifts to clear 3:1, in both themes

`#d2be90` → `#9d8140` on light, `#6e6152` → `#7f6f5e` on dark. Hue and
saturation are unchanged in both; only lightness moved.

The token draws the only boundary two live controls have — the overflow menu
trigger and the divisions in a segmented control — so it is a non-text contrast
surface owing 3:1, not a decorative tint. It measured:

| Ground | Light before | Light after | Dark before | Dark after |
| --- | --- | --- | --- | --- |
| `--kairos-bg` | 1.73 | 3.52 | 3.04 | 3.77 |
| `--kairos-surface` | 1.82 | 3.72 | 2.75 | 3.41 |
| `--kairos-elevated` | 1.49 | 3.04 | 2.45 | 3.04 |

Both values are the *lightest* on their existing hue that still clear 3:1
against `--kairos-elevated`, the tightest of the three grounds. Sixteen rules
read this token, most of them separators rather than control edges, so anything
darker than the floor is a cost paid on every list screen in every app for no
requirement. The floor is what is owed.

One token rather than a control-specific fork. Two tokens for one role is how a
vocabulary drifts, and the second one is always the one nobody updates.

The visible cost is that light-theme table row separators read distinctly
heavier — a ruled table where there was an airy one. Checked on
`Screens/Record list/Paykit` at 1280px in both themes: the hue is unchanged and
the panel's ink border still leads, so it still reads as a Kairos table. Dark
barely moved. This is the one change here a person will notice without being
told, and it is worth saying in the release note rather than letting three
teams each notice it separately.

The unplanned dividend is disabled controls. `.kairos-button:disabled` and
`.kairos-input-field:disabled` both draw their border from this token, so the
two-signal treatment in the section above got a findable edge out of the same
change — the second signal is now visible rather than merely present.

### What the new arrangements make visible

`Components/Button/Edges` is three arrangements, each aimed at one defect the
existing stories rendered and hid.

**The Matrix hid a broken left edge for three versions.** It renders all six
ranks in every state, which sounds like complete coverage and is not: a grid
centres each button in its own cell, so no two boxes ever share an edge and the
only comparison the defect lives in is never drawn. `tertiary` measured 64px
against everyone else's 84px and started its label 10px inside theirs, and the
Matrix showed that as six correctly-centred cells.

*One column, one edge* stacks the six left-aligned against a dashed guide.
Reverting task 3 moves the tertiary label from 72px to 62px and the ghost to
70px, three box widths where there was one, and the ragged edge is the first
thing on the page.

**The Matrix also hid a disabled state that was not one.** It has a Disabled
column, so a disabled ghost was rendered — a column away from the enabled ghost
it needed to be compared against. `opacity: 0.7` on a rank whose text is
already muted is not visible on its own; it is only visible next to the thing
it is 0.7 of.

*Each rank, both states* puts them adjacent, rank by rank. Reverting task 4
makes the ghost and tertiary rows read as one control printed twice.

**No story ever put a disabled rank 1 beside an enabled rank 2**, which is the
pairing the branding skill actually constrains and the one the flat opacity
inverted.

*Rank 1 disabled against rank 2 enabled* is that pairing and nothing else.
Reverting task 4 washes the primary to near-cream while the secondary keeps its
ink border, and the secondary reads as the stronger of the two.

The general point, which is the one worth keeping: rendering a component is
necessary and not sufficient. A defect that lives in the relationship between
two elements is invisible in any arrangement that does not place them together,
however many states are on the page. The arrangement decides what a reviewer
can see.

The same gap applied twice more in this change and was closed the same way.
`Components/Field/States` never rendered a field carrying a hint *and* an error,
which is the case the whole message-slot fix turns on. `Components/Button/In a
row` never put a borderless rank in an equal-width track, which is the case
`kairos-action-row--equal` broke. Both now do.

### Nothing was renamed, 0.3.1

Diffing every `.kairos-*` selector in `kairos.css` against `0.3.0`: 255 classes
before, 255 after, and the two sets are identical. No class was added, retired
or renamed, so there is nothing here for a consuming app to migrate and nothing
that changed name quietly.

Four tokens were added and none removed:

| Token | Why |
| --- | --- |
| `--kairos-field-gap` | Form density, the gap inside a field |
| `--kairos-form-gap` | Form density, the gap between fields |
| `--kairos-accent-disabled` | The disabled primary's fill |
| `--kairos-duration-none` | What every duration collapses to under reduced motion |

Every one of them is read by a rule. Adding a token nothing reads is the thing
`0.3.0` spent a release removing.

### Release note, 0.3.1

**Every form in every consuming app gets shorter, by about 20%.** Measured on
`Components/Field/A Form` at 1280px, before and after:

| | 0.3.0 | 0.3.1 | Change |
| --- | --- | --- | --- |
| One text field | 106.78px | 83.39px | 21.9% shorter |
| A five-field panel | 312.36px | 265.58px | 15.0% shorter |
| The page | 959px | 932px | 2.8% shorter |

A field spent 40 of its 107 pixels on two message rows that were usually both
empty. It reserves one now. Nothing about the API changed and no class was
renamed, so nothing breaks — but every form screenshot in Paykit, Mailkit and
Uptime is now out of date, and any layout tuned against the old field height
will have slack in it. Worth knowing before three teams each discover it.

The other change a person will notice without being told is that light-theme
table row separators read distinctly heavier. See the contrast section above:
`--kairos-border-subtle` drew the only boundary on two live controls at 1.49:1,
and lifting it to clear 3:1 lifts every separator that reads through the same
token.


## Guardrails, 0.3.2

### Six tokens nothing read, and what happened to each

The docblock on `tests/scale.test.mjs` opens by saying a token nothing reads is
a comment, and then the test below it checked a different property — that no
literal sits off the scale. Related, not the same. So the failure the file was
written to catch was never caught, and six tokens shipped unread.

The test now checks the property its own docblock describes: every token in
`tokens.css` is referenced by `kairos.css`, `base.css`, or a React module. The
old test was narrowed to geometry, type and motion, exempting colour because "a
colour token is legitimately read by an app rather than by this stylesheet."
That exemption was covering for a search surface that only read one file. Three
of the six dead tokens were colour.

| Token | Outcome |
| --- | --- |
| `--kairos-text-input` | `.kairos-input-field` and `.kairos-select` now read it |
| `--kairos-text-chip` | `.kairos-state-chip` now reads it |
| `--kairos-text-meta` | `.kairos-meta`, `.kairos-section-meta` and `.kairos-record-card-meta` now read it |
| `--kairos-text-on-dark` | Removed |
| `--kairos-accent-dim` | Removed |
| `--kairos-row-stripe` | Removed |

The three that were pointed at rules render identically, because each role token
is an alias of the exact scale step the rule already held. Nothing moved a
pixel. What changed is that the reason is now written where the value is:
`--kairos-text-input` is 16px because Safari zooms the page when a control under
16px takes focus, and a later pass tightening the type scale would have taken
`--kairos-text-lg` down without ever seeing that.

The three removals, each with the case for keeping it and why it lost:

**`--kairos-text-on-dark`** held `#fff7e8` in both themes — it does not invert.
The token that does is `--kairos-invert-fg`, and it is what every dark-ground
rule in the stylesheet reads. This was already flagged above as two names for
one value, waiting to drift the first time somebody moved one on purpose. The
role it could have named is text on a ground that stays dark in both themes, and
the system has no such ground carrying text.

**`--kairos-accent-dim`** was a 20%-opacity amber wash. The comment three lines
above it says full-saturation amber is a fill for actions and active
navigation, and `.kairos-nav-link[aria-current='page']` takes the full value.
A translucent variant is a second amber signal, and it would have been the
fifth thing on a table row that says "this one" — after hover, selection, the
separator and focus.

**`--kairos-row-stripe`** named a zebra stripe with no rule anywhere. Striping
answers the same question `--kairos-border-subtle` already answers on every row,
and after that token lifted to clear 3:1 it answers it more strongly than
before. Two answers is worse than one: a striped row under hover and a plain row
not under hover would land at similar weights, so the state that matters gets
harder to see, not easier. Bringing it back is a design decision with a story
attached, not a token restored quietly.

### The a11y gate was configured, not running

`.storybook/preview.tsx` has set `a11y: { test: 'error' }` since the workshop
was built. The addon draws a panel; only a runner turns a violation into a
failed build, and nothing installed ran one. So the strictest setting the
parameter has was on, and a story with an unlabelled image would have shipped.

`@storybook/addon-vitest` runs it now, under `npm run test-stories`. Chosen
over `@storybook/test-runner` because Storybook 10's own documentation treats
the Vitest addon as the path and the test-runner as what to use "if you cannot
use the Vitest addon", and because the addon also runs play functions — which
is the rendered-component testing this repo still lists as unbuilt. Proved by
adding a story with an unlabelled image: `image-alt`, one failed test, exit 1.

It is a separate script from `npm test` on purpose. The Node suite runs in
under a second with no browser, and making every commit wait on Chromium would
cost the fast loop that catches most of what gets caught.

Two Vite notes, both the same shape. `aria-query`, `lz-string`, `dequal` and
`pretty-format` are CommonJS and reach the browser through the a11y addon's
annotations; unbundled, the browser asks each for a named export a CJS module
cannot give and every story file fails to import before a test runs. They are
in `optimizeDeps.include` on the project rather than the root config, because
the project is what serves the browser. And there is no `vitest.setup.ts`:
since Storybook 10.3 the plugin provisions preview annotations itself, and a
hand-written `setProjectAnnotations` makes it skip that in favour of a list
that goes stale the first time an addon is added.

### `landmark-one-main` and `region` were never going to fire

The plan for this change assumed both rules fire on every component story as
fragment-rendering artifacts, and called for either a `<main>` in the decorator
or a written suppression. Neither is needed, and the reason is worth writing
down because the assumption is a reasonable one.

`region` is in the a11y addon's own `DISABLED_RULES`, with its own comment: in
component testing landmarks are not always present and the check causes false
positives. `landmark-one-main` matches `html:not(html *)` — the `html` element
and nothing else — and the addon runs axe with `include: document.body`, so the
only node the rule can match is outside the context.

A `<main>` decorator was written and measured: 30 tests passed before it and 30
after, in both directions. It was reverted. A fix that changes no result is a
fix for a problem you do not have, and it would have left the next reader
believing the landmark gate was live.

### What the a11y gate does not cover

Recorded in `preview.tsx` beside the parameter, and it is the reason
`tests/contrast.test.mjs` exists rather than being redundant with it.

axe ships exactly one enabled contrast rule, `color-contrast`, and it is WCAG
1.4.3: text against its background. There is no axe rule for 1.4.11 non-text
contrast. A border, a control edge, a focus ring and a chip outline are
invisible to it at any ratio — which is exactly how `--kairos-border-subtle`
drew the only boundary on two live controls at 1.73:1 through three releases
with a green workshop.

### Contrast is computed, not commented

Every contrast figure in `tokens.css` was correct and unchecked. A comment is
correct on the day it is written and silent every day after.

`tests/contrast.test.mjs` computes WCAG ratios from the token file and asserts
text at 4.5:1 and non-text at 3:1, in both themes, against all three grounds.
It resolves `var()` aliases and falls back to the light value for anything the
dark block does not redeclare, which is how the cascade delivers it and the
case a naive per-block lookup gets wrong.

Not sampled from a rendering. Sampling catches composition failures a token
pair cannot predict and needs a browser; computing from the file is cheap,
deterministic, and catches the class of failure that actually happened. Where a
composition is reachable and no story builds it, the pair is named by hand.

Every figure the comments assert was recomputed and every one matched: amber at
1.52 on cream and 11.67 on ink, `--kairos-border-subtle` at 3.52/3.72/3.04 in
light and 3.77/3.41/3.04 in dark, the disabled primary's label at 13.17 and
6.26. Nothing in this file was found to be lying.

**Floors compare against the unrounded ratio.** The first candidate written for
the fix below measured 4.4988 and displays as 4.50 — a value that fails WCAG
and passes a test that rounds first. Rounding is for a person to read.

### `--kairos-accent-on-light` lifted from #96690e to #8a600d

The one real failure the new test found. `.kairos-button--tertiary` takes this
token for its label and `.kairos-card` sets an elevated ground, so a tertiary
button inside a card is a composition all three apps can build. It measured
3.97:1 against a 4.5:1 requirement.

The alternative was forbidding the composition. Rejected: a rule that a card
may not contain a tertiary button is unenforceable across three repositories
and would be broken by the first person who had not read this file. The token
is one value in one place.

At #96690e the page read 4.60 and surface 4.86 — it passed everywhere a
reviewer would think to look, and failed on the one ground nothing rendered.
Same method as `--kairos-border-subtle`: hue 40deg and saturation 83% unchanged,
lightness alone moved, stopped at the lightest step that clears. Now 5.31 on the
page, 5.61 on surface, 4.56 on elevated. Amber-toned text and icons in all three
apps read slightly darker.

### Landing order

The plan noted this change would be red on arrival, since the unread-token
assertion and the `--kairos-border-subtle` assertion both describe failures that
existed when it was written, and asked for a choice between landing after
remediation or landing with those two skipped behind a pointer.

It landed after remediation, so neither is skipped. No assertion in this change
is skipped for any reason.

### `Foundations/Type` existed in the menu and nowhere else

The workshop's `storySort` has listed Introduction, Colour, Type, Geometry,
Elevation and Motion since the workshop was built. Two of the six existed.
Space, which did exist, was not in the list, so it sorted last by accident
rather than by decision.

Type is now built, and it reads its values out of `tokens.css` through custom
properties the way Colour and Space do, so a token change moves the page and
the page cannot drift from what it documents. All eight sizes are set in one
column — seven from the type scale block plus `--kairos-text-title`, which
sits with the roles because it is the Bebas size, and which is a step whether
or not it is filed as one. Five of the eight had never been rendered beside
each other, which is the only arrangement in which "is this a rank or a guess"
is a question you can answer by looking.

A second story shows the rule that gets broken rather than stating it: two
identical panels, Bebas on the page title in one and Bebas on everything in the
other. That second panel is not a caricature — it is what every heading class
rendered outside `.kairos-app-shell` until `0.3.0`, because the rule dropping
Bebas was scoped to the shell and a dialog is not inside one. A specimen that
only shows the correct case cannot teach anyone to spot the wrong one.

Introduction and Motion were removed from the sort order rather than stubbed.
Elevation is the stamp, and the stamp is a section of Geometry. An empty page
named in a menu is the same defect one line further along.

Two ledes on the Colour page had gone stale in the same commit that deleted the
tokens under them: the Text section promised "the value that survives an
inverted surface" and the Rows section promised "the optional stripe". The
swatches vanished on their own, because that page parses the token file. The
sentences did not, because prose is the part no parser reads.

### Breakpoints are constants, and all seven are load-bearing

**Constants referenced by convention, written at the foot of `tokens.css`.**
Forced rather than chosen: a CSS custom property cannot be used in a media
query, because the query is evaluated before the cascade resolves one. The
alternative is `@custom-media`, which needs a PostCSS build, and this package
has deliberately never had one — `dist/` is hand-edited source and the export
map points straight at it. A whole toolchain to name seven numbers is not a
trade worth making. The cost of the choice is that nothing enforces the list;
it is a register to check, not a guarantee.

There are seven boundaries, not nine widths. `max-width: 767px` against
`min-width: 768px`, and `max-width: 899px` against `min-width: 900px`, are each
one boundary written as its two sides, which is correct rather than duplicated.
Thirteen width queries across those seven, plus `pointer: coarse`,
`prefers-reduced-motion` and `print`.

**Five classes had no story, not seven.** An earlier pass counted by grepping
`stories/` for CSS class names, which misses every class a React component
emits: `.kairos-dialog-actions` comes from `ConfirmDialog` and
`.kairos-toast-region` from `Toast`, and both are rendered by
`Components/Feedback`. The five genuinely uncovered were
`.kairos-filter-bar-search`, `.kairos-filter-bar-action`, `.kairos-login-grid`,
`.kairos-kicker` and `.kairos-desktop-only`. `Screens/Record list/Filtered` and
`Screens/Sign in` cover them now, and every breakpoint rule in the stylesheet
has something that renders it.

**The collapse was measured and there is nothing to collapse.** Each boundary
was probed either side in a real browser — Chromium against the built workshop,
reading computed style and geometry rather than reading the CSS:

| Boundary | What changes across it, measured |
| --- | --- |
| 420 | Dialog actions `row` → `column-reverse`, height 36px → 84px |
| 520 | Filter search `grid-column: auto` → `span 2`, width 221px → 455px |
| 640 | Equal action row 1 column → 2, height 84px → 36px |
| 768 | Main padding `20/16/96` → `28/28/104`; kicker `none` → `inline-block`; filter action gains its 23px label offset and stops being full-width |
| 900 | `desktop-only` `none` → `block`; the sidebar appears and main narrows from 899px to 656px |
| 980 | Login grid 1 column → 2 |
| 1200 | Main padding `32/48/48` → `48` |

Every one fires, and no two fire on the same thing. So the smallest set that
keeps every layout correct is the set that is there.

The obvious candidate was folding 420 and 640 into 520, since three phone-range
boundaries within 220px of each other is the shape of eleven tracking values
before they were a scale. Both were tested by injecting the collapsed rules into
the running workshop and measuring, and both were rejected on the numbers:

- **420 → 520 is a regression.** The dialog's two buttons measure 87px and
  161px. With the 12px gap that is 260px, and they sit in a row with 170px to
  spare at 430px wide. Collapsing to 520 stacks them from 421px to 520px and
  doubles the row's height from 36px to 84px, on exactly the screens with the
  least height to spend.
- **640 → 520 is not a regression, it is a different design.** Between 521px
  and 640px it would put two 219–274px buttons side by side where there is now
  one full-width column. Nothing breaks at that size. But the current rule is a
  decision — an equal-width action row is one column on a phone — and swapping
  it is choosing a different layout, not preserving the one that is there. The
  task is to reduce the set while every layout stays correct, and this does not
  meet that.

Worth noting what the filter bar does instead, because it is the alternative to
all of this: `grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px),
1fr))` reflows it from one column to four across seven different widths without
a single media query. Its one breakpoint at 520 exists only to undo a
`grid-column: span 2` that has nothing to span in a one-column grid. A system
built that way needs fewer named widths because the content decides. That is a
larger change than this one and it is not started here.

**The workshop viewports were replaced.** 320, 720, 1024 and 1440 were the
widths the system makes promises about, which is not the list of widths it
behaves differently at. 720 sits between 640 and 767, so it renders three
boundaries identically to 660 or 700, and nothing in the set landed either side
of 420, 520, 900 or 980 — four boundaries could have moved and no viewport would
have shown it. The eight now sit one pixel under a boundary or just over it, so
stepping between neighbours is the boundary crossing and nothing else.

### Release note, 0.3.2

**No runtime behaviour changes and no class renamed.** Three things a consuming
app will see:

Amber-toned text and icons read slightly darker in light theme.
`--kairos-accent-on-light` moved from `#96690e` to `#8a600d` so a tertiary
button inside a card clears 4.5:1 rather than 3.97:1.

Three tokens are gone: `--kairos-text-on-dark`, `--kairos-accent-dim` and
`--kairos-row-stripe`. Nothing in this package read any of them, and nothing in
Paykit, Mailkit or Uptime is known to — but an app that did will get an
unresolved `var()` rather than a build error, so it is worth a grep. Each has a
replacement or a reason above.

Nothing else moves. `--kairos-text-input`, `--kairos-text-chip` and
`--kairos-text-meta` are now read by the rules that were holding their values
literally, and each role token is an alias of the exact step the rule already
had, so every one of those renders identically.

For anyone working on this repo rather than consuming it, the change is that
four rules it states about itself are now checked by something that runs, and
they run on a pull request rather than after the merge.

## Table behaviour, 0.4.0

[ADR 0006](adr/0006-take-table-behaviour-from-tanstack-table.md) is the
authority for the dependency, under the principle in
[ADR 0005](adr/0005-buy-behaviour-and-build-appearance.md): buy behaviour,
build appearance.

### What was bought

`DataTable` runs on TanStack Table. `@tanstack/react-table` is an optional peer
dependency, so an app importing `Button` installs nothing and an app importing
`DataTable` installs one package.

The library was adopted on one condition, checked rather than assumed: no
`kairos-*` class had to change to accommodate it. None did. Every element and
every class in the rendered table is still this package's — the library holds
the row model and the state and emits no markup and no CSS. A required class
change would have been the signal that it is not headless and that this was the
wrong change.

Four things the registry did not have arrive with it, each off by default and
each behind one prop: paging at 25 rows, row selection, a search term, and
hideable columns. The registry had no pagination class in 197 classes, and
every list fixture in the workshop held five rows, which is why a business with
three hundred invoices got three hundred rows and nobody could see it.

### What was kept

**`compare` is registered, not replaced.** Blanks sort last in both
directions. That is a defect this repo already found and fixed in Paykit, where
a descending sort on a column with blanks put a block of dashes at the top, and
the library's default comparator would have reintroduced it. `sortRows` and
`nextSort` are still exported and `tests/sort.test.mjs` passes unchanged.

**The three-state sort cycle is ours.** Ascending, descending, then back to the
screen's default. The library's own toggle is a two-state flip, which leaves a
reader who sorted by mistake no way back short of reloading. The default column
is the exception and has two states, because the third would be the state it is
already in — and pressing a column the screen already sorts descending now
reverses rather than appearing to do nothing, which it used to.

**`ColumnRole` is ours.** The library knows about tables and nothing about a
record card, and the card is half of what `DataTable` is for. A column still
declares its role once and that declaration still drives the table, the card,
and the order.

**Selection is a table capability, not a column.** A `selectable` prop rather
than a column the call site declares, because a call site that can declare a
selection column can also declare two, or put it last.

### What the selected-row bar is and is not

`kairos-bulk-bar` states the count and holds a slot. It ranks nothing and
arranges nothing. Action composition is `ActionSet`, arriving in 0.5.0 under
[ADR 0008](adr/0008-compose-actions-through-a-component.md), and it renders
into this slot. A bar that composed its own buttons would have been a second
action pattern beside the one the registry is about to standardise on.

`--kairos-row-selected` and `.kairos-table tbody tr[aria-selected='true'] td`
both shipped in 0.1.0. Nothing ever set that attribute, so a selected row could
not exist and the ground never painted. That rule is unchanged; it now has a
setter.

### What the workshop found

**The segmented filter never fitted the filter bar.** `.kairos-segmented` is
`inline-flex`, which sizes to its segments everywhere except inside a grid,
where a grid item stretches to its column instead. A track in
`.kairos-filter-bar` is around 190px and three segments need around 230, so the
control shipped stretched *and* squeezed: a box wide enough for six segments,
with "Settled" wrapped onto a second line inside it. `justify-self: start` stops
the stretch and `min-width: max-content` above 768px stops the squeeze. The
label-row offset that `.kairos-filter-bar-action` carried as a literal is now
`--filter-label-offset`, read by both controls that need it.

**Two stories labelled a menu twice.** `OverflowMenu` builds its trigger label
as `Actions for ${label}`, and two call sites passed `Actions for INV-0042`,
which read as "Actions for Actions for INV-0042" to a screen reader.

### Release note, 0.4.0

**Breaking: `DataTable` needs `@tanstack/react-table` installed.** One command,
and only for apps that import `DataTable`.

**Breaking: a table pages at 25 rows unless told otherwise.** A table that
wants what it had takes `pageSize={rows.length}`. The migration note in
[adoption.md](adoption.md) gives the one line.

`columns` arrays do not change. `Column<Row>` is now `ColumnDef` with the six
Kairos fields folded over it, so a column can carry `size`, `filterFn` or
`enableHiding` as well — and nothing has to.

Selection below 768px is a known gap. A record card carries no checkbox,
because what a card renders is the `record-card` contract and this change does
not touch it. A phone reader can sort, page and search a list but not select
from it.

Paykit, Mailkit and Uptime were not migrated. Each pins a version and moves on
its own schedule.

## Action composition, 0.5.0

[ADR 0008](adr/0008-compose-actions-through-a-component.md) is the authority
for the component and the skill edit;
[ADR 0007](adr/0007-take-menu-and-overlay-behaviour-from-radix.md) for the
dependency, under [ADR 0005](adr/0005-buy-behaviour-and-build-appearance.md).

### The dependency

`radix-ui` replaces the single `@radix-ui/react-dialog` entry as an optional
peer dependency. It is the one thing a consumer has to do by hand on the way to
this version: install `radix-ui` and drop the old package. Nothing else in the
upgrade needs a change at a call site.

It now carries five components rather than one. `Dialog` and `ConfirmDialog`
were already on it; `OverflowMenu` moved onto `DropdownMenu`, and `Select`,
`Tooltip` and `Popover` arrive on their own primitives. Three of the five
surfaces already had Radix installed for the dialog and had built nothing else
with it, which is the gap this closes.

### What was bought, and what it retired

`OverflowMenu` went from 260 lines to 147. Deleted, not kept as a fallback: the
portal, the `position: fixed`, the `getBoundingClientRect` on open and again on
scroll and resize, and the flip when the space below ran short. Two positioning
strategies in one component is how the wrong one ships.

What that bought is behaviour the hand-rolled version never had — typeahead,
arrow navigation that wraps, Home and End, and a trigger that opens on
ArrowDown onto the first item.

What it retired is a defect whose fix was a rule nobody could enforce.
`.kairos-overflow-menu` no longer declares a `position`, so an app stylesheet
re-declaring it as `absolute` styles the menu and cannot move it. The manifest
row that warned about that rule, and the branding skill's paragraph instructing
an agent to hand-roll the portal, both went with it.

The z-index stayed on our class, and that was measured rather than reasoned
about. Moving it onto Radix's wrapper computed as `z-index: auto`: Radix reads
the value off the content element and writes it inline onto the wrapper, and an
inline value beats a stylesheet rule about the wrapper. So the stylesheet stays
entirely ours, with no Radix attribute selector in it.

### What was kept

**Every class, and every element under it.** `kairos-overflow-menu`,
`kairos-overflow-trigger`, `kairos-overflow-item` and both `--destructive` and
`--divided` all still appear in the rendered output. An item is still a
`<button type="button" role="menuitem">`, or an `<a role="menuitem">` when it
carries an `href`, which needed `asChild` rather than Radix's own `div` —
`.kairos-overflow-item` sets `border: 0`, `background: transparent` and
`font: inherit`, three declarations only a button needs and which a div would
have made dead.

**The native `<select>`.** `Select` does not replace it and is not meant to.
Ten options or fewer, the native control stays: on a phone it opens the platform
picker, it works before hydration, and it costs nothing. Ten is the boundary,
exported as `FILTER_THRESHOLD` so the manifest and the component cannot drift.

**`ConfirmDialog`.** `ActionSet` gates every destructive action through it
rather than growing its own confirmation.

### The component, and the rule it replaced

`ActionSet` composes a screen's actions from named slots. The branding skill's
Action Hierarchy kept its five ranks — they explain why, and reasoning is the
thing an agent cannot recover from reading a type — and lost the eight rules
under them, in this release rather than a later one. A component enforcing a
rule and a document separately stating it are two sources of truth, and the
document goes stale first, which is exactly what had happened to the row-menu
paragraph.

Three departures from ADR 0008's shape, each taken at review rather than
assumed: a dialog footer has no menu and no destructive slot, an action can
navigate as well as run, and a disabled action renders unavailable rather than
vanishing.

`destructive` is a property rather than a rank. Given a slot beside primary and
secondary it produces a red Delete next to Save; carried on the action, it
forces the action into the menu, sorts it below a rule, and gates it behind a
confirmation. No ranked slot accepts one, in any context.

### What the render found that the review had not

**A set that can open a menu has to name what it acts on.** `OverflowMenu`
takes a required `label` so that six identical triggers down a table are six
controls a screen reader can tell apart. A component taking a screen's actions
without one would have reintroduced that defect a layer up, so `label` is
required on `page`, `row` and `card`.

**A dialog opened from a menu item lost focus entirely.** Measured, not
guessed: the focus sequence ran menu item, dialog close button, and the trigger
at no point at all — Radix's own restore to the trigger loses to the dialog's
focus scope, which mounts first. `Dialog` had nothing outside an overlay left to
remember and returned focus to `<body>`, so a person who cancelled a deletion
was put back at the top of the page. `Dialog` now takes an explicit
`restoreFocusTo`, `ConfirmDialog` passes it through, and `ActionSet` fills it
with the same ref it hands `OverflowMenu`'s new `triggerRef`.

### Minor rather than major

Checked against the two apps that depend on this package rather than assumed.
Neither writes a stylesheet rule about `.kairos-overflow-menu`, and Uptime's one
call site passes `label` and `items`, both of which are unchanged. Both pin
`^0.2.x`, so neither is carried into this version by a range.

No prop was removed, no class was removed, and no element under a class
changed. The peer dependency swap is the only manual step, and it is one line in
a `package.json`.

### What did not happen here

Paykit, Mailkit and Uptime were not migrated. That was a non-goal, and it stays
one: a package that changes its consumers in the same release as itself has no
way to tell which half broke something.


## Stronger gates and the copy field, 0.7.0

Two roles Mailkit had built for itself, taken into the registry as it adopted
the package. Both were found the same way: not by reading Mailkit's stylesheet
for drift, but by trying to replace a Mailkit screen with registry components
and finding the screen could not be built.

### A confirmation is one gate at three strengths

`ConfirmDialog` asked for one click. Mailkit asked for three different things
depending on what was about to happen, and it was right to: purging a public
image, revoking a key every application is using, and releasing a usage
reservation whose SMTP outcome is unknown are not one risk with one answer.

So the gate grew two optional requirements rather than the registry growing a
second dialog.

| Prop | Asks the person to | Reach for it when |
| --- | --- | --- |
| — | read | The consequence is one record on this screen |
| `typeToConfirm` | name the record | The consequence reaches past the screen |
| `requireReason` | account for it | The action lands in an audit trail |

The strengths are about what the person does, not how loudly the dialog is
painted. A louder dialog asking for the same single click is a warning, and a
warning is what people click through. Typing the record's own name is the one
thing that is evidence the right row was read — which is the failure a list of
near-identical records actually has, and the failure a second click cannot
catch.

The gate is deliberately not free. `typeToConfirm` on everything is
`typeToConfirm` on nothing, because a person who types a name eight times a day
is copying characters rather than reading a consequence. The manifest row and
the prop's own docblock both say where the line is, because that is what an
agent about to add the prop is reading.

**Matched trimmed and case-insensitively.** The expected string is printed in
the dialog's own label, so the person is copying it off the screen; a copy that
fails on a trailing space, or on `PURGE` against `purge`, is a requirement the
prompt never stated. Mailkit had already settled this and had a test for it.
The test came with the logic.

**`confirm.ts` sits beside the component, not inside it.** Same shape as
`sort.ts` beside `DataTable`: it is the part of this component that decides
whether something irreversible happens, and it is plain string logic, so it is
testable without a renderer. `tests/confirm.test.mjs` is four assertions and
covers the empty gate — which is what every existing call site passes, and what
would have turned every plain confirmation in every app into one that can never
be confirmed.

**`onConfirm` grew an argument rather than a second callback.** A handler taking
fewer parameters assigns to one taking more, so every existing `() => void`
still type-checks and no call site changes.

**Pending and unsatisfied are different states on one button.** This is the only
component in the package that can be in either, and conflating them is the
defect the button's `loading` state was built to prevent. Unsatisfied is
unavailable and takes the two disabled signals; pending keeps the rank, the box
and the tab stop, because `disabled` at the moment the answer arrives drops
focus off the control the person just pressed Enter on. A contract test asserts
that `disabled` never carries `pending` here.

### The gate belongs to `ActionSet` too

A destructive action's placement, ordering and confirmation are `ActionSet`'s
decisions, so its gate has to be as well. Without the two props on
`Destructive`, an app needing a typed confirmation on a row action had to go
around `ActionSet` and assemble an `OverflowMenu` and a `ConfirmDialog` by
hand — and a call site that has gone around that component is a call site none
of its types reach, which is the standing risk its own docblock names.

`DestructiveAction.onSelect` grew the same argument `onConfirm` did, and for
the same reason: a handler taking fewer parameters assigns to one taking more.
The type tests assert both — a handler ignoring the details, and one
destructuring the reason out of them — because the claim being made is that no
existing call site changes.

### `CopyField`, because a read-only value is not a disabled input

Every Kairos app that shows a technical value had built this. Mailkit's was
`CopyableField`, 80 lines, with the geometry in a `style` prop and the copy
button absolutely positioned over the top-right corner of the value.

The overlay is the part worth recording, because it is the obvious
implementation and it costs exactly the two things the pattern is for. It
covers the end of a short value and the start of a scrolled one, and its target
has to shrink to fit inside the box it is sitting on — Mailkit's was 24px
against a 44px minimum. So the control takes its own grid column: the value
keeps its full width and the button keeps a real target.

Three smaller decisions:

- **It scrolls sideways rather than wrapping.** A DKIM value rewrapped at the
  panel's width cannot be compared character by character against the record in
  the registrar's panel beside it, which is the one task this element exists
  for. `multiline` switches to `kairos-code-block` for values with meaningful
  line breaks.
- **The scroller is focusable.** A region a mouse can scroll and a keyboard
  cannot is WCAG 2.1.1, axe fails it by name, and the story suite caught it on
  the first run. `tabIndex` is the whole fix; the global `:focus-visible` rule
  supplies the ring.
- **The copy is announced, not only drawn.** An icon changing to a tick is
  nothing a screen reader reports, and the person who most needs telling is the
  one who cannot see it. The status line holds its row either way, so
  confirming a copy moves nothing. Where the clipboard is refused outright — an
  insecure origin, a policy — it says so, because there is nothing to retry and
  the value can still be selected by hand.

The control is a control at rest. Hover does not exist on a phone, does not
appear in the screenshot attached to a support ticket, and cannot be described
to whoever is standing at the registrar's control panel.

### Minor rather than major

No prop was removed, no class was removed, no element under an existing class
changed, and `onConfirm`'s new argument is optional to receive. `ConfirmDialog`
gains the pending treatment on its confirm button, which is a behaviour change
and a fix: it previously swapped the label to `Working…`, which measures its own
content and grows the button under the pointer still on it.

### What did not happen here

Mailkit was not migrated in this release. It is the app that found both of
these, and its adoption lands in its own repository against a published
version, so there is still a way to tell which half broke something.

### `Ranked` was a fork of `Button` living inside `ActionSet`

`ActionSet` wrote the button classes itself, against a rank-to-modifier map of
its own beside `Button`'s identical one. Two copies of one mapping is a defect
waiting for a sixth rank, but it cost nothing visible until a declared action
needed to say it was in flight — at which point the pending state was already
built, one file away, and unreachable from the component every screen composes
its actions through. An app hitting that goes around `ActionSet`, which is the
one outcome its own docblock is written to prevent.

So the button branch renders `Button`, and `RunAction` grew `pending` and
`pendingLabel` to reach it. The emitted class strings are unchanged, which the
`ActionSet` stories assert exactly rather than by pattern.

**Only a ranked action can be pending, and the type says so.** A menu item
cannot: choosing one closes the menu it was in, so there is nothing left on the
screen to put the state on. That is a real constraint rather than a gap — an
action whose progress the person needs to watch has earned a button.

## A switcher top bar keeps its brand, 0.7.1

`.kairos-topbar-brand` was hidden above 900px unconditionally, and that is
right for the bar it was written for: the mobile row beside a sidebar, where
the sidebar's own plaque carries the brand two hundred pixels to the left.

It is wrong for `--switcher`, which is the top bar of a shell that has *no*
sidebar — a control plane, a client portal. There, nothing else on the page is
carrying the mark, so the desktop view of an entire surface rendered with no
Kairos on it. Found by looking at Mailkit's client portal at 1280px during its
adoption; the phone view was correct, which is why the rule had survived.

One selector, scoped to the variant. Nothing else moves, and the mobile row
still hides its brand on desktop.

## The five things an app was still writing itself, 0.8.0

Paykit's adoption is the first one that went all the way down: its stylesheet
came off 3,820 lines, its local `ui/` components were deleted, and its money
and date call sites were routed through the formatters. What was left at the end
was a list of five things the app could not get from the package, written down
in its own repository as `docs/kairos-design-gaps.md` so they could be closed
here rather than quietly becoming permanent.

They are closed here. An app carrying a documented list of registry gaps is a
fork with a reading list attached, and the app that wrote the list is the only
one that knows what is missing.

### `kairos-figure` did the nowrap nowhere

The class the manifest documents as "money and any figure that must not break
across lines" had no base rule. What shipped was three table-scoped selectors,
and the nowrap among them was spelled `.kairos-table td.tabular` — a name that
predates the vocabulary and that the manifest never admitted to.

So a figure outside a table got neither the tabular numerals nor the nowrap.
`base.css` sets `overflow-wrap: anywhere` on `p`, `li`, `td`, `th`, `dd` and
`dt`, which is right for prose and puts `00` on its own line under
`TTD 41,800.` — and every figure on a record card, in a definition list, and in
a summary row is one of those elements. On an invoice two lines read as two
numbers, which is commercial risk rather than a layout complaint.

`.kairos-figure` is now unscoped and carries all three declarations; the
`.tabular` pair is retired. `overflow-wrap: normal` is the half that gets left
out, and it is the half that matters: the space after the currency code is
already non-breaking, which stops a break *there* and says nothing about a
break inside the digits.

### The print block left a dark-theme reader with a blank sheet

The registry's print rules painted the shell white and left the tokens wherever
the theme had put them. A reader on the dark theme printed bone text onto a
white page.

The obvious fix is a forced-light palette re-declared inside `@media print`,
which is about fifty lines of hex kept in step by hand — and the next colour
token added to the light block would simply be missing from the paper copy,
silently. So the dark palette is wrapped in `@media not print` instead. `:root`
is already the light values, so with the overrides out of the cascade on paper
they stand on their own, and a token is on paper the moment it is on screen.
There is nothing to keep in step.

Two things follow the palette over. The lockup cannot: it is two files rather
than one mark in two colours, so `kairos.css` turns it back with doubled
selectors that clear the `[data-theme='dark']` block's own. And the chrome goes
— sidebar, bottom nav, filter bar, pager, bulk bar, buttons, menus, the
selection and column cells. A print is read by an accountant, a bank, or the
owner in six months; none of them can press `Next`.

**Paper is not a phone.** A sheet is about 739px across once the margins are
off it, which is under the 768px table-to-card boundary — so a printed report
came out as the phone card list, and the payments report lost a column on the
way to it. `kairos-desktop-table` and `kairos-record-list` are a matched pair
on screen and they stay one on paper: the table prints and the cards do not.
This is the width no media query can see, which is why it is answered here
rather than by adding an eighth breakpoint.

### `PageHeader` did not render the kicker

`kairos-kicker` has been in the manifest and in the stylesheet throughout, and
the component rendered the title, the description and the actions — nothing
above the title. The kicker has to sit inside `kairos-page-header-body`, which
is a place a call site cannot reach from outside the component, so Paykit kept
a whole second `PageHeader` for the sixty-six screens that name a parent.

The drift was already visible in this repository, in the one story that wrote a
kicker by hand: two elements above the header instead of one inside its body,
and the anchor carried `kairos-kicker-link` without `kairos-kicker`, so it took
the underline and missed the eyebrow rank the underline is added to.

`kicker` and `kickerHref` now sit on the component. `kickerAs` renders the
anchor with the router's own link, because the default `<a>` is a full page
load in a routed app — a component rather than a node, since the class list
belongs on the anchor itself and a finished node handed in would be deciding it
at the call site again. `EmptyState` takes a node for the opposite reason: an
action is whatever the surface has, and three of the five have no router at
all.

The kicker is also why no screen needs a `BACK TO …` button. Navigation between
pages is a link, and a bordered button in the header spends one of the two
secondary action slots doing a link's job.

### The two short form controls had no names

`Textarea` sat under "Not yet built" for three versions on the grounds that it
is not an overlay and claiming it would have grown a component for no reason.
The reason arrived when a consuming app wrote it: `kairos-input-field` has
styled a textarea since the port and `Field` has taken one through its render
prop, so the app that needs it writes the same eight lines everyone else does.

The native select had no row at all, which is worse, because the manifest is
explicit that ten options or fewer should stay native — it opens the platform
picker on a phone, works before hydration, and costs nothing — and gave that
case nothing to call. `Select` is the other chooser, the combobox past ten. So
every app hand-assembled `Field` around `kairos-select-wrap` around
`kairos-select`, and the wrapper is the part that gets left out; without it the
caret is gone.

Both live in `Field.tsx` beside `InputField`, because four labelled controls
are one family and a file each would say they were four.

### A keyboard user could not see where they were in a combobox

`.kairos-combobox-filter:focus-visible` set `outline: none` and put nothing in
its place — no visible focus on the one control in that menu that is typed
into, WCAG 2.2 SC 2.4.7. The reason the outline was cancelled is real: the menu
clips to `overflow: hidden` over 4px of padding, and the global ring sits 2px
off the element at 2px wide, so a ring around a full-width filter is drawn into
the clip.

`.kairos-combobox-item[data-highlighted]` marked the keyboard position with
`--kairos-row-hover`, which is 1.02:1 against the menu's surface on the light
theme. Fine as a pointer hint, where the pointer is already the position; not a
position a person can see.

Both now draw the two-tone stamp as inset shadows — ink at the boundary, amber
just within — where nothing crops them. This is the one menu in the package
with the problem, and the asymmetry is Radix's: `DropdownMenu` moves DOM focus
onto the item, so an overflow item picks up the global ring for free, while
`Select` keeps focus on the filter and publishes the position as an attribute
only. The attribute now draws the ring the focus it stands for would have.

### Thirteen classes that were filed in the wrong repository

Paykit's remaining `paykit-` rules each carried a comment explaining why the
registry had no name for the role. Reading them together, most of the
explanations were about the registry rather than about Paykit: none of the
rules held a value of its own, none was wired to Paykit's state, and the role
each named was one any Kairos app would want.

So `kairos-ruled-top`, `kairos-quoted`, `kairos-inset`,
`kairos-label-value-grid`, `kairos-prewrap`, `kairos-settled-text`,
`kairos-count`, `kairos-centred`, `kairos-centred-panel`, `kairos-side-rail`
and `kairos-thumb` are registry classes, with `kairos-stack--start`,
`kairos-stack--end`, `kairos-field--narrow` and `kairos-select--wide` as
modifiers on the blocks they only make sense on.

`kairos-select--wide` is the one worth naming separately. Paykit was getting it
with `.paykit-company-switcher .kairos-select { min-width: 200px }` — an app
rule reaching into a registry class, which is how a registry class ends up
meaning two things in two apps.

A fourteenth turned out not to exist: `paykit-choice-box` was a duplicate of
`.kairos-choice-row input`, declaration for declaration. The app had rewritten
a rule it was already getting, which is the failure mode this whole exercise is
about.

### Minor rather than major

No prop was removed and no documented class was removed. `.kairos-table
td.tabular` and its `th` pair are gone, and they were never in the manifest and
are written by no app — Paykit's only reference to the name was the comment
explaining that it was the wrong one.

The forced-light print palette is the one change with reach beyond a call site:
a surface that was somehow relying on dark tokens on paper is not, any more.
That was the defect.


## The composition an app could not get from the package, 0.9.0

Two apps on this registry, both following the branding skill, shipped sign-in
screens that did not look like each other. Neither had done anything wrong: the
lockup, the fields, the button and the classes around them were all registry
vocabulary, used as documented. What differed was the arrangement, and the
arrangement was the one thing the package did not ship.

Five divergences came out of one screen. Mailkit sized the lockup at the 190px
`kairos.css` sets; Paykit's own `BrandLockup` passed `width: 260px` as an inline
style, which outranks a stylesheet from a place the stylesheet cannot answer.
Mailkit reserved a single error row; Paykit rendered a danger banner that only
appears on failure, so its button sat at two heights. Mailkit put the theme
toggle inline under the form; Paykit rendered a global floating one on every
page. Mailkit put the fields on the page; Paykit put them in a panel. Neither
wrote `--one-message`, so on both screens every field reserved a hint row it
could never fill.

The same thing had happened one level up, and had been invisible for longer.
`AppShell` existed as `stories/screens/Shell.tsx` — a complete, correct frame
that lived only in the workshop while both apps kept their own copy. Paykit's
sidebar rendered one lockup variant instead of the pair, so the mark went
invisible against its own plaque in one theme. Paykit's sidebar footer had no
`ThemeSetting` at all, which is what the global floating toggle was
compensating for. Paykit's `<main>` dropped `kairos-view`, so its pages measured
wider than Mailkit's on every screen.

None of that is catchable by a component story. Looking alike is a property of
the composition, and the registry was shipping parts and a picture of the
composition rather than the composition.

### The screen story now renders the shipped code

`Shell.tsx` and `SignIn.stories.tsx` no longer assemble anything out of raw
classes. They import `AppShell` and `AuthScreen` from `dist/react` and pass
props. A screen story that builds its own markup asserts that the markup it
wrote renders, which is a fact about the story; there is no arrangement of
class names it can fail on, because every arrangement is valid vocabulary. The
story is only evidence about the apps if it is the same code as the apps.

`Shell.tsx` keeps its flat `nav` array, because grouping a list is a shorthand
worth having in a story and not worth shipping. Everything structural under it
comes from the package.

### The sign-in form takes the panel

Paykit's spelling wins, against the composition the old story showed. The
manifest already ranks `--kairos-shadow-card` at 6px as "a panel, and a filled
button under the cursor", so a panel that stamps is what the registry
documents; a sign-in is the one screen that is a single object on an otherwise
empty page rather than a region of a composed one, which is the case the rank
is for.

Recorded because two other places in this repo argue the opposite in passing.
The comment over `.kairos-panel` in `kairos.css` says a panel is the page and
should not stamp, and `Panel.tsx`'s docstring opens "A bordered container. No
shadow." Both describe a rule the rule under them does not implement —
`.kairos-panel` has carried `box-shadow: var(--kairos-shadow-card)` throughout.
The manifest and the stylesheet agree with each other and the two comments are
stale. They are left alone here rather than corrected in a change about
composition, because editing either one invites a later agent to "fix" the
declaration to match the prose and restyle every panel on five surfaces.

### `BrandLockup` takes no size

There is no `width` prop and no `style`. Size belongs to the context the lockup
is in, and `kairos.css` already sets it per context — `min(190px, 70%)` under
`.kairos-auth-header`, 32px under `.kairos-topbar-brand`. The prop existed in
Paykit's copy and is the entire reason the two sign-in screens had different
logos, so shipping it here would ship the defect to three more surfaces.

Both variants render with the same `alt` and neither is `aria-hidden`. Paykit's
copy marked the dark one decorative, which leaves the visible logo unnamed for
exactly the reader on the dark theme. The rule was already written over
`.kairos-lockup` in `kairos.css`; nothing enforced it, because no component
owned the pair.

### `AuthForm` owns the error row

It takes `error` as a value and renders the row itself, rather than accepting a
row the call site composes. The row is reserved whether or not it carries a
message, and `--one-message` is only allowed to strip the per-field hint rows
*because* that row is reserved. Handing a call site both halves means a screen
can take the class and skip the row, which is the arrangement where a refused
sign-in moves the button out from under the thumb reaching for it.

The submit button and anything after it are slots for the same reason the order
is fixed: fields, message, button, footer is the order the guarantee depends
on.

### One theme control, decided by width

`Sidebar` renders `ThemeSetting` in its footer by default and `AppShell` wraps
the floating `ThemeToggle` in `.kairos-mobile-only`. That pairing is the whole
policy: above 900px the sidebar's control is visible, below it the sidebar is
gone and the floating one takes over, and neither width has two.

`AuthScreen` carries an inline toggle because a signed-out screen has no shell
and no settings row, which is the case `--inline` was added for. An app that
renders its own floating toggle globally has to turn that one off, and the prop
says so.

`mobileThemeToggle` exists for the app that gives a phone a real settings
screen — Mailkit's `/more` carries `ThemeSetting`, which is the placement the
pattern asks for first, and a floating toggle beside it is the same control
twice.

### The theme toggle is 44px, and not behind a flag

Its padding drew a 38px box. The branding skill's floor for a tap target is
44px in both dimensions, so it was short in one of them on every screen it
appeared on, and it appeared on the screens least able to afford it: a customer
opening a quote on their phone to accept or decline it, a return from a payment
gateway, a not-found, a sign-in, Ricardo's card.

Two narrower fixes were considered and both are worse.

A `--theme-toggle-height` hook, mirroring `--button-height` on the button,
moves the decision to every app that consumes this one. Card would have been
the only caller that ever set it, which leaves the same defect on every other
surface and calls it configuration.

A `@media (pointer: coarse)` guard is more principled and less checkable. It
does not fire reliably on a touchscreen laptop, and it is invisible to whoever
opens the preview on a desktop, sees 38px, and cannot tell whether the fix
landed. A rule you cannot check by looking is a rule that rots.

So it is unconditional, and the reason it can be is that no pointer-driven
screen renders this class. `AppShell` wraps it in `.kairos-mobile-only`; above
900px the sidebar's `ThemeSetting` is the control and it is a `Segmented` in a
settings row. A toggle hung beside a shell is hidden outright. Every remaining
placement is a screen with no chrome, which is a phone. `contract.test.mjs`
asserts each of those, so the day one of them changes, the height gets
reconsidered rather than silently kept.

## Brand, 0.16.0

0.16.0 takes the look of **Kairos design brief v1** (approved 17 November 2026)
into the package. The brief is now the source of truth named at the top of
`tokens.css`. It describes the company's brand surfaces, the website first; the
apps keep their shape. Three ADRs carry the larger calls:
[0012](adr/0012-switch-the-brand-scale-on-at-the-root.md),
[0013](adr/0013-give-decorative-hairlines-their-own-token.md) and
[0014](adr/0014-rename-a-role-and-keep-its-old-name.md).

### The light palette already was the brief

Page `#fff8eb`, card `#ffffff`, ink `#16110b`, ink-2 `#473728`, ink-3
`#79624a` and highlight `#ffc247` are the 0.14 light values, under other
names. One existing value moves: `--kairos-accent-hover` becomes the brief's
highlight-strong, `#ffb627` (was `#e6a92d`; ink on it 10.70:1). The roles 0.14
lacked are new tokens: band, tint, picked, tick, placeholder, error, on-error,
rule, rule-frame and the soft shadow colour. Every brief colour is written as
its approved hex, never the oklch the brief's stylesheet carries, because the
contrast suite computes from hex. The hairlines and the soft shadow colour
stay `rgba()`, as the brief has them: they are decorative, never paired for
contrast, and have to read the same on cream, white and both greens.

### Renamed roles keep their old names

Nine roles take the brief's name, and the 0.14 name stays as an alias:
`page` (`bg`), `card` (`surface`), `ink` (`text`), `ink-2` (`text-2`), `ink-3`
(`text-muted`), `highlight` (`accent`), `highlight-strong` (`accent-hover`),
`on-highlight` (`accent-text`) and `focus-ring` (`focus`). The aliases sit in
their own block, `:root, [data-theme]`, so an old name re-resolves on any
element that sets a theme rather than inheriting the root's light value.
Existing rules keep reading the old names (no churn, same values); new rules
read the new ones. See ADR 0014.

### Two names were taken

The brief's `accent` is its green, and `--kairos-accent` is the amber every
app's primary button reads. The brief's `border` is a 20% hairline, and
`--kairos-border` is the ink edge on fifty rules. Giving either old name the
brief's meaning would repaint every app, so the green is `--kairos-tick` (its
first job) and the hairlines are `--kairos-rule` (18%, decorative lines) and
`--kairos-rule-frame` (20%, a photo's edge). A test pins that no control edge
ever reads a rule token. See ADR 0013.

### Colours and fonts are shared; the shape is opt-in

Colours and the font stacks are the same at both scales, so an app that bumps
gets them. The website's geometry, type ranks and motion are in the new
`brand.css`, one rule under `:root[data-scale='brand']` holding only custom
properties: no colour value, no class rule, no `@font-face`, no `url()`. It
does nothing until the root element carries `data-scale="brand"`. Its
selector outranks the light and dark blocks without `!important`, so import
order does not decide it, and the workshop can render both scales in one
build. It goes on the root because a token built from other tokens resolves on
the element that declares it. See ADR 0012.

Existing parts read **component knobs** where the brief changes them
(`--kairos-button-*`, `--kairos-input-*`, `--kairos-field-message-*`,
`--kairos-focus-*`, `--kairos-type-*`, `--kairos-control-duration`). Each
knob's default in `tokens.css` reproduces 0.14 exactly, and `brand.css`
re-points it. Where the brief adds a declaration that no default can make inert
(a focused field's tint ground, the invalid field's edge, the wide button
label), `kairos.css` carries a rule that begins `:root[data-scale='brand']`
and so cannot match without the switch.

### The fonts are Archivo and Courier Prime

`--kairos-display` and `--kairos-body` are `'Archivo', ui-sans-serif,
system-ui, sans-serif`; `--kairos-mono` is `'Courier Prime', 'Courier New',
ui-monospace, monospace`. One name per role, as the Tokens section rules. The
package ships no font file, no `@font-face` and no font URL: the host loads the
families, as it always has. Product Scale keeps its case and size rules, so an
app's page title is Archivo where it was the 0.14 display face, once the app
loads Archivo. A bump alone brings Archivo to no app (see the adoption guide).

### The Product Scale guarantee

With no `data-scale` attribute, 0.16 renders every existing class as 0.14 did,
in both themes, except for the INTENTIONAL list: the three font stacks and the
light `--kairos-accent-hover`. `tests/product-scale.test.mjs` proves it against
byte copies of the published 0.14.0 `tokens.css`, `base.css` and `kairos.css`:
every 0.14 declaration, resolved through each version's tokens, must come out
equal. A new declaration on an existing class must be Brand-scoped or listed
with the value it resolves to at Product Scale; the one listed is the Field
error's badge, `display: none` at Product Scale.

### Smaller calls

- **Dark.** Every 0.14 dark value stays. The new roles take interim dark values
  from the existing dark palette, marked in the file; a designed dark theme
  replaces them in a later release. The Brand stories render light only.
- **Reduced motion keeps 1ms**, not the brief's 0ms, for the reason recorded on
  `--kairos-duration-none`. `brand.css` never sets it.
- **The motion curves are `--kairos-curve-in` and `--kairos-curve-pop`**, not
  `ease-in` and `ease-pop`: the scale test reads `ease-in` inside a `var()` as
  a literal easing.
- **One message slot under a field.** The hint and the error still share it.
  At Brand Scale it is 15px at 1.6, 24px, which holds the error's 20px badge,
  so an error moves nothing below the field. The hint stays under the control
  at both scales; the brief draws it under the label, which would need a second
  row.
- **Shared parts became classes; site parts did not.** Every part the brief
  marks shared is a `kairos-*` block (links, the required mark, the error line,
  tick box, day grid, time switch, soft card, bands, tint card, tick list, step
  line, site header, phone menu, site footer, placeholder, photo slot, marker,
  title bar, type ranks, wrapper). The logo reel, its spotlight, the arrival
  and reveal choreography and the site's copy stay in the site. No new React
  component: `Field` renders the required mark, and `Button` already had the
  brief's busy state.
- **The release tags after it publishes.** The workflow pushed the version tag
  before `npm publish`; a failed publish left the tag, and the rerun found it and
  released nothing. The tag step now follows the publish, unchanged otherwise.

### Release note, 0.16.0

Minor. Apps on `^0.14.0` do not receive it. On a bump an app sees two things:
the font stacks name Archivo and Courier Prime (the app loads them, or falls
back to the system stack), and the primary button's hover fill is the brighter
`#ffb627`. Old token names keep working. New: `kairos-design/brand.css`, the
shared brand parts in `kairos.css`, `Field`'s `required`.

## Product type on the brief, 0.17.0

0.16.0 left the apps their shape, and on a bump that shape was Bebas Neue's:
uppercase tracked headings, labels, table headers and buttons. With Archivo
loaded in its place, those capitals came out as wide heavy display type on
every control, and the product name beside the mark came out thin. The owner
asked for every app to match the new branding (brief v2, approved
17 November 2026), so 0.17.0 moves the Product Scale onto the brief's type
and keeps its geometry: the same 36px controls, ink edges, stamps and density.

- **Headings** are Archivo 800 at 112% width in sentence case, the website's
  voice at app sizes. Section headings in the shell and the named heading
  classes are 700 at 106%. The page title stays at the 24px rank.
- **Typed labels** are Courier Prime 700 capitals at `--kairos-track-typed`
  (0.04em): `kairos-label-caps`, a definition's term, the kicker, the nav
  group, table headers, record-card labels, section tags, state chips, the
  skip link, the theme toggle and the bottom-nav labels. This is how the
  website sets "What we take care of".
- **Figures** (`kairos-metric-value`) are Courier Prime 700, the way the
  website sets a price.
- **Buttons, tabs, sub-navigation, switch options and steps** read in
  sentence case at 700 with `--kairos-track-button` at 0.01em. Field labels
  are sentence case at 13px in ink.
- **The product name** keeps its capitals beside the logo's own capital
  wordmark, at Archivo 800.

All of the type layer is one block at the end of `kairos.css` whose rules
begin `:root:not([data-scale='brand'])`, so the Brand Scale is untouched, and
the knob defaults in `tokens.css` (button case and weight, the input label)
that brand.css re-points anyway. `tests/product-scale.test.mjs` lists every
0.14 declaration that moves (`CHANGED_0_17`) and every new declaration outside
that block (`NEW_0_17`).

Layout fixes found on the apps' screens in the same pass:

- `kairos-stack` has one `minmax(0, 1fr)` column. Its implicit track sized to
  the widest child's min-content, so one unbreakable line (an email address in
  the sidebar's account button) pushed the stack and everything in it out of
  the sidebar.
- `Panel` adds `kairos-panel--flow`, which spaces the blocks under its heading.
  Its children went straight into the padded section, so a list and its note,
  or a list and its button, drew touching. Only `Panel` sets the modifier, so
  a hand-built panel that is already a stack, grid or filter row is unchanged.
- At 900px and up, in a shell with a sidebar, a switcher top bar hides its
  brand, and a top bar holding only the brand and the phone's account button
  hides altogether. Apps that pass an account menu as the top bar's switcher
  drew the product name and the account twice on a laptop.
- `kairos-account-trigger` is `border-box`, so it fits the sidebar footer.
- Figures in a `kairos-metric-row` align to the top; one without a comparison
  line under it sat in the middle of a taller neighbour's column.
- An identifier in a table cell breaks only when the whole of it cannot fit,
  so a column of keys is sized to its longest key instead of to one letter.

## Brand type on Epilogue, 0.18.0

The reviewer found Archivo "too stretched out and big". Kairos design brief
v3 (17 November 2026, technical lock revision 3) sets every sans part in
Epilogue at its normal width, headings at 800 and body at 400, keeps Courier
Prime for labels, prices, times and dates, and says never to set
`font-stretch`. 0.18.0 follows it.

- **Epilogue at the Brand Scale, no widths, lock revision 3 sizes.** `brand.css`
  names Epilogue for `--kairos-display` and `--kairos-body`; the package still
  ships no font. Display is `clamp(31px, 3.8vw, 50px)` at every width, the page
  title `clamp(35px, 4.6vw, 63px)`, h2 `clamp(26px, 2.7vw, 37px)`, h3
  `clamp(19px, 1.8vw, 24px)` and the quote `clamp(21px, 2vw, 27px)`, with the
  brief's line heights and tracking. Phone menu rows go from 26px to 23px.
- **The 16 width tokens are removed**, with the 20 `font-stretch` declarations
  that read them. A minor release may do this under 0.x: only the website uses
  the 0.16+ tokens, and it reads none of these. The adoption guide lists them.
- **QA package fixes, one line each.**
  - P1: label, price and footer headings keep their case on a heading.
  - P2: the title bar and the marker tilt through `rotate`, so a `transform`
    wipe keeps the tilt.
  - P3: `kairos-type-title--compact`, the form page title.
  - P4: `kairos-type-card` and `--sm`, card headings.
  - P5: `kairos-type-time`, a typed time line.
  - P6: tick-list values read their own size knobs, a step under the statement
    rank.
  - P8: the text link wraps its label and arrow in `kairos-text-link-text`.
  - P9: the phone menu marks the current page.
  - P10: an idle button's spinner stands still.
- **P7 is dropped.** Lock revision 2 puts the phone date on two lines under
  560px on purpose, and P7's tracking would keep it on one line, which undoes
  that. The two-line date becomes a package change when that work is planned.
- **The apps moved to Epilogue and lost their widths.** The brand has one sans
  family, so the Product Scale's `--kairos-display` and `--kairos-body` name
  Epilogue, `brand.css` sets no family, and the three `font-stretch`
  declarations of 0.17.0's apps type block (headings at 112%, section headings
  at 106%, the product name at 100%) are gone. Sentence case, weights, tracking
  and geometry stay as 0.17.0 had them. Epilogue runs about 12% wider than
  Archivo at body sizes, so each app's bump plan checks its long lines.
- **Guards.** The 0.17.0 stylesheets are a fixture, and a test checks that every
  0.17.0 declaration resolves the same at the Product Scale apart from listed
  changes (`GONE_0_18`, `CHANGED_0_18`, `NEW_0_18`). A test checks that every
  class and token the website reads is still declared.

## Phone text and the main action's stamp, 0.19.0

The first review of an app's redesign found two package values that make the
apps hard work on a phone: "Body text is 14 px and button labels 12 px
(kairos-design tokens), small for one-handed use between jobs. Every panel
wears the hard 6 px ink stamp, so cards look as pressable as buttons and
compete with the main action." The reviewer decided on 16px body text on
phones and the stamp only on primary buttons, and said to publish. 0.19.0
follows it.

- **Phones are below 900px.** `@media screen and (max-width: 899px)`, the
  boundary where the sidebar goes and the bottom bar appears. A tablet in
  portrait (768 to 899px) is on the bottom bar, so it gets the phone sizes too;
  767px, the table-to-card swap, would have left that layout at 14px. The query
  names `screen` so paper keeps 14px: a printed A4 page is narrower than 900px.
- **16px body, 14px and 13px buttons.** `--kairos-text-body` is `1rem`, still in
  rem so a reader's browser setting moves it. Button labels are 14px and small
  ones 13px: a 700-weight label at 14px reads at least as large as 16px body at
  400, it keeps the label one step under the body, and both are steps the scale
  already has, so no step was added. From 900px every size stands.
- **The stamp is for rank-1 buttons.** Two new tokens, `--kairos-shadow-stamp`
  (4px) and `--kairos-shadow-stamp-hover` (6px), carry it with
  `--kairos-shadow-pressed` (2px), through the button knobs. Primary, the
  confirmation's destructive solid (rank 1 in a confirmation) and the page
  header's primary keep it. Secondary, tertiary, ghost and outline danger stay
  flat, as before.
- **The surface tokens were re-pointed, not each rule.** `--kairos-shadow`,
  `--kairos-shadow-card` and `--kairos-shadow-lg` became
  `--kairos-shadow-soft-card`, which is what `brand.css` already makes them at
  the Brand Scale. Re-pointing the tokens takes the ten package surfaces and
  any app surface that reads them, and leaves the rules as they were. Nested
  panels stay flat. Dark surfaces take the interim soft shadow colour, and
  keep their 1px border.
- **The page header's primary reads the button knobs**, so it keeps its stamp at
  the Product Scale and is the brand's main button at the Brand Scale.
- **Not changed:** headings, field labels, hints, chips and table headers on
  phones (below 900px, `--kairos-text-heading` is 16px, the same size as body
  text, and differs by weight); control heights; `brand.css`, `base.css` and
  every React module.
- **Guards.** The 0.18.0 stylesheets are a fixture. A test checks that every
  0.18.0 declaration resolves the same at the Product Scale apart from the
  listed changes (`CHANGED_0_19`: three tokens and ten surface shadows) and
  that the only new width-scoped token rule is the phone one (`PHONE_0_19`).
  Further tests pin the phone sizes, the Brand Scale's sizes on phones and the
  stamp on rank-1 buttons only.

## The menu's help footer, 0.20.0

Paykit's invoice and quote menus end with "What do these do?", which opens help
for the menu's actions. Drawn as a plain item it sat among Resend invoice and
Download PDF looking exactly like them. The owner said on 2026-12-01 that it
read as one more action while doing something quite different, and chose to
keep it as a visibly separate footer over moving help beside the trigger or
dropping it. 0.20.0 gives `OverflowMenu` that footer.

- **An item option, not a second list.** `help: true` on an `OverflowItem`.
  The item keeps every other field, so it can be a link (`href`) or a handler
  (`onSelect`), and the call site does not reorder its array to place it.
- **Four differences at once.** Last place, after destructive items; its own
  rule; smaller muted text (`--kairos-text-sm`, `--kairos-text-muted`); an ⓘ
  before the label. One alone was too weak: muted text alone reads as
  disabled, and a rule alone already means "destructive below".
- **Same row height.** It is still a target for a thumb, so it keeps
  `--kairos-control-h` and the item padding. Under the pointer it takes the
  full text colour, so muted does not read as unavailable.
- **The glyph is inline.** As with the dialog's close cross, one shape does not
  justify an icon package in every app. It is `aria-hidden`; the label is the
  name.
- **Folded menus.** A menu whose actions are all `folded` (a page header's
  secondary, shown as a button from 900px up) still hides its trigger at that
  width. With no action on show, the footer has nothing to explain.
- **Not changed:** every existing class and rule, `ActionSet`, and a menu with
  no `help` item. A story (`HelpFooter`) opens both arrangements and checks the
  order, the classes, the rule and the glyph in a browser.

## Pop-ups, motion and the stamp, 0.21.0

Account's pop-ups failed on phones, and the cause was here, so Kairos Books
had it too (kairos-plans account-setup-onboarding, audit C, 2026-12-13). On a
simulated iPhone, Business details ran 19 px off the top and bottom and the
close cross was cut; at 360×640, scrolled to the end, the close was 1,317 px
above the screen; with the keyboard up, Save sat under it. The owner's words:
the modals "can overflow the edges of the screen making it almost impossible
to tap". The same change asks for a side panel for long forms, toasts for
"Saved", motion that helps, and a primary and an outline button that share an
edge (D7, D8 and D12 of that change's design, which the owner accepted on
2026-12-13).

- **The dialog's frame.** Three causes, three fixes. `max-height: calc(100vh -
  48px)` read the height with the address bar hidden: the cap is now
  `100dvh`, or the visible height from `visualViewport` while the dialog is
  open, less the safe areas and a margin. One box scrolled the title, the
  close, the form and the actions together: the head now sits outside a
  scrolling `kairos-dialog-body`. `transform: translate(-50%, -50%)` centred
  it: `inset` and `margin: auto` do, which frees `transform` for the
  animation.
- **Sticky actions inside the form, not a footer outside it.** Every caller
  in Account, Books and Mail ends a `<form>` with `kairos-dialog-actions`. A
  footer slot outside the body would have made Save a button outside its form
  (or every caller rewrite onto a `form` attribute). A sticky row inside the
  form keeps Save the form's submit button and changes no call site. A
  hairline above the row shows only while more of the form is hidden under
  it, driven by the body's own scroll timeline; browsers without one draw no
  line, as before.
- **A bottom sheet at 640px and below.** The existing boundary where an
  equal action row collapses; no eighth width. The `48px` strip left above it
  is scrim, so a tap there closes it. The keyboard moves its bottom edge
  through `--kairos-viewport-bottom`: iOS never resizes the layout for the
  keyboard, so `interactive-widget` alone cannot cover it.
- **`Sheet` is `Dialog`'s frame with one class.** Same props, same parts, so
  moving a long form into a sheet is a change of name, and the phone shape is
  the same bottom sheet.
- **Toasts on Radix Toast.** The package already buys overlay behaviour from
  Radix (ADR 0007). Radix gives the polite announcement, the pause on hover,
  focus and a background window, Escape, swipe and the F8 hotkey. The API is a
  provider and one function, `toast()`, because a confirmation is fired from
  the end of a save, which is rarely the component that owns a context. The
  old `ToastRegion` and `TransientToast` stay for Mail, which uses them.
- **Motion on `data-state`.** CSS keyframes rather than a motion library:
  Radix waits for a closing animation before it unmounts, so closing plays
  with no script of ours. One distance, `--kairos-motion-settle` (8px), one
  duration (`--kairos-duration`, 200ms) and the one ease. Nothing else on the
  Product Scale enters with an animation; the manifest's Motion section lists
  the six things that move.
- **Page changes as classes.** `kairos-vt-*` view-transition classes and two
  element classes, so Account can use React's `<ViewTransition>` (Next 16's
  `experimental.viewTransition`) without writing its own keyframes. The
  reduced-motion guard names their pseudo-elements, because they belong to
  the document and the guard's `[class*='kairos-']` cannot reach them.
- **The stamp inside the box.** Outside, the stamp was 4px of width that
  nothing could align: Account reserved it with a margin, and its setup
  guide's primary then ended 4px short of the outline button under it (audit
  A, defect 2). The three rank-1 knobs now read an inset band on the bottom
  and right edges, in the stamp colour of each theme; it grows from 4px to 6px
  under the pointer and shrinks to 2px when pressed, and the box stays put, so
  rank 1 drops the translate the other ranks keep. The label is centred on
  the face with the band's width of extra padding. The Brand Scale keeps its
  own button. The old outside tokens stay declared for apps that read them.
- **Checkout parts, generic.** `OrderSummary`, `PriceDisplay` and
  `SummaryFold` hold the shape of Stripe Checkout's order side and nothing of
  Kairos Books: the app formats every amount and writes every word. Amounts
  are body type with tabular figures; the monospace figure face read as a
  code, not a price.
- **Tests.** `product-scale.test.mjs` steps around exactly these parts'
  declarations (`MOVED_0_21`), and `overlay-and-stamp.test.mjs` pins what they
  are now. The Dialog and Sheet stories open a 12-field form at 1440, 390,
  360 and 320 px and at 390 with the keyboard up, and measure that the box,
  the close and Save are on screen before and after scrolling.
- **Not changed:** every other class and rule, `ConfirmDialog`'s API, and the
  Brand Scale.

## Phone keyboards and the stamp's label, 0.21.1

0.21.0's pop-ups fitted every phone width, but Account's and Books' testers (2026-12-13) found the field being typed in could stop under
the stuck actions with the keyboard open, at 390x420 and 320x400. Scroll padding the height of the actions row fixes every pop-up at
once; the frame measures the row because its height changes with the buttons' wrapping. Two stacked buttons in a box that short left
about 150px for the form, so a short box keeps them side by side.

The stamp band's bottom padding centred the primary's label on its face, 2px above an outline button's label beside it. Side by side,
the shared line reads; the face's centre doesn't. The label is centred on the box again.

Toasts were Radix's default `foreground` type, announced assertively; a "Saved." shouldn't cut a screen reader off.

## Motion made one rule, 0.23.0

The owner of the apps saw motion that looked arbitrary (2026-12-23). A dialog
faded and settled while the menu that opened it snapped. A button eased its
hover while a filter chip, a tab, a table row and a text link snapped. The
manifest said a section opening appears in place while the stylesheet animated
it. Each came from a class writing its own `transition`, or none.

The rule: what opens over the page animates in and out, a section that folds
turns its caret and opens its body, a control eases into its new state, and
nothing else enters with an animation. The page change from 0.21.0 is as it
was.

- **What opens beside its trigger.** The overflow menu, the account menu, the
  popover, `Select`'s list and the tooltip run on `--kairos-duration-fast`
  (120ms), because a menu answers a press where a dialog takes over the page.
  All but the tooltip settle `--kairos-motion-settle` (8px) away from the
  trigger. One keyframe reads two properties set per `data-side`, so a menu
  that flips side while open does not play its arrival again. The animation is
  on Radix's content element; the wrapper's `transform` is what places it.
- **Closing takes no pointer.** The node stays until its exit ends, and a
  double press on an item would have run it twice.
- **One property list.** `--kairos-state-properties` (fill, border, text,
  shadow and underline colour) is read by every control class. A class that
  also moves or fades adds `transform` or `opacity`. The theme toggle and the
  sort arrow move from 120ms to 200ms with the rest.
- **The row identifier's hover underline** is drawn at rest with no colour,
  because a line appearing cannot ease and its colour can. In forced-colours
  mode it is therefore always underlined.
- **`SummaryFold` opens like the other two folds.** It was the one folding
  section with no animation.
- **Two holes closed on the way.** `kairos-record-card--inert:hover` came
  before the rule it cancels and never won, so an inert card tinted. The
  reduced-motion guard reaches elements by a `kairos-` class; a table's cells
  and the accordion's answer have none, so the guard names them.
- **Left as they were.** No hover on a family that had none, and no pressed
  (`:active`) style added to anything. Closing a fold is instant, because
  `<details>` hides its body at once. Weight, an underline's line and the focus
  outline do not ease: the first re-flows the label, the second has no
  in-between, and the third has to be there at once. The bottom nav's current
  underline snaps for the forced-colours reason above, where it would mark
  every tab as current. A scrollbar thumb cannot ease. The Brand parts keep
  the brief's timings.
- **`Select` clears its filter once the list has gone,** and again as it
  opens, not when it starts to close. Cleared at the press, a list narrowed by
  typing sprang back to full length while it faded.
- **A page title breaks a word that cannot fit.** A sign-in screen whose title
  named two email addresses ran both off its card on a phone (2026-12-23).
  `kairos-page-title` takes `overflow-wrap: break-word`, which changes nothing
  for a title that fits.
- **Known limit.** Radix keeps a menu listening for presses outside it until
  it has gone, and counts its own trigger as outside, so a press on the trigger
  during the 120ms exit opens the menu and closes it again. A popover does come
  back. Left: the window is a tenth of a second and the next press works.
- **Tests.** `motion.test.mjs` reads every state rule against the transition
  its own class declares, and every animation against the manifest's table,
  both ways. The Motion stories open and close all five, and record that each
  animation runs on our element while Radix still holds it.
  `product-scale.test.mjs` steps around exactly the `transition` and pop-up
  declarations, so the controls' colours, sizes and spacing stay guarded.

## One button at both scales, 0.23.0

The owner looked at the apps' primary button (2026-12-23) and said it has "too
much border": the 4px dark band inside its bottom and right edges, there all
the time. They then looked at the website's buttons, saw they are handled very
differently, and liked them. So the Brand Scale's treatment becomes the one
treatment, and this reverses the inside band from 0.21.0.

- **What it is.** Flat at rest. On hover, the 2px lift every bordered button
  already had, onto the hard 4px ink offset. Pressed, no shadow and
  `scale(0.98)`.
- **0.21.0's problem stays solved.** The band went inside because a stamp
  outside the box, there at rest, took 4px that nothing could align with. With
  no shadow at rest there is nothing to make room for, so a primary and an
  outline button still share every edge. The band's extra end padding goes, and
  the label is centred again.
- **The outline button lifts too.** It stayed flat because a hover-only stamp
  was thought to make the two ranks look alike on touch. The amber fill tells
  them apart, with or without a pointer. Its hover fill stays
  `--kairos-elevated`; the Brand Scale's stays tint.
- **One copy of the values.** The Product Scale defaults now equal what
  `brand.css` set for the three shadow knobs, the outline button's hover shadow
  and the press, so `brand.css` no longer sets those five, and the outline
  button's hover rule is no longer scoped to the Brand Scale.
- **The page header's group no longer sets a shadow.** Its rule outranks a
  rank's class, so it kept `ActionSet`'s primary and outline buttons flat on
  hover in every page header. At the Brand Scale the rank-1 classes there keep
  that behaviour through a rule of their own, because this change was not to
  move the Brand Scale.
- **Tokens kept.** `--kairos-shadow-stamp`, `--kairos-shadow-stamp-inset`,
  their partners and `--kairos-stamp-offset` stay declared for an app that
  reads one. Nothing in the package does now, and `scale.test.mjs` checks both.
- **Not changed:** heights, corners, type, padding, fills, the 200ms ease, the
  disabled and busy rules, and tertiary, ghost and outline danger's lack of a
  shadow.
- **A borderless button stays put on hover.** The rule that keeps the tertiary
  and ghost buttons from moving had one `:not()` fewer than the general hover
  rule, so it weighed less and lost: a text button moved `2px` under the
  pointer at both scales. It now repeats the general rule's selector and wins
  the tie by coming later. `overlay-and-stamp.test.mjs` pins the weights.
- **Known limit.** The button's hover rule is not limited to devices with a
  pointer, so a tapped button on a phone can keep its hover look until the next
  tap elsewhere.

## The app switcher, 0.24.0

The owner chose from mock-ups (2026-12-26) that the product name at the top of
the sidebar opens the list of a person's Kairos apps, and that the same name in
a phone's top bar does the same. The plan is `suite-app-switcher` in
kairos-plans; its D8 fixes the data.

- **The lockup is untouched.** The mock-up made the lockup and an arrow one
  row, and the logo moved about 30px. Here the arrow hangs off the end of the
  lockup and takes no room, and the button is laid behind it across the plaque.
  A story measures the logo, the rule and the name with and without a list.
- **The list opens beside the sidebar.** The first thing under the name is the
  app's main action (New, in Books), and a list straight under the name covers
  it. So the list's top meets the bottom of the plaque and its left edge clears
  the sidebar. While open it lies over the start of the page, usually its title.
- **On a phone it is a `Sheet`.** `Sheet` is a bottom sheet to 640px and a
  panel from the right above that, so from 641px to 899px the list comes from
  the right, as every other sheet in the package does.
- **The current app is a row, not a disabled one.** Radix skips a disabled item
  with the arrow keys, so a screen reader would never say which app this is.
  Choosing it closes the list.
- **An empty list still opens.** One app and no answer are different cases. A
  person with one app has nowhere to switch to, so the name is plain. When
  Account does not answer the app passes no apps, and the name opens one line,
  Kairos Home, so there is still a way out.
- **Icons are drawn in the package.** Account sends a name and this draws it.
  A name it does not know draws four squares, so an added app needs no release.
- **The arrow has 24px at the end of the plaque.** A product name at the
  documented limit of ten characters leaves about 2px between its last letter
  and the arrow. Eight characters, the longest today, leave the full 8px.

## Money and dates, one style, 0.25.0

A customer paying one invoice read `TTD 1,234.50` in the email, `TT$1,234.50` on
the pay page and `TTD 1,234.50` again on the receipt (measured 2026-12-26). The
email and the receipt used this package, which printed the code.

- **The owner's decisions, 2026-12-26.** Local money is `TT$1,234.50`, with no
  space. Foreign money is written the same way, `US$1,234.50`. A table that
  mixes currencies, and every export, shows the three-letter code. They are in
  kairos-plans, `standardize-suite-interactions`, task 2.5.
- **The coordinator's rule for dates.** `3 Dec 2026` and `3 Dec 2026, 2:58 pm`.
  Books and Account each stripped the zero already.
- **One option, not a second function.** `{ style: 'code' }` sits on all three
  money formatters, so an export and a screen differ by one word.
- **The minus follows the style.** The checkout's order summary already
  documented `−TT$10.00` with the true minus, so `symbol` uses it. `code` keeps
  the hyphen, because it is the only minus a spreadsheet knows. A table on
  screen that mixes currencies therefore shows a hyphen.
- **Symbols are a list in the package.** `Intl` gives USD as `US$` in `en-TT`
  and `$` in `en-US`, so asking it would print a different invoice for a
  different locale. The list is `en-TT`'s, which Commerce prints today, with TTD
  as `TT$`. The yen is `JP¥`, since a bare `¥` is also the yuan.
- **No symbol means the code.** Barbados, Jamaica and Guyana all write `$` at
  home. `BBD 1,234.50` is clear, and an invented `BD$` would not be. The CFA
  francs and the Caribbean guilder have symbols made of letters, and print their
  codes too.
- **Printing a currency is not computing in it.** `formatMoney` prints KWD with
  its three decimals. `toMinor` and `formatMinor` still refuse it until it has a
  row in `MINOR_UNITS`.
- **Dates are put together here.** `Intl` still says what the clock reads in a
  zone, and this package writes the words. `en-GB` spells September `Sept`, and
  the space before `pm` depends on the runtime's version.
- **A date with no zone is read as UTC and printed as UTC.** It used to go
  through the machine's own zone. A server in New York has no 2:30 am on the day
  its clocks go forward, and printed 3:30.

## One menu on a laptop and a phone, 0.26.0

The owner, 2026-12-27: Account's side menu hides most of its pages behind other
pages, and a phone should have an openable menu with headings that fold, as
Books has. Account would have been the second copy of Books' code, with the
Commerce shop app and Mailkit after it. The plan is `screens-and-journeys` in
kairos-plans. The behaviour is Books' ADR 0023, moved here.

- **The heading with the current page cannot fold.** The marked link is then
  always in view. It is `aria-disabled` and not `disabled`, so a keyboard still
  reaches it. A fold stored for it is kept, and applies again on another page.
- **The folds are on `<html>`, not on the app's frame.** Books puts them on a
  wrapper that lives as long as the app. Account draws its frame again for each
  page, which would lose them, and a sheet is outside the frame in any app.
  `<html>` serves all three, and the script sits in `<head>` with the theme's.
- **Each section writes its own fold rule.** Before the page has woken only CSS
  can fold a section, and a stylesheet cannot match one attribute's value
  against another's. Books listed its three ids by hand. Here the app gives the
  id, so the rule is written beside the section, in a `<style>` element.
- **The storage key is given once, to the script.** It is kept on `<html>` with
  the folds, so the headings cannot be given a different one. Ids are lower-case
  letters, digits and hyphens, because they go into that rule. Another id throws.
- **A heading is as high as a link in the sidebar.** Books' are 44px. At 36px,
  Account's sixteen links and three headings fit a 900px window with nothing to
  scroll, and at 44px they do not. The phone's menu and a touch screen have 44px.
- **The menu is a `Sheet`.** It comes from the bottom to 640px and from the
  right above that, like every other sheet. The owner said "side tray". If one is
  wanted, change it here for every app at once.
- **The menu stays until the page arrives.** It is open on the path it was
  opened on, compared while rendering, so the next page is never drawn with the
  menu over it. A link to the page already on screen closes it at once.
- **The button is its own class.** Books borrows the account button's, which
  came with an amber square behind the lines. This one is the outline button's
  ink edge on a 44px box.

## Measured, not read, 0.27.0

The owner, 2026-12-28, in a recording of every app: the product name sits low
beside its icon, for the third time; tabs have uneven widths; g and p are cut in
fields; an address left "m" from ".com" on a line of its own. The plan is
`reports/2026-12-28-owner-ui-review` in kairos-plans. The first two had tests,
and those tests read the stylesheet.

- **The name's box is trimmed to its capitals** (`text-box: trim-both cap
  alphabetic`), and the push is gone. The review asked for a push of 0.091 in
  place of 0.15, which is the font's own number. Measured, no push is right in
  both browsers. Chrome rounds a font's ascent and descent to whole pixels and
  Safari doesn't, so at 22px the 0.15 was low in Safari and level in Chrome,
  and 0.091 would have been 1.2px high in Chrome. The quarter pixel left is for
  Safari, which rounds a line of letters upwards.
- **21px where the name was 20px.** A letter is drawn on a whole pixel. A 20px
  capital is 14.75px tall, so beside a 28px mark it is half a pixel off
  whichever way it goes.
- **A segmented control is a grid of equals.** CSS can't ask how wide the
  longest label is and also choose how many fit, so `segmentStyle` works the
  width out from the letters. It only decides when the row wraps. The widths are
  equal whatever it says. Measuring in the browser would have moved the tabs
  after they were drawn.
- **An address is `Address`.** It was Account's `DomainName`, with one change:
  the part before the @ breaks after its own dots too, when it has to.
- **`kairos-design look` opens a page in Chrome and measures a picture of it.**
  It needs nothing installed but Chrome, because apps install this package and
  no browser tool. A page that needs no sign-in has few of an app's parts, so
  the script draws them on it, under the app's own rules. Twice the package was
  right and an app's rule over it was not. It replaces the test that read the
  push from the stylesheet.

## One menu for six apps, 0.28.0

The owner, 2026-12-28: the account menu is somewhere else in every app and says
something else in each. The design is "The shared menu" in the same review.

- **A new part, not a bigger `AppSwitcher`.** The switcher is a list and the
  account menu another, in two places, and Kairos's own staff tool still uses
  both. A prop that turned one into the other would have changed five apps on
  the day they bumped. `KairosMenu` is new, and the two old parts go when
  nothing draws them.
- **A dialog, not `role="menu"`.** A menu may hold only its items. This panel
  says who is signed in, that something is loading, and what didn't work. So its
  rows are links and buttons. Arrow keys, Home and End move between them, Right
  opens a list, Left goes back, and Tab works as well.
- **It opens under the button, over the side menu.** The app switcher opened
  beside it, to leave the app's main button free. This panel is wider than the
  side menu, and it is the same place in an app that has no side menu.
- **The initials are under the mark, not at the end of the first line.** Beside
  the name there is no room for them: "COMMERCE" with its arrow already fills
  the side menu. Under the mark they are as wide as it is, and the business
  starts where the lockup's rule does.
- **A business is cut after two lines and an address never is.** The end of an
  address is what tells two of them apart.
- **A business the person can't open here is listed and says why.** Left out, it
  looks lost. Linked, it opens a page that says no.
- **Asking before signing out is the menu's job, with the app's sentence.** Each
  app knows what would be lost. None of them needs a dialog for it.
- **Webmail gets the word list and a stylesheet, not a script.** A script shared
  with React would have to be the drawing for both, and React would then own
  nothing inside its own button. `menu.json` has every word, row and icon.
  `menu.css` is cut out of `kairos.css`, and a test fails when it is behind.
- **The fill is a token of its own.** `--kairos-row-hover` is 1.02:1 on white. It
  is right for a table, where the whole row answers, and it can't be seen in a
  list. Making it darker would have changed every table.

## One address, 0.29.0

The owner, 2026-12-29: anywhere with an address should have proper address
fields, with the towns already there to choose from, based on the country.
Kairos works in Trinidad and Tobago only.

- **The list is here, not in each app.** "Pt Fortin" in one app and "Point
  Fortin" in another is what a chosen town is meant to end.
- **A town that isn't listed can be typed.** Trinidad and Tobago has hundreds of
  villages and no short official list of them. A list with no way out would make
  someone pick a town they don't live in.
- **No region.** An address here has none, and each app asked for one.
- **The country shows and can't be changed while there is one.** It says what the
  towns belong to. A record already holding another country keeps it.
- **The chosen option stays in a narrowed list, hidden.** Radix moves the focus
  to the list when that option leaves the page, so changing an answer lost the
  filter box after one letter. That was so in every app with a long list.
- **Enter takes the first match in `Select`.** Typing "chag" and pressing Enter
  did nothing, and the keyboard could not get from the filter box to the list.

## What opens inside a page moves, 0.30.0

The owner used the apps on a phone and saw folds, menus and new fields simply
appear. Menus did animate, in 120ms. Folds only faded their words while the
space jumped open, and closed in one frame. Fields that React adds under a
choice had nothing at all.

**One watcher, not a wrapper.** A `<Reveal>` around each condition would have
to be written at some hundreds of places in six apps, and the next one written
would miss it. `OpenCloseMotion` watches the document and eases every piece
that arrives or leaves. What leaves is drawn by an inert copy, because React
has already taken the real one away.

**Only what the person caused.** It acts within eight seconds of a press or a
key, on the same address. A page loading and data refreshing stay still.

**Closing a `<details>` is answered in script.** The browser drops the contents
the moment `open` goes, so the press is held for 200ms while the box shrinks,
and then it closes. `::details-content` does this in CSS, and only in Chrome
and new Safari.

**Menus arrive in 200ms and leave in 120ms.** 120ms was over before anyone
saw it.

## A dialog asks before it loses something, 0.32.0

A finger closes a sheet more easily than it finds the cross. Books and Account
each had the same layer that asked first, with a note that it belonged here.
Calendar, Mailkit and most of Commerce had none.

- **Every dialog asks, unless it says it has nothing to lose.** The other way
  round, the form that was forgotten is the one that loses its text. Forgetting
  costs a needless question this way.
- **Typing or choosing is what counts.** The caller has to say nothing, and
  typing a letter and deleting it still asks. A form that knows better passes
  `unsaved`.
- **Cancel doesn't ask.** It says what it does.
- **The keyboard is read two ways.** 0.31.0 compared the page with the part that
  can be seen. Every Kairos app asks Android to shorten the page instead
  (`interactive-widget=resizes-content`), and then the two are equal. The trial
  the owner approved had no such line, so nothing showed it until the apps
  upgraded. A page much shorter than it has been, while someone types, now
  counts as well.

## A phone's sheet moves, 0.31.0

The owner, 2027-01-02: our pop-ups look like the ones in other apps and don't
behave like them. Then, trying it: with a form open, almost the whole screen is
the keyboard and the buttons.

- **Closing by a drag is for every sheet, full height only for a long one.** A
  short sheet pulled to full height would be a short sheet with a hole in it.
- **A long one opens as tall as it did, not half way.** Half way would hide half
  the menu to make the pull worth more.
- **The bar at the top is also a button.** Not everyone can drag.
- **The cross stays.** The bar is easy to miss, and some people don't know a
  sheet can be dragged.
- **A drag goes through `onClose`.** A form that asks before it closes asks
  then too, and the sheet springs back behind the question.
- **The buttons go to the end of the form while someone types.** Stuck there
  they took nearly half of what the keyboard left. Save at the top beside the
  cross is what Apple and Google do, and it would have meant a change to every
  form in every app.
- **The keyboard is read from `visualViewport`.** Since 2022 a phone's keyboard
  covers the page without making it shorter, unless the app's viewport asks for
  that. 0.32.0 corrects this: every Kairos app does ask.
- **One speed of its own, `320ms`.** It carries on from a hand, and at `200ms`
  it looks snatched away.
