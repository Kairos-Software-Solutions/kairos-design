# Kairos UI — the registry

The canonical component manifest. Every Kairos app reads this one, rather than
keeping its own list, so a fix lands once and reaches every surface.

Read this before building any UI. If you add a component, add its row here in
the same change: a component that is not in the manifest does not exist for the
next agent.

```
Tokens      dist/tokens.css        --kairos-*, light and dark
Base        dist/base.css          element defaults, optional
Brand       dist/brand.css         the Brand Scale, optional; on with <html data-scale="brand">
Components  dist/kairos.css        the kairos-* class vocabulary
Money       dist/format/money.ts   TT$8,500.00, or TTD 8,500.00 in an export
Dates       dist/format/dates.ts   3 Dec 2026
Places      dist/format/places.ts  the countries Kairos works in, and their towns
React       dist/react/            components emitting the classes above
Preview     docs/preview.html      every component, both themes
Emit        kairos-design emit     writes the CSS into a surface with no bundler
```

Everything above is reachable as `kairos-design/<name>` once the package is
installed. Import order is tokens, base (optional), brand (optional),
components.

`base.css` sets the page: ground, ink, body type, the 320px floor, and the
`[hidden]` reset. Import it and an app needs no stylesheet of its own to render
a Kairos page — what stays in the app is composition wired to its own data.

## Foundations

Read this section before writing a value. Everything below it is composition;
this is the part that decides whether two screens look like one system.

A number written by hand is the mechanism by which two apps that both use this
package end up looking nothing alike. An agent building a new screen has to
pick a spacing, and with no scale to pick from it picks a new one. Before these
scales existed, `kairos.css` shipped 38 distinct padding values, 13 gaps, 33
font sizes, and 11 tracking values against 3 tracking tokens — and referenced
none of the tokens that named them. `npm test` now fails on a literal where a
token exists, so this is enforced rather than requested.

### Space

Nine steps, fine at the bottom and coarse at the top. Every padding, margin,
and gap in the system is one of these.

| Token | Value | Reach for it when |
| --- | --- | --- |
| `--kairos-space-3xs` | 2px | Two things that are one thing: a glyph and its chip label |
| `--kairos-space-2xs` | 4px | Inside a control |
| `--kairos-space-xs` | 6px | A label and the control under it |
| `--kairos-space-sm` | 8px | Siblings in a row: chips, nav rows |
| `--kairos-space-md` | 12px | Table cell padding, fields in a form |
| `--kairos-space-lg` | 16px | Panel padding, and the gap between panels |
| `--kairos-space-xl` | 24px | Between sections on a screen |
| `--kairos-space-2xl` | 32px | A sign-in panel, a page that is one block |
| `--kairos-space-3xl` | 48px | Brand Scale only |

Role tokens sit on top, so a call site names its decision rather than its size:
`--kairos-panel-pad`, `--kairos-section-pad`, `--kairos-page-pad`,
`--kairos-screen-pad`, `--kairos-pad-control`, `--kairos-pad-cell-x`,
`--kairos-pad-cell-y`, `--kairos-gap`, `--kairos-field-gap`,
`--kairos-form-gap`. Making cells tighter everywhere is one edit to
`--kairos-pad-cell-y`, not a search for `12px`.

The last two are form density. `--kairos-field-gap` is the gap between a
field's label, control and message; `--kairos-form-gap` is the gap between
fields. They default to `xs` and `lg`, and they are what every form in every
consuming app resolves through, so a tighter form is one edit rather than two
literals in two rules.

From an app, reach the scale through `kairos-stack--*` and `kairos-pad--*`
rather than through the tokens. Those modifiers are the scale.

### Type

Eight steps. `--kairos-text-body` stays in `rem` so a reader's browser setting
still moves it; the rest are `px`, because the ranks being removed were
half-pixel ones.

| Token | Value | Rank |
| --- | --- | --- |
| `--kairos-text-2xs` | 10px | A count on a nav row |
| `--kairos-text-xs` | 11px | State chips, table headers |
| `--kairos-text-sm` | 12px | Field labels, hints |
| `--kairos-text-md` | 13px | Nav rows, secondary body |
| `--kairos-text-body` | 0.875rem | Body, table cells; `1rem` (16px) below 900px |
| `--kairos-text-lg` | 16px | Panel headings, and every text input |
| `--kairos-text-xl` | 20px | A large figure |
| `--kairos-text-title` | 24px | The page title, in the display family, once per screen |

Role aliases: `--kairos-text-heading`, `--kairos-text-label`,
`--kairos-text-chip`, `--kairos-text-button`, `--kairos-text-meta`,
`--kairos-text-input`. An input takes 16px because below that Safari zooms the
page when the field is focused.

Buttons read `--kairos-text-button` (12px) and, small, `--kairos-text-button-sm`
(11px). Below 900px (`screen and (max-width: 899px)`, where the bottom bar
replaces the sidebar) body text is 16px, `--kairos-text-button` is 14px and
`--kairos-text-button-sm` 13px; from 900px, and on paper, nothing moves. The
Brand Scale sets its own sizes and is not touched by this.

### Tracking

Four ranks, because nobody can tell 0.08em from 0.09em and the stylesheet was
shipping both. `--kairos-track-display` (0.02em), `--kairos-track-heading`
(0.06em), `--kairos-track-label` (0.08em), `--kairos-track-button` (0.14em).

### Breakpoints

Seven, and they are **documented constants referenced by convention, not
tokens**. That is forced, not chosen: a CSS custom property cannot be used in a
media query, because the query is evaluated before the cascade resolves one.
The alternative is `@custom-media`, which needs a PostCSS build — and this
package has deliberately never had a build step, since `dist/` is hand-edited
source and the export map points straight at it. Naming seven numbers is not
worth a toolchain. The numbers are typed by hand at each `@media`, and the
register lives at the foot of `tokens.css`.

Nothing enforces this list. Check it before adding an eighth width.

| Width | What moves |
| --- | --- |
| 420px | Dialog actions stack |
| 520px | The filter bar's search field takes its own row |
| 640px | An equal-width action row collapses to one column |
| 768px | The table-to-card swap, and the main mobile boundary |
| 900px | The sidebar appears and the bottom nav goes |
| 980px | The login grid collapses to one column |
| 1200px | The main region takes its roomiest padding |

Where a boundary needs both sides it is written as a complementary pair —
`max-width: 767px` against `min-width: 768px`, `max-width: 899px` against
`min-width: 900px`. That is one boundary written correctly, not two widths.

All seven were measured either side in a browser, and each one changes a layout
no other one changes — so this is already the smallest set that keeps every
layout correct. Folding 420 and 640 into 520 was tested and rejected on the
numbers; see `docs/decisions.md`.

The filter bar shows the alternative. It reflows from one column to four across
seven widths on `auto-fit` and `minmax` alone, with no media query at all.

### Line, radius, and the stamp

Two border weights and no third: `--kairos-border-w` draws a container and
separates rows inside one, `--kairos-border-w-strong` marks a control that
takes input and the rule under a table header. `--kairos-rule-w` is the 4px
accent bar down the side of a banner, which is a marker rather than a border.
The focus ring takes `--kairos-focus-w`.

Radius is sharp by default: `--kairos-radius-button` is 0,
`--kairos-radius-chip` 2px, `--kairos-radius-input` 4px, and
`--kairos-radius-panel` 10px. Softer radii belong to the named Brand Scale card
families and to nothing in a tool.

The stamp is flat, offset bottom-right, zero blur, zero spread, and it inverts
to linen on dark. Since 0.23.0 it is `--kairos-shadow-press`, `4px`, and only a
button under the pointer wears it. A button at rest or pressed has no shadow.
An app's own button that wants it reads `--kairos-shadow-press` in its hover
rule.

The older stamp tokens stay declared so an app that reads one does not break.
Nothing in the package reads them now: `--kairos-shadow-pressed` (2px),
`--kairos-shadow-stamp` (4px), `--kairos-shadow-stamp-hover` (6px),
`--kairos-shadow-stamp-inset` with its `-hover` and `-pressed`, and
`--kairos-stamp-offset`.

Every surface takes the brief's soft card shadow. `--kairos-shadow`,
`--kairos-shadow-card` and `--kairos-shadow-lg` are all
`--kairos-shadow-soft-card` now (they were the 4px, 6px and 8px stamps), on
cards, panels, menus, dialogs, popovers, toasts and the skip link. The names
stay so that an app's own card that reads one goes soft with the package's.

**A top-level panel is raised; anything nested inside one is flat.** One rule,
so nobody has to decide. Two shadows stacked muddy rather than give depth, and
`kairos.css` enforces it — `.kairos-panel .kairos-panel`, `.kairos-card`, and
`.kairos-subpanel` all drop to `none`.

That guard is written against this package's classes and so cannot see an
app's. A `kairos-panel` inside a surface's own raised block is nested to the
reader and top-level to the selector, which is how the card's QR frame came to
wear its own shadow inside a face already wearing one. Where the enclosing block
is an app's class, the call site says it: `kairos-panel--flat`.

The buttons that take the stamp on hover are the primary, the confirmation's
destructive solid, the page header's primary and the outline button. Tertiary,
ghost and outline danger wear no shadow.

### Motion

`--kairos-duration-fast` (120ms) for a menu leaving, `--kairos-duration`
(200ms) for everything that opens, appears or closes, for a control changing
state and for a page, `--kairos-duration-enter` (450ms) for a Brand Scale
entrance, `--kairos-duration-sheet` (320ms) for a phone's bottom sheet.
`--kairos-ease` is the only easing, apart from that sheet's own
`--kairos-curve-sheet`. `--kairos-motion-settle` (8px) is
how far anything that settles travels. Under `prefers-reduced-motion` every
duration in this package becomes `--kairos-duration-none` (1ms), so the
movement goes and the `animationend` that code waits on still fires.

**What moves at the Product Scale (0.23.0).** Motion says where something came
from, or that something is happening. One rule: what opens over the page
animates in and out, what opens or appears inside the page after a press grows
into its place and shrinks out of it, a control eases into its new state, and
nothing moves that the person did not cause.

