/**
 * App shell: the path (lesson list) and the player. Login, sync and the full path screen come in week 2.
 */
import type { BundledLesson, Manifest } from "@maani-arabic/content";
import { useEffect, useState } from "react";
import { getAll, markComplete, progressKey, resumeState, saveState } from "./lib/progress";
import { setSetting, useSettings, type Settings } from "./lib/settings";
import { Player } from "./player/Player";

const LANG = "en";
const BASE = `${import.meta.env.BASE_URL}content/${LANG}`;

async function getJson<T>(url: string): Promise<T> {
  const r = await fetch(url, { cache: "no-cache" });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return (await r.json()) as T;
}

export function App() {
  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<BundledLesson | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [, bump] = useState(0);
  const settings = useSettings();

  useEffect(() => {
    getJson<Manifest>(`${BASE}/index.json`).then(setManifest, (e: Error) => setError(e.message));
  }, []);

  const start = async (id: string) => {
    try {
      setOpen(await getJson<BundledLesson>(`${BASE}/lessons/${id}.json`));
    } catch (e) {
      setError((e as Error).message);
    }
  };

  if (open && manifest) {
    const idx = manifest.lessons.findIndex((l) => l.id === open.id);
    const next = manifest.lessons[idx + 1];
    return (
      <Player
        key={open.id}
        lesson={open}
        base={BASE}
        initial={resumeState(LANG, open)}
        onSave={(s) => saveState(LANG, open, s)}
        onComplete={(sc) => markComplete(LANG, open, sc)}
        onExit={() => {
          setOpen(null);
          bump((n) => n + 1);
        }}
        nextLabel={next ? "Next lesson" : undefined}
        onNext={next ? () => void start(next.id) : undefined}
      />
    );
  }

  if (!settings.modeChosen) return <ChooseMode />;

  const prog = getAll();
  return (
    <div className="app">
      <div className="top">
        <div className="row">
          <span className="brand">Maani Arabic</span>
          <button className="srcbtn" onClick={() => setShowSettings(true)}>
            Settings
          </button>
        </div>
      </div>
      <div className="screen">
        <div className="inner">
          <h2>Your path</h2>
          {error && <p className="fb">Couldn't load lessons ({error}). Check your connection and try again.</p>}
          {!manifest && !error && <p className="hint">Loading…</p>}
          {manifest?.lessons.filter((l) => l.course || import.meta.env.DEV).map((l, n) => {
            const p = prog[progressKey(LANG, l.id)];
            const state = p?.status === "completed" ? "Done" : p ? "In progress" : `${l.minutes} min`;
            return (
              <button key={l.id} className={`lsn${p?.status === "completed" ? " cur" : ""}`} onClick={() => void start(l.id)}>
                <b>
                  {l.course ? `Lesson ${l.course.lesson}` : `Preview ${n + 1}`} · {l.title}
                </b>
                <small>
                  {state}
                  {p?.bestScore ? ` · best ${p.bestScore.right} of ${p.bestScore.total}` : ""}
                </small>
              </button>
            );
          })}
        </div>
      </div>
      {showSettings && <SettingsSheet onClose={() => setShowSettings(false)} />}
    </div>
  );
}

/** First launch [F, 2026-12-14]: some learners prefer reading, others listening. Changeable any time. */
function ChooseMode() {
  const pick = (m: Settings["lessonMode"]) => {
    setSetting("lessonMode", m);
    setSetting("modeChosen", true);
  };
  return (
    <div className="app">
      <div className="screen">
        <div className="inner choose">
          <h2>How do you like to learn?</h2>
          <p className="calm">You can switch any time, even in the middle of a lesson.</p>
          <button className="pickm" onClick={() => pick("listen")}>
            <b>Listen to the teacher</b>
            <small>An AI teacher explains each card out loud. The screen stays light.</small>
          </button>
          <button className="pickm" onClick={() => pick("read")}>
            <b>Read at my own pace</b>
            <small>The explanation is written on each card. No sound needed.</small>
          </button>
        </div>
      </div>
    </div>
  );
}

const SWITCHES: [keyof Settings, string, string][] = [
  ["soundEffects", "Sound effects", "Sounds for right and wrong answers"],
  ["haptics", "Vibration", "A light buzz on taps and answers"],
  ["autoplayVoice", "Play the voice automatically", "When listening, it starts as a card opens"],
  ["waitForTeacher", "Let the teacher finish", "When listening, Continue waits until the voice ends"],
];

function SettingsSheet({ onClose }: { onClose: () => void }) {
  const s = useSettings();
  return (
    <div className="sheet" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sh" role="dialog" aria-modal="true" aria-labelledby="setT">
        <div className="shh">
          <b id="setT">Settings</b>
          <button className="link" onClick={onClose} autoFocus>
            Close
          </button>
        </div>
        <label className="sw">
          <span>
            <b>How you learn</b>
            <small>Listen to the teacher, or read the explanation</small>
          </span>
          <select value={s.lessonMode} onChange={(e) => setSetting("lessonMode", e.target.value as Settings["lessonMode"])}>
            <option value="listen">Listen</option>
            <option value="read">Read</option>
          </select>
        </label>
        {SWITCHES.map(([k, label, help]) => (
          <label key={k} className="sw">
            <span>
              <b>{label}</b>
              <small>{help}</small>
            </span>
            <input type="checkbox" role="switch" checked={s[k] as boolean} onChange={(e) => setSetting(k, e.target.checked as never)} />
          </label>
        ))}
        <label className="sw">
          <span>
            <b>Motion</b>
            <small>Animations on cards and celebrations</small>
          </span>
          <select value={s.motion} onChange={(e) => setSetting("motion", e.target.value as Settings["motion"])}>
            <option value="system">Follow my phone</option>
            <option value="full">On</option>
            <option value="reduced">Reduced</option>
          </select>
        </label>
        <label className="sw">
          <span>
            <b>Theme</b>
          </span>
          <select value={s.theme} onChange={(e) => setSetting("theme", e.target.value as Settings["theme"])}>
            <option value="system">Follow my phone</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </label>
      </div>
    </div>
  );
}
