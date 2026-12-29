'use client';

import { type KeyboardEvent, type ReactNode, type SyntheticEvent, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Dialog, Popover } from 'radix-ui';
import list from '../menu.json';
import { accountInitials } from './AccountMenu';
import Address from './Address';
import type { SwitcherApp } from './AppSwitcher';
import ProductLockup from './ProductLockup';
import { useThemePreference, type ThemePreference } from './theme';

/** One business the person is in, as Account lists it for the app that asks. */
export interface MenuBusiness {
  id: string;
  name: string;
  /** The business this app is showing. */
  current: boolean;
  /** Where picking it goes. Null when there is nothing to open. */
  href: string | null;
  /** What the person doesn't have there: a mailbox, or this app. */
  missing: 'mailbox' | 'app' | null;
}

/** Account's `GET /api/service/apps?menu=1` answer, passed on unchanged. */
export interface KairosMenuAnswer {
  apps: SwitcherApp[];
  home: { name: string; href: string };
  /** Null when Account can't say who this is for the app that asks. */
  menu: {
    person: { name: string | null; address: string };
    account: { href: string };
    businesses: MenuBusiness[];
    /** Null when this person can't add one. */
    addBusiness: { href: string } | null;
  } | null;
}

export interface KairosMenuProps {
  /** The product name: `Books`. */
  product: string;
  /** This app's own `key` in Account's list, whose row is ticked: `books`, `store`, `calendar`, `meetings`, `account`. */
  current: string;
  /** Who is signed in, from the app's own session, so the button never waits for Account. */
  person: { name?: string | null; address: string };
  /**
   * The business this app is showing, under the product name. Leave it out in an app that belongs to a mailbox (Calendar, Meetings),
   * and for someone with no business: the person's address is there instead.
   */
  business?: string | null;
  /** Account's answer. `undefined` while it is on its way, null when Account didn't give one. */
  answer: KairosMenuAnswer | null | undefined;
  /** Account's own address, for Kairos Home and the person's details when `answer` has neither. */
  accountUrl: string;
  /** The app's switch-account route. Leave it out where an app can't switch. */
  switchAccountHref?: string;
  /** Signs out and leaves the page. If it throws, the menu says so and stays open. */
  signOut: () => void | Promise<void>;
  /**
   * What signing out would lose, in one sentence: "Your email isn’t sent yet. Signing out deletes it." The menu then shows it and asks
   * once more. Null when there is nothing to lose. An app with a dialog of its own shows it from `signOut` instead.
   */
  unsaved?: () => string | null | Promise<string | null>;
  /** One line under Sign out, for something it doesn't end. */
  signOutNote?: string;
  /** Commerce: "Switch shop" where the others say "Switch business". */
  shop?: boolean;
}

type View = 'main' | 'apps' | 'businesses' | 'theme' | 'leaving';

const { say } = list;
const SIDE_OFFSET = 4;
const VIEWPORT_PADDING = 8;
/** Where the panel becomes a sheet from the bottom, as every Kairos dialog does (`kairos.css` has the same width). */
const PHONE = `(max-width: ${list.sheetUpTo}px)`;

const onPhone = {
  subscribe(changed: () => void) {
    const query = window.matchMedia(PHONE);
    query.addEventListener('change', changed);
    return () => query.removeEventListener('change', changed);
  },
  now: () => window.matchMedia(PHONE).matches,
  server: () => false,
};

function Icon({ name, className = 'kairos-menu-icon' }: { name: string; className?: string }) {
  const drawing = Object.hasOwn(list.icons, name) ? list.icons[name as keyof typeof list.icons] : list.icons.app;
  return <svg className={className} viewBox="0 0 16 16" aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: drawing }} />;
}

interface RowProps {
  children: ReactNode;
  icon?: string;
  /** A second, quieter line. */
  note?: ReactNode;
  /** What is chosen now, at the row's end. */
  value?: string;
  /** Opens another list in this panel. */
  opens?: boolean;
  /** Ticked: where the person is. */
  current?: boolean;
  /** Ticked: what they picked. */
  pressed?: boolean;
  href?: string;
  /** Says something and does nothing. */
  still?: boolean;
  row?: string;
  onPress?: () => void;
}

