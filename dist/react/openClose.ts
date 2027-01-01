/**
 * What opens, appears or closes inside a page, eased (0.30.0).
 *
 * A menu or a dialog has a library that keeps it on the page while it fades
 * out. Everything else a person opens is a piece of the page that React adds
 * or takes away: the fields under a choice, a fold's contents, an error under
 * a form, the next step. Those jumped, and what was below them jumped too.
 *
 * This watches the page and eases every one of them, so no screen has to ask:
 * a piece that arrives grows from nothing and fades in, one that leaves
 * shrinks and fades out, and what is below moves with it. It is one rule in
 * one place because the alternative is a wrapper at every condition in every
 * app, and the next one written would be missing it.
 *
 * It moves only what a person's own press or typing caused, on the page they
 * were on: a page loading, or data refreshing by itself, still appears in
 * place. It reads `prefers-reduced-motion` each time, so nothing here moves
 * for a person who asked for that.
 *
 * `data-motion="none"` on an element leaves everything inside it alone: a
 * board a person drags, a canvas, an editor.
 */

/** What is left alone: controls whose words change, drawings, editors, and layers that have their own way in. */
const STILL = 'button, a, svg, canvas, iframe, video, [contenteditable]:not([contenteditable="false"]), [data-motion="none"], [data-leaving], .kairos-toast-region, .kairos-combobox-menu, .kairos-overflow-menu, .kairos-popover, .kairos-tooltip';
/** How long after a press or a key a change still counts as its result: a save that answers slowly still does. */
const ANSWERS_WITHIN = 8000;
/** More pieces than this at once is a list being replaced: it fades, and nothing grows. */
const A_FEW = 4;

const zero = { height: '0px', minHeight: '0px', paddingTop: '0px', paddingBottom: '0px', borderTopWidth: '0px', borderBottomWidth: '0px', marginTop: '0px' };

interface Timing {
  duration: number;
  easing: string;
}

function timing(): Timing {
  const style = getComputedStyle(document.documentElement);
  const raw = style.getPropertyValue('--kairos-duration').trim();
  const amount = Number.parseFloat(raw);
  const duration = Number.isFinite(amount) ? (raw.endsWith('ms') ? amount : amount * 1000) : 200;
  return { duration, easing: style.getPropertyValue('--kairos-ease').trim() || 'ease-out' };
}

const placed = (element: Element) => {
  const { position } = getComputedStyle(element);
  return position !== 'absolute' && position !== 'fixed' && (element as HTMLElement).offsetHeight > 0;
};
const tracks = (around: CSSStyleDeclaration) => around.gridTemplateColumns.split(' ').filter((track) => Number.parseFloat(track) > 0).length;
/** Whether it is as wide as its parent has room for, so that nothing is beside it. */
const fillsLine = (element: HTMLElement, parent: HTMLElement, around: CSSStyleDeclaration) =>
  element.offsetWidth >= parent.clientWidth - (Number.parseFloat(around.paddingLeft) || 0) - (Number.parseFloat(around.paddingRight) || 0) - 1;

/** Whether the piece takes a full line of its parent, so that its height is what pushes the rest down. */
function stacks(element: HTMLElement, style: CSSStyleDeclaration): boolean {
  if (!/^(block|flex|grid|flow-root|list-item)$/.test(style.display) || style.float !== 'none') return false;
  const parent = element.parentElement;
  if (!parent) return false;
  const around = getComputedStyle(parent);
  if (/flex/.test(around.display)) return around.flexDirection.startsWith('column') || (around.flexWrap !== 'nowrap' && fillsLine(element, parent, around));
  if (/grid/.test(around.display)) return tracks(around) <= 1 || fillsLine(element, parent, around);
  return true;
}

/**
 * The gap a parent puts beside each child stays as a hole when a piece has
 * closed, and goes in one hop when the piece does. A column takes it back with
 * a negative margin on the piece itself. A grid's rows and a wrapping line are
 * never less than nothing high, so there it comes off what is next to the
 * piece: the one below, or the parent's own foot when it is the last.
 */
