import { type ReactNode, useState } from 'react';
import { flushSync } from 'react-dom';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fireEvent, fn, screen, spyOn, userEvent, waitFor, within } from 'storybook/test';
import AppShell, { BottomNav, BottomNavLink, NavGroup, NavLink, Sidebar, TopBar } from '../../dist/react/AppShell';
import Button from '../../dist/react/Button';
import Dialog from '../../dist/react/Dialog';
import NavMenu from '../../dist/react/NavMenu';
import NavSection from '../../dist/react/NavSection';
import { navFoldsScript } from '../../dist/react/navFolds';
import { PageHeader } from '../../dist/react/Panel';

/**
 * A menu whose headings fold, and the phone's Menu button that opens the same
 * list in a sheet.
 *
 * The app is made up. What matters is the shape: links before the first
 * heading, three headings, one of them holding the page on screen, and one
 * component drawing the list for both places.
 */
const STORAGE_KEY = 'workshop.menu';

const TOP = [['/', 'Home'], ['/orders', 'Orders']];
const SECTIONS = [
  { id: 'catalogue', label: 'Catalogue', links: [['/products', 'Products'], ['/collections', 'Collections'], ['/stock', 'Stock'], ['/discounts', 'Discounts'], ['/reviews', 'Reviews']] },
  { id: 'customers', label: 'Customers', links: [['/people', 'People'], ['/groups', 'Groups'], ['/messages', 'Messages']] },
  { id: 'store', label: 'Store', links: [['/pages', 'Pages'], ['/delivery', 'Delivery'], ['/payments', 'Payments'], ['/staff', 'Staff']] },
];

const Glyph = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <rect x="2.25" y="2.25" width="11.5" height="11.5" rx="1" />
  </svg>
);

/** The list, drawn once for both places. `go` stands in for the router. */
function List({ path, go }: { path: string; go?: (path: string) => void }) {
  const link = ([href, label]: string[]) => (
    <NavLink
      key={href}
      href={href}
      current={href === path}
      icon={<Glyph />}
      as={(props) => (
        <a
          {...props}
          onClick={(event) => {
            event.preventDefault();
            go?.(href);
          }}
        />
      )}
    >
      {label}
    </NavLink>
  );
  return (
    <>
      <NavGroup>{TOP.map(link)}</NavGroup>
      {SECTIONS.map((section) => (
        <NavSection key={section.id} id={section.id} label={section.label} current={section.links.some(([href]) => href === path)}>
          {section.links.map(link)}
        </NavSection>
      ))}
    </>
  );
}

function Frame({ start = '/people', more = false, switcher = false, closeFrom }: { start?: string; more?: boolean; switcher?: boolean; closeFrom?: number }) {
  const [path, setPath] = useState(start);
  const [open, setOpen] = useState(false);
  const [switching, setSwitching] = useState(false);
  const name = [...TOP, ...SECTIONS.flatMap((section) => section.links)].find(([href]) => href === path)?.[1];
  const person = (close?: () => void): ReactNode => (
    <>
      <NavLink href="/help" icon={<Glyph />}>Help</NavLink>
      {switcher ? (
        <Button
          onClick={() => {
            close?.();
            setSwitching(true);
          }}
        >
          Switch store
        </Button>
      ) : null}
    </>
  );
  return (
    <>
      <AppShell
        mobileThemeToggle={false}
        sidebar={<Sidebar product="Shop" themeSetting={false} footer={person()}><List path={path} go={setPath} /></Sidebar>}
        topbar={
          <TopBar
            product="Shop"
            switcher={
              <NavMenu pathname={path} closeFrom={closeFrom} foot={person} {...(more ? { open, onOpenChange: setOpen } : {})}>
                <List path={path} go={setPath} />
              </NavMenu>
            }
          />
        }
        bottomNav={
          <BottomNav>
            <BottomNavLink href="/" current={path === '/'}>Home</BottomNavLink>
            <BottomNavLink href="/people" current={path === '/people'}>People</BottomNavLink>
            {more ? <BottomNavLink onClick={() => setOpen(true)} expanded={open}>More</BottomNavLink> : null}
          </BottomNav>
        }
      >
        <PageHeader title={name ?? 'Shop'} />
        <div className="kairos-panel kairos-pad">Nothing here yet.</div>
      </AppShell>
      <Dialog open={switching} onClose={() => setSwitching(false)} title="Your stores">
        <p className="kairos-body">Maraval Bakery</p>
      </Dialog>
    </>
  );
}

