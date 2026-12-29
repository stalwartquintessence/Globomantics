import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import AccountMenu from "./AccountMenu";
import InquiryList from "./InquiryList";
import Reader from "./Reader";
import ShortcutsDialog from "./ShortcutsDialog";
import Snackbar from "./Snackbar";
import { FOLDERS, folderByKey, matches } from "./inboxUtils";
import { ArchiveIcon, InboxIcon, RefreshIcon, SearchIcon, UnreadIcon } from "./icons";

const FOLDER_ICONS = { inbox: InboxIcon, unread: UnreadIcon, archived: ArchiveIcon };

// Below this width the list and the reader take turns on screen.
const PHONE_QUERY = "(width < 56rem)";
const isPhoneLayout = () => typeof window.matchMedia === "function" && window.matchMedia(PHONE_QUERY).matches;

const isTyping = (target) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

const byNewest = (a, b) => new Date(b.created_at) - new Date(a.created_at);

// The admin inbox, laid out like the mail apps people already use: folders
// on the left, the list in the middle and the reading pane on the right.
// On phones the list and the reader take turns. Actions take effect at once
// and offer Undo instead of asking "Are you sure?".
const Inbox = ({ supabase, email, onSignOut }) => {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [refreshing, setRefreshing] = useState(false);
  const [folderKey, setFolderKey] = useState("inbox");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [toast, setToast] = useState(null); // { id, message, undo? }
  const [showShortcuts, setShowShortcuts] = useState(false);

  const searchRef = useRef(null);
  const listRef = useRef(null);
  const readerHeadingRef = useRef(null);
  const replyRef = useRef(null);
  // A deletion waits for its Undo window to pass before it reaches the
  // database: { item, commit }.
  const pendingDelete = useRef(null);
  // Where focus goes after the next render: "reader", or a list item id.
  const focusNext = useRef(null);

  // Newest first; 500 is plenty for an inbox you keep tidy.
  const fetchAll = useCallback(
    () => supabase.from("inquiries").select("*").order("created_at", { ascending: false }).limit(500),
    [supabase]
  );

  const apply = useCallback(({ data, error }) => {
    if (error) {
      console.error("Couldn't load inquiries", error);
      setStatus("error");
      return;
    }
    // Keep hiding one that is waiting to be deleted.
    const hidden = pendingDelete.current?.item.id;
    setItems(data.filter((i) => i.id !== hidden));
    setStatus("ready");
  }, []);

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
  }, [fetchAll, apply]);

  const refresh = () => {
    setRefreshing(true);
    fetchAll()
      .then(apply)
      .finally(() => setRefreshing(false));
  };

  const retry = () => {
    setStatus("loading");
    fetchAll().then(apply);
  };

  const unreadCount = items.filter(FOLDERS[1].test).length;
  useEffect(() => {
    document.title = `${unreadCount ? `(${unreadCount}) ` : ""}Inquiries · Globomantics`;
  }, [unreadCount]);

  const folder = folderByKey(folderKey);
  const visible = useMemo(
    () => items.filter((i) => folder.test(i) && matches(i, query)),
    [items, folder, query]
  );
  const selected = items.find((i) => i.id === selectedId) ?? null;
  const position = selected ? visible.findIndex((i) => i.id === selected.id) + 1 : 0;

  // Move focus where the last action asked, once the screen has updated.
  useEffect(() => {
    const target = focusNext.current;
    if (!target) return;
    focusNext.current = null;
    if (target === "reader") readerHeadingRef.current?.focus();
    else if (target === "list") listRef.current?.querySelector("h2")?.focus();
    else listRef.current?.querySelector(`[data-id="${target}"]`)?.focus();
  });

  const showToast = (message, undo = null) => setToast({ id: Date.now() + Math.random(), message, undo });

  // Change one inquiry on screen at once, then save; put it back and say so
  // if saving fails.
  const save = async (item, changes) => {
    setItems((list) => list.map((i) => (i.id === item.id ? { ...i, ...changes } : i)));
    const { error } = await supabase.from("inquiries").update(changes).eq("id", item.id);
    if (error) {
      console.error("Couldn't save", error);
      setItems((list) => list.map((i) => (i.id === item.id ? item : i)));
      showToast("Couldn't save that change. Check your connection and try again.");
      return false;
    }
    return true;
  };

  const commitPendingDelete = useCallback(() => {
    const pending = pendingDelete.current;
    if (!pending) return;
    pendingDelete.current = null;
    pending.commit();
  }, []);

  // Finish a waiting deletion if the page is closed or the inbox goes away.
  useEffect(() => {
    window.addEventListener("pagehide", commitPendingDelete);
    return () => {
      window.removeEventListener("pagehide", commitPendingDelete);
      commitPendingDelete();
    };
  }, [commitPendingDelete]);

  const closeToast = useCallback(() => {
    setToast(null);
    commitPendingDelete();
  }, [commitPendingDelete]);

  const open = (item, { focus } = {}) => {
    setSelectedId(item.id);
    if (!item.read_at) save(item, { read_at: new Date().toISOString() });
    if (focus) focusNext.current = focus;
  };

  // After an action removes the open inquiry from view, go back to the
  // list with focus on the next one down (or the list heading).
  const leaveReader = (item) => {
    const index = visible.findIndex((i) => i.id === item.id);
    const next = visible[index + 1] ?? visible[index - 1];
    setSelectedId(null);
    focusNext.current = next ? next.id : "list";
  };

  const backToList = () => {
    if (!selected) return;
    focusNext.current = selected.id;
    setSelectedId(null);
  };

  const toggleArchive = async (item) => {
    commitPendingDelete();
    const archivedAt = item.archived_at ? null : new Date().toISOString();
    leaveReader(item);
    if (!(await save(item, { archived_at: archivedAt }))) return;
    showToast(archivedAt ? "Inquiry archived." : "Moved to inbox.", async () => {
      setToast(null);
      if (await save({ ...item, archived_at: archivedAt }, { archived_at: item.archived_at })) {
        open(item, { focus: "reader" });
      }
    });
  };

  const markUnread = async (item) => {
    commitPendingDelete();
    focusNext.current = item.id;
    setSelectedId(null);
    if (!(await save(item, { read_at: null }))) return;
    showToast("Marked as unread.", async () => {
      setToast(null);
      await save({ ...item, read_at: null }, { read_at: item.read_at });
    });
  };

  const remove = (item) => {
    commitPendingDelete();
    leaveReader(item);
    setItems((list) => list.filter((i) => i.id !== item.id));
    pendingDelete.current = {
      item,
      commit: async () => {
        const { error } = await supabase.from("inquiries").delete().eq("id", item.id);
        if (error) {
          console.error("Couldn't delete", error);
          setItems((list) => [...list, item].sort(byNewest));
          showToast("Couldn't delete that inquiry. Check your connection and try again.");
        }
      },
    };
    showToast("Inquiry deleted.", () => {
      pendingDelete.current = null;
      setToast(null);
      setItems((list) => [...list, item].sort(byNewest));
      open(item, { focus: "reader" });
    });
  };

  const step = (direction) => {
    if (visible.length === 0) return;
    const index = selected ? visible.findIndex((i) => i.id === selected.id) : -1;
    const next = visible[index === -1 ? 0 : index + direction];
    if (!next) return;
    const listHasFocus = listRef.current?.contains(document.activeElement);
    let focus;
    if (isPhoneLayout()) focus = "reader";
    else if (listHasFocus || !selected) focus = next.id;
    open(next, { focus });
  };

  const copyEmail = async (item) => {
    try {
      await navigator.clipboard.writeText(item.email);
      showToast("Email address copied.");
    } catch {
      showToast(`Couldn't copy. The address is ${item.email}.`);
    }
  };

  const chooseFolder = (key) => {
    setFolderKey(key);
    setSelectedId(null);
  };

  // Gmail's keyboard shortcuts.
  const onShortcut = useEffectEvent((e) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || showShortcuts) return;
    if (isTyping(e.target)) {
      if (e.key === "Escape" && e.target === searchRef.current) searchRef.current.blur();
      return;
    }
    const actions = {
      "/": () => searchRef.current?.focus(),
      "?": () => setShowShortcuts(true),
      j: () => step(1),
      k: () => step(-1),
      u: backToList,
      Escape: backToList,
      e: () => selected && toggleArchive(selected),
      "#": () => selected && remove(selected),
      U: () => selected && markUnread(selected),
      r: () => selected && replyRef.current?.click(),
    };
    const action = actions[e.key];
    if (!action) return;
    e.preventDefault();
    action();
  });
  useEffect(() => {
    const onKeyDown = (e) => onShortcut(e);
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className={`inbox${selected ? " has-selection" : ""}`}>
      <header className="inbox-topbar">
        <h1 className="inbox-topbar__title">Inquiries</h1>
        <form className="inbox-search" role="search" onSubmit={(e) => e.preventDefault()}>
          <label htmlFor="inbox-search" className="visually-hidden">
            Search inquiries
          </label>
          <SearchIcon />
          <input
            ref={searchRef}
            id="inbox-search"
            type="search"
            placeholder="Search inquiries"
            autoComplete="off"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedId(null);
            }}
          />
          <kbd className="inbox-search__hint" aria-hidden="true">
            /
          </kbd>
        </form>
        <div className="inbox-topbar__actions">
          <button
            type="button"
            className={`icon-button${refreshing ? " is-spinning" : ""}`}
            aria-label="Refresh"
            title="Refresh"
            onClick={refresh}
          >
            <RefreshIcon />
          </button>
          <AccountMenu email={email} onSignOut={onSignOut} onShowShortcuts={() => setShowShortcuts(true)} />
        </div>
      </header>

      <div className="inbox-body">
        <nav className="inbox-folders" aria-label="Folders">
          <ul role="list">
            {FOLDERS.map((f) => {
              const Icon = FOLDER_ICONS[f.key];
              const count = f.key === "archived" ? items.filter(f.test).length : unreadCount;
              return (
                <li key={f.key}>
                  <button
                    type="button"
                    className={`inbox-folder${f.key !== "archived" && count ? " has-unread" : ""}`}
                    aria-current={folderKey === f.key ? "page" : undefined}
                    onClick={() => chooseFolder(f.key)}
                  >
                    <Icon />
                    <span className="inbox-folder__label">{f.label}</span>{" "}
                    {count > 0 && (
                      <span className="inbox-folder__count">
                        {count}
                        {f.key === "inbox" && (
                          <>
                            {" "}
                            <span className="visually-hidden">unread</span>
                          </>
                        )}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <InquiryList
          ref={listRef}
          folder={folder}
          items={visible}
          status={status}
          query={query}
          selectedId={selectedId}
          onOpen={(item) => open(item, { focus: isPhoneLayout() ? "reader" : undefined })}
          onClearSearch={() => {
            setQuery("");
            searchRef.current?.focus();
          }}
          onRetry={retry}
        />

        <Reader
          ref={readerHeadingRef}
          replyRef={replyRef}
          item={selected}
          position={position}
          total={visible.length}
          onBack={backToList}
          onArchive={() => toggleArchive(selected)}
          onDelete={() => remove(selected)}
          onMarkUnread={() => markUnread(selected)}
          onNewer={() => step(-1)}
          onOlder={() => step(1)}
          onCopyEmail={() => copyEmail(selected)}
        />
      </div>

      <Snackbar toast={toast} onUndo={() => toast?.undo?.()} onClose={closeToast} />
      <ShortcutsDialog open={showShortcuts} onClose={() => setShowShortcuts(false)} />
    </div>
  );
};

export default Inbox;
