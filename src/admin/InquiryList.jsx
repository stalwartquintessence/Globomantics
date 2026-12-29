import { forwardRef } from "react";
import Avatar from "./Avatar";
import { groupByDate, listTime } from "./inboxUtils";
import { ArchiveIcon, InboxIcon, SearchIcon, UnreadIcon } from "./icons";

const EMPTY = {
  inbox: {
    Icon: InboxIcon,
    title: "You're all caught up",
    text: "New inquiries from the site will show up here.",
  },
  unread: {
    Icon: UnreadIcon,
    title: "No unread inquiries",
    text: "You've read everything in your inbox.",
  },
  archived: {
    Icon: ArchiveIcon,
    title: "Nothing archived",
    text: "Archive inquiries you've dealt with to keep your inbox tidy.",
  },
};

const SkeletonRows = () => (
  <ul className="inquiry-list__items" aria-hidden="true">
    {[0, 1, 2, 3, 4].map((n) => (
      <li key={n} className="inquiry-row inquiry-row--skeleton">
        <span className="avatar avatar--md skeleton" />
        <span className="inquiry-row__text">
          <span className="skeleton skeleton--line" />
          <span className="skeleton skeleton--line skeleton--short" />
        </span>
      </li>
    ))}
  </ul>
);

// The middle column: inquiries grouped by date, newest first. Unread ones
// have a dot and bold text, as in every mail app.
const InquiryList = forwardRef(function InquiryList(
  { folder, items, status, query, selectedId, onOpen, onClearSearch, onRetry },
  ref
) {
  const unread = items.filter((i) => !i.read_at).length;
  let body;
  if (status === "loading") {
    body = (
      <>
        <p className="visually-hidden" role="status">
          Loading inquiries…
        </p>
        <SkeletonRows />
      </>
    );
  } else if (status === "error") {
    body = (
      <div className="inbox-empty" role="alert">
        <h3>Couldn&apos;t load your inquiries</h3>
        <p>Check your connection and try again.</p>
        <button type="button" className="button button--secondary" onClick={onRetry}>
          Try again
        </button>
      </div>
    );
  } else if (items.length === 0 && query.trim()) {
    body = (
      <div className="inbox-empty">
        <SearchIcon size={32} />
        <h3>No results for &ldquo;{query.trim()}&rdquo;</h3>
        <p>Try a name, email address, home or words from the message.</p>
        <button type="button" className="button button--secondary" onClick={onClearSearch}>
          Clear search
        </button>
      </div>
    );
  } else if (items.length === 0) {
    const { Icon, title, text } = EMPTY[folder.key];
    body = (
      <div className="inbox-empty">
        <Icon size={32} />
        <h3>{title}</h3>
        <p>{text}</p>
      </div>
    );
  } else {
    body = groupByDate(items).map((group) => (
      <div key={group.label} className="inquiry-list__group">
        <h3 className="inquiry-list__date">{group.label}</h3>
        <ul className="inquiry-list__items" role="list">
          {group.items.map((item) => {
            const isUnread = !item.read_at;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  className={`inquiry-row${isUnread ? " is-unread" : ""}`}
                  aria-current={item.id === selectedId ? "true" : undefined}
                  data-id={item.id}
                  onClick={() => onOpen(item)}
                >
                  <Avatar name={item.name} colorKey={item.email} />
                  <span className="inquiry-row__text">
                    <span className="inquiry-row__top">
                      <span className="inquiry-row__name">
                        {isUnread && (
                          <>
                            <span className="visually-hidden">Unread:</span>{" "}
                          </>
                        )}
                        {item.name}
                      </span>{" "}
                      <time className="inquiry-row__time" dateTime={item.created_at}>
                        {listTime(item.created_at)}
                      </time>
                    </span>{" "}
                    <span className="inquiry-row__subject">
                      {item.house_address ?? "General inquiry"}
                    </span>{" "}
                    <span className="inquiry-row__snippet">{item.message || "No message"}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    ));
  }

  return (
    <section ref={ref} className="inquiry-list" aria-labelledby="inquiry-list-title">
      <header className="inquiry-list__header">
        <h2 id="inquiry-list-title" tabIndex={-1}>
          {folder.label}
        </h2>
        {status === "ready" && items.length > 0 && (
          <p className="inquiry-list__count">
            {items.length} {items.length === 1 ? "inquiry" : "inquiries"}
            {folder.key === "inbox" && unread > 0 && ` · ${unread} unread`}
          </p>
        )}
      </header>
      <div className="inquiry-list__scroll">{body}</div>
    </section>
  );
});

export default InquiryList;
