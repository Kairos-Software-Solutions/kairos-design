# Adopting the design system

```sh
npm install kairos-design
```

Then import it. Nothing else in the app changes until you start replacing
hand-rolled classes with the vocabulary.

Adopt in this order. Each step is independently shippable.

1. **Tokens only.** Import `tokens.css`, add the `--k-*` or `--color-*` alias
   block described in [decisions.md](decisions.md), and delete the app's own
   token definitions. Nothing renders differently; the app now has one source
   for colour.
2. **The vocabulary.** Import `kairos.css` and start deleting the app's local
   copies of classes it now provides. Rename per the decisions table as you go.
3. **Base.** Import `base.css` last, once the app no longer depends on its own
   element defaults.

## Upgrading to 0.32.1

Nothing to change. A pop-up gives focus back only if nobody has used it since:
a menu opened while a sheet is still sliding away now stays open.

## Upgrading to 0.32.0

`Dialog` and `Sheet` now ask "Discard what you've entered?" when the cross, Escape, a press outside, a drag down or Android's Back would close them over something typed or chosen. The app writes nothing. A Cancel button that calls `onClose` still closes at once.

Go through the app's dialogs and give `unsaved={false}` to each one that has fields and nothing to lose:

- it saves each change as it is made;
- its fields belong to the form on the page behind it, which keeps them;
- it already asks a question of its own.

Where the form knows better than what was typed, give it that: `unsaved={changed}`. An app with its own layer for this question, as Books and Account had, drops it.

This version also gives an app the room for typing that 0.31.0 promised. 0.31.0 didn't notice the keyboard on Android in an app whose viewport says `interactiveWidget: 'resizes-content'`, which is every Kairos app, so go straight to this one.

## Upgrading to 0.31.0

On a phone, every `Dialog`, `Sheet`, `ConfirmDialog`, `NavMenu` and `KairosMenu` now moves with the finger: drag it down to close it, and pull a long one up to fill the screen. While the keyboard is up, a form's buttons wait at the end of the form, so the fields have the room. Nothing changes above `640px`.

```sh
npm install kairos-design@^0.31.0 @base-ui/react
```

`@base-ui/react` is a new peer dependency for an app that imports from `kairos-design/react`. No call changes.

Then check three things in the app:

- **A form that can be half filled asks before it closes.** A drag closes it through `onClose`, like the cross. Since 0.32.0 the package asks.
- **The app's own rules for a pop-up on a phone.** The sheet is no longer `position: fixed`, and no longer a child of `<body>`: it stands in `kairos-bottom-sheet-room`. Look for `body > .kairos-dialog-content`, `.kairos-dialog-content ~`, and any `inset`, `height` or `transform` on `kairos-dialog-content` at `640px` and below.
- **Tests and styles that read `data-state`.** On a phone the sheet has `data-open` and `data-closed` instead.

Something that takes a sideways or a downward drag of its own inside a pop-up gets `data-base-ui-swipe-ignore`, or the sheet moves too. Webmail's menu is its own code and does not change.

## Upgrading to 0.30.2

Nothing to change. A part your own styles show and hide (`[data-open='false'] .body { display: none }`) now opens and closes like the rest, when the button that does it has `aria-expanded` and names the part in `aria-controls`.

## Upgrading to 0.30.1

Take it with 0.30.0. A required field that is closing no longer stops the form from being saved.

## Upgrading to 0.30.0

What opens, appears or closes inside a page now moves. Render `OpenCloseMotion` once, in the root layout:

```tsx
import { OpenCloseMotion } from 'kairos-design/react';

<body>
  <OpenCloseMotion />
  {children}
</body>
```

No screen changes. Put `data-motion="none"` on what must not be touched: a board a person drags, an editor. Remove any height animation the app wrote for one fold. Menus arrive in 200ms instead of 120ms.

## Upgrading to 0.29.1

A town that has been chosen can be taken back: the list starts with "No town" unless the town is required. `Select` takes `noneLabel` for the same in other lists.

## Upgrading to 0.29.0

`AddressFields` is every address a person types: two lines, the town chosen from the country's towns, the postal code and the country. Replace hand-built address inputs and any address text box with it.

```tsx
<AddressFields autoFill value={{ line1, line2, town, postalCode, country }} onChange={(change) => set(change)} required={['line1', 'town']} errors={errors} />
```

`country` can be the code or the name, whichever the app stores; what comes back is the code. Where an app kept a region or state, leave the stored one alone and stop asking for it.

`Select` takes `allowTyped`, for a list that can't be complete, and Enter in its filter box now takes the first match.

## Upgrading to 0.28.2

The Kairos menu's dividers and row height no longer change with the app's own tokens, so it looks the same in all of them. Webmail copies `menu.css` again.

## Upgrading to 0.28.1

Take it with 0.28.0. The menu no longer closes by itself when a page finishes loading.

## Upgrading to 0.28.0

One menu for every Kairos app. See "One menu for six apps, 0.28.0" in
[decisions.md](decisions.md). Minor: under 0.x, `^0.27.0` stops below it, so an
app gets it only when it bumps.

**Nothing moves until an app passes `menu`.** `AppSwitcher` and `AccountMenu`
work as before. They go once the last app has moved.

**The chosen line and the line under the pointer are filled**, in the overflow
menu, `Select`'s list and the app list. The tokens are
`--kairos-item-highlight`, `--kairos-item-chosen` and
`--kairos-item-chosen-highlight`. A list of the app's own takes the same three.

To move an app over:

```tsx
const menu = (
  <KairosMenu
    product="Books"
    current="books"
    person={{ name: me.name, address: me.email }}
    business={tenant.name}
    answer={menuAnswer}
    accountUrl={accountUrl}
    switchAccountHref="/auth/account/switch"
    signOut={signOut}
  />
);

<Sidebar product="Books" menu={menu} themeSetting={false}>…</Sidebar>
<TopBar product="Books" menu={menu} switcher={…} />
```

1. Ask Account for `GET /api/service/apps?menu=1&subject=&business=` on the
   server, as the app asks for its list today, and pass the whole answer on.
   Let the new `menu` field through whatever reads the answer. Every link in it
   must start with Account's address, `menu.account`, `menu.addBusiness` and each
   business's `href` included.
