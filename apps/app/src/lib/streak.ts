/**
 * Days learned, on this device. A gentle streak: it counts, it never scolds [Quran Foundation: no shaming or pressure].
 * A day counts once any lesson is finished that day (local date).
 */
const KEY = "maani-ar:days";

const pad = (n: number) => String(n).padStart(2, "0");
export const localDay = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

function load(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]") as unknown;
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function recordToday() {
  const days = load();
  const today = localDay();
  if (days.includes(today)) return;
  try {
    localStorage.setItem(KEY, JSON.stringify([...days, today].slice(-400)));
  } catch {
    /* storage full or private mode */
  }
}

/** Days in a row ending today, or ending yesterday if today isn't done yet. */
export function streak(): { days: number; today: boolean; total: number; week: { label: string; done: boolean; isToday: boolean }[] } {
  const set = new Set(load());
  const d = new Date();
  const today = set.has(localDay(d));
  if (!today) d.setDate(d.getDate() - 1);
  let days = 0;
  while (set.has(localDay(d))) {
    days++;
    d.setDate(d.getDate() - 1);
  }
  const week = [...Array(7).keys()].reverse().map((back) => {
    const x = new Date();
    x.setDate(x.getDate() - back);
    return { label: x.toLocaleDateString("en", { weekday: "narrow" }), done: set.has(localDay(x)), isToday: back === 0 };
  });
  return { days, today, total: set.size, week };
}
