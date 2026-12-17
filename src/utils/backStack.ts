type BackDismissHandler = () => void;

interface BackOverlayEntry {
  id: symbol;
  dismiss: BackDismissHandler;
}

const overlayStack: BackOverlayEntry[] = [];

/**
 * Registers a dismissible popup/modal so Android hardware Back and Escape
 * close the topmost overlay before navigating back or pausing.
 */
export function pushBackOverlay(dismiss: BackDismissHandler): () => void {
  const id = Symbol('back-overlay');
  overlayStack.push({ id, dismiss });
  return () => {
    const idx = overlayStack.findIndex((entry) => entry.id === id);
    if (idx !== -1) {
      overlayStack.splice(idx, 1);
    }
  };
}

/**
 * Dismisses the topmost registered overlay if one is open.
 * Returns true when an overlay consumed the back event.
 */
export function consumeTopBackOverlay(): boolean {
  const top = overlayStack[overlayStack.length - 1];
  if (!top) return false;
  top.dismiss();
  return true;
}
