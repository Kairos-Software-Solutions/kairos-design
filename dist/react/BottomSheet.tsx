'use client';

import { type ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Drawer } from '@base-ui/react/drawer';
import list from '../menu.json';
import { useActionsClearance, useVisibleViewport } from './viewport';

/** The width `kairos.css` turns a pop-up into a bottom sheet at. */
const PHONE = `(max-width: ${list.sheetUpTo}px)`;
/** What has to be covered before it counts as the keyboard. A browser's own bars come and go by less. */
const KEYBOARD = 150;
const TYPED_IN = 'input, textarea, select, [contenteditable="true"]';

const phone = {
  subscribe(changed: () => void) {
    const query = window.matchMedia(PHONE);
    query.addEventListener('change', changed);
    return () => query.removeEventListener('change', changed);
  },
  now: () => window.matchMedia(PHONE).matches,
  server: () => false,
};

export const useIsPhone = () => useSyncExternalStore(phone.subscribe, phone.now, phone.server);

/**
 * Whether a pop-up that is opening should be a bottom sheet. Decided as it opens and kept until it closes: turning the phone on its
 * side with a form open would otherwise swap one frame for the other and lose what was typed.
 */
export function useOpensAsSheet(open: boolean) {
  const isPhone = useIsPhone();
  const [state, setState] = useState({ open, sheet: isPhone });
  useEffect(noteHeight, []);
  // Open from the first render, when the server couldn't know the width.
  useLayoutEffect(() => setState((now) => ({ ...now, sheet: phone.now() })), []);
  if (state.open === open) return state.sheet;
  const sheet = open ? isPhone : state.sheet;
  setState({ open, sheet });
  return sheet;
}

/** The tallest the page has been at its width, which is its height with no keyboard. */
const tallest = { width: 0, height: 0 };
function noteHeight() {
  const { innerWidth: width, innerHeight: height } = window;
  // Turning the phone changes both.
  if (width !== tallest.width) Object.assign(tallest, { width, height });
  else tallest.height = Math.max(tallest.height, height);
}

/**
 * Whether the on-screen keyboard is up. It either covers the page, which keeps its size, or on Android makes the page shorter, when the
 * app's viewport says `interactive-widget=resizes-content`, as every Kairos app's does. A page can get shorter for other reasons, so
 * that one counts only while someone types.
 *
 * It looks when the size changes and not when focus moves: a tap on Save takes focus before the tap has finished, and a button that
 * moved then would lose it.
 */
function useKeyboard(open: boolean) {
  const [up, setUp] = useState(false);
  useEffect(() => {
    const visible = window.visualViewport;
    if (!open || !visible) return;
    const look = () => {
      noteHeight();
      const covered = window.innerHeight - visible.height > KEYBOARD;
      const shorter = tallest.height - window.innerHeight > KEYBOARD && document.activeElement?.matches(TYPED_IN) === true;
      setUp(visible.scale <= 1.01 && (covered || shorter));
    };
    look();
    visible.addEventListener('resize', look);
    return () => {
      visible.removeEventListener('resize', look);
      setUp(false);
    };
  }, [open]);
  return up;
}

/** The sheets on screen, the newest last. Apps open a question beside a form as often as inside it, and the drawer knows only of those inside. */
const onScreen: object[] = [];
/** Presses of Escape a sheet has answered, so one press closes one sheet. */
const answered = new WeakSet<Event>();

/** The lowest edge of what `element` holds, looking through wrappers that have no box of their own (`display: contents`). */
function lowestEdge(element: Element): number {
  let lowest = -Infinity;
  for (const child of element.children) {
    const edge = getComputedStyle(child).display === 'contents' ? lowestEdge(child) : child.getBoundingClientRect().bottom;
    lowest = Math.max(lowest, edge);
  }
  return lowest;
}

/**
 * Whether a pop-up that has just left may put focus back where it was. It goes after its closing motion, and by then someone may have
 * opened a menu or started typing behind it. Taking focus from there would shut the menu, or send the letters elsewhere.
 */
export function focusIsFree(leaving?: Element | null) {
  const active = document.activeElement;
  return !active || active === document.body || active === document.documentElement || Boolean(leaving?.contains(active));
}

export interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  className: string;
  /** Finds the part that scrolls. */
  scroller: string;
  /** Where focus starts. The first control when left out. */
  initialFocus?: (sheet: HTMLElement) => HTMLElement | null;
  returnFocus: () => HTMLElement | null;
  children: ReactNode;
}

/**
 * A phone's bottom sheet, the way a phone's own behaves: it follows the finger, closes when it is dragged down, and springs back from
 * a small drag. One with more in it than fits also pulls up to the full height. A drag on a list scrolls the list first, and moves the
 * sheet only once the list is at its top. Android's Back closes it.
 *
 * Not exported from the package: `Dialog`, `Sheet`, `ConfirmDialog`, `NavMenu` and `KairosMenu` draw it on a phone.
 *
 * Requires `@base-ui/react` as a peer dependency (ADR 0015).
 */