const ATTRIBUTES = ['data-nav-folded', 'data-nav-folds-key'];
/** What a page load does: the head's script, with these headings folded last time. */
function load(stored: string[] | null) {
  if (stored) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
  else window.localStorage.removeItem(STORAGE_KEY);
  new Function(navFoldsScript(STORAGE_KEY))();
}
const stored = () => JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null');

const meta = {
  title: 'Components/Menu',
  component: Frame,
  parameters: { layout: 'fullscreen' },
  // `store` was folded last time, `customers` holds the page, `catalogue` is open.
  beforeEach: () => {
    load(['store']);
    return () => {
      window.localStorage.removeItem(STORAGE_KEY);
      for (const name of ATTRIBUTES) document.documentElement.removeAttribute(name);
    };
  },
} satisfies Meta<typeof Frame>;

export default meta;
type Story = StoryObj<typeof meta>;

const PHONE = { viewport: { value: 'phone390', isRotated: false } };
const TABLET = { viewport: { value: 'tablet', isRotated: false } };
const LAPTOP = { viewport: { value: 'laptop', isRotated: false } };

const box = (element: Element) => element.getBoundingClientRect();
const still = (element: Element) =>
  waitFor(() => {
    // A phone's sheet waits below the edge for a frame before it moves.
    expect(element).not.toHaveAttribute('data-starting-style');
    expect(element.getAnimations({ subtree: true }).filter((a) => a.playState === 'running')).toHaveLength(0);
  });
const menuButton = (root: HTMLElement) => root.querySelector<HTMLButtonElement>('.kairos-nav-menu-trigger')!;
const heading = (root: HTMLElement, name: string) => within(root).getByRole('button', { name });
const middle = (element: Element) => box(element).top + box(element).height / 2;
const chevron = (button: Element) => getComputedStyle(button.querySelector('svg')!).transform;
const TURNED = 'matrix(0, -1, 1, 0, 0, 0)';

async function openMenu(root: HTMLElement) {
  await userEvent.click(menuButton(root));
  const sheet = await screen.findByRole('dialog', { name: 'Menu' });
  await still(sheet);
  return sheet;
}
const closed = () => waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

/** Folded, open and current, side by side. The rows are as high as each other, so the list stays short. */
export const Laptop: Story = {
  globals: LAPTOP,
  play: async ({ canvasElement }) => {
    const nav = within(canvasElement).getByRole('navigation', { name: 'Primary' });
    await expect(heading(nav, 'Catalogue')).toHaveAttribute('aria-expanded', 'true');
    await expect(heading(nav, 'Store')).toHaveAttribute('aria-expanded', 'false');
    await expect(within(nav).queryByRole('link', { name: 'Delivery' })).toBeNull();
    await still(nav);
    await expect(chevron(heading(nav, 'Store'))).toBe(TURNED);
    await expect(chevron(heading(nav, 'Catalogue'))).toBe('none');

    const link = within(nav).getByRole('link', { name: 'Products' });
    await expect(box(heading(nav, 'Catalogue')).height).toBe(box(link).height);
    // One left edge: the heading's words start where a link's icon does.
    await expect(box(heading(nav, 'Catalogue').firstElementChild!).left).toBe(box(link.querySelector('svg')!).left);
    // The box is trimmed to the capitals, so this is the words against the chevron.
    const [words, arrow] = heading(nav, 'Catalogue').children;
    await expect(Math.abs(middle(words) - middle(arrow))).toBeLessThanOrEqual(0.5);
    await expect(box(words).height).toBeLessThan(10);
    // The top bar has only the Menu button, so a laptop doesn't have it.
    await expect(box(canvasElement.querySelector('.kairos-topbar')!).height).toBe(0);
  },
};