| What | How | Where it lives |
| --- | --- | --- |
| Changing page | The main area cross-fades in `200ms`; the sidebar stays still | `kairos-vt-main`, `kairos-vt-root`, `kairos-vt-page` |
| Going deeper or back | Deeper (Business, then Domains, then a domain) settles `8px` in from the right; Back settles `8px` in from the left | `kairos-vt-forward`, `kairos-vt-back`, or the types `kairos-forward` and `kairos-back` |
| Dialogs, sheets, toasts | A dialog and a toast fade and settle `8px` in `200ms`, and fade out; a sheet slides in from its edge. Closing plays too | `Dialog`, `Sheet`, `ToastProvider`: `kairos-dialog-overlay`, `kairos-dialog-content`, `kairos-sheet`, `kairos-toast`, on Radix's `data-state` |
| A phone's bottom sheet | Every dialog, sheet and menu on a phone. Slides up in `320ms`, then follows the finger: a long pull down or a flick closes it, a short one springs back, and a pull up takes a long one to full height. Its scrim fades with it. It is slower than the rest because it carries on from a hand | `Dialog`, `Sheet`, `NavMenu`, `KairosMenu`: `kairos-bottom-sheet`, `kairos-bottom-sheet-scrim`, on Base UI's `data-swiping`, `data-starting-style` and `data-ending-style` |
| Menus, popovers, select lists, tooltips | Fades in and settles `8px` away from its trigger in `200ms`, and fades out in `120ms`. A tooltip only fades | `OverflowMenu`, `AccountMenu`, `AppSwitcher` in the sidebar, `Popover`, `Select`, `Tooltip`: `kairos-overflow-menu`, `kairos-popover`, `kairos-combobox-menu`, `kairos-tooltip`, on Radix's `data-state` and `data-side` |
| The Kairos menu | Its panel settles `8px` down from the button in `200ms` and fades out; on a phone it is a bottom sheet. A list inside it settles `8px` in from the right, and from the left on the way Back | `KairosMenu`: `kairos-menu-panel`, `kairos-menu-view` |
| A section that folds | The caret turns, the section grows to its full height in `200ms` and its body fades in. Closing plays too. A menu heading (`NavSection`) does the same with its links | `DisclosureSection`, `CollapsibleCard`, `SummaryFold` and any `<details>`: `kairos-disclosure-caret`, `kairos-disclosure-body`, `kairos-collapsible-card-body`, `kairos-summary-fold-body`; the height is `OpenCloseMotion` |
| Anything that appears or goes after a press | Fields under a choice, an added row, a message under a form, the next step: it grows from nothing and fades in, shrinks and fades out, and what is below moves with it. One thing taking another's place goes from the old height to the new. A long list replaced only fades | `OpenCloseMotion`, once in the app's root layout. No screen asks for it |
| A control changing state | Hovered, focused, current, selected, pressed or checked: its fill, border, text, shadow and underline colour ease in `200ms`. Nothing snaps | Every control class, through one list: `--kairos-state-properties` |
| A link that is loading | The pressed menu item shows it is loading at once, before the page arrives | The app: Next's `useLinkStatus` on its nav link |
| Something that is loading | A skeleton in the shape of the page; a ring turning in a busy button | `Skeleton`, `SkeletonStack`, in the app's `loading.tsx`; `Button`'s `loading`: `kairos-skeleton`, `kairos-spin` |
| Setup progress | The bar fills; a finished step's tick draws, then the row folds away and the next moves up | The app, with these tokens |

What a person did not cause appears in place: a page loading, data refreshing
by itself. A screen full of arriving parts is a screen you wait for.

**Render `OpenCloseMotion` once, in the root layout (0.30.0).** It draws
nothing. It watches the page and eases what React adds, removes, folds or hides
within a few seconds of the person's own press or typing. Put
`data-motion="none"` on an element to leave everything inside it alone: a board
a person drags, an editor, a chart. A part that already plays a CSS animation
on arriving is left to it. What leaves is drawn by a copy marked
`data-leaving`, so a rule that hides by a state higher up the page has to skip
it: `:not([data-leaving])`. A part shown and hidden by a style alone is seen
when its button has `aria-expanded` and names it in `aria-controls`. Do not write a height animation in an app.

`kairos-motion-fade-up`, `kairos-motion-fade-in` and
`kairos-motion-slide-in-right` are Brand Scale primitives. Do not put one on a
Product Scale page or its root: an app that did had some pages sliding in and
others not.

An app's own control follows the same rule with the same list:

```css
.app-thing {
  transition-property: var(--kairos-state-properties);
  transition-duration: var(--kairos-duration);
  transition-timing-function: var(--kairos-ease);
}
```

**Page changes in a Next app.** With `experimental.viewTransition` on, wrap the
main area's children in React's `<ViewTransition>` and name the classes:

```tsx
import { ViewTransition } from 'react';

<main className="kairos-main">
  <ViewTransition
    default="kairos-vt-page"
    update={{ 'kairos-forward': 'kairos-vt-forward', 'kairos-back': 'kairos-vt-back', default: 'kairos-vt-page' }}
  >
    {children}
  </ViewTransition>
</main>
```

Mark a navigation's direction with `addTransitionType('kairos-forward')` or
`'kairos-back'` inside the transition that navigates. Put `kairos-vt-root` on
`<html>` so only the main area moves. Without React's component, put
`kairos-vt-main` on the main element and start the transition with
`document.startViewTransition({ update, types: ['kairos-forward'] })`. The
reduced-motion guard names these pseudo-elements itself, since they belong to
the document rather than to a `kairos-` element.

## Shell

| Class | Use for | Do not use for | Modifiers |
| --- | --- | --- | --- |
| `kairos-app-shell` | App frame: sidebar or bottom nav plus main region. Write it through `AppShell`, which also places the body column, `kairos-view`, and the mobile-only theme toggle | Brand Scale pages; hand-assembling the frame, which is how two apps ended up with different `<main>` widths | — |
| `kairos-sidebar` | 220px desktop nav | Mobile; use `kairos-bottom-nav` | — |
| `kairos-sidebar-brand` | The inverted plaque at the top of the sidebar. It holds one `kairos-product-lockup` and sets `color`, which is what the lockup's rule follows | A second logo anywhere else on the screen; stacking a mark over a separate product name, which is what it used to do | — |
| `kairos-bottom-nav` | Five-item mobile tab bar | More than five destinations | — |
| `kairos-topbar` | Mobile brand row. `kairos-topbar-brand` holds the product lockup and nothing else | Desktop; setting type on the brand row, which is the per-context invention the lockup replaces | `--switcher` |
| `kairos-page-header` | 56px row: title left, actions right. Below `768px` the actions take their own row as a grid: the primary first, the menu in a narrow end column beside it | A second header inside a panel | — |
| `kairos-page-title` | The one display-family element on the screen, 24px. A word too long for its line (an email address) breaks rather than running off the card | Any other heading | — |
| `kairos-page-header-description` | One line under the title, and only an instruction the person acts on now: `Choose a customer to start`. `PageHeader` renders it from its `description` prop | Explaining what the screen is; that belongs in the screen's help | — |
| `kairos-page-title-row` | The title and the screen's one help control, in that order. `PageHeader` writes it when it has `help` | Any other control beside the title | — |
| `kairos-page-header-secondary` | The one outline action beside the primary, hidden below `900px` where its copy in the menu (`kairos-overflow-item--folded`) takes over. `ActionSet` writes both | A second secondary, or one with no copy in the menu, which would leave a phone without the action | — |
| `kairos-subnav` | The pages inside one area, as one row of links under the page header: `-list`, `-link` with `[aria-current="page"]`, `-count`. Scrolls sideways and never wraps. `SubNav` renders it | Tabs inside one record (`kairos-tabs-list`), filters on one list (`kairos-segmented`), or a second row of sidebar links | — |
| `kairos-view` | The centred content column inside `kairos-main` | A tile dashboard that wants the full width | — |
| `kairos-filter-bar` | The row above a record list: search, segmented filters, and any field the screen filters by. `FilterBar` renders it | Sorting; the table header does that. A submit button on a bar that narrows live | — |
| `kairos-theme-toggle` | System / Light / Dark | Any other setting | `--inline` |
| `kairos-skip-link` | First focusable element on every page | — | — |
| `kairos-shell-body` | The column beside the sidebar that holds the topbar and `kairos-main`, and owns the viewport height | A content wrapper inside `kairos-main`; that is `kairos-view` | — |
| `kairos-nav-link` | One sidebar destination, `36px`, amber on `[aria-current="page"]` | An action; a nav row goes somewhere | — |
| `kairos-nav-group` | The label over a group of nav rows, `10px` tracked caps. `NavGroup` writes it over links that are always in view, `NavSection` inside a heading that folds | A nav row itself | — |
| `kairos-nav-section` | A menu heading that folds its links away: `-header`, the whole row as a button, as high as a link in the sidebar and `44px` in the phone's menu and under a finger; `-chevron`; `-links`. The section with the current page carries `[data-current]` and is always open. `NavSection` renders it, with the rule that folds it before the page has woken | A short menu; that is `kairos-nav-group`. Folding part of a page; that is `kairos-disclosure` | — |
| `kairos-nav-menu` | The sidebar's list inside a phone's sheet: `44px` rows and `16px` words below `900px`, with `-foot` for what the sidebar has at its foot. `kairos-nav-menu-trigger` is the `44px` Menu button at the right of the top bar. `NavMenu` renders all of it | A list of actions; that is `kairos-overflow-menu` | — |
| `kairos-nav-sheet` | The full-screen nav a phone opens from the topbar, below `900px`, written by hand. A new screen uses `NavMenu` | Desktop, and any list of actions; that is `kairos-overflow-menu` | — |
| `kairos-breadcrumb` | The trail above a page title, and only where nesting is real | Restating the nav item you are already on | — |
| `kairos-tabs-list`, `kairos-tab` | Tabs within one record, ruled underneath, active on `[data-state="active"]` | Filtering a list; that is `kairos-segmented`. Navigation between pages; that is `kairos-nav-link` | — |
| `kairos-wizard-step` | One step in `kairos-wizard-steps`, with `[data-done]` and a `-marker`. Keeps its label on one line; the rail scrolls | A tab; a step has an order and a completion. A new sequence; that is `kairos-steps` | — |
| `kairos-tool-surface` | A one-panel screen centred in the viewport: sign-in, a not-found, a single prompt | An app screen with a shell; that is `kairos-app-shell` | — |
| `kairos-sign-in`, `kairos-auth` | The auth block on that surface, capped at `25rem` and `24rem` and never wider than the phone it is on. It sets a width and paints nothing; the form inside it carries `kairos-panel kairos-pad`, which `AuthForm` writes | Two names for one thing in a new screen — pick `kairos-auth`, which carries the form, header and link elements | — |
| `kairos-login-grid` | The two-column sign-in layout, collapsing at `980px` | A content grid; that is `kairos-grid-auto` | — |
| `kairos-setting-row` | A settings label and its control on one line, wrapping | A form field; that is `kairos-field` | — |

