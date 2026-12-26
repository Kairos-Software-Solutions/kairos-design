'use client';

import { type ReactNode, useRef, useState } from 'react';
import { DropdownMenu } from 'radix-ui';
import ProductLockup from './ProductLockup';
import Sheet from './Sheet';

/** One app the person can open, as Account's `GET /api/service/apps` sends it. */
export interface SwitcherApp {
  /** `webmail`, `books`, `store`, `calendar`, `meetings`, or an added app's own id. */
  key: string;
  name: string;
  /**
   * `mail`, `books`, `store`, `calendar`, `meetings`, `home` or `app`. Any
   * other name draws `app`, so a new app at Account needs no release here.
   */
  icon: string;
  /** An absolute Account address, which checks the person and hands them over. */
  href: string;
}

/** The list an app hands to `Sidebar` and `TopBar`: Account's answer, plus which app this is. */
export interface AppSwitcherList {
  /**
   * In the order they are shown. This part does not sort. Pass an empty array
   * when Account did not answer: the list is then Kairos Home alone.
   */
  apps?: SwitcherApp[] | null;
  /** Kairos Home, shown last. */
  home: { name: string; href: string };
  /** This app's own `key`. Its row is ticked and is not a link. */
  currentKey: string;
}

export interface AppSwitcherProps extends AppSwitcherList {
  /** The product name, as `ProductLockup` takes it. */
  product: ReactNode;
  /**
   * `sidebar` (the default) opens a menu; `topbar` opens a sheet, which on a
   * phone comes up from the bottom.
   */
  placement?: 'sidebar' | 'topbar';
}

const LIST_NAME = 'Kairos apps';
const SIDE_OFFSET = 6;
const VIEWPORT_PADDING = 8;

/* The one icon set for the list. Drawn here so that five apps cannot ship five
   different envelopes. */
const ICONS: Record<string, ReactNode> = {
  mail: (
    <>
      <rect x="1.75" y="3.25" width="12.5" height="9.5" rx="1" />
      <path d="M2 4.25l6 4.5 6-4.5" />
    </>
  ),
  books: (
    <>
      <path d="M8 4v9.5" />
      <path d="M8 4C6.75 3 4.75 2.75 1.75 2.75v9.5c3 0 5 .25 6.25 1.25 1.25-1 3.25-1.25 6.25-1.25v-9.5C11.25 2.75 9.25 3 8 4z" />
    </>
  ),
  store: (
    <>
      <path d="M2.75 7.5v6.25h10.5V7.5" />
      <path d="M3 2.25h10l1.25 3.5a2.08 2.08 0 0 1-4.17 0 2.08 2.08 0 0 1-4.16 0 2.08 2.08 0 0 1-4.17 0z" />
      <path d="M6.5 13.5v-3.25h3v3.25" />
    </>
  ),
  calendar: (
    <>
      <rect x="2.25" y="3.25" width="11.5" height="10.5" rx="1" />
      <path d="M2.25 6.75h11.5M5.25 1.75v3M10.75 1.75v3" />
    </>
  ),
  meetings: (
    <>
      <rect x="1.75" y="4.25" width="8.5" height="7.5" rx="1" />
      <path d="M10.25 7.25l4-2.25v6l-4-2.25" />
    </>
  ),
  home: (
    <>
      <path d="M2.25 7.25L8 2.25l5.75 5v6.5H2.25z" />
      <path d="M6.25 13.5V9.25h3.5v4.25" />
    </>
  ),
  app: (
    <>
      <rect x="2.25" y="2.25" width="4.5" height="4.5" rx="0.5" />
      <rect x="9.25" y="2.25" width="4.5" height="4.5" rx="0.5" />
      <rect x="2.25" y="9.25" width="4.5" height="4.5" rx="0.5" />
      <rect x="9.25" y="9.25" width="4.5" height="4.5" rx="0.5" />
    </>
  ),
};