2. Three states of `answer` are three different things. `undefined`: on its way.
   Null: Account didn't answer. An app that uses null for both would say "We
   couldn't load your apps" while it is still loading.
3. Give `person` and `business` from the app's own session, so the button is
   right on the first paint. Where the app has no name for the person, the
   answer's is used when it arrives.
4. Leave `business` out in Calendar and Meetings. The person's address is there
   instead.
5. `signOut` ends the app's session and leaves the page. Let it throw when it
   fails and delete the app's own message. For an unsent email or an offline
   draft, pass `unsaved`:

   ```tsx
   unsaved={() => (drafts.length ? 'You have a draft that isn’t saved yet. Signing out deletes it.' : null)}
   ```

   An app that has a dialog for this keeps it: open it from `signOut`, and leave
   `unsaved` out.
6. Commerce passes `shop`, for "Switch shop".
7. Theme is this package's own `useThemePreference`. An app that tells Account
   about the choice needs no change, since it watches the same store.
8. Take out what the menu replaces: `AppSwitcher`, `AccountMenu`, the theme
   setting, "Signed in as" and any business switcher.

**Webmail** has no React and no `kairos.css`. It copies three files out of this
package: `dist/tokens.css`, `dist/menu.css` and `dist/menu.json`. Its script
draws the markup below from the JSON. `data-theme="light"` or `"dark"` goes on
the page or on an element around the menu, and the panel is a `<dialog>` with
the same classes and `data-state="open"`.

```html
<button type="button" class="kairos-menu-button" aria-haspopup="dialog" aria-expanded="false"
        aria-label="Webmail, signed in as Ana Mohammed">
  <span class="kairos-menu-face" aria-hidden="true">
    <span class="kairos-menu-product">
      <span class="kairos-product-lockup">…the mark…<span class="kairos-product-lockup-rule"></span>
        <span class="kairos-product-name">Webmail</span></span>
      <svg class="kairos-menu-arrow" viewBox="0 0 16 16">icons.down</svg>
    </span>
    <span class="kairos-menu-line">
      <span class="kairos-menu-initials">AM</span>
      <span class="kairos-menu-under">the address, as `Address` writes it</span>
    </span>
  </span>
</button>

<dialog class="kairos-menu-panel" aria-label="Kairos menu" data-state="open">
  <div class="kairos-menu-body"><div class="kairos-menu-view">
    <div class="kairos-menu-who"><span class="kairos-menu-name">…</span><span class="kairos-menu-address">…</span></div>
    <div class="kairos-menu-rows">
      <ul class="kairos-menu-group">
        <li><button type="button" class="kairos-menu-row">
          <span class="kairos-menu-row-text"><span class="kairos-menu-row-label">Switch app</span></span>
          <svg class="kairos-menu-icon" viewBox="0 0 16 16">icons.opens</svg></button></li>
      </ul>
    </div>
  </div></div>
</dialog>
```

A list opened from a row replaces `kairos-menu-view`. It starts with
`kairos-menu-top`, which holds Back (`kairos-menu-row kairos-menu-back`, and the
keyboard goes there) and an `h2` with `kairos-menu-title`. The row for where the
person is has `aria-current="true"`, the chosen theme `aria-pressed="true"`, and
a business with no mailbox `aria-disabled="true"`.

**Run the picture test before releasing**, as for 0.27.0. It draws the new
button and measures it too.

## Upgrading to 0.27.0

The owner's review of 28 December 2026. See "Measured, not read, 0.27.0" in
[decisions.md](decisions.md). Minor: under 0.x, `^0.26.0` and earlier ranges
stop below it, so an app gets it only when it bumps.

**The product name is centred by its capitals.** Delete anything of the app's
that moves `kairos-product-name`. `--kairos-product-name-nudge` is read only by
a browser that can't trim a box (Firefox). Set it to `0px` if the app corrects
Epilogue's own measurements, and those must be `ascent-override: 98.7%` and
`descent-override: 25%`: less than that under the line cuts g and p in a field.

**Every option of a segmented control is one width.** `Segmented` needs
nothing. A `kairos-segmented` the app draws itself takes `segmentStyle`:

```tsx
<nav className="kairos-segmented" style={segmentStyle(tabs.map((tab) => [tab.label, tab.count]))}>
```

Delete rules of the app's that set `flex`, `width`, `gap` or `border-left` on
the control or its options. Set the type size on the control, not on the
options, and the dividers' colour with `--kairos-segment-rule`.

**Addresses.** Draw every email address and domain a person reads with
`Address`, or `withAddresses` for a sentence that holds one. `PageHeader`,
`Panel`, `Banner`, `Dialog`, `ConfirmDialog`, `EmptyState` and `toast()` do it by
themselves for plain text. A banner is a grid, so give it the
whole sentence as one string, not words with an `Address` between them.

**Before each release, run the picture test** on a page of the app that needs no
sign-in, in a local build or on QA:

```sh
npx kairos-design look http://localhost:3000/signed-out --name Books --out /tmp/look
```

## Upgrading to 0.26.0

A menu can have headings that fold, and a phone can have a Menu button that
opens the same list. See "One menu on a laptop and a phone, 0.26.0" in
[decisions.md](decisions.md) and the `NavSection`, `NavMenu` and
`navFoldsScript` rows in [kairos-ui.md](kairos-ui.md). Minor: under 0.x,
`^0.25.0` and earlier ranges stop below it, so an app gets it only when it
bumps.

**Nothing changes until an app uses the new parts.** No existing class or
component moved.

To adopt them:

1. Put the script in `<head>`, beside the theme's, with a storage key of the
   app's own. `<html>` already has `suppressHydrationWarning` for the theme.

   ```tsx
   <script dangerouslySetInnerHTML={{ __html: navFoldsScript('shop.menu') }} />
   ```

2. Write the list once, as a component of the app's:

   ```tsx
   function MenuList({ path }: { path: string }) {
     return (
       <>
         <NavGroup>
           <NavLink as={Link} href="/" current={path === '/'}>Home</NavLink>
         </NavGroup>
         <NavSection id="catalogue" label="Catalogue" current={path.startsWith('/products')}>
           <NavLink as={Link} href="/products" current={path === '/products'}>Products</NavLink>
         </NavSection>
       </>
     );
   }
   ```

