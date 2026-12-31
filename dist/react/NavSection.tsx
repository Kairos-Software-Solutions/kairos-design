'use client';

import { type ReactNode, useId, useSyncExternalStore } from 'react';
import { FOLDED_ATTRIBUTE, foldedNow, isSectionId, subscribeToFolds, toggleFold } from './navFolds';

export interface NavSectionProps {
  /**
   * Names the heading in storage: `people`, `get-paid`. Lower-case letters,
   * digits and hyphens. Keep it when the words change, or people's folds are
   * forgotten. The same heading in the sidebar and in the phone's menu takes
   * the same id.
   */
  id: string;
  /** The heading's words. */
  label: ReactNode;
  /**
   * Whether the page the person is on is in this section. It is then open
   * whatever was stored, and its heading can't fold it, so the marked link is
   * always in view. The app says so, because only it knows the route.
   */
  current?: boolean;
  /** `NavLink`s. */
  children: ReactNode;
}

/**
 * A menu heading that folds its links away, for `Sidebar` and `NavMenu`.
 *
 * For a menu with more links than a person reads at once. A short one, or the
 * links before the first heading, is a `NavGroup`.
 *
 * What a person folds is remembered in this browser. Put `navFoldsScript` in
 * the page's `<head>` with the app's storage key, and nothing moves on load.
 */
export default function NavSection({ id, label, current = false, children }: NavSectionProps) {
  if (!isSectionId(id)) throw new Error(`NavSection id "${id}": use lower-case letters, digits and hyphens.`);
  const linksId = useId();
  // The server doesn't know the folds, so the first render has none. The rule
  // below has folded the section by then, and nothing moves when this catches up.
  const folded = useSyncExternalStore(subscribeToFolds, foldedNow, () => '').split(' ').includes(id);
  const open = current || !folded;
  const whenFolded = `:root[${FOLDED_ATTRIBUTE}~=${id}] .kairos-nav-section[data-section=${id}]:not([data-current])`;

  return (
    <div className="kairos-nav-section" data-section={id} data-current={current ? '' : undefined}>
      <button
        type="button"
        className="kairos-nav-section-header"
        aria-expanded={open}
        aria-controls={linksId}
        // Not `disabled`: a keyboard still reaches it, and hears where the page is.
        aria-disabled={current ? true : undefined}
        title={current ? 'This section holds the page you’re on' : undefined}
        onClick={current ? undefined : () => toggleFold(id)}
      >
        <span className="kairos-nav-group">{label}</span>
        <svg className="kairos-nav-section-chevron" width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
          <path d="M3 5.5l5 5 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      </button>
      <div id={linksId} className="kairos-nav-section-links" hidden={!open}>
        {children}
      </div>
      {/* Written here because only the app knows its ids, and a stylesheet can't match one attribute against another.
          `data-leaving` is the copy `OpenCloseMotion` shrinks as the links go. */}
      <style>{`${whenFolded} .kairos-nav-section-links:not([data-leaving]){display:none}${whenFolded} .kairos-nav-section-chevron{transform:rotate(-90deg)}`}</style>
    </div>
  );
}