## Data

| Class | Use for | Do not use for | Modifiers |
| --- | --- | --- | --- |
| `kairos-table` | Repeating records, desktop | Fewer than 3 records; heterogeneous summaries | — |
| `kairos-table-wrap` | The scroll container around a table | A panel that should swap to cards instead | — |
| `kairos-table-panel` | **A modifier on `kairos-panel`**, never a replacement. Removes the padding and clips the header band to the radius | Writing it alone: on its own it paints no border, no ground, no radius, and no stamp | — |
| `kairos-sort-header` | Header-cell sort button, carries `aria-sort` | Headers with no natural order | — |
| `kairos-pagination` | The one pager under a record list: the position sentence at one end, the controls at the other | A second pager for the cards; the table and the cards are one list and share it | — |
| `kairos-pagination-controls` | The Previous/Next pair inside `kairos-pagination`, kept together when the sentence wraps above them | Page-number links; a list this size does not need them | — |
| `kairos-selection-cell` | The checkbox column on a selectable table, header and body. Always first, always narrow | A second control column; `DataTable` renders this one from `selectable` and a call site cannot declare another | — |
| `kairos-bulk-bar` | The bar over a list with a selection: the count at one end, a slot for what the screen does with it at the other | Composing the actions inside the slot; that is `ActionSet` | — |
| `kairos-record-card` | The same records below 768px | Desktop lists | `--inert` |
| `kairos-collapsible-card` | Detail-heavy cards, collapsed by default | Cards of 3 fields or fewer | — |
| `kairos-disclosure` | A section of a screen that stays closed until wanted: a record's related list, a form's optional group, the rare things at the bottom. Closed it is one row: `-caret`, `-heading` holding `-title` and the `-meta` line that says what is inside, then `-count`; open it shows `-body`. On `<details>`. `DisclosureSection` renders it | The record's essentials — who, how much, what state — which stay open; a sequence, which is `kairos-steps` | — |
| `kairos-disclosure-group` | Several `kairos-disclosure` sections in one panel, ruled apart: one raised panel for a record's related lists rather than one each | A single section, which is already a panel | — |
| `kairos-state-chip` | Status of a record | Counts, labels, categories | `--settled` `--overdue` `--awaiting` `--draft` `--neutral` |
| `kairos-panel` | Bordered container: ground, border, radius, and the soft card shadow — pair it with `kairos-pad` | A panel nested in another one, which is flat; take `--flat` where the enclosing block is an app's own class | `--flat` |
| `kairos-pad` | The padding inside a panel or card | Spacing between blocks; that is `kairos-stack` | `--xs` `--sm` `--lg` |
| `kairos-empty-state` | A list or table with no records | Errors; use `kairos-banner` | — |
| `kairos-metric` | A single figure with its label | A figure inside a table cell | — |
| `kairos-skeleton` | Loading placeholder shaped like its content | Empty states | `--line` `--heading` `--label` `--row` `--control` `--summary` |
| `kairos-figure` | Money and any figure that must not break across lines, anywhere — a cell, a card, a `<dd>`, a summary row. Tabular numerals plus `overflow-wrap: normal`, which is the half that gets left out: the space after the currency code is non-breaking and does nothing about a break inside the digits | Text | — |
| `kairos-record-list` | The card list below `768px`. It is `display: none` above that width, so it is the pair to `kairos-desktop-table` and not a layout you reach for directly | A grid of cards on desktop | — |
| `kairos-record-rows`, `kairos-record-row` | Records inside a panel as ruled rows rather than a table: a dashboard summary, a short related list | Repeating records with columns to compare; that is `kairos-table`. Fewer than three; write them out | — |
| `kairos-record-open` | The whole-row target on a ruled row, with `-label` naming the record | A table row; the row handler and the identifier link do that | — |
| `kairos-record-link` | The linked identifier in a row or card. Bold, so the identifier is the heaviest ink in the row | `Open` or `View`; the link text has to name the record | — |
| `kairos-cell-note` | A second line under a cell's value, muted and small | The value itself | — |
| `kairos-cell-secondary` | A cell that reads one rank below the identifier | Muting a whole column; the data is the heaviest ink on the screen | — |
| `kairos-columns-cell` | The column-visibility control's cell, last and narrow, beside `kairos-selection-cell` | A second action column; the row carries the identifier, the menu and the checkbox and nothing else | — |
| `kairos-tile` | A dashboard count as a link: `-heading`, `-name`, `-count` | A figure with no destination; that is `kairos-metric` | — |
| `kairos-definition-grid` | A record's fields as a `<dl>`, label over value, on a detail screen | A form; a definition list is read, not edited | — |

A table panel takes three classes: `kairos-panel kairos-table-panel
kairos-desktop-table`. Paykit's call sites always wrote all three; when that
pattern moved into `DataTable` the first was dropped, and for three versions
every table the registry rendered floated on the page with no container at all.
`.kairos-table-panel:not(.kairos-panel)` now draws a dashed red outline so the
mistake is unmissable rather than invisible, and a test fails on it.

`kairos-panel` paints the border, the ground, the radius, and the soft card shadow; the
padding is `kairos-pad`, a separate class. A panel written by hand takes both. The
`Panel` component applies `kairos-pad` for you and drops it when you pass
`flush`, so a table can supply its own — which is the whole meaning of that
prop, and it was inert for as long as the component applied no padding to
remove.

One list has one pager. The table above 768px and the cards below it are two
renderings of the same records, so `kairos-pagination` sits under both rather
than inside the table panel, and the cards page exactly as the table does. A
second pager would give one list two positions to be in and would announce the
same page change twice. Infinite scroll on the cards is a different product
decision and is not this.

The position reads as a sentence — `Showing 1 to 25 of 300` — and that sentence
is the live region. Sorting needs a hidden announcer because a re-ordered table
says nothing a screen reader can read; a page change already writes its new
position on the screen, so the words a sighted reader sees are the words that
get announced. No pager renders when the records fit one page.

Selection is a table affordance, not a column. `DataTable` renders it from its
`selectable` prop, so the checkbox is always the first cell and there is never
a second one — a call site that can declare a selection column can declare two,
and can put one last. The row still carries three things and no more: the
linked identifier, the overflow menu, and the checkbox.

A selection survives a sort and a page change, because it is keyed by the row
id the call site supplies rather than by position. `kairos-bulk-bar` states the
whole count, not the part of it currently on screen, so records ticked on page
one stay discoverable from page three. The bar's action slot ranks nothing and
arranges nothing; the composition of those actions is `ActionSet`.

Below 768px the list renders as record cards, and a card carries no checkbox.
What a card renders is the `record-card` contract and it is settled elsewhere.

Columns run in the order the user reads a record by: the human-readable
identifier, then the secondary identifiers that separate two similar names,
then dates and statuses, then figures, then actions. `DataTable` takes the
order from its `columns` array. Tables written before this rule lead with the
status chip; that is the superseded order, not a local choice to preserve.
Where the hierarchy leaves the order open, ask rather than guess.

## Actions