3. Draw it in both places:

   ```tsx
   <Sidebar product="Shop" footer={foot}><MenuList path={path} /></Sidebar>
   <TopBar
     product="Shop"
     switcher={<NavMenu pathname={path} foot={foot}><MenuList path={path} /></NavMenu>}
   />
   ```

- **Give `pathname` the router's path,** `usePathname()` in Next. The menu
  closes when it changes, so it stays up until the chosen page arrives. Dim the
  pressed link meanwhile with `useLinkStatus`, as the sidebar does.
- **An app whose sidebar starts at another width** passes it as `closeFrom` and
  hides the button there itself. `TopBar` hides a bar that holds only the Menu
  button from 900px. A bar with more in it is the app's to hide.
- **A control at the foot that opens a dialog** closes the menu first:
  `foot={(close) => …}`.
- **Show only what the person may open.** The parts draw what they are given
  and check nothing.
- **If page changes use view transitions,** name the open dialog and its scrim
  in the app's stylesheet, or the page's cross-fade is drawn over the menu as it
  closes. Books does this in `globals.css`.
- **A content security policy** that refuses inline styles stops the rule that
  folds a section before the page has woken. The section then folds a moment
  later.

What an app can delete: Books' `NavigationSection`, `useFoldedSections`,
`sidebar-memory.ts` and `PhoneMenu`'s button and closing rules, with their
styles. Pass Books' own key, `paykit.sidebar.sections`, and people keep their
folds, because the stored list is the same. Its headings become 36px high in the
sidebar, from 44px.

## Upgrading to 0.25.0

**What the formatters print changes, in every app, with no code change.** Money
carries its symbol where it carried its code, and a date drops the leading zero
from its day. See "Money and dates, one style, 0.25.0" in
[decisions.md](decisions.md) and the Formatters section of
[kairos-ui.md](kairos-ui.md). Minor: under 0.x, `^0.24.0` and earlier ranges
stop below it, so an app gets it only when it bumps.

| | 0.24.0 | 0.25.0 |
| --- | --- | --- |
| `formatMoney(1234.5)` | `TTD 1,234.50` | `TT$1,234.50` |
| `formatMoney(1234.5, 'USD')` | `USD 1,234.50` | `US$1,234.50` |
| `formatMoney(-1234.5)` | `-TTD 1,234.50` | `−TT$1,234.50` |
| `formatMoney(-0.004)` | `-TTD 0.00` | `TT$0.00` |
| `formatDate('2026-12-03')` | `03 Dec 2026` | `3 Dec 2026` |
| `formatDateTime('2026-12-03T18:58:00Z')` | `03 Dec 2026, 2:58 pm` | `3 Dec 2026, 2:58 pm` |

`formatMinor` and `formatSourceMoney` change as `formatMoney` does.

**Keep the code in exports and in tables that mix currencies.** Pass
`{ style: 'code' }` as the third argument:

```ts
formatMoney(1234.5, 'USD', { style: 'code' }); // USD 1,234.50
formatMinor(-123450, 'TTD', { style: 'code' }); // -TTD 1,234.50
```

For the currencies in `MINOR_UNITS` this is 0.24.0's text exactly, with its
non-breaking space and its hyphen, except that an amount that rounds to zero
loses its minus. In a spreadsheet, a plain number beside a currency column is
still better, because a cell that holds a code is text and does not add up.

**Look for these before you bump.**

- Code that reads an amount back out of its text. A pattern that expects `TTD`
  finds nothing, and one that expects a hyphen reads `−TT$5.00` as positive 5.
  When one app reads text another app wrote, teach the reader both forms and
  ship it first.
- A minus sign put in front of a formatted amount. Pass the negative amount
  instead. If you keep the sign, use `−`, and check the amount cannot be
  negative already.
- A PDF drawn with a built-in font such as Helvetica. Those fonts have no `−`
  and no `₹`. Embed a font that does, or swap `−` for a hyphen as you draw.
- Tests and saved text that hold `TTD 1,234.50` or `03 Dec 2026`.

**New, and what each lets an app delete.**

- `formatMoney(0.005, 'TTD', { unitPrice: true })` is `TT$0.005`. It keeps every
  place past the cent, up to six. Account can delete `ttUnit`. Books can delete
  the two `rate` helpers that swap digits into `money(0)`.
- `formatMoney` covers Books' `formatPrice` and Account's `tt`. Books'
  `priceWords`, which rewrites `TTD` in a finished sentence, has nothing left to
  rewrite in text written after the bump.
- The day has no leading zero, so Books' `unpadDay` and Account's `unpad` can go.
- `formatDateAtTime(value, timeZone)` is `25 Nov 2026 at 11:00 pm`, as in Books.
- A time with microseconds and no zone, `2026-11-19 14:53:12.345678`, reads as
  the wall clock it states. Books can delete `wallClock`.
- The date formatters take `null` and `undefined` and return `null`, so
  `formatDate(value) ?? ''` needs no guard of its own.

Books keeps the wrapper that makes the business's zone a required argument.
Mailkit deletes nothing, and its dates lose the leading zero.

**The app list's names follow `--kairos-product-name-nudge`** (until 0.27.0). That setting
moves the product name down to suit the typeface, and the names in the app list
had the same move with no way to change it. An app that does not set it sees no
difference. Calendar sets it to `0px`, so Calendar can delete its
`.kairos-app-item-name { top: 0; }`.

**This file ships in the package**, at
`node_modules/kairos-design/docs/adoption.md`. `decisions.md` does not, so its
links work only in the repository.

**Two smaller changes.** A zone the runtime does not know falls back to
`America/Port_of_Spain`, where it used to fall back to the server's own zone.
Decimal places now follow ISO 4217 for every currency, so an Indonesian or
Colombian amount prints its two places in every browser.

## Upgrading to 0.24.0

The product name can list a person's other Kairos apps. See "The app switcher,
0.24.0" in [decisions.md](decisions.md) and the `AppSwitcher` row in
[kairos-ui.md](kairos-ui.md).

**Nothing changes until an app passes the list.** Without `appSwitcher`, the
sidebar and the top bar write the same markup as 0.23.0.

To adopt it, fetch the list from Account's `GET /api/service/apps` on the
server, then give both bars the same value:

