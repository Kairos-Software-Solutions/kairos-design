'use client';

import { type MouseEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import Sheet from './Sheet';

/** Plain content, or a function of `close` for a control that opens something else. */
export type NavMenuContent = ReactNode | ((close: () => void) => ReactNode);

export interface NavMenuProps {
  /**
   * The path of the page on screen, from the app's router. The menu closes
   * when it changes, which is when the chosen page arrives.
   */
  pathname: string;
  /**
   * The width in px at which the app's sidebar takes over. An open menu closes
   * when the window grows to it. Hiding the button there is the top bar's job:
   * `TopBar` does it at 900px, and an app with another width does its own.
   */
  closeFrom?: number;
  /** The button's name and the sheet's title. */
  title?: string;
  /** Names the navigation region inside the sheet, as `Sidebar`'s `label` does. */
  label?: string;
  /** The sidebar's own list: the same `NavGroup`s and `NavSection`s, from the same component. */
  children: NavMenuContent;
  /** What the sidebar has at its foot: help, settings, the account. Drawn under a rule. */
  foot?: NavMenuContent;
  /**
   * Leave these out unless something other than the button also opens the
   * menu, such as a More cell in `BottomNav`. Then hold `open` in the app.
   */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const drawn = (content: NavMenuContent | undefined, close: () => void) => (typeof content === 'function' ? content(close) : content);

/**
 * A phone's Menu button, for the right of the top bar, and the sheet it opens:
 * every page the laptop's sidebar lists.
 *
 * It closes when the chosen page arrives, when the link to the page already on
 * screen is pressed, when the window grows to the sidebar's width, and on
 * Escape, the scrim and the close button like any `Sheet`.
 *
 * **Peer dependency: `radix-ui`.**
 */
export default function NavMenu({
  pathname,
  closeFrom = 900,
  title = 'Menu',
  label = 'Primary',
  children,
  foot,
  open: openProp,
  onOpenChange,
}: NavMenuProps) {
  const [ownOpen, setOwnOpen] = useState(false);
  const asked = openProp ?? ownOpen;
  const setOpen = (next: boolean) => {
    if (openProp === undefined) setOwnOpen(next);
    onOpenChange?.(next);
  };
  const close = () => setOpen(false);

  // The menu is open on the page it was opened on. Comparing the two while
  // rendering means the next page is never drawn with the menu still over it.
  const [openedOn, setOpenedOn] = useState(pathname);
  if (!asked && openedOn !== pathname) setOpenedOn(pathname);
  const open = asked && openedOn === pathname;
  useEffect(() => {
    if (asked && !open) close();
  }, [asked, open]);

  useEffect(() => {
    if (!open) return;
    const wide = window.matchMedia(`(min-width: ${closeFrom}px)`);
    const onWide = () => wide.matches && close();
    // A link that left the app: the browser's Back can bring the page back as it was, menu and all.
    const onReturn = (event: PageTransitionEvent) => event.persisted && close();
    wide.addEventListener('change', onWide);
    window.addEventListener('pageshow', onReturn);
    return () => {
      wide.removeEventListener('change', onWide);
      window.removeEventListener('pageshow', onReturn);
    };
  }, [open, closeFrom]);

  // A link to the page on screen closes the menu itself, since no page will arrive.
  const onPress = (event: MouseEvent) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element).closest('a[href]');
    if (!(link instanceof HTMLAnchorElement) || (link.target && link.target !== '_self')) return;
    if (link.origin === window.location.origin && link.pathname === window.location.pathname) close();
  };

  // Set only when this button opened it. Opened from elsewhere, the sheet gives focus back to whatever had it.
  const pressed = useRef<HTMLButtonElement | null>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (!open) return;
    opener.current = pressed.current;
    pressed.current = null;
  }, [open]);

  return (
    <>
      <button
        type="button"
        className="kairos-nav-menu-trigger"
        aria-label={title}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={(event) => {
          pressed.current = event.currentTarget;
          setOpen(true);
        }}
      >
        <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" focusable="false">
          <path d="M2 4h14M2 9h14M2 14h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />
        </svg>
      </button>
      <Sheet
        open={open}
        onClose={close}
        title={title}
        restoreFocusTo={opener}
        unsaved={false}
      >
        <div className="kairos-nav-menu" onClick={onPress}>
          <nav aria-label={label}>{drawn(children, close)}</nav>
          {foot ? <div className="kairos-nav-menu-foot">{drawn(foot, close)}</div> : null}
        </div>
      </Sheet>
    </>
  );
}
