import { useEffect, useRef } from "react";
import { CloseIcon } from "./icons";

// The same keys Gmail uses, so they feel familiar.
export const SHORTCUTS = [
  ["j", "Open the next (older) inquiry"],
  ["k", "Open the previous (newer) inquiry"],
  ["e", "Archive, or move back to the inbox"],
  ["#", "Delete"],
  ["Shift + u", "Mark as unread"],
  ["r", "Reply by email"],
  ["u or Esc", "Back to the list"],
  ["/", "Search"],
  ["?", "Show these shortcuts"],
];

const ShortcutsDialog = ({ open, onClose }) => {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
    } else if (!open && dialog.open) {
      if (typeof dialog.close === "function") dialog.close();
      else dialog.removeAttribute("open");
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="shortcuts-dialog"
      aria-labelledby="shortcuts-title"
      onClose={onClose}
      onClick={(e) => {
        // A click on the backdrop (the dialog itself, outside its content).
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="shortcuts-dialog__content">
        <header className="shortcuts-dialog__header">
          <h2 id="shortcuts-title">Keyboard shortcuts</h2>
          <button type="button" className="icon-button" aria-label="Close" title="Close" onClick={onClose}>
            <CloseIcon />
          </button>
        </header>
        <dl className="shortcuts-list">
          {SHORTCUTS.map(([keys, what]) => (
            <div key={keys}>
              <dt>
                {keys.split(" ").map((part, i) =>
                  part === "+" || part === "or" ? (
                    <span key={i} className="shortcuts-list__joiner">
                      {" "}
                      {part}{" "}
                    </span>
                  ) : (
                    <kbd key={i}>{part}</kbd>
                  )
                )}
              </dt>
              <dd>{what}</dd>
            </div>
          ))}
        </dl>
      </div>
    </dialog>
  );
};

export default ShortcutsDialog;