| Class | Use for | Do not use for | Modifiers |
| --- | --- | --- | --- |
| `kairos-button` | Any action, on a `<button>` or on an `<a>` that navigates | — | `--sm`, and `[aria-busy]` for one waiting on a response |
| `kairos-button-stack` | The two label cells of a button that can load, sharing one grid area so the box is the wider of them in both states | A button that cannot load; it takes no wrapper and renders its children directly | — |
| `kairos-page-header-primary` | The one primary action on the screen | A second amber claim | — |
| `kairos-action-row` | A row of buttons. Below `640px` it is a grid: the primary first at full width, every other action full width under it, and a menu trigger in a narrow end column beside the first of them | A single button | `--equal` `--end` `--top` |
| `kairos-overflow-menu` | Secondary and destructive row actions | The primary action | — |
| `kairos-overflow-item` | One row inside the menu | — | `--destructive` `--divided`, `--folded` for a page header's secondary that the menu carries only below `900px`, `--help` for the menu's help footer (with `kairos-overflow-item-glyph`, its ⓘ), and `[data-disabled]` for one that is unavailable |
| `kairos-dialog-content` | Modal surface. Centred with `inset` and `margin: auto`, capped to the visible height (keyboard included, from `--kairos-viewport-h`, `-top` and `-bottom`, which `Dialog` writes while open; `100dvh` without script), and a bottom sheet at `640px` and below with a `48px` strip of scrim left above it. Fades and settles `8px` in and out on `data-state`; slides up on a phone | Page-level notices | — |
| `kairos-sheet` | The side panel, on `kairos-dialog-content`: from the right, `480px` (`--kairos-sheet-w`) and the full visible height, sliding in; at `640px` and below the dialog's bottom sheet. `Sheet` renders it | A short question, which is a dialog | — |
| `kairos-bottom-sheet` | What a dialog, a sheet and the Kairos menu are on a phone: it follows the finger, closes when dragged down and, when it holds more than fits, pulls up to full height. `data-pulls` marks one with two heights, `data-full` one at full height, `data-keyboard` one being typed in, whose `kairos-dialog-actions` then sit at the end of the form. `Dialog`, `Sheet` and `KairosMenu` render it | Writing by hand; the dragging is script | — |
| `kairos-bottom-sheet-scrim`, `kairos-bottom-sheet-room`, `kairos-bottom-sheet-grabber` | Its scrim, the visible part of the screen it stands in, and the bar at its top, which is a button when there are two heights | Anything else | — |
| `kairos-dialog-body` | The part of a dialog or sheet that scrolls, under the head. A `kairos-dialog-actions` row inside it sticks to its bottom, with a hairline above it while more of the form is hidden underneath | Putting the title or the close inside it | — |
| `kairos-dialog-description` | One line under a dialog's title, in the head, so it stays in view. `Dialog` renders it from `description` | A paragraph of instructions; that goes in the body | — |
| `kairos-segmented` | Filters and wizard steps. Every option is one width; a row that doesn't fit becomes even rows, and a long label takes two lines. `Segmented` renders it. An app that draws its own, of links, puts `segmentStyle(labels)` on it, or it never wraps | Anything styled as a button row | `--links` |
| `kairos-icon-action` | An icon-only control that has an `aria-label` naming its record | A rail of three per table row | `--accent` `--danger` |
| `kairos-overflow` | The inline wrapper the menu trigger sits in | Positioning the menu; Radix owns that wrapper and a rule here cannot move it | — |
| `kairos-inline-action` | An underlined action inside a sentence or a cell, `24px` target | A ranked action; that is `kairos-button--tertiary` | — |
| `kairos-inline-actions` | Two or three inline actions pushed to the end of a row | A row of buttons; that is `kairos-action-row` | — |
| `kairos-dialog-actions` | The footer of a dialog, actions to the end, stacking full-width below `420px`. Last in the form, inside `kairos-dialog-body`, it sticks to the bottom while the fields scroll, so Save stays in view and stays the form's submit button. While a phone's keyboard is up it waits at the end of the form instead, and the room goes to the fields | Composing or ranking them; that is `ActionSet` with `context="dialog"` | — |
| `kairos-dialog-overlay`, `kairos-dialog-title` | The scrim and the heading of a dialog. `Dialog` renders both | A page-level heading; that is `kairos-page-title` | — |
| `kairos-dialog-head` | The title and the close control: a grid, so the title wraps in its own column and the close keeps the top-right corner. `Dialog` renders it | A wrapping row such as `kairos-split`, which drops the close under a two-line title | — |
| `kairos-block` | A button that fills its container, on a phone or in a stacked dialog footer | A desktop action row, where a full-width primary reads as a banner | — |

**A button is flat until the pointer is on it (0.23.0).** The main and outline
buttons behave the same at both scales. At rest there is no shadow. On hover
the button lifts `2px` up and left onto a hard `4px` ink offset
(`--kairos-shadow-press`). Pressed, the shadow goes and the button shrinks to
`scale(0.98)`. The amber fill is what ranks the primary above the outline
button. The two share every edge, stacked or in a row, and every label is
centred in its box. The hover shadow is painted outside the box, so leave a few
pixels of padding inside a container that clips its overflow. Do not add a
margin or take width off a primary for it.

Destructive actions live in `kairos-overflow-item--destructive` and are gated by
a dialog that names the record. The confirm button takes the destructive
treatment, never amber.

**A button waiting on a response is not a disabled one.** `aria-busy` keeps the
rank's fill and border and takes none of the disabled treatment: the two
disabled signals say "still unavailable when you look back", and greying out
the action somebody just pressed reads as the press having failed. What it loses
is hover, press, and any further click. It keeps its tab stop — `disabled` would
move focus to the body at the moment the answer arrives, on the control the user
just pressed Enter on — so `aria-disabled` carries the state and the click
handler refuses the press.

The box is held by rendering both labels into one grid cell, so it measures the
wider of the two in every state. A label swapped in place measures its own
content, and `Save` becoming `Saving…` is a button that grows under the pointer
that is still on it.

In React, do not assemble these by hand. `ActionSet` takes the actions and
decides the rank, the placement, the order and the confirmation; the one
judgement it leaves you is which action is primary on the screen.

## Forms

| Class | Use for | Do not use for | Modifiers |
| --- | --- | --- | --- |
| `kairos-field` | Label, control, hint, and error as one unit | Read-only display of a value | `--narrow` for a field sized to a day or a short code rather than to its column |
| `kairos-input-field` | Text, number, textarea; 16px minimum | — | — |
| `kairos-select` | Native select, styled; wrap in `kairos-select-wrap` for the caret, which `SelectField` does for you. Also the combobox trigger, which is the same box | More than ten options — past that a person cannot see the list and needs to type, and this control cannot be typed into | `--wide` for one holding a name rather than a code |
| `kairos-combobox` | The combobox trigger, beside `kairos-select` — adds the value/caret layout a button needs and a select does not | Ten options or fewer, where the native select opens the platform picker on a phone | — |
| `kairos-menu` | The Kairos menu: `kairos-menu-button` with its `-face`, `-product`, `-arrow`, `-line`, `-initials` and `-under`; `kairos-menu-panel` with its `-body`, `-view`, `-who`, `-top`, `-title`, `-rows`, `-group` and `-message`; and `kairos-menu-row` | Any other menu; row actions are `kairos-overflow-menu` | — |
| `kairos-combobox-menu` | The list a combobox opens, with `-filter`, `-list`, `-item`, `-tick` and `-empty` inside it | Row actions; that is `kairos-overflow-menu` | — |
| `kairos-input-label` | The field label, uppercase and tracked | A heading | — |
| `kairos-field-hint` | What the field expects | Error text | — |
| `kairos-field-error` | Plain language saying what to do next | A generic failure string | — |
| `kairos-wizard-steps` | Multi-step progress on a rail that scrolls | A button row. A new sequence; that is `kairos-steps` | — |
| `kairos-steps` | A sequence on one row that never wraps: a composer's steps, an import's stages. `-list`, `-item` with `[data-current]`, `kairos-step` with `[aria-current="step"]` and `[data-done]`, `kairos-step-number`, `kairos-step-label`. Below the width its names need, every step but the current drops to its number. `Steps` renders it | Navigation between pages, which is `kairos-subnav`; filters, which are `kairos-segmented` | — |
| `kairos-affix` | An amount and its unit in one box: an input, then a `kairos-select` in its wrap or a word in `kairos-affix-text`, sharing the border between them. `Field` writes it from `suffix` | Two separate fields, which a wrapping grid can lay out apart | — |
| `kairos-form-grid` | Fields across the width, `auto-fit` from `220px`, bottoms aligned | A single column; that is `kairos-form-stack` | — |
| `kairos-submit-wrap` | A submit button with a status line reserved beneath it, so a result arriving moves nothing | Wrapping a whole form | — |
| `kairos-action-status` | The line under a submit saying what happened | A page-level notice, which is `kairos-banner`, or a field's own error, which is `kairos-field-error` | — |
| `kairos-submit-error` | A failed submit, with the accent rule down its left edge | A field-level error | — |
| `kairos-error-text`, `kairos-row-error` | Error text in brick, `13px` | A new screen. These two are the same declarations under two names, and `kairos-field-error` is the one inside a field — reach for that first and use these only where an error has no field to belong to | — |

A field holds its label, hint, and error rows whether or not they carry
content, so validating a form does not move the layout.

**A form that carries one message for all of its fields says so, and stops
paying for the rows it does not use.** `kairos-form-stack--one-message`
collapses the empty message row on every field inside it. It is for the form
whose errors are about the whole form rather than any one field — a sign-in
screen, where what is wrong is the username and password together. That form
reserves its own row for the message, so the no-shift guarantee moves up a
level rather than being given up: leave the form's row out and the shift comes
back. A field that has a hint keeps it.

**Ten is the boundary between the two chooseers, and it is a number rather than
a judgement.** Ten options or fewer: the native `<select>`, which opens the
platform picker on a phone, works before hydration, and costs nothing. More
than ten: `Select`, which puts a filter box above the list, because past that
a person can no longer see whether what they want is in it. The same number
decides whether that filter box appears, so there is one boundary and not two.

## Feedback

| Class | Use for | Do not use for | Modifiers |
| --- | --- | --- | --- |
| `kairos-banner` | Page-level notice, one per screen | Field-level errors | `--danger` `--warning` `--success` `--inline` |
| `kairos-toast` | Transient confirmation of a completed action: "Saved". Fades and settles `8px` in, fades out, follows a swipe to the right | Anything the user must act on, or a failure | — |
| `kairos-toast-region` | The fixed container: `role="status"` as `ToastRegion`, Radix's list as `ToastProvider` renders it | — | — |
| `kairos-progress-dot` | The pending ring, in `currentColor`, so it takes the colour of whatever it sits in | Determinate progress; a ring that never fills cannot show how far along a batch is | — |
| `kairos-spin` | The rotation, on its own class so anything can turn | Carrying the meaning by itself. Under `prefers-reduced-motion` the guard stops it after one pass, and a static ring says nothing — pair it with a word | — |
| `kairos-tooltip` | A short explanation attached to a control, on hover or focus | A control's only name or description — hover does not exist on touch and does not appear in a screenshot | — |
| `kairos-popover` | A small panel of content or controls anchored to what opened it | A list of actions, which is `kairos-overflow-menu`; or anything you need an answer to, which is `kairos-dialog-content` | — |

There is no accent banner. Amber is the action colour, and a banner is not an
action.

## Brand

| Class | Use for | Do not use for | Modifiers |
| --- | --- | --- | --- |
| `kairos-product-lockup` | Naming a Kairos app: the icon, a 2px rule, the product name in the display family. Every place a tool says which app it is — sign-in, sidebar plaque, mobile top bar | A Brand Scale page, where the full lockup carries the company; setting its size at the call site | — |
| `kairos-lockup` | The CDN artwork, theme-switched. Inside a tool this is the `icon` variant, placed by `kairos-product-lockup` | A redrawn or recoloured logo; the full wordmark beside a product name set in the display family, which puts two wordmarks on one screen | `--light` `--dark` |
| `kairos-wordmark` | Text wordmark where the image will not fit | Replacing the lockup on a login screen | — |
| `kairos-section-tag` | Opening a section on a Brand Scale page: a label, then a rule to the edge | A heading inside a panel; that is `kairos-section-title` | — |
| `kairos-kicker` | The eyebrow over a page title, and only where it names real nesting: `Invoices` above `Invoice INV-0042` | A top-level screen, where the nav item repeated above the title is two lines of chrome carrying no information | — |