export default function BottomSheet({ open, onClose, className, scroller, initialFocus, returnFocus, children }: BottomSheetProps) {
  const [room, setRoom] = useState<HTMLDivElement | null>(null);
  const [sheet, setSheet] = useState<HTMLDivElement | null>(null);
  const scrim = useRef<HTMLDivElement>(null);
  const popup = useRef<HTMLDivElement | null>(null);
  const top = useRef<() => boolean>(() => true);
  /** How much of a long sheet shows before it is pulled up, in pixels. 0 until it is measured. */
  const [usual, setUsual] = useState(0);
  const [long, setLong] = useState(false);
  const [full, setFull] = useState(false);
  const keyboard = useKeyboard(open);
  useVisibleViewport(room);
  useActionsClearance(sheet);

  const place = useCallback((node: HTMLDivElement | null) => {
    popup.current = node;
    setSheet(node);
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    // A new opening starts at its usual height.
    setFull(false);
    const self = {};
    onScreen.push(self);
    top.current = () => onScreen.at(-1) === self;
    return () => {
      onScreen.splice(onScreen.indexOf(self), 1);
    };
  }, [open]);

  const measure = useCallback(() => {
    const body = sheet?.querySelector(scroller);
    if (!room || !sheet || !body) return;
    const strip = parseFloat(getComputedStyle(sheet).getPropertyValue('--kairos-overlay-strip')) || 0;
    const shows = room.offsetHeight - strip;
    const needs = lowestEdge(body) - sheet.getBoundingClientRect().top + body.scrollTop + parseFloat(getComputedStyle(body).paddingBottom);
    setUsual(shows);
    setLong(needs > shows + 1);
  }, [room, sheet, scroller]);

  useLayoutEffect(() => {
    if (!room || !sheet) return;
    measure();
    const sizes = new ResizeObserver(measure);
    const watch = () => {
      sizes.disconnect();
      for (const part of [room, sheet, ...(sheet.querySelector(scroller)?.children ?? [])]) sizes.observe(part);
    };
    watch();
    // The Kairos menu swaps one list for another inside the same sheet.
    const tree = new MutationObserver(() => {
      watch();
      measure();
    });
    tree.observe(sheet, { childList: true, subtree: true });
    return () => {
      sizes.disconnect();
      tree.disconnect();
    };
  }, [room, sheet, scroller, measure]);

  // The field being typed in, back in view once the keyboard has come or gone and the sheet has its new shape. The second look comes
  // after the browser's own scrolling.
  useEffect(() => {
    if (!sheet) return;
    const show = () => {
      const field = document.activeElement;
      if (field && sheet.contains(field) && field.matches(TYPED_IN)) field.scrollIntoView({ block: 'nearest' });
    };
    const frame = requestAnimationFrame(show);
    const later = setTimeout(show, 350);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(later);
    };
  }, [sheet, keyboard]);

  // At full height it stays long while a section folds, so the sheet doesn't drop under the finger that folded it.
  const pulls = (long || full) && usual > 0;
  const tall = full || keyboard;
  const rest = `${usual}px`;

  function onOpenChange(next: boolean, details: Drawer.Root.ChangeEventDetails) {
    if (next) return;
    const { event, reason } = details;
    const ours =
      // A list or a menu open over the sheet takes its own Escape and marks it as taken.
      reason === 'escape-key' ? top.current() && !event.defaultPrevented && !answered.has(event)
      // A press on another sheet, or on a list this one opened, is not a press on the scrim.
      : reason === 'outside-press' ? event.target instanceof Node && Boolean(room?.contains(event.target) || scrim.current?.contains(event.target))
      : reason !== 'focus-out';
    // Android's Back is refused too and passed on below, so the drawer goes on listening when the app asks something before it closes.
    // Otherwise the next Back would leave the page, and the form with it.
    if (!ours || reason === 'close-watcher') details.cancel();
    if (!ours) return;
    answered.add(event);
    onClose();
  }

  return (
    <Drawer.Root
      open={open}
      onOpenChange={onOpenChange}
      // While someone types there is one height, all of what the keyboard leaves.
      snapPoints={pulls ? (keyboard ? [1] : [rest, 1]) : undefined}
      // Never undefined: the drawer decides at its first render whether the height is ours to set.
      snapPoint={pulls ? (tall ? 1 : rest) : null}
      onSnapPointChange={(next) => {
        // Null is the sheet on its way out.
        if (next !== null && !keyboard) setFull(next === 1);
      }}
    >
      <Drawer.Portal>
        <Drawer.Backdrop ref={scrim} forceRender className="kairos-dialog-overlay kairos-bottom-sheet-scrim" data-pulls={pulls ? '' : undefined} />
        <Drawer.Viewport ref={setRoom} className="kairos-bottom-sheet-room">
          <Drawer.Popup
            ref={place}
            className={`${className} kairos-bottom-sheet`}
            data-pulls={pulls ? '' : undefined}
            data-full={pulls && tall ? '' : undefined}
            data-keyboard={keyboard ? '' : undefined}
            initialFocus={() => {
              const inside = popup.current;
              // A form that put the cursor in a field of its own keeps it there.
              if (!inside || (inside !== document.activeElement && inside.contains(document.activeElement))) return false;
              return initialFocus?.(inside) ?? true;
            }}
            finalFocus={() => focusIsFree(popup.current) && (returnFocus() ?? true)}
          >
            {children}
            {/* Last, so a keyboard reaches the title's own controls first. It is drawn at the top. */}
            {pulls && !keyboard ? (
              <button type="button" className="kairos-bottom-sheet-grabber" aria-label="Full height" aria-pressed={full} onClick={() => setFull(!full)} />
            ) : (
              <span className="kairos-bottom-sheet-grabber" aria-hidden="true" />
            )}
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
