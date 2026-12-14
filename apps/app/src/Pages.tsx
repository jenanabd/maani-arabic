/**
 * The app's four tabs [founder, 2026-12-14: "give the full app a real structure, place features in relevant pages"]:
 *   Today   — the next lesson, today's review, the salah meter (what to do now)
 *   Learn   — the path: Stage 1 modules and lessons
 *   Review  — flashcards, the word bank and key takeaways (what you've learned)
 *   Profile — Quran ID, progress, settings, about
 */
import type { Manifest, ManifestEntry } from "@maani-arabic/content";
import type { ReactNode } from "react";
import { STAGE1_MODULES, STAGES } from "./lib/course";
import { FATIHA, TOTAL_WORDS } from "./lib/fatiha";
import type { LessonProgress } from "./lib/progress";
import type { Account } from "./lib/quranid";
import { signIn, signOut } from "./lib/quranid";
import { setSetting, useSettings, type Settings } from "./lib/settings";
import type { streak } from "./lib/streak";
import type { Item } from "./lib/wordbank";
import { WordBankBody } from "./Review";

export type Tab = "today" | "learn" | "review" | "profile";
export const TABS: { id: Tab; label: string; icon: ReactNode }[] = [
  { id: "today", label: "Today", icon: <Icon d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /> },
  { id: "learn", label: "Learn", icon: <Icon d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5" /> },
  { id: "review", label: "Review", icon: <Icon d="M8 3h10a2 2 0 0 1 2 2v12M4 7h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z" /> },
  { id: "profile", label: "Profile", icon: <Icon d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0" /> },
];

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
const Check = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12.5 10 17 19 7" />
  </svg>
);
const Flame = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
    <path d="M12 2c.8 3.6 5.5 5.6 5.5 11.2A5.5 5.5 0 0 1 12 19a5.5 5.5 0 0 1-5.5-5.8c0-2.6 1.6-4.4 2.6-6 .2 1.8.9 2.9 1.9 3.3C11 8 11 5.3 12 2z" />
  </svg>
);

/** Module names from syllabus.md, Stage 1. */
export const MODULES: Record<number, string> = Object.fromEntries(STAGE1_MODULES.map((m) => [m.n, m.title]));

export type Data = {
  manifest: Manifest;
  lessons: ManifestEntry[];
  prog: Record<string, LessonProgress>;
  pkey: (id: string) => string;
  done: Set<string>;
  next: ManifestEntry | undefined;
  nextStarted: boolean;
  lit: Set<string>;
  st: ReturnType<typeof streak>;
  bank: Item[];
  due: Item[];
  qid: { account: Account | null; available: boolean; env: string | null };
  start: (id: string) => void;
  review: () => void;
  go: (t: Tab) => void;
  base: string;
};

function Header({ title, sub, right }: { title: string; sub?: ReactNode; right?: ReactNode }) {
  return (
    <header className="ph">
      <div>
        {sub && <p className="phs">{sub}</p>}
        <h1>{title}</h1>
      </div>
      {right}
    </header>
  );
}

const StreakChip = ({ days }: { days: number }) => (
  <span className={`schip${days ? " on" : ""}`} aria-label={`${days} day streak`}>
    <Flame /> {days}
  </span>
);

const lessonLabel = (l: ManifestEntry) => (l.course ? `Lesson ${l.course.lesson}` : "Preview");