Logos are linked from `https://cdn.kairossolutionstt.com` by URL, never copied
into a repo. Ship both variants, with the same `alt` on each, and let the
ground pick. The ground is `[data-theme]` — the same signal the tokens read,
and the only one, so the artwork cannot end up on a surface it was not drawn
for.

`kairos-section-tag` styles its own label, so the call site passes text and
nothing else. The two close names are deliberate: the skill calls this pattern
the section tag, and `kairos-section-title` is the body-family heading inside a
`kairos-section` panel. Brand Scale and Product Scale, and they are never
interchangeable.

The product lockup is the object a tool names itself with, and the three
sizes come from the context rather than from a prop: `--kairos-product-mark`,
`--kairos-product-rule` and `--kairos-product-name` default to the shell's
28px mark, and `.kairos-auth-header` raises them to 44px. Two rules hold it
together. The mark is always the icon, because `ICON + WORDMARK` contains the
word KAIROS and a product name in the display family beside it is a second
wordmark. And the product name is type, never artwork, so a new Kairos app ships its
identity by passing a string. Product names are one word at ten characters or
fewer: the sidebar plaque has 196px of usable width at `--kairos-sidebar-w`,
and a brand name that truncates is a different brand name.

The full `ICON + WORDMARK` belongs to Brand Scale — a site, an email header, a
PDF, a deck — where the reader may not know who Kairos is. A tool's sign-in
credits the company in writing instead, through `kairos-auth-credit`, which
`AuthScreen` renders and no prop turns off.

`kairos-sidebar-brand` is the exception worth knowing. It is an inverted
plaque, ink under a light page and bone under a dark one, so the mark on it
is whichever variant the rest of the page is hiding. The markup is the same
two images; the stylesheet flips them. Do not set `display` on a lockup from
an app rule — a selector like `.my-brand img` outranks the lockup's own and
renders both at once, one stacked on the other's cream tile.

## Brand Scale parts

The parts Kairos design brief v1 marks shared, for websites and other brand
surfaces. Each is a class block in `kairos.css` that reads role tokens for
colour, part tokens for size and the `--kairos-type-*` ranks for type, so it
renders at either scale and takes the brief's look under the Brand Scale
(`kairos-design/brand.css` and `<html data-scale="brand">`). Markup is native:
links, buttons, checkbox and radio inputs, so the keyboard is the browser's.
How a page arrives — reveals, wipes, staggers, a reel — is the site's code, not
the package's.

| Class | Use for | Do not use for | Modifiers |
| --- | --- | --- | --- |
| `kairos-text-link` | An inline call to action written as a link: ink at 700 over a 3px highlight underline that turns ink on hover, 44px tall. The label and its trailing `kairos-text-link-arrow` (→, which nudges on hover) go inside one `kairos-text-link-text` span, so the underline runs under the words only: `<a class="kairos-text-link"><span class="kairos-text-link-text">Words <span class="kairos-text-link-arrow">→</span></span></a>` | Navigation in the header, which is `kairos-menu-link`; a primary action, which is a button | `--external` for ↗, which moves up and out |
| `kairos-menu-link` | A header menu item, 44px: a highlight marker sweeps in behind the word on hover, and `aria-current="page"` carries a 3px underline | Links in running text | — |
| `kairos-lang-link` | The other language, named in that language, with `lang` and `hreflang`: the last menu item, set off by a 1px by 18px ink-3 hairline | Choosing between more than two languages | `--row` for its own 48px row in the phone menu, with the link underline |
| `kairos-required` | The asterisk after a required field's label, always `aria-hidden="true"`; the control carries `required`. `Field` writes it from `required`. Shown at the Brand Scale | The only signal that a field is required | — |
| `kairos-error-line` | A message about something that failed, outside a field: a 20px round badge with "!", then 15px text at 600 in the error colour. Shakes once when it appears, stilled by reduced motion | A field's own error, which is `kairos-field-error` (it takes the same badge and shake at the Brand Scale) | — |
| `kairos-tick-box` | A checkbox with its label: `kairos-tick-box-input` (native, visually hidden) then `kairos-tick-box-label`, a 24px square that shows a tick on tint once checked, in a 46px row. Wrap a set in `kairos-tick-box-group` (a `fieldset`) | A filter toggle, which is `kairos-segmented`; a dense form row, which is `kairos-checkbox-row` | — |
| `kairos-day-grid` | Picking one day: a radio group of `kairos-day-grid-cell` labels, each a `kairos-day-grid-input` then `kairos-day-grid-face` holding `-weekday` over `-date`. 5 columns of 62px cells; the picked day fills with picked and pops its ink frame. `aria-invalid="true"` turns the outer edge to the error colour | More than one pick, or a full calendar | — |
| `kairos-time-switch` | Picking one of 2 to 5 short options (morning, afternoon, evening): `kairos-time-switch-option` labels holding `-input` and `-label`, then one `kairos-time-switch-pill`, hidden until the first pick, that slides to the checked option. `aria-invalid="true"` on the track for its error edge | Six or more options; actions | — |
| `kairos-card--soft` | The brief's card on `kairos-card`: card fill, no border, the soft card shadow, square corners | A tool's bordered card (`kairos-card`) | `kairos-card--soft-rounded` for 2px corners on panels and lists |
| `kairos-inset-band` | A tint box inside the content width, for a closing call to action | A full-width band; never against a `kairos-section-band` without cream or white between them | — |
| `kairos-section-band` | The band ground across the full width behind one section | More than one section per page | — |
| `kairos-tint-card` | A flat tint box | A raised card | `--band` for the band ground |
| `kairos-tick-list` | Rows over rules, each `kairos-tick-list-item` holding a 28px `-box` with a drawn tick on a tick-green edge, then `-label` over `-value` | Steps in order, which is `kairos-step-line` | `--statement` for one statement per row with no label |
| `kairos-step-line` | Numbered steps in order: `kairos-step-line-item` holding a mono `-box` and its `-title`, joined by 2px tick-green lines; box 1 in highlight. Vertical under 520px | A wizard's progress, which is `kairos-steps` | — |
| `kairos-site-header` | A website's sticky white header, `--kairos-site-header-h` tall with a hairline under it: `-inner` (inside `kairos-wrap`) holding the logo, `-nav` with `kairos-menu-link`s and a `kairos-lang-link`, `-actions` with the small main button, and the `kairos-site-menu-toggle` under 900px | An app's top bar, which is `kairos-topbar` | — |
| `kairos-site-menu` | The phone menu sheet under the header: card fill, `kairos-site-menu-row` links divided by rules, the current page's row (`aria-current="page"`) underlined in its own ink. `kairos-site-menu-toggle` is its 46px button whose `kairos-site-menu-bars` cross into an X on `aria-expanded="true"`. Opening, closing, focus and the scroll lock are the site's | Desktop navigation | — |
| `kairos-site-footer` | A website's footer: card fill under a 1px top rule, `-columns` with mono `-heading`s and 46px `-link`s, and the `-legal` line over a rule | An app's footer | — |
| `kairos-placeholder` | Copy still to come, in coral at 600, inside the square brackets the copy writes | Real copy, or a form control's placeholder attribute | — |
| `kairos-photo-slot` | A picture still to come: tint and cream stripes in a white mat with the photo shadow, and a `kairos-photo-slot-label` saying what goes there | A loading state | — |
| `kairos-accordion` | Full-width website questions and expandable comparisons. Use the React `Accordion` with `items` containing a stable `id`, `question` and `answer` (text or React content). Multiple answers can open together. The heading defaults to h3. Use `heading="h4"` for nested groups. | Product settings use `kairos-disclosure`. | `kairos-accordion-item` for site entrance motion |
| `kairos-marker` | A highlight bar behind the foot of a marked phrase in a heading, tilted a degree | Body text, or more than one phrase per heading | — |
| `kairos-title-bar` | A highlight bar under a page title | Any heading below the page title | — |
| `kairos-type-display`, `kairos-type-title`, `kairos-type-title--compact`, `kairos-type-h2`, `kairos-type-h3`, `kairos-type-card`, `kairos-type-card--sm`, `kairos-type-quote`, `kairos-type-lead`, `kairos-type-statement`, `kairos-type-body`, `kairos-type-small`, `kairos-type-legal`, `kairos-type-label`, `kairos-type-price`, `kairos-type-time`, `kairos-type-button`, `kairos-type-nav` | The brief's type ranks. Each reads `--kairos-type-<rank>-*`: a 0.14 step at the Product Scale, the brief's size, weight, leading and tracking at the Brand Scale. Headings balance their lines; label, price and time are mono. `--compact` is the form page title (Contact, Reschedule, Cancel); `card` is a card heading (`--sm` a step under it) | Inside a tool's panels, which have their own heading rank | — |
| `kairos-wrap` | The content wrapper: `--kairos-gutter` as inline padding, so every section shares one left edge and a band behind it still runs edge to edge | A max-width container; the gutter is the width | — |

## Checkout parts

The order side of a checkout, in the shape Stripe Checkout taught people
(0.21.0). `OrderSummary`, `PriceDisplay` and `SummaryFold` render them. Every
amount is body type with tabular figures; the app formats it.

