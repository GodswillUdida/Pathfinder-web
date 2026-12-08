// src/hooks/use-modal-dialog.ts
"use client";

import { useEffect, useRef, type MouseEvent } from "react";

/* Reference-counted scroll lock so stacked dialogs never fight each other. */
let locks = 0;
let previousOverflow = "";

function lockScroll() {
  if (locks++ === 0) {
    previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
  }
}
function unlockScroll() {
  if (--locks === 0) {
    document.documentElement.style.overflow = previousOverflow;
  }
}

/**
 * Drives a native <dialog> as a true modal.
 * The browser provides: focus trap, inert background, Esc to close,
 * top-layer stacking (no z-index wars) and focus return on close.
 */
export function useModalDialog(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !open) return;

    if (!dialog.open) dialog.showModal();
    lockScroll();

    return () => {
      unlockScroll();
      if (dialog.open) dialog.close();
    };
  }, [open]);

  const dialogProps = {
    // Fires for Esc, backdrop click and programmatic close()
    onClose: () => onClose(),
    // Only a click whose target is the <dialog> itself can be a backdrop click.
    // (Keyboard-triggered clicks on child buttons report 0,0 coordinates, so
    // checking coordinates alone would wrongly close the dialog on Enter.)
    onClick: (e: MouseEvent<HTMLDialogElement>) => {
      if (e.target !== e.currentTarget) return;
      const r = e.currentTarget.getBoundingClientRect();
      const outside =
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom;
      if (outside) e.currentTarget.close();
    },
  };

  return { ref, dialogProps };
}