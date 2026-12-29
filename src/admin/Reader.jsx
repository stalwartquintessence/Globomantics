import { forwardRef } from "react";
import { Link } from "react-router-dom";
import Avatar from "./Avatar";
import { fullTime, replyLink, subjectOf } from "./inboxUtils";
import {
  ArchiveIcon,
  BackIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CopyIcon,
  HomeIcon,
  ReplyIcon,
  TrashIcon,
  UnarchiveIcon,
  UnreadIcon,
} from "./icons";

// Arrow keys move between the toolbar's buttons and Tab leaves it, so the
// toolbar is one stop in the tab order (the WAI-ARIA toolbar pattern).
const onToolbarKeyDown = (e) => {
  const moves = { ArrowRight: 1, ArrowLeft: -1, Home: "first", End: "last" };
  if (!(e.key in moves)) return;
  const buttons = [...e.currentTarget.querySelectorAll("button")];
  const index = buttons.indexOf(document.activeElement);
  if (index === -1) return;
  e.preventDefault();
  const move = moves[e.key];
  const next =
    move === "first" ? 0 : move === "last" ? buttons.length - 1 : (index + move + buttons.length) % buttons.length;
  buttons.forEach((b, i) => (b.tabIndex = i === next ? 0 : -1));
  buttons[next].focus();
};

const ToolButton = ({ label, shortcut, onClick, children, className = "", disabled = false, ...rest }) => (
  <button
    type="button"
    className={`icon-button ${className}`}
    aria-label={label}
    aria-disabled={disabled || undefined}
    title={shortcut ? `${label} (${shortcut})` : label}
    onClick={disabled ? undefined : onClick}
    {...rest}
  >
    {children}
  </button>
);

// The reading pane: the selected inquiry in full, with the actions above
// it (as in Gmail and Outlook) and Reply below it.
const Reader = forwardRef(function Reader(
  { item, position, total, onBack, onArchive, onDelete, onMarkUnread, onNewer, onOlder, onCopyEmail, replyRef },
  headingRef
) {
  if (!item) {
    return (
      <section className="reader reader--empty" aria-label="Selected inquiry">
        <div className="inbox-empty">
          <UnreadIcon size={40} />
          <h2>No inquiry selected</h2>
          <p>Choose one from the list to read it here.</p>
        </div>
      </section>
    );
  }

  const archived = Boolean(item.archived_at);

  return (
    <section className="reader" aria-label="Selected inquiry">
      <div className="reader__bar">
        {/* Phones only: the list and the reader take turns on screen. */}
        <ToolButton label="Back to list" shortcut="u" onClick={onBack} className="reader__back">
          <BackIcon />
        </ToolButton>
        <div className="reader__toolbar" role="toolbar" aria-label="Inquiry actions" onKeyDown={onToolbarKeyDown}>
        <span className="reader__toolbar-group">
          {archived ? (
            <ToolButton label="Move to inbox" shortcut="e" onClick={onArchive} tabIndex={0}>
              <UnarchiveIcon />
            </ToolButton>
          ) : (
            <ToolButton label="Archive" shortcut="e" onClick={onArchive} tabIndex={0}>
              <ArchiveIcon />
            </ToolButton>
          )}
          <ToolButton label="Delete" shortcut="#" onClick={onDelete} tabIndex={-1}>
            <TrashIcon />
          </ToolButton>
          <ToolButton label="Mark as unread" shortcut="Shift+U" onClick={onMarkUnread} tabIndex={-1}>
            <UnreadIcon />
          </ToolButton>
        </span>
        <span className="reader__position">
          {position} of {total}
        </span>
        <span className="reader__toolbar-group">
          <ToolButton label="Newer" shortcut="k" onClick={onNewer} disabled={position <= 1} tabIndex={-1}>
            <ChevronUpIcon />
          </ToolButton>
          <ToolButton label="Older" shortcut="j" onClick={onOlder} disabled={position >= total} tabIndex={-1}>
            <ChevronDownIcon />
          </ToolButton>
        </span>
        </div>
      </div>

      <article className="reader__scroll">
        <header className="reader__header">
          <h2 ref={headingRef} tabIndex={-1} className="reader__subject">
            {subjectOf(item)}
          </h2>
          {item.house_id && (
            <Link className="reader__listing" to={`/house/${item.house_id}`}>
              <HomeIcon size={16} /> View listing
            </Link>
          )}
        </header>

        <div className="reader__sender">
          <Avatar name={item.name} colorKey={item.email} size="lg" />
          <div className="reader__from">
            <p>
              <strong className="reader__name">{item.name}</strong>{" "}
              <a className="reader__email" href={`mailto:${item.email}`}>
                {item.email}
              </a>
            </p>
            <p className="reader__time">
              <time dateTime={item.created_at}>{fullTime(item.created_at)}</time>
            </p>
          </div>
        </div>

        <div className="reader__body">
          {item.message ? (
            <p>{item.message}</p>
          ) : (
            <p className="reader__no-message">No message. They only left their contact details.</p>
          )}
        </div>

        <div className="reader__reply">
          <a ref={replyRef} className="button button--pill" href={replyLink(item)}>
            <ReplyIcon /> Reply
          </a>
          <button type="button" className="button button--pill button--secondary" onClick={onCopyEmail}>
            <CopyIcon /> Copy email address
          </button>
        </div>
      </article>
    </section>
  );
});

export default Reader;
