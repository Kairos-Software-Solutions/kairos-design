'use client';

import { type ReactNode, type RefObject, type SyntheticEvent, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Dialog as RadixDialog } from 'radix-ui';
import { Drawer } from '@base-ui/react/drawer';
import BottomSheet, { focusIsFree, useOpensAsSheet } from './BottomSheet';
import Button from './Button';
import { useActionsClearance, useVisibleViewport } from './viewport';
import { withAddresses } from './Address';

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /**
   * One line under the title, in the head, saying what this is for. It stays
   * in view while the body scrolls, and it is the dialog's accessible
   * description. Leave it out rather than repeat the title.
   */
  description?: ReactNode;
  /**
   * The body, which is the part that scrolls. A form puts its actions last in
   * a `kairos-dialog-actions` row (or `ActionSet` with `context="dialog"`),
   * and the row sticks to the bottom of the body while the fields scroll
   * under it, so Save stays in view and stays a submit button of its form.
   */
  children: ReactNode;
  /**
   * Where focus goes when this closes, for the case the memory below cannot
   * cover: a control that is already gone, or was never focused, by the time
   * this mounts.
   *
   * The one that forced it is a dialog opened from an `OverflowMenu` item.
   * The item holds focus at mount and the closing menu removes it; Radix's
   * own restore to the menu's trigger is overridden by this dialog's focus
   * scope, so the trigger never receives focus and there is nothing to
   * remember. Measured before assuming: the focus sequence ran menu item,
   * dialog close button, and no trigger at any point.
   */
  restoreFocusTo?: RefObject<HTMLElement | null>;
  /**
   * Whether closing now would lose something. The cross, Escape, a press
   * outside, a drag down and Android's Back then ask "Discard what you've
   * entered?" first. A button of the form's own that calls `onClose` is the
   * person's choice and is not asked about.
   *
   * Left out, it is worked out from what is typed or chosen inside. Say
   * `false` where nothing would be lost: the dialog saves as it goes, its
   * fields belong to the page behind it, or the caller asks for itself. Say
   * `true` or `false` from the form's own state when that knows better.
   * Typing in a search box, or in anything inside `data-dialog-ignore`, does
   * not count.
   */
  unsaved?: boolean;
}

/**
 * A modal surface.
 *
 * Requires `radix-ui` as a peer dependency. That is a deliberate exception to
 * this registry's no-dependency rule: a modal has to trap focus,
 * restore it, close on Escape, mark the rest of the page inert, and keep all
 * of that correct across React's concurrent rendering. Hand-rolling it in a
 * shared component means every Kairos app inherits the same subtle keyboard
 * trap.
 *
 * Since 0.21.0 the head (title, description, close) stays put and only the
 * body scrolls; the box is capped to the visible height, keyboard included;
 * and at 640px and below it is a bottom sheet with a strip left to tap. For a
 * long form use `Sheet`, which takes the same props.
 *
 * Since 0.31.0 that bottom sheet moves with the finger, and makes room for
 * what is being typed: see `BottomSheet`. It also needs `@base-ui/react`.
 *
 * Since 0.32.0 it asks before it closes over something typed: see `unsaved`.
 */
export default function Dialog(props: DialogProps) {
  return <DialogFrame {...props} kind="dialog" />;
}

const cross = (
  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
    <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />
  </svg>
);

type Kind = { kind: 'dialog' | 'sheet' };

/** A search is a way to find something, and a chosen file is still on the phone. Neither is worth a question. */
function countsAsWork(target: EventTarget) {
  if (!(target instanceof HTMLElement) || target.closest('[data-dialog-ignore]')) return false;
  return !(target instanceof HTMLInputElement && (target.type === 'search' || target.type === 'file' || target.getAttribute('role') === 'combobox'));
}

/**
 * The frame `Dialog` and `Sheet` share. Not exported from the package: the two
 * names are the choice an app makes.
 */
export function DialogFrame({ unsaved, ...props }: DialogProps & Kind) {
  const { open, onClose } = props;
  const [typed, setTyped] = useState(false);
  const [asking, setAsking] = useState(false);
  const askedFrom = useRef<HTMLElement | null>(null);
  const keep = useRef<HTMLButtonElement>(null);

  // Each opening starts clean.
  useLayoutEffect(() => {
    if (!open) return;
    setTyped(false);
    setAsking(false);
  }, [open]);

  function leave() {
    if (!(unsaved ?? typed)) return onClose();
    askedFrom.current = document.activeElement as HTMLElement | null;
    setAsking(true);
  }

  return (
    <>
      <Frame {...props} onClose={leave} onWork={(event) => !typed && countsAsWork(event.target) && setTyped(true)} />
      {/* Beside the dialog and not in it, so nothing pressed here counts as work there. */}
      <Frame
        kind="dialog"
        open={open && asking}
        onClose={() => setAsking(false)}
        title="Discard what you've entered?"
        description="It hasn't been saved."
        restoreFocusTo={askedFrom}
        startOn={keep}
      >
        <div className="kairos-dialog-actions">
          <Button ref={keep} onClick={() => setAsking(false)}>
            Keep editing
          </Button>
          <Button
            variant="dangerSolid"
            onClick={() => {
              setAsking(false);
              onClose();
            }}
          >
            Discard
          </Button>
        </div>
      </Frame>
    </>
  );
}

