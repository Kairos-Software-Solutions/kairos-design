'use client';

import { DialogFrame, type DialogProps } from './Dialog';

export type SheetProps = DialogProps;

/**
 * A side panel, for a form too long for a dialog.
 *
 * From the right on a desktop, about 480px wide and the full visible height;
 * at 640px and below the same bottom sheet a `Dialog` becomes. It takes
 * `Dialog`'s props and is built from the same parts — `kairos-dialog-head`
 * with the title, the description and the close, then `kairos-dialog-body`,
 * which scrolls, with a form's `kairos-dialog-actions` stuck to its bottom —
 * so moving a dialog into a sheet is a change of name.
 *
 * It is modal, like `Dialog`: focus stays inside, Escape and the scrim close
 * it, and the page behind is inert. **Peer dependencies: `radix-ui` and
 * `@base-ui/react`.**
 */
export default function Sheet(props: SheetProps) {
  return <DialogFrame {...props} kind="sheet" />;
}