function RowFace({ name, icon, current }: { name: string; icon: string; current?: boolean }) {
  return (
    <>
      <svg
        className="kairos-app-item-icon"
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        {Object.hasOwn(ICONS, icon) ? ICONS[icon] : ICONS.app}
      </svg>
      <span className="kairos-app-item-name">{name}</span>
      {current ? (
        <svg className="kairos-app-item-icon" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
          <path d="M3 8.5l3.2 3.2L13 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      ) : null}
    </>
  );
}

/**
 * The product name as the way to a person's other Kairos apps.
 *
 * `Sidebar` and `TopBar` render it from their `appSwitcher` prop; an app that
 * writes its own top bar renders it where `ProductLockup` was.
 *
 * With only the current app in `apps` it is `ProductLockup` and nothing else.
 * With somewhere to go, or with `apps` empty because Account did not answer,
 * the lockup is still the same element in the same place: the arrow
 * hangs outside its box and the button lies behind it, so neither one can move
 * the logo.
 *
 * In the sidebar the list opens below the name and beside the sidebar, not
 * over it, because the first thing under the name is the app's own main action.
 *
 * The current app's row can be reached with the arrow keys, so a screen reader
 * says which app this is. Choosing it closes the list.
 *
 * **Peer dependency: `radix-ui`.**
 */
export default function AppSwitcher({ product, apps, home, currentKey, placement = 'sidebar' }: AppSwitcherProps) {
  const [open, setOpen] = useState(false);
  const [drop, setDrop] = useState(0);
  const trigger = useRef<HTMLButtonElement>(null);

  if (!apps || (apps.length > 0 && apps.every((app) => app.key === currentKey))) return <ProductLockup product={product} />;

  const isCurrent = (app: SwitcherApp) => app.key === currentKey;
  // Hidden from assistive technology because the button says the name.
  const face = (
    <span className="kairos-app-switcher-face" aria-hidden="true">
      <ProductLockup product={product} />
      <svg className="kairos-app-switcher-arrow" width="14" height="14" viewBox="0 0 16 16" focusable="false">
        <path d="M3 5.5l5 5 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </svg>
    </span>
  );
  const label = <span className="kairos-visually-hidden">{product}, switch app</span>;

  if (placement === 'topbar') {
    const close = () => setOpen(false);
    return (
      <span className="kairos-app-switcher kairos-app-switcher--topbar">
        <button
          ref={trigger}
          type="button"
          className="kairos-app-switcher-trigger"
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => setOpen(true)}
        >
          {label}
        </button>
        {face}
        <Sheet open={open} onClose={close} title={LIST_NAME} restoreFocusTo={trigger}>
          <ul className="kairos-app-list">
            {apps.map((app) => (
              <li key={app.key}>
                {isCurrent(app) ? (
                  <span className="kairos-overflow-item kairos-app-item" aria-current="true">
                    <RowFace name={app.name} icon={app.icon} current />
                  </span>
                ) : (
                  // Closed on the way out, so Back does not return to an open sheet.
                  <a className="kairos-overflow-item kairos-app-item" href={app.href} onClick={close}>
                    <RowFace name={app.name} icon={app.icon} />
                  </a>
                )}
              </li>
            ))}
            <li className={apps.length ? 'kairos-app-list-home' : undefined}>
              <a className="kairos-overflow-item kairos-app-item" href={home.href} onClick={close}>
                <RowFace name={home.name} icon="home" />
              </a>
            </li>
          </ul>
        </Sheet>
      </span>
    );
  }

  return (
    <span className="kairos-app-switcher">
      <DropdownMenu.Root
        modal={false}
        open={open}
        onOpenChange={(next) => {
          if (next) setDrop(trigger.current?.offsetHeight ?? 0);
          setOpen(next);
        }}
      >
        <DropdownMenu.Trigger asChild>
          <button ref={trigger} type="button" className="kairos-app-switcher-trigger">
            {label}
          </button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            className="kairos-overflow-menu kairos-app-menu"
            side="right"
            align="start"
            alignOffset={drop}
            sideOffset={SIDE_OFFSET}
            collisionPadding={VIEWPORT_PADDING}
            loop
          >
            {apps.map((app) =>
              isCurrent(app) ? (
                <DropdownMenu.Item key={app.key} className="kairos-overflow-item kairos-app-item" aria-current="true">
                  <RowFace name={app.name} icon={app.icon} current />
                </DropdownMenu.Item>
              ) : (
                <DropdownMenu.Item key={app.key} asChild className="kairos-overflow-item kairos-app-item">
                  <a href={app.href}>
                    <RowFace name={app.name} icon={app.icon} />
                  </a>
                </DropdownMenu.Item>
              ),
            )}
            {apps.length ? <DropdownMenu.Separator className="kairos-app-menu-rule" /> : null}
            <DropdownMenu.Item asChild className="kairos-overflow-item kairos-app-item">
              <a href={home.href}>
                <RowFace name={home.name} icon="home" />
              </a>
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      {face}
    </span>
  );
}