```tsx
const appSwitcher = { apps: answer.apps, home: answer.home, currentKey: 'books' };

<Sidebar product="Books" appSwitcher={appSwitcher}>…</Sidebar>
<TopBar product="Books" appSwitcher={appSwitcher} />
```

- Pass `apps` in the order Account sent it. The switcher does not sort, and it
  finds this app by `currentKey`.
- With only this app in the list, or with `appSwitcher` left out, the name is
  drawn as before, with no arrow and no button.
- When Account does not answer, pass `apps: []` with `home`. The name then opens
  one line, Kairos Home. Keep Account's address in the app's own settings, so
  `home` never depends on the answer.
- An app that writes its own top bar puts `<AppSwitcher product="Account"
  {...appSwitcher} placement="topbar" />` where `ProductLockup` was. If the
  lockup sat inside a link, take the link away: a button inside a link does
  not work with a keyboard.
- The rows are plain links to Account, not the router's.
- A test that found the product name by its text still does. The button's name
  is "Books, switch app".

## Upgrading to 0.23.0

Motion is one rule, and the button behaves as the website's does. See "Motion
made one rule, 0.23.0" and "One button at both scales, 0.23.0" in
[decisions.md](decisions.md), and the Motion and Actions sections of
[kairos-ui.md](kairos-ui.md). Minor: under 0.x, `^0.22.0` and earlier ranges
stop below it, so an app gets it only when it bumps.

**No code changes.** No class, prop or token is renamed or removed. At rest,
one thing looks different: a rank-1 button loses the dark band inside its
bottom and right edges, and the `4px` of extra padding that went with it.

- `OverflowMenu`, `AccountMenu`, `Popover`, `Select`'s list and `Tooltip` fade
  in and out in `120ms`. All but the tooltip settle `8px` away from their
  trigger as they open.
- Every control class eases its hover, focus, current, selected, pressed and
  checked colours over `200ms`.
- `SummaryFold`'s body opens as `DisclosureSection`'s does.
- `kairos-record-card--inert` no longer tints under the pointer.

**An app's own classes are the app's to ease.** A `paykit-*` or `account-*`
control still snaps until its app gives it the same list:

```css
.app-thing {
  transition-property: var(--kairos-state-properties);
  transition-duration: var(--kairos-duration);
  transition-timing-function: var(--kairos-ease);
}
```

An app that wrote its own `transition` on a `kairos-*` control can delete it.
Take `kairos-motion-*` off any Product Scale page or root: those are Brand
Scale entrances.

**Tests that act straight after closing.** A closed menu, popover or list is
on the page for `120ms` more, with `data-state="closed"` and taking no pointer.
A test that closes one and at once opens another, counts items, or runs axe
finds the old one. Wait for it to go first:

```ts
await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
```

`toBeVisible()` straight after opening can read the first frame, at opacity 0:
put it in `waitFor` too.

**Two things to know.** The page behind a `Select` takes no clicks until its
list has gone, `120ms` after a choice. Pressing a menu's own button again
within the `120ms` it takes to fade leaves it closed; the next press opens it.

**The button.** The primary, the confirmation's destructive solid, the page
header's primary and the outline button are flat at rest. On hover they lift
`2px` up and left onto a hard `4px` ink shadow (`--kairos-shadow-press`), and a
press shrinks them to `scale(0.98)`. Heights, corners, type and fills are as
they were. Check four things:

- **Delete rules that assumed the band.** That is anything that added end
  padding to a primary, nudged its label or its icon, or set `transform: none`
  on its hover. A rank-1 button that sizes to its label is now `4px` narrower.
- **Look for clipping.** The hover shadow is painted outside the button's box
  and ends `2px` past where the button's bottom and right edges rest; the lift
  takes the box `2px` past its top and left ones. A container with `overflow`
  set to `hidden`, `auto` or `clip` cuts them off when the button touches its
  edge. Give the container a few pixels of padding.
- **Move an app's own button over.** If it reads `--kairos-shadow-stamp` or
  `--kairos-shadow-stamp-inset` to match the primary, it no longer matches.
  Read `--kairos-shadow-press`, on hover only. The old tokens (those two, their
  `-hover` and `-pressed` partners, `--kairos-shadow-pressed` and
  `--kairos-stamp-offset`) are still declared, and nothing in the package reads
  them.
- **Update tests and screenshots** that pin a primary's `box-shadow`, padding
  or width.

A tertiary or ghost button no longer moves `2px` on hover, at either scale.
The rule that was meant to hold it still lost to the general hover rule.

## Upgrading to 0.21.1

A patch to 0.21.0's pop-ups and stamp, from the first apps' phone tests. Nothing to change in an app, except removing any app CSS that
worked around these:

- **A focused field stays above the stuck actions.** `Dialog` and `Sheet` measure the `kairos-dialog-actions` row into
  `--kairos-dialog-actions-h`, and `kairos-dialog-body` keeps that much `scroll-padding` at its foot, so a field scrolled into view
  (tapped, or the keyboard opening after the tap) is never under Save.
- **Short phone boxes keep the buttons side by side.** At 420px wide and 560px tall or less (a phone with its keyboard open) the
  actions row stays a row, so two stacked buttons don't take half the box.
- **No negative margin on the stuck actions.** The row no longer pulls itself up into the form, where its background covered a tight
  form's last field and its focus ring.
- **The primary's label sits on the outline button's line.** The stamp band keeps its padding at the end only, so a primary and an
  outline button side by side have their labels at one height.
- **Toasts are announced politely** (`type="background"`), and the toast region shows a focus ring when the keyboard reaches it.

## Upgrading to 0.21.0

Pop-ups that fit a phone, a side panel, toasts, motion, the stamp inside the
button, and checkout parts. See "Pop-ups, motion and the stamp, 0.21.0" in
[decisions.md](decisions.md). Minor: under 0.x, `^0.20.0` and earlier ranges
stop below it, so an app gets it only when it bumps.

