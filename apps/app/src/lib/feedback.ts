/**
 * Sound effects and haptics [F], each with its own switch in Settings.
 *
 * Sounds are synthesised here (Web Audio), so they are original to Maani and need no files.
 * They can be swapped for commissioned sounds later (app-plan.md §10, decision 7).
 * Haptics use the Vibration API on the web; the Capacitor build will route these
 * same calls to @capacitor/haptics.
 */
import { getSettings } from "./settings";

export type Cue = "tap" | "right" | "wrong" | "open" | "lessonDone";

let ctx: AudioContext | null = null;
function audio(): AudioContext | null {
  if (typeof window === "undefined" || !("AudioContext" in window)) return null;
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

/** One soft bell-like note: sine + a quiet octave, quick attack, gentle decay. */
function note(ac: AudioContext, freq: number, at: number, dur = 0.22, vol = 0.12) {
  for (const [mult, v] of [[1, vol], [2, vol * 0.25]] as const) {
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = "sine";
    o.frequency.value = freq * mult;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(v, at + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g).connect(ac.destination);
    o.start(at);
    o.stop(at + dur + 0.02);
  }
}

const SOUNDS: Record<Cue, (ac: AudioContext, t: number) => void> = {
  tap: (ac, t) => note(ac, 880, t, 0.06, 0.05),
  open: (ac, t) => note(ac, 660, t, 0.14, 0.07),
  // A rising major third, then a fifth: bright, short.
  right: (ac, t) => {
    note(ac, 659.25, t);
    note(ac, 987.77, t + 0.09, 0.3);
  },
  // Soft and low, never harsh [F].
  wrong: (ac, t) => note(ac, 233.08, t, 0.25, 0.08),
  lessonDone: (ac, t) => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => note(ac, f, t + i * 0.11, 0.45, 0.1)),
};

const HAPTICS: Record<Cue, number | number[]> = {
  tap: 8,
  open: 12,
  right: [14, 40, 22],
  wrong: [30, 60, 30],
  lessonDone: [20, 50, 20, 50, 40],
};

export function cue(c: Cue) {
  const s = getSettings();
  if (s.soundEffects) {
    const ac = audio();
    if (ac) SOUNDS[c](ac, ac.currentTime + 0.005);
  }
  if (s.haptics && typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(HAPTICS[c]);
}