/** A press folds and opens, and it is remembered. The page's own heading stays open. */
export const Folding: Story = {
  globals: LAPTOP,
  play: async ({ canvasElement }) => {
    const nav = within(canvasElement).getByRole('navigation', { name: 'Primary' });
    await userEvent.click(heading(nav, 'Catalogue'));
    await expect(heading(nav, 'Catalogue')).toHaveAttribute('aria-expanded', 'false');
    await expect(within(nav).queryByRole('link', { name: 'Products' })).toBeNull();
    await expect(stored()).toEqual(['store', 'catalogue']);

    await userEvent.click(heading(nav, 'Store'));
    await expect(within(nav).getByRole('link', { name: 'Delivery' })).toBeVisible();
    await expect(document.getElementById(heading(nav, 'Store').getAttribute('aria-controls')!)).toContainElement(within(nav).getByRole('link', { name: 'Delivery' }));
    await expect(stored()).toEqual(['catalogue']);
    await userEvent.click(heading(nav, 'Catalogue'));
    await expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();

    const current = heading(nav, 'Customers');
    await expect(current).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(current);
    await expect(current).toHaveAttribute('aria-expanded', 'true');
    await expect(within(nav).getByRole('link', { name: 'People' })).toBeVisible();
    await expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
  },
};

/** A heading folded while its page was elsewhere opens when the page is inside it, and folds again after. */
export const FoldedThenCurrent: Story = {
  globals: LAPTOP,
  play: async ({ canvasElement }) => {
    const nav = within(canvasElement).getByRole('navigation', { name: 'Primary' });
    load(['customers']);
    await userEvent.click(within(nav).getByRole('link', { name: 'Home' }));
    await waitFor(() => expect(within(nav).queryByRole('link', { name: 'People' })).toBeNull());
    await expect(heading(nav, 'Customers')).toHaveAttribute('aria-expanded', 'false');
  },
};

export const LaptopDark: Story = { globals: { ...LAPTOP, theme: 'dark' } };

export const Phone: Story = {
  globals: PHONE,
  play: async ({ canvasElement }) => {
    const button = menuButton(canvasElement);
    await expect(button).toHaveAccessibleName('Menu');
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await expect([box(button).width, box(button).height]).toEqual([44, 44]);
    // The lines are in the middle of the box, and the box is level with the mark.
    const lines = box(button.querySelector('path')!);
    await expect(Math.abs(lines.left + lines.width / 2 - (box(button).left + box(button).width / 2))).toBeLessThanOrEqual(0.5);
    await expect(Math.abs(lines.top + lines.height / 2 - middle(button))).toBeLessThanOrEqual(0.5);
    await expect(Math.abs(middle(button) - middle(canvasElement.querySelector('.kairos-topbar-brand')!))).toBeLessThanOrEqual(0.5);
  },
};

/** The sidebar's list at a thumb's size, from the bottom edge, with the folds the sidebar has. */
export const PhoneOpen: Story = {
  globals: PHONE,
  play: async ({ canvasElement }) => {
    const sheet = await openMenu(canvasElement);
    await expect(menuButton(canvasElement)).toHaveAttribute('aria-expanded', 'true');
    await expect(box(sheet).bottom).toBe(window.innerHeight);
    await expect(within(sheet).getByRole('navigation', { name: 'Primary' })).toBeVisible();

    const rows = [...within(sheet).getAllByRole('link'), heading(sheet, 'Catalogue'), heading(sheet, 'Customers'), heading(sheet, 'Store')];
    for (const row of rows) await expect(box(row).height).toBeGreaterThanOrEqual(44);
    await expect(getComputedStyle(within(sheet).getByRole('link', { name: 'Orders' })).fontSize).toBe('16px');
    // Icons and heading words line up under the title.
    const title = box(within(sheet).getByRole('heading', { name: 'Menu' })).left;
    await expect(Math.abs(box(rows[0].querySelector('svg')!).left - title)).toBeLessThanOrEqual(1);
    await expect(Math.abs(box(heading(sheet, 'Store').firstElementChild!).left - title)).toBeLessThanOrEqual(1);
    // The rows are as far from the right edge as from the left.
    await expect(window.innerWidth - box(rows[0]).right).toBe(box(rows[0]).left);
    await expect(heading(sheet, 'Store')).toHaveAttribute('aria-expanded', 'false');
    await expect(chevron(heading(sheet, 'Store'))).toBe(TURNED);
    await expect(sheet.scrollWidth).toBe(sheet.clientWidth);

    // One memory for both places, and folding doesn't close the menu.
    await userEvent.click(heading(sheet, 'Catalogue'));
    await expect(stored()).toEqual(['store', 'catalogue']);
    await expect(canvasElement.querySelector('.kairos-sidebar [data-section="catalogue"] button')).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(heading(sheet, 'Catalogue'));
  },
};

