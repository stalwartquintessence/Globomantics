import { useEffect, useState } from "react";
import { CloseIcon } from "./icons";

const SHOW_FOR_MS = 6000;

// A short message at the bottom of the screen after an action, with Undo,
// like Gmail's. It closes by itself, but waits while the pointer or focus
// is on it so there is always time to press Undo.
const Snackbar = ({ toast, onUndo, onClose }) => {
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!toast || paused) return undefined;
    const timer = setTimeout(onClose, SHOW_FOR_MS);
    return () => clearTimeout(timer);
  }, [toast, paused, onClose]);

  return (
    <div className="snackbar-region" role="region" aria-label="Notifications">
      {/* Announced from here; the visible message below holds the controls. */}
      <p className="visually-hidden" aria-live="polite" aria-atomic="true">
        {toast ? `${toast.message}${toast.undo ? " Undo available." : ""}` : ""}
      </p>
      {toast && (
        <div
          key={toast.id}
          className="snackbar"
          onPointerEnter={() => setPaused(true)}
          onPointerLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false);
          }}
        >
          <span className="snackbar__message">{toast.message}</span>
          {toast.undo && (
            <button type="button" className="snackbar__undo" onClick={onUndo}>
              Undo
            </button>
          )}
          <button type="button" className="snackbar__close" aria-label="Dismiss" title="Dismiss" onClick={onClose}>
            <CloseIcon size={18} />
          </button>
        </div>
      )}
    </div>
  );
};

export default Snackbar;
