import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

const VIEWS = [
  { key: "inbox", label: "Inbox", test: (i) => !i.archived_at },
  { key: "unread", label: "Unread", test: (i) => !i.archived_at && !i.read_at },
  { key: "archived", label: "Archived", test: (i) => Boolean(i.archived_at) },
];

const dateTime = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" });
const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

// "5 minutes ago", "yesterday", or a date for anything older than a week.
const timeAgo = (iso, now = Date.now()) => {
  const seconds = Math.round((new Date(iso).getTime() - now) / 1000);
  const units = [["day", 86400], ["hour", 3600], ["minute", 60]];
  if (Math.abs(seconds) >= 7 * 86400) return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return relative.format(Math.round(seconds / size), unit);
  }
  return "just now";
};

const matches = (item, query) => {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [item.name, item.email, item.house_address, item.message].some((v) => (v ?? "").toLowerCase().includes(q));
};

// Your inquiries: a list with an unread marker, and the selected one in
// full. Opening an inquiry marks it read.
const Inbox = ({ supabase, email, onSignOut }) => {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [view, setView] = useState("inbox");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(null);

  // Newest first; 500 is plenty for an inbox you keep tidy.
  const fetchAll = useCallback(
    () => supabase.from("inquiries").select("*").order("created_at", { ascending: false }).limit(500),
    [supabase]
  );
  const apply = ({ data, error }) => {
    if (error) {
      console.error("Couldn't load inquiries", error);
      setStatus("error");
      return;
    }
    setItems(data);
    setStatus("ready");
  };
  const load = () => fetchAll().then(apply);

  useEffect(() => {
    let active = true;
    const refresh = () =>
      fetchAll().then((result) => {
        if (active) apply(result);
      });
    refresh();
    // Pick up new inquiries when you come back to the tab.
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      window.removeEventListener("focus", refresh);
    };
  }, [fetchAll]);

  const unread = items.filter(VIEWS[1].test).length;
  useEffect(() => {
    document.title = `${unread ? `(${unread}) ` : ""}Inquiries · Globomantics`;
  }, [unread]);

  const visible = useMemo(() => {
    const test = VIEWS.find((v) => v.key === view).test;
    return items.filter((i) => test(i) && matches(i, query));
  }, [items, view, query]);
  const selected = items.find((i) => i.id === selectedId) ?? null;

  // Change one inquiry locally, then save; undo locally if saving fails.
  const save = async (item, changes) => {
    setItems((list) => list.map((i) => (i.id === item.id ? { ...i, ...changes } : i)));
    const { error } = await supabase.from("inquiries").update(changes).eq("id", item.id);
    if (error) {
      console.error("Couldn't save", error);
      setItems((list) => list.map((i) => (i.id === item.id ? item : i)));
    }
  };

  const open = (item) => {
    setSelectedId(item.id);
    if (!item.read_at) save(item, { read_at: new Date().toISOString() });
  };

  const remove = async (item) => {
    if (!window.confirm(`Delete the inquiry from ${item.name}? This can't be undone.`)) return;
    const { error } = await supabase.from("inquiries").delete().eq("id", item.id);
    if (error) {
      console.error("Couldn't delete", error);
      return;
    }
    setItems((list) => list.filter((i) => i.id !== item.id));
    setSelectedId(null);
  };

  const replyLink = (item) =>
    `mailto:${encodeURIComponent(item.email)}?subject=${encodeURIComponent(
      item.house_address ? `Your inquiry about ${item.house_address}` : "Your inquiry"
    )}`;

  return (
    <div className={selected ? "admin-inbox has-selection" : "admin-inbox"}>
      <header className="admin-toolbar">
        <div>
          <h1>Inquiries</h1>
          <p className="admin-muted">Signed in as {email}</p>
        </div>
        <div className="admin-toolbar__actions">
          <button type="button" className="button button--secondary" onClick={load}>
            Refresh
          </button>
          <button type="button" className="button button--link" onClick={onSignOut}>
            Sign out
          </button>
        </div>
      </header>

      <div className="admin-filters">
        <div className="admin-views" role="group" aria-label="Show">
          {VIEWS.map((v) => {
            const count = items.filter(v.test).length;
            return (
              <button
                key={v.key}
                type="button"
                className="chip"
                aria-pressed={view === v.key}
                onClick={() => {
                  setView(v.key);
                  setSelectedId(null);
                }}
              >
                {v.label} <span className="admin-count">{count}</span>
              </button>
            );
          })}
        </div>
        <label className="admin-search">
          <span className="visually-hidden">Search inquiries</span>
          <input
            type="search"
            placeholder="Search name, email, house or message"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </div>

      {status === "loading" && <p role="status">Loading inquiries…</p>}
      {status === "error" && (
        <div className="empty-state" role="alert">
          <h2>Couldn't load your inquiries</h2>
          <p>Check your connection, then try Refresh.</p>
        </div>
      )}
      {status === "ready" && (
        <div className="admin-panes">
          <section className="admin-list" aria-label={`${VIEWS.find((v) => v.key === view).label} list`}>
            {visible.length === 0 ? (
              <p className="admin-empty">
                {query ? "No inquiries match your search." : view === "archived" ? "Nothing archived." : "No inquiries yet."}
              </p>
            ) : (
              <ul role="list">
                {visible.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={item.read_at ? "admin-item" : "admin-item is-unread"}
                      aria-current={item.id === selectedId ? "true" : undefined}
                      onClick={() => open(item)}
                    >
                      <span className="admin-item__top">
                        <span className="admin-item__name">
                          {!item.read_at && (
                            <>
                              <span className="visually-hidden">Unread:</span>{" "}
                            </>
                          )}
                          {item.name}
                        </span>
                        <time dateTime={item.created_at}>{timeAgo(item.created_at)}</time>
                      </span>
                      {item.house_address && <span className="admin-item__house">{item.house_address}</span>}
                      <span className="admin-item__snippet">{item.message || "No message"}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="admin-detail" aria-label="Selected inquiry">
            {selected ? (
              <article className="stack">
                <button type="button" className="button button--link admin-back" onClick={() => setSelectedId(null)}>
                  <span aria-hidden="true">←</span> All inquiries
                </button>
                <hgroup className="page-heading">
                  <h2>{selected.name}</h2>
                  <p>
                    <a href={`mailto:${selected.email}`}>{selected.email}</a> ·{" "}
                    <time dateTime={selected.created_at}>{dateTime.format(new Date(selected.created_at))}</time>
                  </p>
                </hgroup>
                {selected.house_address && (
                  <p>
                    About{" "}
                    {selected.house_id ? (
                      <Link to={`/house/${selected.house_id}`}>{selected.house_address}</Link>
                    ) : (
                      selected.house_address
                    )}
                  </p>
                )}
                <blockquote className="admin-message">{selected.message || "No message."}</blockquote>
                <div className="admin-actions">
                  <a className="button button--dark" href={replyLink(selected)}>
                    Reply by email
                  </a>
                  <button
                    type="button"
                    className="button button--secondary"
                    onClick={() => save(selected, { read_at: selected.read_at ? null : new Date().toISOString() })}
                  >
                    {selected.read_at ? "Mark unread" : "Mark read"}
                  </button>
                  <button
                    type="button"
                    className="button button--secondary"
                    onClick={() => save(selected, { archived_at: selected.archived_at ? null : new Date().toISOString() })}
                  >
                    {selected.archived_at ? "Move to inbox" : "Archive"}
                  </button>
                  <button type="button" className="button button--link admin-delete" onClick={() => remove(selected)}>
                    Delete
                  </button>
                </div>
              </article>
            ) : (
              <p className="admin-empty">Select an inquiry to read it.</p>
            )}
          </section>
        </div>
      )}
    </div>
  );
};

export default Inbox;