function Meter({ lit, compact }: { lit: Set<string>; compact?: boolean }) {
  return (
    <section className="card meter" aria-labelledby="meterT">
      <div className="mh">
        <b id="meterT">Your salah, word by word</b>
        <span>
          {lit.size} of {TOTAL_WORDS}
        </span>
      </div>
      <div className="mbar" aria-hidden="true">
        <i style={{ width: `${Math.round((lit.size / TOTAL_WORDS) * 100)}%` }} />
      </div>
      {!compact && <p className="ms">The words of Al-Fātiḥah you can now explain: what kind of word each is, and why it's there. Each lesson lights up more.</p>}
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
  );
}

export function TodayPage(d: Data) {
  const name = d.qid.account?.firstName;
  const n = d.lessons.length;
  return (
    <>
      <Header title="Today" sub={`As-salāmu ʿalaykum${name ? `, ${name}` : ""}`} right={<StreakChip days={d.st.days} />} />
      <section className="hero">
        <p className="eyebrow">{d.next ? (d.nextStarted ? "Pick up where you left off" : d.done.size ? "Your next lesson" : "Start here") : "All lessons done"}</p>
        {d.next ? (
          <>
            <h2>{d.next.title}</h2>
            <p className="meta">
              {lessonLabel(d.next)}
              {d.next.course ? ` of ${n}` : ""} · {MODULES[d.next.course?.module ?? -1] ?? "Preview"} · {d.next.minutes} min
            </p>
            <div className="mbar" aria-hidden="true">
              <i style={{ width: `${Math.round((d.done.size / Math.max(1, n)) * 100)}%` }} />
            </div>
            <button className="cta" onClick={() => d.start(d.next!.id)}>
              {d.nextStarted ? "Continue" : "Start"} · {d.next.minutes} min
            </button>
          </>
        ) : (
          <h2>You've finished every lesson so far. New lessons are on the way.</h2>
        )}
        <p className="hnote">{d.st.today ? "Today's done. See you tomorrow." : d.st.days ? "One short lesson keeps your streak going." : "Learn a little most days. Missing one is fine."}</p>
      </section>

      {d.bank.length > 0 && (
        <section className="card rev" aria-labelledby="revT">
          <div className="revr">
            <span>
              <b id="revT">Daily review</b>
              <small>{d.due.length ? `${d.due.length} ${d.due.length === 1 ? "card" : "cards"} due · about ${Math.max(1, Math.round(d.due.length / 4))} min` : "All done for today"}</small>
            </span>
            {d.due.length > 0 ? (
              <button className="cta2" onClick={d.review} aria-label={`Review ${d.due.length} ${d.due.length === 1 ? "card" : "cards"}`}>
                Review
              </button>
            ) : (
              <button className="link" onClick={() => d.go("review")}>
                Word bank
              </button>
            )}
          </div>
        </section>
      )}

      <Meter lit={d.lit} />

      {d.qid.available && !d.qid.account && (
        <section className="card qcard">
          <span>
            <b>One account for Quran apps</b>
            <small>{d.qid.env === "prelive" ? "Optional. Uses Quran ID's test environment while Quran Foundation reviews the app." : "Optional. Sign in with your free Quran.com account."}</small>
          </span>
          <button className="qid" onClick={() => void signIn()}>
            Sign in with Quran ID
          </button>
        </section>
      )}
    </>
  );
}

export function LearnPage(d: Data) {
  const total = STAGE1_MODULES.reduce((n, m) => n + m.lessons, 0);
  const ready = new Set(d.lessons.map((l) => l.course?.module ?? -1));
  const s1 = STAGES[0]!;
  const previews = d.lessons.filter((l) => !l.course);
  const lessonRows = (ls: ManifestEntry[]) => (
    <ol className="path">
      {ls.map((l) => {
        const p = d.prog[d.pkey(l.id)];
        const isDone = p?.status === "completed";
        const cur = d.next?.id === l.id;
        const meta = isDone ? `Done${p?.bestScore ? ` · best ${p.bestScore.right} of ${p.bestScore.total}` : ""}` : p ? "In progress" : `${l.minutes} min`;
        return (
          <li key={l.id} className={isDone ? "fin" : cur ? "cur" : undefined}>
            <button className={`lsn${isDone ? " fin" : ""}${cur ? " cur" : ""}`} onClick={() => d.start(l.id)}>
              <span className="node">{isDone ? <Check /> : (l.course?.lesson ?? "•")}</span>
              <span className="lt">
                <b>{l.title}</b>
                <small>
                  {lessonLabel(l)} · {meta}
                </small>
              </span>
              {cur && <span className="go2">{p ? "Continue" : "Start"}</span>}
            </button>
          </li>
        );
      })}
    </ol>
  );
  return (
    <>
      <Header title="Learn" sub="6 stages: from your salah to reading on your own" />
      <section className="hero s1">
        <p className="eyebrow">Stage 1 · Now learning</p>
        <h2>{s1.title}</h2>
        <p className="meta">
          {s1.subject} · {STAGE1_MODULES.length} modules · {total} lessons
        </p>
        <div className="mbar" aria-hidden="true">
          <i style={{ width: `${Math.max(2, Math.round((d.done.size / total) * 100))}%` }} />
        </div>
        <p className="hnote">
          {d.done.size} of {total} lessons done · {d.lessons.filter((l) => l.course).length} open now
        </p>
      </section>

      {STAGE1_MODULES.filter((m) => ready.has(m.n)).map((m) => {
        const ls = d.lessons.filter((l) => l.course?.module === m.n);
        const fin = ls.filter((l) => d.done.has(l.id)).length;
        return (
          <section key={m.n} className="mod">
            <div className="modh">
              <span>
                <small>
                  Module {m.n} · {m.ayahs}
                </small>
                <b>{m.title}</b>
              </span>
              <span className="modc">
                {fin}/{ls.length}
              </span>
            </div>
            {lessonRows(ls)}
          </section>
        );
      })}

      <h3 className="sech">Still to come in Stage 1</h3>
      <ul className="cmods card">
        {STAGE1_MODULES.filter((m) => !ready.has(m.n)).map((m) => (
          <li key={m.n}>
            <span className="cn">{m.n}</span>
            <span className="lt">
              <b>{m.title}</b>
              <small>
                <span className="tag">Coming soon</span> {m.lessons} lessons · {m.ayahs}
              </small>
            </span>
          </li>
        ))}
      </ul>

      <h3 className="sech">The next stages</h3>
      {STAGES.slice(1).map((s) => (
        <details key={s.n} className="stagec card">
          <summary>
            <span className="sn">{s.n}</span>
            <span className="lt">
              <b>{s.title}</b>
              <small>
                <span className="tag">Coming soon</span> {s.subject}
              </small>
            </span>
          </summary>
          <p className="books">Classical books: {s.books}</p>
          <ul>
            {s.topics.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </details>
      ))}

      {previews.length > 0 && (
        <section className="mod">
          <div className="modh">
            <span>
              <small>Only on this computer (dev)</small>
              <b>Lesson previews</b>
            </span>
          </div>
          {lessonRows(previews)}
        </section>
      )}
    </>
  );
}

export function ReviewPage(d: Data) {
  return (
    <>
      <Header title="Review" sub="Keep what you've learned" />
      <section className="hero rv">
        {d.bank.length === 0 ? (
          <>
            <h2>Your word bank is empty</h2>
            <p className="hnote">Finish a lesson, and its words and terms come back here as flashcards.</p>
            <button className="cta" onClick={() => d.go("learn")}>
              Go to lessons
            </button>
          </>
        ) : d.due.length ? (
          <>
            <p className="eyebrow">Daily review</p>
            <h2>
              {d.due.length} {d.due.length === 1 ? "card" : "cards"} to review
            </h2>
            <p className="hnote">Each card shows a word's meaning and its job. Cards you know come back later: 1, 2, 4, 7, 14, then 30 days.</p>
            <button className="cta" onClick={d.review}>
              Start review · {Math.max(1, Math.round(d.due.length / 4))} min
            </button>
          </>
        ) : (
          <>
            <p className="eyebrow">Daily review</p>
            <h2>All caught up</h2>
            <p className="hnote">Your {d.bank.length} cards come back when it's time. A new lesson adds more.</p>
          </>
        )}
      </section>
      <WordBankBody done={d.done} manifest={d.manifest} base={d.base} />
    </>
  );
}

const SWITCHES: [keyof Settings, string, string][] = [
  ["soundEffects", "Sound effects", "Sounds for right and wrong answers"],
  ["haptics", "Vibration", "A light buzz on taps and answers"],
  ["autoplayVoice", "Play the voice automatically", "When listening, it starts as a card opens"],
  ["waitForTeacher", "Let the teacher finish", "When listening, Continue waits until the voice ends"],
];

export function ProfilePage(d: Data) {
  const s = useSettings();
  const a = d.qid.account;
  const daysLearned = d.st.total;
  return (
    <>
      <Header title="Profile" />
      <section className="card acct">
        {a ? (
          <>
            <span className="avatar" aria-hidden="true">
              {(a.firstName || "Q").slice(0, 1).toUpperCase()}
            </span>
            <span className="who">
              <b>{a.firstName ? `${a.firstName} ${a.lastName}`.trim() : "Signed in"}</b>
              <small>Signed in with Quran ID{a.env === "prelive" ? " (test environment)" : ""}. Your progress is saved on this device.</small>
            </span>
            <button className="link" onClick={signOut}>
              Sign out
            </button>
          </>
        ) : d.qid.available ? (
          <>
            <span className="who">
              <b>Quran ID</b>
              <small>
                {d.qid.env === "prelive"
                  ? "Optional. For now this uses Quran ID's test environment (pre-live) while Quran Foundation reviews the app."
                  : "Optional. One free account for Quran apps, from Quran Foundation."}
              </small>
            </span>
            <button className="qid" onClick={() => void signIn()}>
              Sign in with Quran ID
            </button>
          </>
        ) : (
          <span className="who">
            <b>Quran ID</b>
            <small>Sign-in with Quran Foundation's free account opens as soon as Quran Foundation approves the app. Everything works without it: your progress is saved on this device.</small>
          </span>
        )}
      </section>

      <h3 className="sech">Your progress</h3>
      <section className="card">
        <div className="stats">
          <span>
            <b>
              {d.done.size}
              <i>/{d.lessons.length}</i>
            </b>
            lessons
          </span>
          <span>
            <b>
              {d.lit.size}
              <i>/{TOTAL_WORDS}</i>
            </b>
            salah words
          </span>
          <span>
            <b>{d.bank.length}</b>
            cards
          </span>
          <span>
            <b>{daysLearned}</b>
            {daysLearned === 1 ? "day" : "days"} learned
          </span>
        </div>
        <div className="streak">
          <span>
            <b>{d.st.days}</b> {d.st.days === 1 ? "day" : "days"} in a row
            <small>A lesson or a review counts. Missing a day is fine.</small>
          </span>
          <ol>
            {d.st.week.map((w, k) => (
              <li key={k} className={`${w.done ? "on" : ""}${w.isToday ? " now" : ""}`}>
                <i />
                {w.label}
              </li>
            ))}
          </ol>
        </div>
      </section>

      <h3 className="sech">Settings</h3>
      <section className="card list">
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
      </section>

      <h3 className="sech">About</h3>
      <section className="card about2">
        <p>
          <b>Maani Arabic</b> teaches the grammar of the Quran the classical way, in 3-minute lessons built on the ayahs you pray.
        </p>
        <p className="credit">
          Quran data provided by Quran Foundation (quran.com): Uthmani text (Ḥafṣ) and the Sahih International translation. Lessons draw on classical
          public-domain grammar works; the teacher's voice and the tutor are AI.
        </p>
        <p className="links">
          <a href={`${import.meta.env.BASE_URL}privacy.html`}>Privacy</a>
          <a href={`${import.meta.env.BASE_URL}terms.html`}>Terms</a>
          <a href="https://maani.tech" target="_blank" rel="noreferrer">
            Maani
          </a>
        </p>
      </section>
    </>
  );
}