| Class | Use for | Do not use for | Modifiers |
| --- | --- | --- | --- |
| `kairos-price` | The large price at the top of an order: `kairos-price-amount`, then `kairos-price-period` ("per month") on its baseline, and `kairos-price-note` under it | A figure in a table or a stat; that is `kairos-figure` or `kairos-metric-value` | — |
| `kairos-order-summary` | An order: `kairos-order-lines`, then `kairos-order-totals` behind a rule, then `kairos-order-then` ("Then TT$… per month from …"). Each `kairos-order-line` holds a `kairos-order-label` (with a muted `kairos-order-detail`) and a `kairos-order-amount` | An invoice's line items, which are a table | `kairos-order-line--total`, the total in bold behind its own rule |
| `kairos-order-tag` | A discount in the totals: the code (`kairos-order-tag-label`) and its remove control (`kairos-order-tag-remove`) | A status; that is `kairos-state-chip` | — |
| `kairos-summary-fold` | A phone's one-row order (`kairos-summary-fold-row`: `-title`, `-amount`, `-toggle` with `-open` and `-close`) that opens to the whole order (`kairos-summary-fold-body`). A `<details>` | The desktop order, which sits beside the form unfolded | — |

## Layout and utilities

The stylesheet carries more than this manifest used to name, and an undocumented
class is one the next agent reinvents. These are the ones an app reaches for
often enough that writing them again is the likely mistake.

| Class | Use for | Do not use for | Modifiers |
| --- | --- | --- | --- |
| `kairos-stack` | A vertical stack with one gap | Two blocks that want different gaps; nest instead | `--xs` `--sm` `--md` `--lg` `--xl`, and `--start` `--end` for where the items sit across its width |
| `kairos-split` | Two groups pushed to opposite ends of a row, wrapping | A grid of equal columns | `--sm` `--md` `--lg` `--baseline` `--top` `--end` |
| `kairos-address-fields` | The layout `AddressFields` draws: each line across, then town, postal code and country side by side | Any other form | — |
| `kairos-form-stack` | The fields inside one form section | Spacing between panels | `--one-message` |
| `kairos-grow` | The flex child that takes the remaining width and can still shrink | A fixed column | — |
| `kairos-measure` | Prose at a readable width | A table | `-sm` `-lg` |
| `kairos-address` | An email address or a domain a person reads, with `kairos-address-half` for each side of the @ and `kairos-address-long` for a piece that may be wider than its line. `Address` renders it | An address in a field | — |
| `kairos-code` | An identifier read or copied character by character | Body text | — |
| `kairos-code-block` | Machine output shown to an operator: a response body, a log line | Prose; it is capped and scrollable | — |
| `kairos-copy-field` | A technical value an operator pastes somewhere else: a DKIM record, an object key, a digest. `-value`, `-body` and `-status` inside it, and `CopyField` renders the lot | A form field. Nothing here is editable, and an `<input readonly>` invites typing into it | — |
| `kairos-muted` | Secondary text | The data itself; the heaviest ink is the record | — |
| `kairos-chip-row` | A wrapping row of chips. `--lg` for bare facts, which have no borders to separate them | Buttons; that is `kairos-action-row` | `--lg` |
| `kairos-checkbox-row` | A checkbox with its label on one line | A field with a hint | — |
| `kairos-choice-row` | A radio or checkbox with a label and supporting copy | A plain checkbox | — |
| `kairos-visually-hidden` | Text for a screen reader only | Hiding something from everyone; use `hidden` | — |
| `kairos-align-right` | A figure column | Text | — |
| `kairos-nowrap` | A value that must not break | A paragraph | — |
| `kairos-grid-auto` | A tile or card grid, `auto-fit` from `200px`, no media query | Fields; that is `kairos-form-grid` | — |
| `kairos-inline-pair` | A glyph and its label, or a value and its unit, as one unit on a line | A row of siblings; that is `kairos-chip-row` | — |
| `kairos-ruled-row` | A row closed by a rule underneath: a panel heading over its content | Rows inside a list, which rule at the top so the first row does not double | — |
| `kairos-ruled-top` | The last block in a panel, closed by a rule above it: a totals list, a terms note | A row in a list; that is `kairos-record-row`, which rules its own top | — |
| `kairos-quoted` | Somebody else's words shown verbatim: a customer's reason, an upstream refusal quoted to an operator | A notice from the app; that is `kairos-banner--inline`, whose rule is the accent one and claims a state | — |
| `kairos-inset` | A read-only block inside a panel: a saved configuration, a granted scope | A block grouping several fields and their own form; that is `kairos-subpanel` | — |
| `kairos-label-value-grid` | A label and its value on one line, labels sized to their content so values line up: the operator-console shape | A record's fields on a detail screen, read one at a time; that is `kairos-definition-grid` | — |
| `kairos-prewrap` | Machine output with its own line breaks, inside a block that is already bordered | Output that needs the border and the mono stack too; that is `kairos-code-block` | — |
| `kairos-settled-text` | The one line saying a check passed, in the settled ink | A page-level result; that is `kairos-banner--success`, which is a box and one per screen | — |
| `kairos-count` | A count beside a label, in the row's own ink | A status or a category; that is `kairos-state-chip` | — |
| `kairos-centred`, `kairos-centred-panel` | A screen that is one centred block: a payment hand-off, a return from a gateway. The panel sits on `kairos-tool-surface` | A record screen, which has a shell | — |
| `kairos-side-rail` | A narrow column of context beside a wider one: totals beside a document's lines, a review rail | Equal columns; that is `kairos-grid-auto` | — |
| `kairos-thumb` | A thumbnail of something a person uploaded: a receipt, a logo. Cropped to fill | Artwork that must be seen whole, which a crop will cut | — |
| `kairos-narrow` | A centred `42rem` column, wider than prose and narrower than the page | Prose; that is `kairos-measure` | — |
| `kairos-fit`, `kairos-block` | Width to the content, and width to the container | Height. A control's height comes from its slot | — |
| `kairos-break` | An identifier with no spaces that would otherwise overflow: a URL, a token, an API key | A figure. `kairos-figure` exists because `overflow-wrap` breaks a number into two numbers | — |
| `kairos-body` | A paragraph at body size with prose line height, margin cleared | A table cell, which takes its own | — |
| `kairos-meta` | A muted supporting line at `13px` | The record's own data | — |
| `kairos-label-caps` | A standalone tracked-caps label outside a field | A sentence. Cap it at three words | — |
| `kairos-text-secondary`, `kairos-text-tertiary` | One and two ranks below primary ink | Either, in new code. `kairos-muted` is the documented name for tertiary and `kairos-cell-secondary` for a table cell; these two are the older spellings, kept because Paykit and card both write them | — |
| `kairos-bold`, `kairos-underline`, `kairos-capitalize` | Weight `700`, an underline, and title-casing a value that arrives lowercase | Emphasis by weight where a rank exists. If a label is heavier than its value the ranks are inverted | — |
| `kairos-mono` | An identifier read character by character, in the mono stack | Prose. `kairos-code` is the bordered form for one an operator copies | — |
| `kairos-plain-link` | A link that carries its meaning by position rather than by underline: a card, a nav row, a whole record row | Body copy, where an unmarked link is unfindable | — |
| `kairos-plain-list`, `kairos-bullets` | A list with no markers, and one with them | Rows of records; that is `kairos-record-rows` | — |
| `kairos-flush` | Clearing a margin the element brought with it | Removing a panel's padding, which is `Panel`'s `flush` prop and a different mechanism | — |
| `kairos-mt-md`, `kairos-mb-lg` | A one-off `24px` above or below. **Both resolve to `--kairos-space-xl`, not to `md` or `lg`** — the names are older than the scale and are wrong about it | Spacing a stack; that is `kairos-stack`, which sets one gap and cannot disagree with itself | — |
| `kairos-desktop-only`, `kairos-mobile-only` | Showing something on one side of the `900px` sidebar boundary | The `768px` table-to-card swap, which is `kairos-desktop-table` and `kairos-record-list` | — |
| `kairos-print-only`, `kairos-print-header` | A block that appears on paper only, and the ruled letterhead at the top of it, with `-title`, `-business` and `-meta` | Screen. Nothing in the print header renders in a browser, so it is invisible to every check that is not a print preview | — |
| `kairos-motion-fade-up`, `kairos-motion-fade-in`, `kairos-motion-slide-in-right` | A Brand Scale entrance, `450ms`, decelerating into rest | A Product Scale page or its root; see Motion | — |
| `kairos-vt-main`, `kairos-vt-root` | Page changes. `kairos-vt-main` on an app's main element names it `kairos-main` for a view transition and cross-fades it; `kairos-vt-root` on `<html>` keeps the rest of the page, the sidebar included, still. See Motion | Anything inside the main area: one named area per page | — |
| `kairos-vt-page`, `kairos-vt-forward`, `kairos-vt-back` | View-transition classes for React's `<ViewTransition>`: the `200ms` cross-fade, and the `8px` settle in from the end edge (deeper) or the start edge (back). Not element classes | — | — |

An app that writes its own `.myapp-stack`, `.myapp-muted`, or `.myapp-grow` has
forked one of these. Check this table before adding a class to an app
stylesheet: what belongs to an app is composition wired to its own state, not
spacing, measure, or muted text.

## Not yet built

Claim one by building it. Add its row above in the same change.

| Component | Needed for |
| --- | --- |
| Rendered component tests | The contract tests are static. Nothing here has been rendered by a test runner, because the registry ships no build step — the first app to adopt it is what exercises the JSX. |
| Visual regression | The preview is checked by hand. A screenshot diff per commit would catch what a reviewer will not. |

## Formatters

| Module | Exports | Use for |
| --- | --- | --- |
| `format/money.ts` | `formatMoney`, `formatMinor`, `formatSourceMoney`, `toMinor`, `fromMinor`, `toMinorOrNull`, `parseAmountFilter` | Every amount a person reads or a form accepts |
| `format/dates.ts` | `formatDate`, `formatDateTime`, `formatDateAtTime`, `formatTime`, `formatDateRange`, `dateInputHint`, `fromSeconds` | Every date a person reads |
| `format/places.ts` | `COUNTRIES`, `findCountry`, `townsOf` | The country and town of an address. `AddressFields` reads it for you |