**`Dialog` keeps its props and changes its frame.** `open`, `onClose`, `title`,
`children` and `restoreFocusTo` are as they were; `description` is new (one
line under the title, in the head). The head (`kairos-dialog-head`: title,
description, close) no longer scrolls; `children` render inside
`kairos-dialog-body`, which does. A form's `kairos-dialog-actions` row, last in
the form, sticks to the bottom of the body, so nothing moves at a call site
that already ends its form with that row or with `ActionSet context="dialog"`.
A form that ends with a bare submit button gets no sticky row: wrap it in
`kairos-dialog-actions`. The box is centred with `inset` and `margin: auto`
(no `transform`), capped to the visible height (`--kairos-viewport-h`, `-top`
and `-bottom`, written from `visualViewport` while open; `100dvh` without
script) less the safe areas, and at `640px` and below it is a bottom sheet with
a `48px` strip of scrim above it. Add `interactiveWidget: 'resizes-content'`
to a Next app's `viewport` export so Android resizes the page for the keyboard;
iOS is covered by the `visualViewport` reading.

**Rules an app wrote about the old frame.** `.kairos-dialog-content` no longer
has `padding`, `gap` or `overflow-y`: the head and body carry the padding and
the body scrolls. A rule that read `.kairos-dialog-content > *` for a form now
wants `.kairos-dialog-body > *`. Rules on `.kairos-dialog-head`,
`.kairos-dialog-title`, `.kairos-dialog-actions` and `.kairos-dialog-content
form` still match.

**`Sheet`** takes `Dialog`'s props: a side panel from the right (`480px`, the
full visible height) on a desktop and the same bottom sheet on a phone. Use it
for a long form; moving a dialog into a sheet is a change of name.

**Toasts.** Mount `ToastProvider` once, inside a client component the root
layout renders, and call `toast('Saved')` (or `useToast()`) from client code.
`duration` defaults to `4000` and is capped at `8000`. `Toast`, `ToastRegion`
and `TransientToast` still work; their toasts now fade in.

**Motion.** The overlay fades; a dialog fades and settles `8px`; a sheet slides
in from its edge; a phone's bottom sheet slides up; a toast settles in and
fades out. All `200ms` on `--kairos-ease`, on Radix's `data-state`, so closing
plays too and Radix keeps the node until it ends. A test that checks the page
behind a dialog right after closing it should wait for the dialog to unmount
(the page stays inert for those `200ms`), and a jsdom or Testing Library
`toBeVisible` on a dialog's text right after opening should be wrapped in
`waitFor` (it starts at opacity 0). Page changes: `kairos-vt-main`,
`kairos-vt-root` and the view-transition classes `kairos-vt-page`,
`kairos-vt-forward` and `kairos-vt-back`; see Motion in
[kairos-ui.md](kairos-ui.md). The reduced-motion guard covers all of it.

**The stamp is inside the box.** `--kairos-button-shadow-rest`, `-hover` and
`-active` now read `--kairos-shadow-stamp-inset` (`4px`), `-hover` (`6px`) and
`-pressed` (`2px`): a band on the bottom and right edges inside a rank-1
button. A primary and an outline button now share every edge, and a rank-1
button no longer translates on hover. Delete any app rule that reserves room
for the old outside stamp — `margin-inline-end: var(--kairos-stamp-offset)`,
`max-width: calc(100% - …)` or `width: calc(100% - …)` on a primary or a stack
holding one — or the gap comes back. `--kairos-stamp-offset` is now a package
token (`4px`). `--kairos-shadow-stamp`, `-hover` and `--kairos-shadow-pressed`
stay declared for an app's own surface that reads them.

**Checkout parts.** `OrderSummary` (`lines`, `subtotal`, `discount` with
`onRemove`, `tax`, `total`, `then`), `PriceDisplay` (`amount`, `period`, `note`)
and `SummaryFold` (`title`, `amount`, the order as `children`). Every amount
arrives formatted by the app.

## Upgrading to 0.20.0

The menu's help footer. `OverflowMenu` items take `help: true` for the one item
that explains the menu instead of acting on the record, such as "What do these
do?". See "The menu's help footer, 0.20.0" in [decisions.md](decisions.md).
Minor: under 0.x, `^0.19.0` and earlier ranges stop below it, so an app gets it
only when it bumps.

**Nothing moves until an item sets it.** A menu with no `help` item renders as
it did in 0.19.0, class for class.

**What `help: true` does.** The item is drawn last, after any destructive item,
whatever its place in `items`. It starts with its own rule
(`kairos-overflow-item--divided`), carries `kairos-overflow-item--help`
(smaller muted text, full text colour under the pointer) and an inline ⓘ
(`kairos-overflow-item-glyph`, hidden from assistive technology; the label
names the item). It keeps the full row height. A menu whose actions are all
`folded` still hides its trigger from 900px up: the footer alone does not keep
it.

**Use it for one item per menu.** An app that drew its own help row, with an
icon in the label or a hand-written class, sets `help: true` and deletes that.

## Upgrading to 0.19.0

The phone text and stamp release. At the Product Scale, body text is 16px on
phones and the hard ink stamp stays on rank-1 buttons only. See "Phone text and
the main action's stamp, 0.19.0" in [decisions.md](decisions.md). Minor: under
0.x, `^0.18.0` and earlier ranges stop below it, so an app or site gets it only
when its own plan bumps it.

**Phone sizes.** Below 900px (`@media screen and (max-width: 899px)`, the
boundary where the bottom bar replaces the sidebar) `--kairos-text-body` is
`1rem` (16px), `--kairos-text-button` is 14px and `--kairos-text-button-sm` is
13px. From 900px nothing moves: 14px, 12px and 11px. Paper keeps 14px, because
the query names `screen`. The Brand Scale is unchanged: it sets its own body
and button sizes, which outrank the phone rule at every width. Everything that
reads those tokens follows with no edit: page text, table cells, banners,
choice rows, page header descriptions and `kairos-type-body`. Field labels,
hints, chips, table headers and nav rows keep their sizes.

Check an app's own dense tables between 768px and 899px. They are still tables
there, now at 16px, and may scroll sideways sooner.

**The stamp.** Only rank-1 buttons wear it: `kairos-button--primary`,
`kairos-button--danger-solid` and the page header's primary. It comes from
`--kairos-shadow-stamp` (4px, at rest), `--kairos-shadow-stamp-hover` (6px,
under the cursor) and `--kairos-shadow-pressed` (2px, held), read through the
`--kairos-button-shadow-rest`, `-hover` and `-active` knobs. An app's own button
that wants the stamp reads `--kairos-shadow-stamp`.

