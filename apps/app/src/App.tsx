/**
 * App shell: the path (lesson list) and the player. Login, sync and the full path screen come in week 2.
 */
import type { BundledLesson, Manifest } from "@maani-arabic/content";
import { useEffect, useState } from "react";
import { FATIHA, litWords, TOTAL_WORDS } from "./lib/fatiha";
import { getAll, markComplete, progressKey, resumeState, saveState } from "./lib/progress";
import { recordToday, streak } from "./lib/streak";
import { setSetting, useSettings, type Settings } from "./lib/settings";
import { Player } from "./player/Player";
import { ReviewSession, WordBank } from "./Review";
import { dueItems, unlocked } from "./lib/wordbank";
import { signIn, signOut, useQuranId } from "./lib/quranid";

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
  const [view, setView] = useState<"review" | "bank" | null>(null);
  const [, bump] = useState(0);
  const settings = useSettings();
  const qid = useQuranId();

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
        onComplete={(sc) => {
          markComplete(LANG, open, sc);
          recordToday();
        }}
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
  const lessons = manifest?.lessons.filter((l) => l.course || import.meta.env.DEV) ?? [];
  const isDone = (id: string) => prog[progressKey(LANG, id)]?.status === "completed";
  const done = new Set(lessons.filter((l) => isDone(l.id)).map((l) => l.id));

  if (view && manifest) {
    const exit = () => {
      setView(null);
      bump((n) => n + 1);
    };
    const V = view === "review" ? ReviewSession : WordBank;
    return <V done={done} manifest={manifest} base={BASE} onExit={exit} />;
  }
  const bank = unlocked(done);
  const due = dueItems(done);
  const next = lessons.find((l) => !isDone(l.id));
  const nextStarted = next && prog[progressKey(LANG, next.id)];
  const lit = litWords(done);
  const st = streak();
  const modules = [...new Set(lessons.map((l) => l.course?.module ?? -1))];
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
          {error && <p className="fb">Couldn't load lessons ({error}). Check your connection and try again.</p>}
          {!manifest && !error && <p className="hint">Loading…</p>}
          {manifest && (
            <>
              {(qid.account || qid.available) && (
                <div className="acct">
                  {qid.account ? (
                    <>
                      <span>
                        Signed in with Quran ID{qid.account.env === "prelive" ? " (test)" : ""}
                        {qid.account.firstName ? ` as ${qid.account.firstName}` : ""}.
                        <small>Your progress is saved on this device.</small>
                      </span>
                      <button className="link" onClick={signOut}>
                        Sign out
                      </button>
                    </>
                  ) : (
                    <>
                      <button className="qid" onClick={() => void signIn()}>
                        Sign in with Quran ID
                      </button>
                      <small>
                        {qid.env === "prelive"
                          ? "Optional. For now this uses Quran ID's test environment (pre-live) while Quran Foundation reviews the app."
                          : "Optional. One free account for Quran apps, from Quran Foundation."}
                      </small>
                    </>
                  )}
                </div>
              )}
              {qid.note && (
                <p className="fb" role="alert">
                  {qid.note}{" "}
                  <button className="link" onClick={qid.dismiss}>
                    OK
                  </button>
                </p>
              )}
              <section className="today">
                <p className="eyebrow">{next ? (nextStarted ? "Pick up where you left off" : done.size ? "Your next lesson" : "Start here") : "All lessons done"}</p>
                {next ? (
                  <>
                    <h2>
                      {next.course ? `Lesson ${next.course.lesson}: ` : ""}
                      {next.title}
                    </h2>
                    <button className="cta" onClick={() => void start(next.id)}>
                      {nextStarted ? "Continue" : "Start"} · {next.minutes} min
                    </button>
                  </>
                ) : (
                  <h2>You've finished every lesson so far. New lessons are on the way.</h2>
                )}
                <div className="streak" aria-label={`${st.days} day streak`}>
                  <span>
                    <b>{st.days}</b> {st.days === 1 ? "day" : "days"} in a row
                    <small>{st.today ? "Today's done. See you tomorrow." : st.days ? "One short lesson keeps it going." : "Learn a little most days. Missing one is fine."}</small>
                  </span>
                  <ol>
                    {st.week.map((d, k) => (
                      <li key={k} className={`${d.done ? "on" : ""}${d.isToday ? " now" : ""}`}>
                        <i />
                        {d.label}
                      </li>
                    ))}
                  </ol>
                </div>
              </section>

              {bank.length > 0 && (
                <section className="rev" aria-labelledby="revT">
                  <div className="mh">
                    <b id="revT">Daily review</b>
                    <span>{due.length ? `${due.length} due` : "All done"}</span>
                  </div>
                  <p className="ms">
                    {due.length
                      ? `Flashcards of the words and terms you've learned, spaced so they stick. About ${Math.max(1, Math.round(due.length / 4))} min.`
                      : `Nothing due today. Your ${bank.length} cards come back when it's time.`}
                  </p>
                  <div className="revb">
                    {due.length > 0 && (
                      <button className="cta2" onClick={() => setView("review")}>
                        Review {due.length} {due.length === 1 ? "card" : "cards"}
                      </button>
                    )}
                    <button className="link" onClick={() => setView("bank")}>
                      Word bank and takeaways
                    </button>
                  </div>
                </section>
              )}

              <section className="meter" aria-labelledby="meterT">
                <div className="mh">
                  <b id="meterT">Your salah, word by word</b>
                  <span>
                    {lit.size} of {TOTAL_WORDS}
                  </span>
                </div>
                <p className="ms">The words of Al-Fātiḥah you can now explain: what kind of word each is, and why it's there. Each lesson lights up more.</p>
                <div className="fat" lang="ar" dir="rtl" translate="no">
                  {FATIHA.map((a) => (
                    <p key={a.ayah}>
                      {a.words.map((w, i) => (
                        <span key={i} className={lit.has(`${a.ayah}#${i}`) ? "lit" : undefined}>
                          {w}{" "}
                        </span>
                      ))}
                      <small>{a.ayah.split(":")[1]}</small>
                    </p>
                  ))}
                </div>
              </section>

              <h3 className="pathh">Your path · Stage 1: Al-Fātiḥah</h3>
              {modules.map((m) => (
                <section key={m} className="mod">
                  <p className="modh">{MODULES[m] ?? "Previews"}</p>
                  {lessons
                    .filter((l) => (l.course?.module ?? -1) === m)
                    .map((l, n) => {
                      const p = prog[progressKey(LANG, l.id)];
                      const state = p?.status === "completed" ? "Done" : p ? "In progress" : `${l.minutes} min`;
                      return (
                        <button key={l.id} className={`lsn${p?.status === "completed" ? " fin" : ""}${next?.id === l.id ? " cur" : ""}`} onClick={() => void start(l.id)}>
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
                </section>
              ))}
              {COMING.map((m) => (
                <p key={m} className="soon">
                  {m} <small>Coming next</small>
                </p>
              ))}
              <p className="credit">
                Quran data provided by Quran Foundation (quran.com): Uthmani text (Ḥafṣ) and the Sahih International translation. Lessons draw on
                classical public-domain grammar works; the teacher's voice and the tutor are AI.{" "}
                <a href={`${import.meta.env.BASE_URL}privacy.html`}>Privacy</a> · <a href={`${import.meta.env.BASE_URL}terms.html`}>Terms</a>
              </p>
            </>
          )}
        </div>
      </div>
      {showSettings && <SettingsSheet onClose={() => setShowSettings(false)} />}
    </div>
  );
}

/** Module names from syllabus.md, Stage 1. */
const MODULES: Record<number, string> = { 0: "Module 0 · Start here", 1: "Module 1 · Naming words", 2: "Module 2 · Linking words" };
const COMING = ["Module 3 · Action words", "Module 4 · Endings that change", "Module 5 · One, two, many"];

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