function gapBeside(element: HTMLElement): { own: number; beside: Array<[HTMLElement, 'marginTop' | 'marginBottom', number]> } {
  const none = { own: 0, beside: [] };
  const parent = element.parentElement;
  if (!parent) return none;
  const around = getComputedStyle(parent);
  const gap = Number.parseFloat(around.rowGap) || 0;
  if (!/flex|grid/.test(around.display) || gap === 0) return none;
  const others = [...parent.children].filter((child): child is HTMLElement => child !== element && child instanceof HTMLElement && placed(child));
  if (others.length === 0) return none;
  if (/flex/.test(around.display) && around.flexDirection.startsWith('column')) return { own: gap, beside: [] };
  const top = element.offsetTop;
  const below = others.filter((other) => other.offsetTop > top);
  if (below.length === 0) return { own: 0, beside: [[parent, 'marginBottom', gap]] };
  const next = Math.min(...below.map((other) => other.offsetTop));
  return { own: 0, beside: below.filter((other) => other.offsetTop === next).map((other) => [other, 'marginTop', gap]) };
}

function closedAndOpen(element: HTMLElement, style: CSSStyleDeclaration, gap: number, from = 0): [Keyframe, Keyframe] {
  const open: Keyframe = {
    height: style.height,
    minHeight: style.minHeight === 'auto' ? '0px' : style.minHeight,
    paddingTop: style.paddingTop,
    paddingBottom: style.paddingBottom,
    borderTopWidth: style.borderTopWidth,
    borderBottomWidth: style.borderBottomWidth,
    marginTop: style.marginTop,
    marginBottom: style.marginBottom,
    overflow: 'clip',
    opacity: 1,
  };
  if (from > 0) {
    // Taking the place of something: from that one's height to its own.
    const own = element.offsetHeight;
    const content = Number.parseFloat(style.height) || 0;
    return [{ height: `${Math.max(0, content + from - own)}px`, minHeight: '0px', overflow: 'clip', opacity: 0 }, { height: open.height, minHeight: open.minHeight, overflow: 'clip', opacity: 1 }];
  }
  return [{ ...zero, marginBottom: `${-gap}px`, overflow: 'clip', opacity: 0 }, open];
}

const measured = (element: HTMLElement) => element.offsetHeight > 0 && element.offsetHeight <= window.innerHeight * 1.5;

function eligible(node: Node): node is HTMLElement {
  if (!(node instanceof HTMLElement) || !node.isConnected || node.parentElement === document.body || node === document.body) return false;
  if (/^(SCRIPT|STYLE|TEMPLATE|LINK|OPTION|INPUT)$/.test(node.tagName) || node.closest(STILL)) return false;
  return true;
}

/** Whether a CSS animation is already bringing it in by moving it. One that only fades it leaves the growing to this. */
function bringsItselfIn(element: HTMLElement): boolean {
  return element.getAnimations().some((each) =>
    each instanceof CSSAnimation && each.effect instanceof KeyframeEffect && each.effect.getKeyframes().some((frame) => ['transform', 'translate', 'scale', 'height', 'maxHeight'].some((move) => move in frame)));
}

function arrive(element: HTMLElement, move: Timing, from: number, grows: boolean): void {
  const style = getComputedStyle(element);
  if (style.display === 'none' || style.position === 'absolute' || style.position === 'fixed' || bringsItselfIn(element)) return;
  const fold = element.closest('details');
  if (fold && folding.has(fold)) {
    // A fold whose contents are only drawn once it is open: it is already growing, and now has further to go.
    if (!fold.hasAttribute('data-folding')) unfold(fold, move);
    element.animate([{ opacity: 0 }, { opacity: 1 }], move);
  } else if (grows && measured(element) && stacks(element, style)) {
    resize(element, style, move, 'in', from);
  } else if (element.offsetHeight > 0) {
    element.animate([{ opacity: 0 }, { opacity: 1 }], move);
  }
}

