'use client';

import { type ReactNode, useCallback, useEffect, useState } from 'react';
import { Toast as RadixToast } from 'radix-ui';
import { withAddresses } from './Address';

export interface ToastProps {
  children: ReactNode;
}

export interface ToastOptions {
  /**
   * How long it stays, in milliseconds. Default 4000, capped at 8000: anything
   * a person needs longer than a few seconds to read is not a toast, and
   * putting a long message in one hides it from anybody who looked away. Use a
   * `Banner` for that.
   */
  duration?: number;
}

export interface ToastProviderProps {
  children: ReactNode;
  /**
   * The name of the toast region for assistive technology. Radix appends the
   * hotkey that moves focus to it (F8).
   */
  label?: string;
}

const DEFAULT_DURATION = 4000;
const MAX_DURATION = 8000;

interface ToastItem {
  id: number;
  message: ReactNode;
  duration: number;
  open: boolean;
}

type Listener = (item: ToastItem) => void;

// One channel per page, so `toast()` works from any client code — an event
// handler, the end of a server action's `then` — without threading a context
// value down to it. The provider is the only listener.
const listeners = new Set<Listener>();
let nextId = 1;

/**
 * Shows a confirmation: "Saved", "Invite sent", "Password changed".
 *
 * Something that already happened and needs nothing more from the person. A
 * failure, or anything they still have to act on, is a `Banner` or a field's
 * own error, never a toast. Does nothing until a `ToastProvider` is mounted.
 */
export function toast(message: ReactNode, options: ToastOptions = {}) {
  const duration = Math.min(options.duration ?? DEFAULT_DURATION, MAX_DURATION);
  const item: ToastItem = { id: nextId++, message, duration, open: true };
  for (const listener of listeners) listener(item);
}

/** `toast`, for code that prefers a hook. The function is the same one. */
export function useToast() {
  return toast;
}

/**
 * Mount once, near the root, inside the app's client boundary: a Next app puts
 * it in a client component its root layout renders. Then call `toast()` from
 * anywhere.
 *
 * Behaviour is Radix `Toast`: each toast is announced politely, pauses while
 * it is hovered or focused or the window is in the background, closes on
 * Escape, and can be swiped away to the right. The region is
 * `kairos-toast-region`, bottom right on a desktop and above the bottom nav on
 * a phone. Each toast fades and settles 8px into place and fades out.
 * **Peer dependency: `radix-ui`.**
 */
export function ToastProvider({ children, label = 'Notifications' }: ToastProviderProps) {
  const [items, setItems] = useState<ToastItem[]>([]);

  useEffect(() => {
    const add: Listener = (item) => setItems((current) => [...current.filter((t) => t.open), item]);
    listeners.add(add);
    return () => {
      listeners.delete(add);
    };
  }, []);

  // A closed toast stays in the list, open: false, while Radix plays its
  // closing animation; the next toast to arrive sweeps it out.
  const close = useCallback((id: number) => {
    setItems((current) => current.map((t) => (t.id === id ? { ...t, open: false } : t)));
  }, []);

  return (
    <RadixToast.Provider swipeDirection="right" label={label}>
      {children}
      {items.map((item) => (
        <RadixToast.Root
          key={item.id}
          className="kairos-toast"
          // `background` is announced politely: a "Saved." waits for the
          // screen reader to finish rather than cutting it off (0.21.1).
          type="background"
          duration={item.duration}
          open={item.open}
          onOpenChange={(open) => {
            if (!open) close(item.id);
          }}
        >
          <RadixToast.Description>{withAddresses(item.message)}</RadixToast.Description>
        </RadixToast.Root>
      ))}
      <RadixToast.Viewport className="kairos-toast-region" />
    </RadixToast.Provider>
  );
}

/**
 * The region toasts appear in, for a page that renders its own toasts rather
 * than calling `toast()`. Mount once, near the root.
 *
 * Fixed in one place in the DOM while toasts come and go, so a screen reader
 * announces each new one rather than re-announcing the container. `status`
 * rather than `alert`: a toast confirms something the user just did, and does
 * not need to interrupt what they are reading now.
 */
export function ToastRegion({ children }: { children: ReactNode }) {
  return (
    <div className="kairos-toast-region" role="status" aria-live="polite">
      {children}
    </div>
  );
}

/** One toast inside a `ToastRegion`. Fades and settles in as it mounts. */
export default function Toast({ children }: ToastProps) {
  return <div className="kairos-toast">{children}</div>;
}

/**
 * A toast that dismisses itself, inside a `ToastRegion`.
 *
 * `duration` is capped for the reason given on `ToastOptions`. New code calls
 * `toast()` under a `ToastProvider`, which also fades it out.
 */
export function TransientToast({ children, duration = DEFAULT_DURATION }: ToastProps & { duration?: number }) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), Math.min(duration, MAX_DURATION));
    return () => clearTimeout(timer);
  }, [duration]);

  return visible ? <Toast>{children}</Toast> : null;
}