function Frame({
  open,
  onClose,
  title,
  description,
  children,
  restoreFocusTo,
  kind,
  onWork,
  startOn,
}: Omit<DialogProps, 'unsaved'> &
  Kind & {
    onWork?: (event: SyntheticEvent) => void;
    /** Where focus starts. The cross when left out. */
    startOn?: RefObject<HTMLElement | null>;
  }) {
  const restoreTo = useRef<HTMLElement | null>(null);
  // State rather than a ref: Radix mounts the content a render after `open`
  // turns true, inside its portal, so an effect keyed on a ref would run
  // while the ref is still empty and never again.
  const [content, setContent] = useState<HTMLDivElement | null>(null);
  useVisibleViewport(content);
  useActionsClearance(content);
  // Radix returns focus to its own `Dialog.Trigger`. Kairos apps have none:
  // every dialog is opened by a control that lives on the screen, with the
  // dialog mounted beside it, so Radix has nothing to hand focus back to and
  // drops it on `<body>` — which puts a keyboard user back at the top of the
  // page every time they close something.
  //
  // So the last thing to hold focus *outside* any overlay is remembered, and
  // that is the control that opened this one. Anything inside an overlay is
  // deliberately not remembered: while this one closes, its own content still
  // holds focus, and restoring focus to a node that is being removed lands on
  // `<body>` just the same.
  //
  // A menu counts as an overlay, and it has to. `ActionSet` opens a
  // `ConfirmDialog` from an `OverflowMenu` item, so at the moment this
  // component mounts the focused element is that item — which the closing
  // menu then removes from the document. Remembering it meant the node was
  // disconnected by the time it was needed, and the restore below gave up.
  //
  // Skipping it is not on its own enough, which is why `restoreFocusTo`
  // exists: nothing outside an overlay is focused at any point between the
  // menu item and this dialog, so there is nothing left to remember. The skip
  // is here because remembering a node that is on its way out is wrong
  // whatever else is true.
  useEffect(() => {
    const remember = () => {
      const active = document.activeElement as HTMLElement | null;
      if (!active || active === document.body) return;
      if (active.closest('[role="dialog"], [role="alertdialog"], [role="menu"]')) return;
      restoreTo.current = active;
    };
    remember();
    document.addEventListener('focusin', remember);
    return () => document.removeEventListener('focusin', remember);
  }, []);

  const asSheet = useOpensAsSheet(open);
  const back = () => {
    const target = restoreFocusTo?.current ?? restoreTo.current;
    return target?.isConnected ? target : null;
  };
  if (asSheet) {
    return (
      <BottomSheet open={open} onClose={onClose} className="kairos-dialog-content" scroller=".kairos-dialog-body" initialFocus={startOn && (() => startOn.current)} returnFocus={back}>
        <div className="kairos-dialog-head">
          <Drawer.Title className="kairos-dialog-title">{withAddresses(title)}</Drawer.Title>
          <button type="button" onClick={onClose} className="kairos-icon-action" aria-label="Close">
            {cross}
          </button>
          {description ? <Drawer.Description className="kairos-dialog-description">{withAddresses(description)}</Drawer.Description> : null}
        </div>
        <Drawer.Content className="kairos-dialog-body" onInputCapture={onWork} onChangeCapture={onWork}>
          {children}
        </Drawer.Content>
      </BottomSheet>
    );
  }

  return (
    <RadixDialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="kairos-dialog-overlay" />
        <RadixDialog.Content
          ref={setContent}
          className={kind === 'sheet' ? 'kairos-dialog-content kairos-sheet' : 'kairos-dialog-content'}
          // Radix warns when a dialog has no description and nothing says so.
          {...(description ? {} : { 'aria-describedby': undefined })}
          onOpenAutoFocus={(event) => {
            if (!startOn?.current) return;
            event.preventDefault();
            startOn.current.focus();
          }}
          onCloseAutoFocus={(event) => {
            if (!focusIsFree()) return event.preventDefault();
            const target = restoreFocusTo?.current ?? restoreTo.current;
            if (!target?.isConnected) return;
            event.preventDefault();
            target.focus();
          }}
        >
          {/* A grid rather than `kairos-split`, which wraps: a two-line title
              used to push the close control onto a line of its own. */}
          <div className="kairos-dialog-head">
            <RadixDialog.Title className="kairos-dialog-title">{withAddresses(title)}</RadixDialog.Title>
            <RadixDialog.Close asChild>
              <button type="button" onClick={onClose} className="kairos-icon-action" aria-label="Close">
                {/* An inline glyph rather than an icon package: this is the one
                    icon the registry needs, and a dependency for it would land
                    in every app that imports a single component. */}
                {cross}
              </button>
            </RadixDialog.Close>
            {description ? (
              <RadixDialog.Description className="kairos-dialog-description">{withAddresses(description)}</RadixDialog.Description>
            ) : null}
          </div>
          <div className="kairos-dialog-body" onInputCapture={onWork} onChangeCapture={onWork}>
            {children}
          </div>
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