/** Grows it from nothing, or shrinks it to nothing, and takes its gap with it. */
function resize(element: HTMLElement, style: CSSStyleDeclaration, move: Timing, way: 'in' | 'out', from = 0): Animation {
  const gap = from > 0 ? { own: 0, beside: [] } : gapBeside(element);
  const frames = closedAndOpen(element, style, gap.own, from);
  for (const [other, side, amount] of gap.beside) {
    const rest = Number.parseFloat(getComputedStyle(other)[side]) || 0;
    const between = [{ [side]: `${rest - amount}px` }, { [side]: `${rest}px` }];
    other.animate(way === 'in' ? between : between.reverse(), move);
  }
  return way === 'in' ? element.animate(frames, move) : element.animate(frames.reverse(), { ...move, fill: 'forwards' });
}

/** A picture of what has gone, which can't be read out, reached, submitted or found by its name. */
function ghostOf(element: HTMLElement): HTMLElement | null {
  if (element.querySelector('iframe, video, canvas, audio') || element.querySelectorAll('*').length > 400) return null;
  const ghost = element.cloneNode(true) as HTMLElement;
  for (const each of [ghost, ...ghost.querySelectorAll<HTMLElement>('*')]) {
    for (const name of ['id', 'name', 'for', 'autofocus', 'aria-live', 'role', 'data-testid']) each.removeAttribute(name);
    // A field that names a form belongs to that one and no other. Naming none, the copy can't be checked and so can't hold up a Save.
    if (/^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(each.tagName)) each.setAttribute('form', 'kairos-leaving');
  }
  // A copy takes the markup, not what was typed.
  const typed = element.querySelectorAll<HTMLInputElement>('input, textarea, select');
  ghost.querySelectorAll<HTMLInputElement>('input, textarea, select').forEach((field, index) => {
    const was = typed[index];
    if (!was || was.type === 'file') return;
    field.value = was.value;
    field.checked = was.checked;
  });
  ghost.setAttribute('data-leaving', '');
  ghost.setAttribute('aria-hidden', 'true');
  ghost.inert = true;
  ghost.hidden = false;
  ghost.style.pointerEvents = 'none';
  return ghost;
}

function leave(ghost: HTMLElement, move: Timing): void {
  const style = getComputedStyle(ghost);
  if (style.display === 'none' || style.position === 'absolute' || style.position === 'fixed' || !measured(ghost) || !stacks(ghost, style)) {
    ghost.remove();
    return;
  }
  const going = resize(ghost, style, move, 'out');
  const gone = () => ghost.remove();
  going.onfinish = gone;
  going.oncancel = gone;
}

/** How tall a closed `<details>` is: its summary, inside its own padding and border. */
function closedHeight(details: HTMLDetailsElement, style: CSSStyleDeclaration): number | null {
  const summary = details.querySelector<HTMLElement>(':scope > summary');
  if (!summary) return null;
  const line = getComputedStyle(summary);
  const inner = summary.offsetHeight + (Number.parseFloat(line.marginTop) || 0) + (Number.parseFloat(line.marginBottom) || 0);
  if (style.boxSizing !== 'border-box') return inner;
  return inner + ['paddingTop', 'paddingBottom', 'borderTopWidth', 'borderBottomWidth'].reduce((sum, side) => sum + (Number.parseFloat(style[side as 'paddingTop']) || 0), 0);
}

const folding = new WeakMap<HTMLDetailsElement, Animation>();

function unfold(details: HTMLDetailsElement, move: Timing): void {
  const style = getComputedStyle(details);
  const from = closedHeight(details, style);
  const running = folding.get(details);
  const start = running ? details.getBoundingClientRect().height : from;
  running?.cancel();
  folding.delete(details);
  if (from === null || start === null || details.offsetHeight > window.innerHeight * 3) return;
  const growing = details.animate([{ height: `${start}px`, overflow: 'clip' }, { height: getComputedStyle(details).height, overflow: 'clip' }], move);
  folding.set(details, growing);
  growing.onfinish = () => {
    if (folding.get(details) === growing) folding.delete(details);
  };
}

/**
 * Closing a `<details>` is held for the time it takes to shrink. The browser
 * drops the contents the moment `open` goes, so the press is answered here:
 * the box closes over them, and then it is closed.
 */
