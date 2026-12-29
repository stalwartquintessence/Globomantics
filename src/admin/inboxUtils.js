// Small, pure helpers for the inbox: folders, times, grouping, avatars and
// search. Kept apart from the components so they are easy to test.

export const FOLDERS = [
  { key: "inbox", label: "Inbox", test: (i) => !i.archived_at },
  { key: "unread", label: "Unread", test: (i) => !i.archived_at && !i.read_at },
  { key: "archived", label: "Archived", test: (i) => Boolean(i.archived_at) },
];

export const folderByKey = (key) => FOLDERS.find((f) => f.key === key) ?? FOLDERS[0];

const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
const DAY = 86_400_000;

// Like Gmail's list: the time for today, "Dec 27" this year, and a short
// date for anything older.
export const listTime = (iso, now = new Date()) => {
  const date = new Date(iso);
  if (startOfDay(date).getTime() === startOfDay(now).getTime()) {
    return date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  }
  if (date.getFullYear() === now.getFullYear()) {
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }
  return date.toLocaleDateString("en-US", { month: "numeric", day: "numeric", year: "2-digit" });
};

const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

// "2 hours ago", "yesterday", "3 days ago"; null when over a month old.
export const timeAgo = (iso, now = new Date()) => {
  const seconds = Math.round((new Date(iso).getTime() - now.getTime()) / 1000);
  if (Math.abs(seconds) < 60) return "just now";
  const units = [
    ["day", 86_400],
    ["hour", 3_600],
    ["minute", 60],
  ];
  if (Math.abs(seconds) > 30 * 86_400) return null;
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return relative.format(Math.round(seconds / size), unit);
  }
  return null;
};

// The reading pane's full date, with how long ago in brackets, as in Gmail.
export const fullTime = (iso, now = new Date()) => {
  const full = new Date(iso).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
  const ago = timeAgo(iso, now);
  return ago ? `${full} (${ago})` : full;
};

// Outlook-style date groups for a newest-first list.
export const groupByDate = (items, now = new Date()) => {
  const today = startOfDay(now).getTime();
  const labelFor = (iso) => {
    const day = startOfDay(new Date(iso)).getTime();
    if (day >= today) return "Today";
    if (day >= today - DAY) return "Yesterday";
    if (day > today - 7 * DAY) return "This week";
    if (new Date(iso).getFullYear() === now.getFullYear()) return "Earlier this year";
    return "Older";
  };
  const groups = [];
  for (const item of items) {
    const label = labelFor(item.created_at);
    const last = groups.at(-1);
    if (last?.label === label) last.items.push(item);
    else groups.push({ label, items: [item] });
  }
  return groups;
};

export const initials = (name = "") => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0][0];
  const last = parts.length > 1 ? parts.at(-1)[0] : "";
  return (first + last).toUpperCase();
};

// Dark enough for white initials to pass WCAG AA (4.5:1 or better).
const AVATAR_COLORS = ["#1b5e9e", "#7b3fa0", "#a1356b", "#9a4a00", "#2e6b30", "#00676b", "#5a4fb0", "#b3261e"];

export const avatarColor = (key = "") => {
  let hash = 0;
  for (const char of key.toLowerCase()) hash = (hash * 31 + char.codePointAt(0)) >>> 0;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
};

export const matches = (item, query) => {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [item.name, item.email, item.house_address, item.message].some((v) =>
    (v ?? "").toLowerCase().includes(q)
  );
};

export const subjectOf = (item) =>
  item.house_address ? `Inquiry about ${item.house_address}` : "General inquiry";

export const replyLink = (item) =>
  `mailto:${encodeURIComponent(item.email)}?subject=${encodeURIComponent(
    item.house_address ? `Re: Your inquiry about ${item.house_address}` : "Re: Your inquiry"
  )}`;
