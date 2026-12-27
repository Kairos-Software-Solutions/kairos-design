/**
 * Which headings of an app's menu a person has folded, kept in this browser.
 *
 * - Storage holds a JSON list of folded heading ids, under the key the app
 *   gives. Only folded ones are stored, so a heading added later starts open.
 * - Every read and write is inside `try`. A read that fails, or finds anything
 *   but a list of ids, means every heading is open.
 * - While a page is up the folds are on `<html>`, in `data-nav-folded`. That is
 *   what `navFoldsScript` sets before the first paint, what each `NavSection`'s
 *   own rule folds from, and what every menu on the page reads. A fold made in
 *   the sidebar is the phone menu's too, and it outlives a shell that is drawn
 *   again for each page.
 *
 * No `'use client'` here: a root layout on the server calls `navFoldsScript`.
 */

/** On `<html>`: the folded headings' ids, with spaces between. */
export const FOLDED_ATTRIBUTE = 'data-nav-folded';
/** On `<html>`: the storage key, so it is given once, to the script. */
const KEY_ATTRIBUTE = 'data-nav-folds-key';
const FOLDED_EVENT = 'kairos:nav-folded';

/** The id goes into a style rule and a spaced list, so it is a plain word. */
const SECTION_ID = /^[a-z][a-z0-9-]*$/;

export function isSectionId(id: string): boolean {
  return SECTION_ID.test(id);
}

/**
 * The script for `<head>`, beside `themeInitScript`. It puts the stored folds
 * on `<html>` before anything is drawn, so no heading opens and then folds.
 *
 * `storageKey` is the app's own: `account.menu`. Without this script headings
 * still fold, and are forgotten when the page is loaded again.
 */
export function navFoldsScript(storageKey: string): string {
  const key = JSON.stringify(storageKey).replace(/</g, '\\u003c');
  return `(function(){var d=document.documentElement,k=${key},f=[];d.setAttribute('${KEY_ATTRIBUTE}',k);try{var v=JSON.parse(localStorage.getItem(k)||'[]');if(Array.isArray(v))for(var i=0;i<v.length;i++)if(typeof v[i]==='string'&&${SECTION_ID}.test(v[i])&&f.indexOf(v[i])<0)f.push(v[i])}catch(e){}d.setAttribute('${FOLDED_ATTRIBUTE}',f.join(' '))})()`;
}

/** The folded ids as `<html>` has them, for `useSyncExternalStore`. */
export function foldedNow(): string {
  return document.documentElement.getAttribute(FOLDED_ATTRIBUTE) ?? '';
}

export function subscribeToFolds(onChange: () => void): () => void {
  window.addEventListener(FOLDED_EVENT, onChange);
  return () => window.removeEventListener(FOLDED_EVENT, onChange);
}

/** Folds an open heading and opens a folded one, for every menu on the page. */
export function toggleFold(id: string): void {
  const root = document.documentElement;
  const folded = foldedNow().split(' ').filter(isSectionId);
  const next = folded.includes(id) ? folded.filter((entry) => entry !== id) : [...folded, id];
  root.setAttribute(FOLDED_ATTRIBUTE, next.join(' '));

  const key = root.getAttribute(KEY_ATTRIBUTE);
  if (key) {
    try {
      if (next.length > 0) window.localStorage.setItem(key, JSON.stringify(next));
      else window.localStorage.removeItem(key);
    } catch {
      // Storage refused. The fold holds on this page and is forgotten after it.
    }
  }
  window.dispatchEvent(new Event(FOLDED_EVENT));
}