function fold(details: HTMLDetailsElement, move: Timing): boolean {
  const style = getComputedStyle(details);
  const to = closedHeight(details, style);
  if (to === null || details.offsetHeight > window.innerHeight * 3) return false;
  const from = details.getBoundingClientRect().height;
  const height = style.boxSizing === 'border-box' ? from : Number.parseFloat(style.height) || from;
  folding.get(details)?.cancel();
  details.setAttribute('data-folding', '');
  const going = details.animate([{ height: `${height}px`, overflow: 'clip' }, { height: `${to}px`, overflow: 'clip' }], { ...move, fill: 'forwards' });
  folding.set(details, going);
  const end = (closed: boolean) => {
    if (folding.get(details) === going) folding.delete(details);
    details.removeAttribute('data-folding');
    if (closed) {
      details.open = false;
      going.cancel();
    }
  };
  going.onfinish = () => end(true);
  going.oncancel = () => end(false);
  return true;
}

let installs = 0;
let uninstall: (() => void) | null = null;

/** Starts watching the page. Returns what stops it. Installed twice, it still watches once. */
export function installOpenCloseMotion(): () => void {
  installs += 1;
  if (installs === 1) uninstall = install();
  return () => {
    installs -= 1;
    if (installs === 0) {
      uninstall?.();
      uninstall = null;
    }
  };
}