function Row({ children, icon, note, value, opens, current, pressed, href, still, row, onPress }: RowProps) {
  const face = (
    <>
      {icon ? <Icon name={icon} /> : null}
      <span className="kairos-menu-row-text">
        <span className="kairos-menu-row-label">{children}</span>
        {note ? <span className="kairos-menu-row-note">{note}</span> : null}
      </span>
      {value ? <span className="kairos-menu-row-value">{value}</span> : null}
      {opens ? <Icon name="opens" /> : null}
      {current || pressed ? <Icon name="tick" className="kairos-menu-icon kairos-menu-tick" /> : null}
    </>
  );
  const shared = { className: 'kairos-menu-row', 'data-row': row ?? '', 'data-opens': opens ? '' : undefined, 'aria-current': current ? ('true' as const) : undefined };
  if (href) return <a {...shared} href={href} onClick={onPress}>{face}</a>;
  return (
    <button {...shared} type="button" aria-pressed={pressed} aria-disabled={still || undefined} onClick={still ? undefined : onPress}>
      {face}
    </button>
  );
}

const Message = ({ children }: { children: ReactNode }) => <p className="kairos-menu-message" role="status">{children}</p>;

/** The rows a person can move between. A row that says why it can't be pressed is one of them, so it is read out. */
const rowsIn = (panel: Element) => [...panel.querySelectorAll<HTMLElement>('[data-row]')];

