import { createElement, useCallback, useState } from 'react';
import { ConfirmDialog } from './ConfirmDialog';

/**
 * A confirmation popup for important actions (approve, refund, decline...).
 *
 *   const [confirm, confirmDialog] = useConfirm();
 *   if (!(await confirm({ title: 'Refund this payment?', confirmLabel: 'Refund', tone: 'danger' }))) return;
 *   ...
 *   return <>{page}{confirmDialog}</>;
 *
 * Escape or a click outside cancels. The confirm button can only be
 * pressed once, so a double tap never runs the action twice.
 */
export function useConfirm() {
  const [request, setRequest] = useState(null);

  const confirm = useCallback(
    (options) =>
      new Promise((resolve) => {
        setRequest({ ...options, resolve });
      }),
    []
  );

  const close = useCallback(
    (answer) => {
      setRequest((current) => {
        current?.resolve(answer);
        return null;
      });
    },
    []
  );

  const dialog = request ? createElement(ConfirmDialog, { ...request, onClose: close }) : null;
  return [confirm, dialog];
}