function install(): () => void {
  if (typeof window === 'undefined' || typeof MutationObserver === 'undefined' || !('animate' in Element.prototype)) return () => {};
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  let pressedAt = Number.NEGATIVE_INFINITY;
  let pressedOn = '';
  // The part the pressed button opens, and how it was showing just before the press. A page whose own
  // styles show and hide that part adds and removes nothing, so this is the only trace of what it was.
  let controlled: { button: Element; body: HTMLElement; display: string } | null = null;
  const pressed = (event: Event) => {
    pressedAt = performance.now();
    pressedOn = window.location.pathname;
    if (event.type !== 'click') return;
    const button = event.target instanceof Element ? event.target.closest('[aria-expanded][aria-controls]') : null;
    const body = button && document.getElementById(button.getAttribute('aria-controls') ?? '');
    controlled = button && body ? { button, body, display: getComputedStyle(body).display } : null;
  };
  const caused = () => !still.matches && performance.now() - pressedAt < ANSWERS_WITHIN && window.location.pathname === pressedOn;

  // Heard in the bubble phase and last, so an app that answers the press itself has already said so.
  const clicked = (event: MouseEvent) => {
    if (event.defaultPrevented || still.matches || !(event.target instanceof Element)) return;
    const summary = event.target.closest('summary');
    const details = summary?.parentElement;
    if (!summary || !(details instanceof HTMLDetailsElement) || details.querySelector(':scope > summary') !== summary) return;
    // A button or a link inside the row is its own press.
    if (event.target.closest('button, a, input, label') && summary.contains(event.target.closest('button, a, input, label'))) return;
    if (details.closest('[data-motion="none"]')) return;
    if (details.hasAttribute('data-folding')) {
      // Pressed again on its way shut: it opens from where it is.
      event.preventDefault();
      unfold(details, timing());
      return;
    }
    if (details.open && fold(details, timing())) event.preventDefault();
  };

  const observer = new MutationObserver((records) => {
    if (!caused()) return;
    const added = new Map<Element, HTMLElement[]>();
    const removed = new Map<Element, Array<{ node: HTMLElement; before: Node | null; after: Node | null }>>();
    const moved = new Set<Node>();
    const arrived = new Set<Node>();
    for (const record of records) {
      if (record.type === 'attributes') continue;
      record.addedNodes.forEach((node) => arrived.add(node));
    }
    for (const record of records) {
      if (record.type === 'attributes') continue;
      record.removedNodes.forEach((node) => {
        if (arrived.has(node)) moved.add(node);
      });
    }
    const shown = new Map<HTMLElement, string>();
    const note = <T>(map: Map<Element, T[]>, parent: Element, value: T) => map.set(parent, [...(map.get(parent) ?? []), value]);
    for (const record of records) {
      const target = record.target as HTMLElement;
      if (record.type === 'attributes') {
        if (record.attributeName === 'aria-expanded') {
          const body = controlled?.button === target ? controlled.body : null;
          // One that is added, or has its `hidden` changed, is heard as that.
          if (!controlled || !body?.parentElement || !eligible(body) || records.some((other) => other.attributeName === 'hidden' && other.target === body)) continue;
          const display = getComputedStyle(body).display;
          if (controlled.display === 'none' && display !== 'none') note(added, body.parentElement, body);
          else if (controlled.display !== 'none' && display === 'none') {
            shown.set(body, controlled.display);
            note(removed, body.parentElement, { node: body, before: body, after: null });
          }
          controlled = null;
        } else if (record.attributeName === 'open') {
          if (target instanceof HTMLDetailsElement && target.open && record.oldValue === null && !target.closest('[data-motion="none"]')) unfold(target, timing());
        } else if (record.attributeName === 'hidden' && target.parentElement && eligible(target)) {
          const was = record.oldValue !== null;
          if (was && !target.hidden) note(added, target.parentElement, target);
          else if (!was && target.hidden) note(removed, target.parentElement, { node: target, before: target, after: null });
        }
        continue;
      }
      record.addedNodes.forEach((node) => {
        if (!moved.has(node) && node.parentElement === target && eligible(node)) note(added, target, node);
      });
      record.removedNodes.forEach((node) => {
        if (moved.has(node) || !(node instanceof HTMLElement) || node.hasAttribute('data-leaving') || node.isConnected) return;
        if (!target.isConnected || target === document.body || target.closest(STILL) || target.closest('details:not([open])') || /^(TBODY|THEAD|TABLE|TR|SELECT|HEAD|HTML)$/.test(target.tagName)) return;
        note(removed, target, { node, before: record.nextSibling, after: record.previousSibling });
      });
    }
    if (added.size === 0 && removed.size === 0) return;

    const move = timing();
    for (const parent of new Set([...added.keys(), ...removed.keys()])) {
      const arriving = added.get(parent) ?? [];
      const going = removed.get(parent) ?? [];
      const few = arriving.length <= A_FEW && going.length <= A_FEW;
      // What was loading is not something that left: its place is filled, not closed.
      const loaded = going.some(({ node }) => node.matches('.kairos-skeleton, .kairos-skeleton-stack, [aria-busy="true"]') || node.querySelector('.kairos-skeleton') !== null);
      const ghosts = few && !loaded ? going.flatMap(({ node, before, after }) => {
        const ghost = ghostOf(node);
        if (!ghost) return [];
        // The style that hides the part would hide its copy too.
        const display = shown.get(node);
        if (display) ghost.style.setProperty('display', display, 'important');
        const next = before?.parentNode === parent ? before : after?.parentNode === parent ? after.nextSibling : null;
        parent.insertBefore(ghost, next);
        return [ghost];
      }) : [];
      if (arriving.length > 0 && ghosts.length > 0) {
        // One thing in place of another: the space goes from the old height to the new one, and the new one fades in.
        const was = ghosts.reduce((sum, ghost) => sum + ghost.offsetHeight, 0);
        ghosts.forEach((ghost) => ghost.remove());
        arriving.forEach((element, index) => arrive(element, move, index === 0 && arriving.length === 1 ? was : 0, arriving.length === 1));
      } else {
        arriving.forEach((element) => arrive(element, move, 0, few && !loaded));
        ghosts.forEach((ghost) => leave(ghost, move));
      }
    }
    // What was put in or taken out here is not news.
    observer.takeRecords();
  });
  observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeOldValue: true, attributeFilter: ['open', 'hidden', 'aria-expanded'] });

  const events = ['pointerdown', 'keydown', 'click', 'change', 'input'] as const;
  events.forEach((name) => window.addEventListener(name, pressed, { capture: true, passive: true }));
  window.addEventListener('click', clicked);
  return () => {
    observer.disconnect();
    events.forEach((name) => window.removeEventListener(name, pressed, { capture: true }));
    window.removeEventListener('click', clicked);
  };
}
