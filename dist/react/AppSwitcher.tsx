'use client';

import { type ReactNode, useRef, useState } from 'react';
import { DropdownMenu } from 'radix-ui';
import list from '../menu.json';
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
        // One icon set for the list, in `menu.json`, so that six apps can't ship six envelopes.
        dangerouslySetInnerHTML={{ __html: Object.hasOwn(list.icons, icon) ? list.icons[icon as keyof typeof list.icons] : list.icons.app }}
      />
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
 * @deprecated `KairosMenu` replaces it. It stays until every app has moved.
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
        <Sheet open={open} onClose={close} title={LIST_NAME} restoreFocusTo={trigger} unsaved={false}>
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