function Panel({ close, phone, ...props }: KairosMenuProps & { close: () => void; phone: boolean }) {
  const { current, person, answer, accountUrl, switchAccountHref, signOut, unsaved, signOutNote, shop = false } = props;
  /** What the panel shows, and what it showed before. */
  const [{ view, from }, setPlace] = useState<{ view: View; from: View | null }>({ view: 'main', from: null });
  const [losing, setLosing] = useState('');
  const [leaving, setLeaving] = useState<'' | 'now' | 'failed'>('');
  const [theme, chooseTheme] = useThemePreference();
  const panel = useRef<HTMLDivElement>(null);
  const heading = useId();

  const suite = answer?.menu ?? null;
  const businesses = suite?.businesses ?? [];
  const add = suite?.addBusiness ?? null;
  const name = person.name?.trim() || suite?.person.name?.trim() || null;

  // Into a list, the keyboard goes to Back. Back out of it, to the row that opened it.
  useLayoutEffect(() => {
    if (!from) return;
    const row = view !== 'main' ? 'back' : from === 'leaving' ? 'signOut' : from;
    panel.current?.querySelector<HTMLElement>(`[data-row="${row}"]`)?.focus();
  }, [view, from]);

  const go = (next: View) => setPlace({ view: next, from: view });

  const leave = async () => {
    setLeaving('now');
    try {
      await signOut();
      // The page is on its way out, or the app asks something first in a dialog of its own.
      close();
    } catch {
      setLeaving('failed');
      if (view === 'leaving') go('main');
    }
  };
  const pressSignOut = async () => {
    if (leaving === 'now') return;
    setLeaving('');
    const loses = await Promise.resolve(unsaved?.()).catch(() => null);
    if (!loses) return leave();
    setLosing(loses);
    go('leaving');
  };

  function onKeyDown(event: KeyboardEvent) {
    const rows = rowsIn(event.currentTarget);
    const at = rows.indexOf(document.activeElement as HTMLElement);
    const to = { ArrowDown: at + 1, ArrowUp: at < 0 ? rows.length - 1 : at - 1, Home: 0, End: rows.length - 1 }[event.key];
    if (to !== undefined) {
      event.preventDefault();
      rows[(to + rows.length) % rows.length]?.focus();
    } else if (event.key === 'ArrowLeft' && view !== 'main') {
      go('main');
    } else if (event.key === 'ArrowRight' && rows[at]?.dataset.opens !== undefined) {
      rows[at]!.click();
    }
  }

  const label = (key: string, words: string) => {
    if (key !== 'businesses') return words;
    const usual = shop ? list.businesses.shop : words;
    if (!suite || !add || businesses.length > 1) return usual;
    return businesses.length ? list.businesses.one : list.businesses.none;
  };
  const titles: Record<string, string> = Object.fromEntries(list.groups.flat().map((row) => [row.key, label(row.key, row.label)]));

  const main = (
    <>
      <div className="kairos-menu-who">
        <span className="kairos-menu-name">{name ?? <Address>{person.address}</Address>}</span>
        {name ? <span className="kairos-menu-address"><Address>{person.address}</Address></span> : null}
      </div>
      <div className="kairos-menu-rows">
        {list.groups.map((rows, index) => (
          <ul key={index} className="kairos-menu-group">
            {rows.map(({ key }) => {
              if (key === 'switchAccount' && !switchAccountHref) return null;
              // Nothing to switch to and nothing to add: the row would open an empty list.
              if (key === 'businesses' && suite && !add && businesses.every((one) => one.current)) return null;
              if (key === 'signOut') {
                return (
                  <li key={key}>
                    <Row row={key} note={signOutNote} still={leaving === 'now'} onPress={() => void pressSignOut()}>{leaving === 'now' ? say.signingOut : titles[key]}</Row>
                    {leaving === 'failed' ? <Message>{say.notSignedOut}</Message> : null}
                  </li>
                );
              }
              const href =
                key === 'account' ? (suite?.account.href ?? `${accountUrl}/you`)
                : key === 'switchAccount' ? switchAccountHref
                // With no business yet there is nothing to list, so the row goes straight there.
                : key === 'businesses' && !businesses.length ? add?.href
                : undefined;
              return (
                <li key={key}>
                  {href ? (
                    <Row row={key} href={href} onPress={close}>{titles[key]}</Row>
                  ) : (
                    <Row row={key} opens value={key === 'theme' ? list.themes.find((one) => one.key === theme)?.label : undefined} onPress={() => go(key as View)}>
                      {titles[key]}
                    </Row>
                  )}
                </li>
              );
            })}
          </ul>
        ))}
      </div>
    </>
  );

  const lists: Record<Exclude<View, 'main'>, () => ReactNode> = {
    apps: () => {
      const home = answer?.home ?? { name: 'Kairos Home', href: `${accountUrl}/` };
      return (
        <>
          {answer === undefined ? <Message>{say.loadingApps}</Message> : answer?.apps.length ? (
            <ul className="kairos-menu-group">
              {answer.apps.map((app) => (
                <li key={app.key}>
                  <Row icon={app.icon} current={app.key === current} href={app.key === current ? undefined : app.href} onPress={close}>{app.name}</Row>
                </li>
              ))}
            </ul>
          ) : <Message>{say.noApps}</Message>}
          <ul className="kairos-menu-group">
            <li><Row icon="home" href={home.href} onPress={close}>{home.name}</Row></li>
          </ul>
        </>
      );
    },
    businesses: () => {
      if (answer === undefined) return <Message>{say.loadingBusinesses}</Message>;
      if (!suite) return <Message>{say.noBusinesses}</Message>;
      return (
        <>
          {businesses.length ? (
            <ul className="kairos-menu-group">
              {businesses.map((one) => (
                <li key={one.id}>
                  <Row
                    current={one.current}
                    href={one.current ? undefined : (one.href ?? undefined)}
                    still={!one.current && !one.href}
                    note={one.missing === 'mailbox' ? say.noMailbox : one.missing === 'app' ? say.noApp.replace('{app}', props.product) : undefined}
                    onPress={close}
                  >
                    {one.name}
                  </Row>
                </li>
              ))}
            </ul>
          ) : null}
          {businesses.some((one) => one.missing === 'mailbox') && switchAccountHref ? <p className="kairos-menu-message">{say.otherAccount}</p> : null}
          {add ? (
            <ul className="kairos-menu-group">
              <li><Row icon="add" href={add.href} onPress={close}>{list.businesses.add}</Row></li>
            </ul>
          ) : null}
        </>
      );
    },
    theme: () => (
      <ul className="kairos-menu-group">
        {list.themes.map(({ key, label: words }) => (
          <li key={key}><Row pressed={theme === key} onPress={() => chooseTheme(key as ThemePreference)}>{words}</Row></li>
        ))}
      </ul>
    ),
    leaving: () => (
      <>
        <Message>{losing}</Message>
        <ul className="kairos-menu-group">
          <li><Row still={leaving === 'now'} onPress={() => void leave()}>{leaving === 'now' ? say.signingOut : say.signOutAnyway}</Row></li>
        </ul>
      </>
    ),
  };

  return (
    <div ref={panel} className="kairos-menu-body" onKeyDown={onKeyDown}>
      {phone ? (
        <button type="button" className="kairos-menu-close" aria-label={say.close} onClick={close}><Icon name="close" /></button>
      ) : null}
      <div key={view} className={view === 'main' ? 'kairos-menu-view' : 'kairos-menu-view kairos-menu-view--deeper'} data-moved={from ? '' : undefined}>
        {view === 'main' ? main : (
          <>
            <div className="kairos-menu-top">
              <button type="button" className="kairos-menu-row kairos-menu-back" data-row="back" aria-describedby={heading} onClick={() => go('main')}>
                <Icon name="back" />
                {say.back}
              </button>
              <h2 id={heading} className="kairos-menu-title">{titles[view === 'leaving' ? 'signOut' : view]}</h2>
            </div>
            <div className="kairos-menu-rows">{lists[view]()}</div>
          </>
        )}
      </div>
    </div>
  );
}

