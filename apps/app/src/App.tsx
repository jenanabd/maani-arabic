/**
 * App shell: four tabs (Today, Learn, Review, Profile; see Pages.tsx) with a bottom tab bar, and two full-screen
 * views that open over them: the lesson player and a review session. Tabs live in the URL hash (#/learn), so the
 * browser's back button and links work. Progress stays on this device.
 */
import type { BundledLesson, Manifest } from "@maani-arabic/content";
import { useEffect, useRef, useState } from "react";
import { litWords } from "./lib/fatiha";
import { getAll, markComplete, progressKey, resumeState, saveState } from "./lib/progress";
import { useQuranId } from "./lib/quranid";
import { setSetting, useSettings, type Settings } from "./lib/settings";
import { recordToday, streak } from "./lib/streak";
import { dueItems, unlocked } from "./lib/wordbank";
import { LearnPage, ProfilePage, ReviewPage, TABS, TodayPage, type Data, type Tab } from "./Pages";
import { Player } from "./player/Player";
import { ReviewSession } from "./Review";

const LANG = "en";
const BASE = `${import.meta.env.BASE_URL}content/${LANG}`;

async function getJson<T>(url: string): Promise<T> {
  const r = await fetch(url, { cache: "no-cache" });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return (await r.json()) as T;
}

const readTab = (): Tab => {
  const h = location.hash.replace(/^#\/?/, "");
  return TABS.some((t) => t.id === h) ? (h as Tab) : "today";
};

function useTab(): [Tab, (t: Tab) => void] {
  const [tab, setTab] = useState<Tab>(readTab);
  useEffect(() => {
    const on = () => setTab(readTab());
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return [
    tab,
    (t) => {
      if (t !== readTab()) location.hash = `/${t}`;
      setTab(t);
    },
  ];
}

export function App() {
  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<BundledLesson | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [tab, go] = useTab();
  const [, bump] = useState(0);
  const settings = useSettings();
  const qid = useQuranId();
  const screenRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getJson<Manifest>(`${BASE}/index.json`).then(setManifest, (e: Error) => setError(e.message));
  }, []);
  useEffect(() => {
    screenRef.current?.scrollTo?.({ top: 0 });
  }, [tab]);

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
  const key = (id: string) => progressKey(LANG, id);
  const isDone = (id: string) => prog[key(id)]?.status === "completed";
  const done = new Set(lessons.filter((l) => isDone(l.id)).map((l) => l.id));

  if (reviewing && manifest)
    return (
      <ReviewSession
        done={done}
        manifest={manifest}
        onExit={() => {
          setReviewing(false);
          bump((n) => n + 1);
        }}
      />
    );

  const next = lessons.find((l) => !isDone(l.id));
  const due = dueItems(done);
  const data: Data | null = manifest && {
    manifest,
    lessons,
    prog,
    pkey: key,
    done,
    next,
    nextStarted: !!(next && prog[key(next.id)]),
    lit: litWords(done),
    st: streak(),
    bank: unlocked(done),
    due,
    qid,
    start: (id) => void start(id),
    review: () => setReviewing(true),
    go,
    base: BASE,
  };
  const Page = { today: TodayPage, learn: LearnPage, review: ReviewPage, profile: ProfilePage }[tab];

  return (
    <div className="app tabbed">
      <div className="screen" ref={screenRef}>
        <div className="inner">
          {error && <p className="fb">Couldn't load lessons ({error}). Check your connection and try again.</p>}
          {!manifest && !error && <p className="hint">Loading…</p>}
          {qid.note && (
            <p className="fb" role="alert">
              {qid.note}{" "}
              <button className="link" onClick={qid.dismiss}>
                OK
              </button>
            </p>
          )}
          {data && <Page {...data} />}
        </div>
      </div>
      <nav className="tabbar" aria-label="Main">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? "on" : undefined} aria-current={tab === t.id ? "page" : undefined} onClick={() => go(t.id)}>
            {t.icon}
            <span>{t.label}</span>
            {t.id === "review" && due.length > 0 && (
              <em className="badge" aria-label={`${due.length} due`}>
                {due.length}
              </em>
            )}
          </button>
        ))}
      </nav>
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
          <p className="eyebrow">Maani Arabic</p>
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