**Soft surfaces.** `--kairos-shadow`, `--kairos-shadow-card` and
`--kairos-shadow-lg` are now `--kairos-shadow-soft-card`, the brief's soft card
shadow, so panels, cards, disclosures, dialogs, popovers, menus, toasts and the
skip link go soft. An app's own card that reads one of the three goes soft too.
A panel or card nested in a panel stays flat.

**Delete local overrides.** An app that carried its own override for a 16px
phone body or for soft panels deletes it on this repin.

## Upgrading to 0.18.0

The brand type release. Kairos design brief v3 (lock revision 3) sets every
sans part in Epilogue at its normal width, so the Brand Scale names Epilogue
and carries no width at all. See "Brand type on Epilogue, 0.18.0" in
[decisions.md](decisions.md). Minor: under 0.x, `^0.17.0` stops below it, so
an app gets it only when its own plan bumps it.

**Load Epilogue and Courier Prime.** The package ships no font. A host that
sets the Brand Scale loads:

- Epilogue, variable, weight 100-900, normal width only (no width axis). With
  `next/font/local`, `weight: '100 900'`, the upright file preloaded and the
  italic not, and no `font-stretch` declaration.
- Courier Prime at 400 and 700.

```tsx
const epilogue = localFont({
  src: [
    { path: './fonts/epilogue.woff2', style: 'normal' },
    { path: './fonts/epilogue-italic.woff2', style: 'italic', preload: false },
  ],
  weight: '100 900',
  variable: '--font-epilogue',
  display: 'swap',
});
```

With a link:
`family=Epilogue:ital,wght@0,100..900;1,100..900&family=Courier+Prime:wght@400;700`.

**The font tokens.** `--kairos-display` and `--kairos-body` are
`'Epilogue', ui-sans-serif, system-ui, sans-serif` at both scales, and
`--kairos-mono` stays `'Courier Prime', 'Courier New', ui-monospace, monospace`.
`brand.css` sets no family, so a host re-points the tokens on `:root`, at
either scale, with the `next/font` variable first:

```css
:root {
  --kairos-display: var(--font-epilogue), 'Epilogue', ui-sans-serif, system-ui, sans-serif;
  --kairos-body: var(--font-epilogue), 'Epilogue', ui-sans-serif, system-ui, sans-serif;
  --kairos-mono: var(--font-courier-prime), 'Courier Prime', 'Courier New', ui-monospace, monospace;
}
```