export const PhoneOpenDark: Story = {
  globals: { ...PHONE, theme: 'dark' },
  play: async ({ canvasElement }) => {
    await openMenu(canvasElement);
  },
};

/** Between a phone and a laptop the sheet comes from the right, as every sheet does. */
export const TabletOpen: Story = {
  globals: TABLET,
  play: async ({ canvasElement }) => {
    const sheet = await openMenu(canvasElement);
    await expect([box(sheet).right, box(sheet).top]).toEqual([window.innerWidth, 0]);
  },
};

/** It closes when the page arrives, and at once for the page already on screen. */
export const Closing: Story = {
  globals: PHONE,
  play: async ({ canvasElement }) => {
    let sheet = await openMenu(canvasElement);
    await userEvent.click(within(sheet).getByRole('link', { name: 'Products' }));
    await closed();
    await expect(within(canvasElement).getByRole('heading', { name: 'Products' })).toBeVisible();
    // Coming back to the page it was opened on doesn't open it again.
    await userEvent.click(within(await openMenu(canvasElement)).getByRole('link', { name: 'People' }));
    await closed();
    await expect(menuButton(canvasElement)).toHaveFocus();

    // The page on screen, by its real address: this story's own.
    sheet = await openMenu(canvasElement);
    const here = within(sheet).getByRole('link', { name: 'People' });
    here.setAttribute('href', window.location.href);
    await userEvent.click(here);
    await closed();

    // A press that opens another tab leaves this page, and its menu, alone.
    sheet = await openMenu(canvasElement);
    const again = within(sheet).getByRole('link', { name: 'People' });
    again.setAttribute('href', window.location.href);
    await fireEvent.click(again, { metaKey: true });
    await expect(menuButton(canvasElement)).toHaveAttribute('aria-expanded', 'true');

    // The browser's Back, bringing the page back as it was left.
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
    await closed();
  },
};

/** The app says how wide its sidebar needs, and an open menu closes there. */
export const ClosesAtTheSidebarsWidth: Story = {
  globals: PHONE,
  args: { closeFrom: 1024 },
  play: async ({ canvasElement }) => {
    const real = window.matchMedia.bind(window);
    const asked = fn();
    const wide = Object.assign(new EventTarget(), { matches: false });
    const spy = spyOn(window, 'matchMedia').mockImplementation((query) => {
      if (!query.includes('1024')) return real(query);
      asked(query);
      return wide as unknown as MediaQueryList;
    });
    try {
      await openMenu(canvasElement);
      await expect(asked).toHaveBeenCalledWith('(min-width: 1024px)');
      wide.matches = true;
      wide.dispatchEvent(new Event('change'));
      await closed();
    } finally {
      spy.mockRestore();
    }
  },
};

/** No pointer at all: Tab, Enter, Space and Escape. */
export const KeyboardOnly: Story = {
  globals: PHONE,
  play: async ({ canvasElement }) => {
    menuButton(canvasElement).focus();
    await userEvent.keyboard('{Enter}');
    const sheet = await screen.findByRole('dialog', { name: 'Menu' });
    const order: string[] = [];
    await waitFor(() => expect(sheet).toContainElement(document.activeElement as HTMLElement));
    for (let i = 0; i < 30; i += 1) {
      const name = document.activeElement!.getAttribute('aria-label') ?? document.activeElement!.textContent!;
      if (order.includes(name)) break;
      order.push(name);
      await userEvent.tab();
    }
    // Every row once, a folded section's links skipped, and round again inside the sheet.
    await expect(order).toEqual([
      'Close', 'Home', 'Orders', 'Catalogue', 'Products', 'Collections', 'Stock', 'Discounts', 'Reviews',
      'Customers', 'People', 'Groups', 'Messages', 'Store', 'Help',
    ]);

    heading(sheet, 'Store').focus();
    await userEvent.keyboard('{Enter}');
    await expect(heading(sheet, 'Store')).toHaveAttribute('aria-expanded', 'true');
    await expect(heading(sheet, 'Store')).toHaveFocus();
    await userEvent.tab();
    await expect(within(sheet).getByRole('link', { name: 'Pages' })).toHaveFocus();
    await userEvent.tab({ shift: true });
    await userEvent.keyboard(' ');
    await expect(heading(sheet, 'Store')).toHaveAttribute('aria-expanded', 'false');

    // The page's own heading is reached, and stays open.
    heading(sheet, 'Customers').focus();
    await userEvent.keyboard('{Enter}');
    await expect(heading(sheet, 'Customers')).toHaveAttribute('aria-expanded', 'true');

    await userEvent.keyboard('{Escape}');
    await closed();
    await expect(menuButton(canvasElement)).toHaveFocus();
  },
};

