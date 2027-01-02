# Take the phone's sheet from Base UI

## Status

Accepted, 0.31.0. Narrows one line of
[ADR 0007](0007-take-menu-and-overlay-behaviour-from-radix.md).

## Context

On a phone our pop-ups have looked like bottom sheets since 0.21.0 and have
never moved. People know that shape from every other app on the phone, where it
follows the finger.

Radix has no such part. Dragging is hard to get right by hand: a touch on a list
has to scroll the list until it is at its top and only then move the sheet, a
flick has to count as more than its distance, and iOS and Android differ.

ADR 0007 says Radix stays the only behavioural dependency for overlays, because
two libraries mean two sets of rules about focus.

## Decision

The phone's sheet is Base UI's `Drawer`, inside one file, `BottomSheet`. Radix
keeps everything else, the same dialogs above `640px` included.

Base UI comes from the people who made Radix, and it is maintained. Vaul, the
usual choice, says it is not. Scroll-snap in CSS does most of the dragging
without a library, but not a sheet that refuses to close.

It is an optional peer dependency, as `radix-ui` is.

## Consequences

- Only one of the two libraries holds a given pop-up, and it is chosen as the
  pop-up opens. Turning the phone does not swap it, which would lose a form.
- A `Select`, a menu or a popover inside a sheet is still Radix. `BottomSheet`
  therefore decides for itself which Escape and which outside press are its own.
- The drawer knows of sheets inside it and not of sheets beside it, and apps
  open both. `BottomSheet` keeps the list of what is on screen.
- An app's phone styles for `kairos-dialog-content` need a look when it
  upgrades. `docs/adoption.md` says which.