**Apps move to Epilogue too.** An app that bumps to 0.18.0 loads Epilogue
(variable, weight 100-900, no width axis) and Courier Prime, drops Archivo from
its loader, keeps re-pointing the font tokens on `:root`, and expects
normal-width headings: the three `font-stretch` declarations of 0.17.0's apps
type block are gone, and every other declaration there stays (sentence case,
weights, tracking, Courier Prime labels, the product name's capitals).
Epilogue runs about 12% wider than Archivo at body sizes, so check long lines.

**Removed: every width token.** Lock revision 3 says never to set
`font-stretch`, so the 16 `-stretch` tokens are gone from `tokens.css` and
`brand.css`: `--kairos-button-stretch`, `--kairos-input-label-stretch` and
`--kairos-type-<rank>-stretch` for the 14 ranks (display, title, h2, h3,
quote, lead, statement, body, small, legal, label, price, button, nav). No rule
in the brand layer reads one. An app that read one stops getting a value.

**New classes and tokens.**

- `kairos-type-title--compact`: the form page title (Contact, Reschedule,
  Cancel), `--kairos-type-title-compact-size`.
- `kairos-type-card` and `kairos-type-card--sm`: card headings, 20px and 19px
  at the Brand Scale.
- `kairos-type-time`: a typed time line, Courier Prime 16px at 400.
- `kairos-text-link-text`: the text link now wraps its label and arrow in one
  span, so the underline runs under the words only:
  `<a class="kairos-text-link"><span class="kairos-text-link-text">Words <span class="kairos-text-link-arrow">→</span></span></a>`.
- `--kairos-tick-list-value-size`, `--kairos-tick-list-value-phone-size` and
  `--kairos-tick-list-value-leading`: tick-list values sit a step under the
  statement rank.

**Changed at the Brand Scale:** the display, title, h2, h3 and quote ranks
take lock revision 3's sizes; phone menu rows are 23px and the current row is
underlined; label, price and footer headings keep their case on a heading;
the title bar and the marker tilt through `rotate`; an idle button's spinner
stands still.

## Upgrading to 0.17.0

The apps take the brief's type. See "Product type on the brief, 0.17.0" in
[decisions.md](decisions.md).

**What changes on a bump, at Product Scale only:** headings are Archivo 800,
wide and in sentence case; small labels, table headers, state chips and
figures are Courier Prime 700 (labels in capitals); buttons, tabs and switch
options are sentence case. Geometry and density do not change.

**Load both families.** An app still loading Bebas Neue and Epilogue (Paykit,
Mailkit and the account app did) changes its loader and its `:root` override
in the same change, as the 0.16.0 section below shows. Point
`--kairos-mono` at Courier Prime too: the typed labels read it.

**Check:** a heading written as a label (`h3.kairos-label-caps`) stays in
capitals; a long page title wraps sooner, because Archivo is wider than Bebas;
`Panel` now spaces its children, so a screen that wrapped a panel's children
in its own stack is unchanged and one that did not gains the spacing.

## Upgrading to 0.16.0

The brand release: Kairos design brief v1 in the token layer, an opt-in Brand
Scale for brand surfaces, and the brief's shared parts as classes. An app's
shape does not change. See the "Brand, 0.16.0" section of
[decisions.md](decisions.md).

**What an app sees on a bump.** Two things and nothing else:

- The font tokens name new families. `--kairos-display` and `--kairos-body`
  are `'Archivo', ui-sans-serif, system-ui, sans-serif`, and `--kairos-mono` is
  `'Courier Prime', 'Courier New', ui-monospace, monospace`.
- The primary button's hover fill is `#ffb627` (was `#e6a92d`).

**When the font actually changes.** The package ships no font; the app loads
the families, so the bump alone puts Archivo on no screen:

- An app that re-points `--kairos-display`, `--kairos-body` and
  `--kairos-mono` on `:root` in its own stylesheet keeps its families until it
  changes both its font loader and that override.
- An app that loads the 0.14 families by a link and overrides no font token
  falls back to the system sans (and its mono to Courier New where that is
  installed) until it loads Archivo and Courier Prime.

So change the font loading in the same change as the bump. Archivo is wider
than the old display face: check long page titles.

With `next/font/local` (the font files live in the app; the package has none),
point the tokens at the variables it creates:

```tsx
import localFont from 'next/font/local';

const archivo = localFont({
  src: './fonts/archivo.woff2',
  weight: '400 900',
  declarations: [{ prop: 'font-stretch', value: '62% 125%' }],
  variable: '--font-archivo',
  display: 'swap',
});
const courierPrime = localFont({
  src: [
    { path: './fonts/courier-prime-400.woff2', weight: '400' },
    { path: './fonts/courier-prime-700.woff2', weight: '700' },
  ],
  variable: '--font-courier-prime',
  display: 'swap',
});

// <html className={`${archivo.variable} ${courierPrime.variable}`}>
```

```css
:root {
  --kairos-display: var(--font-archivo), 'Archivo', ui-sans-serif, system-ui, sans-serif;
  --kairos-body: var(--font-archivo), 'Archivo', ui-sans-serif, system-ui, sans-serif;
  --kairos-mono: var(--font-courier-prime), 'Courier Prime', 'Courier New', ui-monospace, monospace;
}
```

With a link, the family names match the tokens and nothing else is needed:

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&family=Courier+Prime:wght@400;700&display=swap" rel="stylesheet">
```

**Opting into the Brand Scale.** A brand surface (the website) imports
`brand.css` between base and the vocabulary and sets the switch on `<html>`:

```css
@import "kairos-design/tokens.css";
@import "kairos-design/base.css";
@import "kairos-design/brand.css";
@import "kairos-design/kairos.css";
```

```html
<html data-scale="brand">
```

The attribute goes on the root element, not lower down: tokens built from other
tokens resolve where they are declared, so a switch on a descendant leaves them
at the root's scale ([adr/0012](adr/0012-switch-the-brand-scale-on-at-the-root.md)).
Without the attribute, importing `brand.css` changes nothing.

**Renamed tokens.** Nine roles take the brief's names; the old names are
aliases and keep working, in both themes and under any `data-theme`
([adr/0014](adr/0014-rename-a-role-and-keep-its-old-name.md)):

| 0.16 name | 0.14 name, still valid |
| --- | --- |
| `--kairos-page` | `--kairos-bg` |
| `--kairos-card` | `--kairos-surface` |
| `--kairos-ink` | `--kairos-text` |
| `--kairos-ink-2` | `--kairos-text-2` |
| `--kairos-ink-3` | `--kairos-text-muted` |
| `--kairos-highlight` | `--kairos-accent` |
| `--kairos-highlight-strong` | `--kairos-accent-hover` |
| `--kairos-on-highlight` | `--kairos-accent-text` |
| `--kairos-focus-ring` | `--kairos-focus` |

An app overriding an old name on `:root` still wins for every rule that reads
that name; new parts read the new names.

**New:** the brand roles (`band`, `tint`, `picked`, `tick`, `placeholder`,
`error`, `on-error`, `rule`, `rule-frame`), the brief's shared parts as
`kairos-*` classes (see the manifest), and `required` on `Field`,
`InputField`, `Textarea` and `SelectField`, which draws an `aria-hidden`
asterisk in the label at the Brand Scale and passes `required` to the control.

## Upgrading to 0.14.0

The density release. Nothing is removed and no prop changes meaning; what
changes is what some rows look like on a phone. See
[adr/0011](adr/0011-let-the-slot-decide-a-rows-shape.md).

**Action rows and page header actions are grids at narrow widths.** Below
`640px` a `kairos-action-row` (not `--equal`), and below `768px` a page
header's actions, put the primary first at full width, every other action full
width under it, and a menu trigger in a narrow column at the end beside the
first of them. Check any screen that relied on a narrow action row staying
inline; if it should, it is `kairos-inline-actions`.

**A page header's secondary folds into its menu below 900px** when it comes
from `ActionSet`. Nothing to change. A header assembled by hand gets the same by
putting `kairos-page-header-secondary` on the secondary button and passing a
copy of it to the header's `OverflowMenu` with `folded: true`.

**`Dialog` renders `kairos-dialog-head`** instead of `kairos-split`. An app rule
reaching into the dialog's first row through `kairos-split` stops matching.

**New:** `DisclosureSection` and `DisclosureGroup` (a section closed until
wanted, remembered per device), `SubNav` (an area's pages as one row of
links), `Steps` (a sequence on one row that folds to numbers), `Field`'s
`suffix` (an amount and its unit in one box), `Panel`'s and `PageHeader`'s
`help` (the one place a section's or a screen's help goes), and `linkAs` on
`OverflowMenu` and `ActionSet` for the router's link. Call
`setDisclosureStoragePrefix()` once if the app keeps its device preferences
under its own prefix.

## Upgrading to 0.11.0

A tool names itself with one object from 0.11.0: `ProductLockup`, the icon mark
plus a rule plus the product name in Bebas. `AuthScreen`, `Sidebar` and `TopBar`
render it already, so an app using all three upgrades by bumping the version.
See [adr/0009](adr/0009-name-a-product-with-one-lockup.md) for why.

What an app has to change is anything that named itself by hand.

**A sidebar plaque built from the artwork plus a name:**

```diff
  <div className="kairos-sidebar-brand">
-   <img src="https://cdn.kairossolutionstt.com/ICON%20%2B%20WORDMARK%20-%20DARK.svg" alt="Kairos Software Solutions" />
-   <span className="kairos-sidebar-product">Paykit control</span>
+   <ProductLockup product="Paykit" />
  </div>
```

`kairos-sidebar-product` is **removed**, not deprecated. It styled a product
name that is no longer a separate element, and leaving it in would leave the
old composition buildable. Grep for it before upgrading.

**A top bar built the same way:** replace the `BrandLockup` and the bare name
with one `ProductLockup`. `kairos-topbar-brand` no longer sets type, because the
`11px` tracked caps that lived there were the top bar's own reading of the
product name.

**A screen putting the full lockup over a Bebas title:** that composition is two
wordmarks on one screen and is what this release removes. Use `ProductLockup`
and let the `h1` name the state the reader is in, which is what Mailkit's
not-found does.

**Product names are one word, ten characters or fewer.** The plaque has `196px`
of usable width. `product="Paykit control plane"` fitted nothing and is now
`product="Paykit"`, with `Control plane` in the tagline on the sign-in and as
the nav group label in the shell.

An app that only consumes the stylesheets re-emits them and gets the new rules
with nothing else to do.

## Upgrading to 0.4.0

`DataTable` runs on TanStack Table from 0.4.0. Install it beside the package:

```sh
npm install @tanstack/react-table
```

It is an optional peer dependency, so an app that imports `Button` and nothing
else installs nothing. An app that imports `DataTable` needs it.

**A table that only wants what it had:**

```diff
- <DataTable label="Invoices" rows={rows} columns={columns} getKey={...} empty={...} />
+ <DataTable label="Invoices" rows={rows} columns={columns} getKey={...} empty={...} pageSize={rows.length} />
```

That is the whole migration. `columns` arrays do not change: `key`, `label`,
`role`, `cell`, `sortValue` and `hideOnCard` are all still what they were, and
the array's order is still the column order and still what the card is built
from. The type behind them is now `ColumnDef`, so a column can also carry
`size`, `filterFn` or `enableHiding` — nothing has to.

`pageSize={rows.length}` is there because paging is on by default at 25 rows.
A screen that had its own pager, or one that renders a short list inside
something else, wants that line. A screen that was rendering three hundred
rows wants to delete its own pager instead and take the default.

Everything else arrives off by default and needs one prop each:

| Want | Prop |
| --- | --- |
| Paging at another size | `pageSize={50}` |
| Row selection | `selectable`, plus `selectionActions` for what to do with them |
| Search | `globalFilter` and `onGlobalFilterChange`, usually from `FilterBar` |
| A filter outside the table | `filterActive` and `onClearFilters`, so a narrowed-empty list does not offer to create a record |
| Hideable columns | `hideableColumns` |

Two behaviours changed without a prop. A third press on a sorted column header
now returns to the screen's default sort rather than to no sort, and a first
press on the column the screen already sorts descending now reverses instead of
appearing to do nothing. Both are fixes; a screen relying on the old cycle was
relying on a defect.

`compare`, `sortRows` and `nextSort` are unchanged and still exported. `compare`
is what the table sorts with, so blanks still sort last in both directions.

## Paykit

Next 16, Tailwind v4, imports through `globals.css`. Above the `@theme inline`
block:

```css
@import "kairos-design/tokens.css";
@import "kairos-design/kairos.css";
```

Keep the `@theme inline` block: it is what maps Tailwind's utilities onto the
tokens, and it should point at `--kairos-*` instead of `--k-*`. Paykit's 420
inline `style={{}}` blocks are a separate cleanup and are not blocked by this.

For the React layer and the formatters, add the package to `transpilePackages`
in `next.config.js` — they ship as TypeScript source.

## Mailkit

Next 15, same shape as Paykit.

Mailkit's `globals.css` is two design systems stacked — a pre-Kairos `@theme`
layer for roughly 470 lines, then a Kairos block that overrides it with
`!important`. Adopting tokens is the moment to delete the first layer rather
than add a third. The `!important` is the thing to watch: once the lower layer
is gone, every one of them should come out too, and any rule that still needs
one is a specificity bug worth finding.

## Uptime

Cloudflare Workers, static `public/`, no bundler. It cannot import, so it
emits.

```json
{
  "targets": [
    { "artifact": "tokens.css", "path": "public/kairos-tokens.css" },
    { "artifact": "kairos.css", "path": "public/kairos.css" }
  ]
}
```

```jsonc
// package.json
"scripts": { "prebuild": "kairos-design emit" }
```

```gitignore
public/kairos-tokens.css
public/kairos.css
```

```html
<link rel="stylesheet" href="/kairos-tokens.css">
<link rel="stylesheet" href="/kairos.css">
<link rel="stylesheet" href="/styles.css">
```

Gitignoring the output is the point, not a tidiness preference. A committed
copy can be edited in place and can fall behind the version in `package.json`;
one that only exists after a build cannot do either.

Uptime already uses `--kairos-*`, so it needs no alias block — it is the
cheapest of the four to move. Its remaining `styles.css` should shrink to the
handful of rules that are genuinely Uptime's: the sparkline and the response
body.

## Card

A single static file that inlines its CSS so the theme applies before first
paint. Use an inline target rather than a copy.

```json
{
  "targets": [
    { "artifact": "tokens.css", "path": "site/index.html", "inline": "tokens" }
  ]
}
```

Add both markers inside the existing `<style>` block, in order:

```html
<style>
/* kairos-design:tokens begin */
/* kairos-design:tokens end */
</style>
```

`emit` replaces only what sits between them and leaves the rest of the file
alone. Card is Brand Scale, so it takes the tokens and not `kairos.css`, which
is Product Scale geometry.

Card is the one surface where the emitted region lands in a committed file,
because the file *is* the deployable. Re-run `emit` as a predeploy step so the
markers are refilled from the installed version rather than edited by hand.

## Mailclient

The Roundcube skin. Same shape as Uptime, into the skin's styles directory —
the skin rebuild is the emit step. Remember that an upgrade there is a version
bump **and** a skin rebuild.

## Docker

Paykit and Mailkit build with `build: .` and `COPY . .`, so `npm ci` runs
inside the image with no GitHub credentials. A public package on npm resolves
there with nothing added to the Dockerfile.

Until the package is published, install it from the release tarball rather than
a `github:` specifier:

```json
"kairos-design": "https://github.com/Kairos-Software-Solutions/kairos-design/archive/refs/tags/v0.2.0.tar.gz"
```

A `github:` specifier needs `git` in the image, and `node:22-alpine` does not
ship it. The tarball URL needs only what npm already has, and pins a tag.

## CI

There is nothing to check. The version is in `package.json`, the lockfile npm
already writes pins the bytes, and anything emitted is rebuilt from that
version rather than tracked. Upgrades arrive the way every other dependency's
do — as a version bump in a pull request.
