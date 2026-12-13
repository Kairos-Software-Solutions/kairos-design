'use client';

import { useEffect } from 'react';

/**
 * Writes the visible part of the screen onto an open dialog or sheet.
 *
 * On a phone the on-screen keyboard covers the bottom of the page without
 * changing `100dvh`: iOS never resizes the layout for it, and Android only
 * does when the app's viewport asks for `interactive-widget=resizes-content`.
 * `visualViewport` is the one thing that knows. While `node` is mounted this
 * sets three custom properties on it, and `kairos.css` reads them with
 * fallbacks, so a page with no script still gets `100dvh`:
 *
 * - `--kairos-viewport-h`, the visible height;
 * - `--kairos-viewport-top`, how far the visible part has scrolled down;
 * - `--kairos-viewport-bottom`, how much of the layout is hidden below it,
 *   which is the keyboard.
 *
 * A pinch-zoomed page is left alone: the visible part is then a magnifier's
 * view, and moving the dialog with it would chase the reader's own panning.
 */
export function useVisibleViewport(node: HTMLElement | null) {
  useEffect(() => {
    if (!node || typeof window === 'undefined') return;
    const viewport = window.visualViewport;
    if (!viewport) return;

    let frame = 0;
    const apply = () => {
      frame = 0;
      if (viewport.scale > 1.01) {
        clear();
        return;
      }
      const top = Math.max(0, viewport.offsetTop);
      const bottom = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);
      node.style.setProperty('--kairos-viewport-h', `${viewport.height}px`);
      node.style.setProperty('--kairos-viewport-top', `${top}px`);
      node.style.setProperty('--kairos-viewport-bottom', `${bottom}px`);
    };
    const clear = () => {
      node.style.removeProperty('--kairos-viewport-h');
      node.style.removeProperty('--kairos-viewport-top');
      node.style.removeProperty('--kairos-viewport-bottom');
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(apply);
    };

    apply();
    viewport.addEventListener('resize', schedule);
    viewport.addEventListener('scroll', schedule);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      viewport.removeEventListener('resize', schedule);
      viewport.removeEventListener('scroll', schedule);
      clear();
    };
  }, [node]);
}
