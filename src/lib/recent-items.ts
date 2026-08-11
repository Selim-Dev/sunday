export type RecentItem = { type: string; id: string; label: string; href: string; at: number };

const KEY = "recent-items";
const MAX = 8;
const EVENT = "recent-items-changed";

export function getRecents(): RecentItem[] {
  if (typeof window === "undefined") return [];
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(list) ? (list as RecentItem[]) : [];
  } catch {
    return [];
  }
}

export function addRecent(item: Omit<RecentItem, "at">): void {
  if (typeof window === "undefined") return;
  const list = getRecents().filter((r) => !(r.type === item.type && r.id === item.id));
  list.unshift({ ...item, at: Date.now() });
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)));
    window.dispatchEvent(new Event(EVENT));
  } catch {
    /* ignore quota errors */
  }
}

export const RECENT_ITEMS_EVENT = EVENT;
