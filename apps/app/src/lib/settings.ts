/** Learner settings [F]: each switch works on its own. Saved on the device; synced to ar_profiles later. */
import { useSyncExternalStore } from "react";

export type Settings = {
  /** Read the teacher's explanation, or listen to it [F, 2026-12-14]. Chosen on first launch. */
  lessonMode: "listen" | "read";
  modeChosen: boolean;
  soundEffects: boolean;
  haptics: boolean;
  autoplayVoice: boolean;
  /** Lock Continue until the teacher finishes (R2-9). Off by default [H]. */
  waitForTeacher: boolean;
  /** "system" follows the phone's reduced-motion setting. */
  motion: "system" | "reduced" | "full";
  theme: "system" | "light" | "dark";
};

export const DEFAULTS: Settings = {
  lessonMode: "listen",
  modeChosen: false,
  soundEffects: true,
  haptics: true,
  autoplayVoice: true,
  waitForTeacher: false,
  motion: "system",
  theme: "system",
};

const KEY = "maani-ar:settings";
const listeners = new Set<() => void>();

function read(): Settings {
  try {
    return { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Settings>) };
  } catch {
    return DEFAULTS;
  }
}

let current = read();

export function getSettings(): Settings {
  return current;
}

export function setSetting<K extends keyof Settings>(k: K, v: Settings[K]) {
  current = { ...current, [k]: v };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    /* private mode: keep in memory */
  }
  applyDocument(current);
  listeners.forEach((l) => l());
}

export function useSettings(): Settings {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    getSettings,
    getSettings,
  );
}

export function reducedMotion(s: Settings = current): boolean {
  if (s.motion !== "system") return s.motion === "reduced";
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function applyDocument(s: Settings = current) {
  if (typeof document === "undefined") return;
  const el = document.documentElement;
  if (s.theme === "system") delete el.dataset.theme;
  else el.dataset.theme = s.theme;
  el.dataset.motion = reducedMotion(s) ? "reduced" : "full";
}
