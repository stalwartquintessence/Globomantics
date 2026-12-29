import { useEffect, useId, useRef, useState } from "react";
import Avatar from "./Avatar";
import { KeyboardIcon, SignOutIcon } from "./icons";

// The round account button in the top corner, like Google's: it opens a
// small panel with who is signed in and the account actions. A plain
// disclosure (button + panel), so Tab moves through it and Esc or a click
// outside closes it.
const AccountMenu = ({ email, onSignOut, onShowShortcuts }) => {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const rootRef = useRef(null);
  const buttonRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (e) => {
      if (!rootRef.current?.contains(e.target)) setOpen(false);
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  // Close when focus leaves the menu, so it never hides content behind it.
  const onBlur = (e) => {
    if (e.relatedTarget && !rootRef.current?.contains(e.relatedTarget)) setOpen(false);
  };

  return (
    <div className="account-menu" ref={rootRef} onBlur={onBlur}>
      <button
        ref={buttonRef}
        type="button"
        className="account-menu__button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`Account: ${email}`}
        title={email}
        onClick={() => setOpen((o) => !o)}
      >
        <Avatar name={email} colorKey={email} size="sm" />
      </button>
      {open && (
        <div id={panelId} className="account-menu__panel">
          <div className="account-menu__who">
            <Avatar name={email} colorKey={email} size="lg" />
            <p>
              <span className="account-menu__label">Signed in as</span>
              <strong className="account-menu__email">{email}</strong>
            </p>
          </div>
          <button
            type="button"
            className="account-menu__item"
            onClick={() => {
              setOpen(false);
              onShowShortcuts();
            }}
          >
            <KeyboardIcon /> Keyboard shortcuts
          </button>
          <button type="button" className="account-menu__item" onClick={onSignOut}>
            <SignOutIcon /> Sign out
          </button>
        </div>
      )}
    </div>
  );
};

export default AccountMenu;