/** A More cell opens the same menu, and has focus again after it. */
export const OpenedFromElsewhere: Story = {
  globals: PHONE,
  args: { more: true },
  play: async ({ canvasElement }) => {
    await openMenu(canvasElement);
    await userEvent.keyboard('{Escape}');
    await closed();
    await expect(menuButton(canvasElement)).toHaveFocus();

    const more = within(canvasElement).getByRole('button', { name: 'More' });
    await userEvent.click(more);
    const sheet = await screen.findByRole('dialog', { name: 'Menu' });
    await expect(more).toHaveAttribute('aria-expanded', 'true');
    await still(sheet);
    await userEvent.keyboard('{Escape}');
    await closed();
    await expect(more).toHaveFocus();

    await userEvent.click(more);
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('link', { name: 'Orders' }));
    await closed();
    await expect(more).toHaveAttribute('aria-expanded', 'false');
  },
};

/** A control at the foot that opens a dialog of its own closes the menu first. */
export const FootOpensADialog: Story = {
  globals: PHONE,
  args: { switcher: true },
  play: async ({ canvasElement }) => {
    const sheet = await openMenu(canvasElement);
    await userEvent.click(within(sheet).getByRole('button', { name: 'Switch store' }));
    const dialog = await screen.findByRole('dialog', { name: 'Your stores' });
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Menu' })).toBeNull());
    await waitFor(() => expect(dialog).toContainElement(document.activeElement as HTMLElement));
    await userEvent.keyboard('{Escape}');
    await closed();
    await expect(menuButton(canvasElement)).toHaveFocus();
  },
};

/**
 * What a person sees before the page has woken: the server's markup, which has
 * no folds in it, with the head's script already run. Then React takes over,
 * and nothing moves.
 */
export const NothingMovesOnLoad: Story = {
  globals: LAPTOP,
  render: () => <div data-testid="page" />,
  play: async ({ canvasElement }) => {
    const errors = spyOn(console, 'error');
    const page = within(canvasElement).getByTestId('page');
    const menu = <div style={{ width: 220 }}><List path="/people" /></div>;
    page.innerHTML = renderToString(menu);

    const places = () => [...page.querySelectorAll('a, button')].map((row) => [row.textContent, box(row).top, box(row).height]);
    const store = page.querySelector<HTMLElement>('[data-section="store"]')!;
    await expect(getComputedStyle(store.querySelector('.kairos-nav-section-links')!).display).toBe('none');
    await still(store);
    await expect(chevron(store.querySelector('button')!)).toBe(TURNED);
    const before = places();

    let root!: ReturnType<typeof hydrateRoot>;
    flushSync(() => { root = hydrateRoot(page, menu); });
    await waitFor(() => expect(store.querySelector('button')).toHaveAttribute('aria-expanded', 'false'));
    await expect(store.querySelector('svg')!.getAnimations()).toHaveLength(0);
    await expect(places()).toEqual(before);
    await expect(errors).not.toHaveBeenCalled();
    root.unmount();
    errors.mockRestore();
  },
};

/** Storage that refuses, or holds something else, leaves every heading open. Folding still works. */
export const NothingStored: Story = {
  globals: LAPTOP,
  beforeEach: () => {
    window.localStorage.setItem(STORAGE_KEY, '{"store":true}');
    new Function(navFoldsScript(STORAGE_KEY))();
  },
  play: async ({ canvasElement }) => {
    const nav = within(canvasElement).getByRole('navigation', { name: 'Primary' });
    for (const name of ['Catalogue', 'Customers', 'Store']) await expect(heading(nav, name)).toHaveAttribute('aria-expanded', 'true');
    const refused = spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('refused', 'QuotaExceededError');
    });
    await userEvent.click(heading(nav, 'Store'));
    await expect(heading(nav, 'Store')).toHaveAttribute('aria-expanded', 'false');
    refused.mockRestore();
  },
};