/**
 * The one menu of every Kairos app: which app, which business, light or dark, whose account, and the way out. One button at the top
 * left, the product name with the business under it, and one panel that opens under the button. On a phone the panel is a sheet from
 * the bottom.
 *
 * `Sidebar` and `TopBar` draw it from their `menu` prop. An app with a top bar of its own renders it where `ProductLockup` was.
 *
 * It replaces `AppSwitcher` and `AccountMenu`, which stay for the apps that haven't moved yet. The rows and their words are in
 * `menu.json`, which has no React in it: webmail draws the same menu from that file and `menu.css`.
 *
 * It is a dialog with links and buttons, not a `role="menu"`: a menu may hold nothing but its items, and this one has to say who is
 * signed in and what went wrong.
 *
 * **Peer dependency: `radix-ui`.**
 */
export default function KairosMenu(props: KairosMenuProps) {
  const { product, person, business, answer } = props;
  const [open, setOpen] = useState(false);
  const phone = useSyncExternalStore(onPhone.subscribe, onPhone.now, onPhone.server);
  const button = useRef<HTMLButtonElement>(null);
  const close = () => setOpen(false);
  const name = person.name?.trim() || answer?.menu?.person.name?.trim() || null;
  const under = business?.trim() || null;

  // Back to a page the browser kept: a menu that was open when the person left it is closed. The first showing isn't that: it comes
  // when the page has finished loading, and by then someone may have opened the menu.
  useEffect(() => {
    const shown = (event: PageTransitionEvent) => {
      if (event.persisted) setOpen(false);
    };
    window.addEventListener('pageshow', shown);
    return () => window.removeEventListener('pageshow', shown);
  }, []);

  const first = (event: Event | SyntheticEvent) => {
    event.preventDefault();
    (event.target as Element | null)?.querySelector<HTMLElement>('[data-row]')?.focus();
  };
  const panel = <Panel {...props} phone={phone} close={close} />;

  return (
    <Popover.Root open={open && !phone} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button ref={button} type="button" className="kairos-menu-button" aria-haspopup="dialog" aria-expanded={open}>
          <span className="kairos-visually-hidden">
            {[product, under, `${say.signedInAs} ${name ?? person.address}`].filter(Boolean).join(', ')}
          </span>
          {/* Hidden from assistive technology, because the words above say it. */}
          <span className="kairos-menu-face" aria-hidden="true">
            <span className="kairos-menu-product">
              <ProductLockup product={product} />
              <Icon name="down" className="kairos-menu-arrow" />
            </span>
            <span className="kairos-menu-line">
              <span className="kairos-menu-initials">{accountInitials(name, person.address)}</span>
              <span className={under ? 'kairos-menu-under kairos-menu-under--name' : 'kairos-menu-under'}>{under ?? <Address>{person.address}</Address>}</span>
            </span>
          </span>
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          className="kairos-menu-panel"
          aria-label={list.name}
          side="bottom"
          align="start"
          sideOffset={SIDE_OFFSET}
          collisionPadding={VIEWPORT_PADDING}
          onOpenAutoFocus={first}
        >
          {panel}
        </Popover.Content>
      </Popover.Portal>
      <Dialog.Root open={open && phone} onOpenChange={setOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="kairos-dialog-overlay" />
          <Dialog.Content
            className="kairos-menu-panel"
            aria-describedby={undefined}
            onOpenAutoFocus={first}
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              button.current?.focus();
            }}
          >
            <Dialog.Title className="kairos-visually-hidden">{list.name}</Dialog.Title>
            {panel}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </Popover.Root>
  );
}