| Call | Prints |
| --- | --- |
| `formatMoney(1234.5)` | `TT$1,234.50` |
| `formatMoney(1234.5, 'USD')` | `US$1,234.50` |
| `formatMoney(-1234.5)` | `−TT$1,234.50`, with the true minus (U+2212) |
| `formatMoney(0.005, 'TTD', { unitPrice: true })` | `TT$0.005`, up to six places |
| `formatMoney(1234.5, 'TTD', { style: 'code' })` | `TTD 1,234.50` |
| `formatMoney(-1234.5, 'TTD', { style: 'code' })` | `-TTD 1,234.50`, with a hyphen |
| `formatDate('2026-12-03')` | `3 Dec 2026` |
| `formatDateTime('2026-12-03T18:58:00Z')` | `3 Dec 2026, 2:58 pm` |
| `formatDateAtTime('2026-11-26T03:00:00Z')` | `25 Nov 2026 at 11:00 pm` |

Use `{ style: 'code' }` in every export and in any table that mixes currencies.
`formatMinor` and `formatSourceMoney` take it too. A currency with no symbol of
its own in `money.ts` prints its code, `BBD 1,234.50`, so a bare `$` never
appears. The formatters write their own minus sign. Do not put one in front of
them.

Exact amounts live in integer minor units, never a float. Dates name their
month, because `08/01/2026` is 8 January to a T&T reader and 1 August to a US
one. Both refuse rather than guess: `toMinorOrNull` returns null so a boundary
can turn it into a sentence, and the date formatters return null rather than a
plausible wrong date.

A raw timestamp reaching a screen is a defect. Mailkit's Logs screen printing
`2026-08-26T16:57:10.635982+00:00` to an operator in Trinidad is the case this
module exists to close.

## React

`kairos-design/react`, TypeScript source like everything else. The components emit the classes
above and hold no styling decisions — a `style` prop carrying a colour or a
pixel value into one means the value belongs in the token layer, and a test
fails on it.

