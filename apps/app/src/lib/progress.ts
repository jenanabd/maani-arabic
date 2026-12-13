/**
 * Progress on this device. Synced to Appwrite (ar_lesson_progress) in week 2.
 * Mid-lesson state is kept only while the lesson's contentVersion is unchanged:
 * a fixed lesson restarts cleanly instead of resuming on the wrong card.
 */
import { fresh, restore, type LessonState } from "../player/state";
import type { BundledLesson } from "@maani-arabic/content";

const KEY = "maani-ar:progress";

export type LessonProgress = {
  contentVersion: string;
  state: LessonState;
  status: "started" | "completed";
  bestScore?: { right: number; total: number };
  completedAt?: string;
};

type Store = Record<string, LessonProgress>;

function load(): Store {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}") as Store;
  } catch {
    return {};
  }
}

function persist(s: Store) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* storage full or private mode */
  }
}

export const progressKey = (lang: string, id: string) => `${lang}/${id}`;

export function getAll(): Store {
  return load();
}

export function resumeState(lang: string, L: BundledLesson): LessonState {
  const p = load()[progressKey(lang, L.id)];
  if (!p || p.contentVersion !== L.contentVersion) return fresh();
  return restore(L, p.state);
}

export function saveState(lang: string, L: BundledLesson, state: LessonState) {
  const s = load();
  const k = progressKey(lang, L.id);
  const prev = s[k];
  s[k] = { ...prev, contentVersion: L.contentVersion, state, status: prev?.status === "completed" ? "completed" : "started" };
  persist(s);
}

export function markComplete(lang: string, L: BundledLesson, sc: { right: number; total: number }) {
  const s = load();
  const k = progressKey(lang, L.id);
  const prev = s[k];
  const best = prev?.bestScore && prev.bestScore.right / (prev.bestScore.total || 1) >= sc.right / (sc.total || 1) ? prev.bestScore : sc;
  s[k] = {
    contentVersion: L.contentVersion,
    state: prev?.state ?? fresh(),
    status: "completed",
    bestScore: best,
    completedAt: new Date().toISOString(),
  };
  persist(s);
}