| Export | Notes |
| --- | --- |
| `ActionSet` | A screen's actions, declared by role and rendered for the surface. `context` picks the surface — `page`, `dialog`, `row`, `card` — and decides which slots exist, so a row declaring a primary action does not compile. A destructive action carries the string its confirmation reads, may add `typeToConfirm` and `requireReason` to strengthen the gate, and cannot take a ranked slot at all. A ranked action that runs can carry `pending` and `pendingLabel`; a menu item cannot, because choosing one closes the menu the state would live on. In a page header a secondary folds into the menu below `900px`, so a phone shows one primary and one menu. `linkAs` takes the router's link. **Peer dependency: `radix-ui`.** |
| `Select` | The chooser for a list too long for the native control. Past ten options it grows a box that narrows the list as you type, which Radix's own typeahead does not do — typeahead jumps to a match, and jumping inside two hundred tenants is not narrowing to the four that match. Ten or fewer, keep the native `<select>`. **Peer dependency: `radix-ui`.** |
| `Tooltip` | A short explanation on hover or focus. Takes `name` for an icon-only trigger and puts it on the control as `aria-label`, so the control is named whether or not the tooltip ever opens. **Peer dependency: `radix-ui`.** |
| `Popover` | A small panel of content or controls beside the page. Not a menu — nothing in it is a chosen item and using a control inside it does not close it. Not a dialog — it is dismissed by clicking anywhere else, so it is wrong for anything you need an answer to. **Peer dependency: `radix-ui`.** |
| `Button` | Six ranks: `primary`, `secondary`, `tertiary`, `ghost`, `danger`, `dangerSolid`. Defaults to `type="button"`, because an untyped button in a form is a submit button. `loading` puts it mid-request: it keeps its rank and its box, turns the ring, announces itself busy, and swallows every further press — which is what stops a held Enter on a `type="submit"` sending two invoices. `loadingLabel` is what it says while working, and naming the work is the only part of the state that survives reduced motion. Passing either prop, even `loading={false}`, is what reserves the room; a button handed neither renders the markup it always did. |
| `StateChip` | The four states, plus every app's old spelling as a deprecated alias so adoption is not one enormous commit |
| `Segmented` | Filters, wizard steps, the theme choice |
| `segmentStyle` | The `style` a hand-drawn `kairos-segmented` needs, from its labels and their numbers: `segmentStyle([['All', 12], ['Bills', 3], 'Recurring'])` |
| `Address`, `withAddresses` | **Every email address or domain a person reads.** One line when it fits, then a break after the @, then after a dot, never inside a word and never cut with "…". `<Address>{email}</Address>` for one alone, `withAddresses(sentence)` for one inside words, which page headers, panel headings, banners, dialogs, empty states and toasts already do for plain text. Not for a field's value, a `title`, or an address drawn as a button's name |
| `InputField`, `Field`, `Textarea`, `SelectField` | Label, control, hint, and error as one unit, with the empty rows held. `suffix` puts a unit in the same box as the control — a select needs its own `aria-label`. `SelectField` is the short chooser — ten options or fewer, the native control, and it writes the `kairos-select-wrap` that the caret needs and that hand-assembly leaves out |
| `AddressFields` | **Every address a person types.** Two lines, the town chosen from the country's towns (or typed when it isn't listed), the postal code, the country. Never a text box, never a hand-built set of inputs. `autoFill` for the person's own address only. **Peer dependency: `radix-ui`.** |
| `Banner` | `alert` for a failure, `status` otherwise |
| `EmptyState` | Takes a `ReactNode` action, not an href: three of the five surfaces have no router |
| `SortHeader`, `SortAnnouncer` | `aria-sort` plus the live region, because a redrawn table announces nothing |
| `KairosMenu` | **The one menu of every Kairos app, at the top left.** The button is the product name with an arrow, and under it the person's initials and the business (`business`), or their address when `business` is left out: Calendar, Meetings and webmail belong to a mailbox. The panel has the person's name and address, then Switch app, Switch business and Theme, which open in the same panel with Back on top, then Your Kairos account, Switch account and Sign out. Give the same element to `Sidebar` and `TopBar` as `menu`, or put it where `ProductLockup` was. `answer` is Account's `GET /api/service/apps?menu=1` unchanged: `undefined` while it is on its way, null when there was none, and then the panel says so and everything else works. `unsaved` returns a sentence when signing out would lose something, and the menu asks first. `signOut` may throw: the menu says it didn't work. The words, their order and the icons are in `menu.json`; `menu.css` is its styles alone, for webmail. Its classes are the `kairos-menu` block. **Peer dependencies: `radix-ui`, `@base-ui/react`.** |
| `AccountMenu` | **Replaced by `KairosMenu`; stays until every app has moved.** Who is signed in, in every Kairos app: the person's initials and name (their email when there is no name), opening **Your Kairos account**, **Switch account** (when the app passes `switchHref`) and **Sign out**. `placement="sidebar"` (default) fills the sidebar footer and opens upwards; `placement="topbar"` is the initials alone for the phone's top bar, opening downwards. Items reuse the overflow menu's classes; its own elements are the `kairos-account` block (`kairos-account-trigger`, `kairos-account-avatar`, `kairos-account-name`, `kairos-account-email`, `kairos-account-menu`). **Peer dependency: `radix-ui`.** |
| `AppSwitcher` | **Replaced by `KairosMenu`; stays until every app has moved.** The product name as the button that lists a person's other Kairos apps. Give `Sidebar` and `TopBar` the same `appSwitcher={{ apps, home, currentKey }}`; an app that writes its own top bar renders `AppSwitcher` with `product` and `placement="topbar"` where `ProductLockup` was, and not inside a link. `apps` and `home` are Account's `GET /api/service/apps` answer unchanged: each app is `{ key, name, icon, href }`, drawn in the order given. `currentKey` is this app's own key, whose row is ticked and is not a link. With only this app in `apps`, or without `appSwitcher`, the plain `ProductLockup` is drawn. With `apps` empty, which is what an app passes when Account does not answer, the list is one line, Kairos Home. In the sidebar the list is a menu below the name and beside the sidebar, so it never covers the app's own main action; in the top bar it is a `Sheet`. `icon` is `mail`, `books`, `store`, `calendar`, `meetings`, `home` or `app`, drawn here so no app ships its own; an unknown name draws `app`. The names in the list line up with their icons as the product name does with the mark: each box is trimmed to its capitals. Rows reuse the overflow menu's classes; its own are the `kairos-app-switcher` block (`-face`, `-arrow`, `-trigger`, `--topbar`), `kairos-app-menu` with `kairos-app-menu-rule`, `kairos-app-list` with `kairos-app-list-home`, and `kairos-app-item` with `kairos-app-item-icon` and `kairos-app-item-name`. **Peer dependency: `radix-ui`.** |
| `NavSection` | A menu heading that folds, for `Sidebar` and `NavMenu`. Takes `id`, `label`, `current` and its `NavLink`s. `id` names the heading in storage, so keep it when the words change, and give the sidebar's and the phone menu's copy the same one. `current` is the app's to work out: true when the page on screen is in the section, which is then open and cannot be folded. What a person folds is kept in this browser and shared by every menu on the page |
| `navFoldsScript` | `navFoldsScript('shop.menu')` is the script for `<head>`, beside `themeInitScript`. It takes the app's storage key and puts the stored folds on `<html>` before the first paint, so nothing moves on load. `<html>` needs `suppressHydrationWarning`, as it does for the theme. A server component can call it |
| `NavMenu` | A phone's Menu button and the `Sheet` it opens. `children` is the sidebar's own list, drawn by the same component of the app's, and `foot` is what the sidebar has at its foot. `pathname` is the page on screen: the menu closes when it changes. `closeFrom` is the width at which the app's sidebar takes over, `900` unless given. It also closes on a link to the page already open, on Escape and on the scrim. `children` and `foot` can be functions of `close`, for a control that opens a dialog of its own. `open` with `onOpenChange` lets something else open it too, such as a More cell in `BottomNav`. **Peer dependencies: `radix-ui`, `@base-ui/react`.** |
| `OverflowMenu` | The only other control a row carries. Behaviour is Radix `DropdownMenu`: typeahead, arrow keys, Escape returning focus, and a menu that is never clipped by the table panel it opens inside. Placement lives on a wrapper Radix owns, so a rule your stylesheet writes about `.kairos-overflow-menu` styles the menu and cannot move it. A disabled item renders unavailable rather than vanishing; every item disabled renders the trigger unavailable. `folded` marks a header's secondary that the menu carries only below `900px`; a menu of nothing but folded items hides its trigger above that. `help` marks the one item that explains the menu instead of acting ("What do these do?"): it is drawn last, after any destructive item, behind its own rule, in smaller muted text after an ⓘ, and it does not keep a menu of folded items visible. `linkAs` takes the router's link for `href` items. **Peer dependency: `radix-ui`.** |
| `DataTable` | Table on desktop, record cards below 768px. Sorting, paging, row selection, search and column visibility, all off `columns` plus a prop each. A column declares its role once and that drives the table, the card, and the order. Server-backed tables use `pageIndex`/`onPageChange`, `sort`/`onSortChange`, `manualPagination`, `manualSorting`, and `rowCount`; the caller owns fetching and ordering while the table keeps its accessible range and controls. `rowNavigation` opts into whole desktop-row navigation while preserving the identifier anchor, and `collapsibleCards` opts into collapsed detail cards that show every visible column when opened. |
| `FilterBar` | The row above a record list that narrows it: a debounced search box and any number of segmented filters, collected into one `FilterState` the screen reads. It narrows nothing itself — what `overdue` means is the screen's. Not for sorting; the table header does that. |
| `CollapsibleCard` | Built on `<details>`, so it works before hydration and prints expanded |
| `DisclosureSection`, `DisclosureGroup` | A section closed until wanted: `heading`, a `summary` line saying what is inside, a `count`, `defaultOpen`, and an `id` under which the open state is remembered on this device. Name the section, not the record (`customer.invoices`). `DisclosureGroup` puts several in one ruled panel |
| `useRememberedOpen`, `setDisclosureStoragePrefix` | The device preference behind `DisclosureSection`, for an app's own `<details>`. Only a choice that differs from the default is stored. Call `setDisclosureStoragePrefix('paykit.open.')` once to keep the keys beside the app's theme key |
| `SubNav` | The pages inside one area as a row of links, `current` marked by the caller. No hooks, so it renders from a server component; `linkAs` takes the router's link |
| `Steps` | A sequence on one row. With `onSelect` each step is a button; without it, text. Folds to numbers below the width the names need |
| `compare`, `sortRows`, `nextSort` | The comparator, separately importable and separately tested |
| `Dialog` | A modal: `open`, `onClose`, `title`, an optional `description` (one line under the title, kept in view, and the dialog's accessible description), `children` (the body, which scrolls), `restoreFocusTo`, `unsaved`. It asks "Discard what you've entered?" before anything but the form's own button closes it over something typed or chosen; `unsaved={false}` where nothing would be lost, or the form's own state where that knows better. The head never scrolls; a form's `kairos-dialog-actions` row, last in the form, sticks to the bottom. Capped to the visible height with the keyboard up. At `640px` and below it is a bottom sheet a finger can drag: down to close, and up to full height when there is more than fits. A drag asks the same question, and the sheet springs back behind it. **Peer dependencies: `radix-ui`, `@base-ui/react`.** |
| `Sheet` | The same props and parts as `Dialog`, as a side panel from the right (`480px`) on a desktop and the same bottom sheet on a phone. For a long form. **Peer dependencies: `radix-ui`, `@base-ui/react`.** |
| `ConfirmDialog` | The destructive gate, at three strengths. A confirmation asks the person to read; `typeToConfirm` asks them to type the record's name; `requireReason` asks them to write down why, and hands both to `onConfirm`. Reach past the first only where the consequence reaches past the screen — a public object deleted for every reader, a key every application is using. `message` is a string or a node; a node is how a help link ("What does this do?") sits beside the consequence. **Peer dependencies: `radix-ui`, `@base-ui/react`.** |
| `CopyField` | A read-only technical value with a copy control beside it. The control is a control at rest, not a hover affordance |
| `confirmationMatches`, `confirmGateOpen` | What a typed confirmation accepts, and whether a gate is answered. Separately importable and separately tested, like `compare` |
| `ToastProvider`, `toast`, `useToast` | Confirmations ("Saved"). Mount `ToastProvider` once near the root, inside a client component; call `toast('Saved')` from any client code, or `useToast()` for the same function. `duration` defaults to `4000` and is capped at `8000`. Radix `Toast`: announced politely, paused while hovered or focused, Escape and a swipe right dismiss it. **Peer dependency: `radix-ui`.** |
| `Toast`, `ToastRegion`, `TransientToast` | The older form: an app renders its own toasts inside the region. Kept; new code calls `toast()` |
| `OrderSummary`, `PriceDisplay`, `SummaryFold` | Checkout parts. `OrderSummary` takes `lines` (`label`, `detail`, `amount`), `subtotal`, `discount` (`label`, `amount`, `detail`, `onRemove`), `tax` (`label`, `amount`, only when the quote has one), `total` (`label` defaults to "Total due today") and `then`. `PriceDisplay` takes `amount`, `period`, `note`. `SummaryFold` is the phone's folded row: `title`, `amount`, `openLabel`, `closeLabel`, the order as `children`. Every amount arrives formatted |
| `SectionTag` | The Brand Scale section transition. `as` renders the label as a heading, so a screen reader's heading list can carry the page |
| `Panel` | Border, ground, and `kairos-pad`. `flush` drops the padding for a table that supplies its own. `help` puts the section's help control at the right end of the heading row, which is the one place a section's help goes |
| `PageHeader` | An optional `kicker`, the title with its `help` beside it, a one-line `description` that is an instruction or nothing, and an action group. Pass `ActionSet` to `actions`; `PageHeader` owns the `kairos-page-header-actions` wrapper, so the `page` context renders the controls and nothing around them. `kickerHref` makes the kicker the way back to the screen above, which is why no screen needs a `BACK TO …` button — and `kickerAs` renders it with the router's own link, since the default `<a>` is a full page load |
| `Metric`, `MetricRow`, `Skeleton`, `SkeletonStack` | Figures and loading |
| `ThemeToggle`, `ThemeSetting`, `useThemePreference`, `themeInitScript` | The theme control, in both placements. `ThemeToggle` ships the word beside the glyph because a lone sun or moon does not say whether it shows the theme you have or the one you would get; `labelled={false}` drops it to the glyph in a square box, for a control sitting in a row where the word would outrank the row. The title and the accessible name state both halves either way. See [adr/0010](adr/0010-let-the-theme-toggle-drop-its-word.md) |
| `BrandLockup` | The Kairos mark, both theme variants, same `alt` on each and neither `aria-hidden` — which one is visible depends on the surface, so marking either decorative leaves the visible logo unnamed on half the screens. `variant="icon"` is the mark alone. It takes no size and no `style`: size belongs to the context, and `kairos.css` already sets it per context |
| `ProductLockup` | How a tool names itself: the icon, the rule, and `product` set in the display family. `AuthScreen`, `Sidebar` and `TopBar` all render it, which is what makes three screens open the same way. `as="h1"` where the name is the page's heading, which is the sign-in and nowhere else. No size prop, for `BrandLockup`'s reason |
| `AuthScreen`, `AuthForm`, `AuthLink` | The signed-out screen. `AuthScreen` owns the surface, the product lockup carrying the `h1`, the theme toggle and the written company credit — the toggle is on by default because this screen has no shell to put a settings row in. `AuthForm` fixes the order that makes the layout hold: fields, the one reserved message row, the button, then `footer`. It writes `--one-message` and reserves that row itself, so the two cannot be separated by a call site |
| `AppShell`, `Sidebar`, `NavGroup`, `NavLink`, `TopBar`, `BottomNav`, `BottomNavLink` | The app frame. `AppShell` places the sidebar, the body column, `<main>` and its centred `kairos-view`, the mobile-only floating theme toggle, and the bottom nav — a top bar passed as a direct child of the shell becomes a third flex column, which is why it is a slot rather than the app's to position. `Sidebar` carries `ThemeSetting` in its footer by default, and that is the desktop half of the theme pattern that lets the floating toggle stay mobile-only. `NavLink` marks the current screen with `aria-current="page"` only; `.active` is a deprecated alias. `BottomNavLink` with no `href` is the fifth slot that opens the rest as a sheet, and renders a button because it does not navigate |

Radix is the one dependency, and only for what opens over the page. A modal has to trap
focus, restore it, close on Escape, and mark the rest of the page inert; hand
rolling that in a shared component means every Kairos app inherits the same
subtle keyboard trap. Everything else, including the three theme icons, is
inline so that importing one component does not drag a package in with it.

Call `setThemeStorageKey()` once at startup if the app already has a key in its
users' browsers. Paykit's is `paykit.theme`, and changing it silently resets
every existing preference to the device default.

## Deviations

Where the registry departs from the `kairos-branding` skill, and why.

| Deviation | Reason |
| --- | --- |
| State chips take radius `2px`, badges `0` | `SKILL.md` puts badges at `0` and the visual spec puts chips at `2px`. They are different objects: a badge is an eyebrow label, a chip is a status marker. Both values are kept. |
| Inputs take a `2px` border | The visual spec's Shadow Rank block says `1px`; Component Defaults says `2px` and the spec delegates per-component weight to it. |
| Button tracking is `0.14em` | Component Defaults' Product Scale figure. Paykit ships `0.18em` (the Brand Scale value) and Uptime `0.12em`; both are drift. |
| BEM elements use a single dash | Paykit writes both `kairos-page-header-primary` and `kairos-record-card__meta`. The skill's naming convention documents the single-dash form. |
| A form-control reset ships in `kairos.css` | The port assumed Tailwind's preflight. Without it, Chrome paints native widget chrome that only shows on the dark theme. |


`formatSourceMoney(decimal, currency)` from `kairos-design/format/money` displays a decimal string exactly, including up to six fractional digits, without floating-point conversion. It pads to the currency's minor units and rejects unsupported currencies. Use it for imported source amounts before the separate accounting precision gate.

For dense mobile records, `DataTable` accepts `collapsibleCards` and `getRowLabel(row)` for a plain collapsed record name. `rowNavigation` takes `getHref(row)` and `getAccessibleName(row)`; retain a real identifier anchor for keyboard and modified-click navigation. A supplied `onSortChange` owns the page reset alongside sorting; the table does not emit a second page callback for that transition.
