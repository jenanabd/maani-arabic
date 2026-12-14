/**
 * Daily review (flashcards) and the word bank with key takeaways [Kano must-haves, app-plan.md §7].
 * Everything stays on this device, like lesson progress.
 */
import type { BundledLesson, Manifest } from "@maani-arabic/content";
import { useEffect, useMemo, useState } from "react";
import { cue } from "./lib/feedback";
import { Ar, Rich } from "./lib/Rich";
import { recordToday } from "./lib/streak";
import { dueItems, grade, ITEMS, roleLabel, unlocked, whenDue, type Item } from "./lib/wordbank";

type Props = { done: Set<string>; manifest: Manifest; onExit: () => void };

const lessonName = (m: Manifest, id: string) => {
  const e = m.lessons.find((l) => l.id === id);
  return e ? `${e.course ? `Lesson ${e.course.lesson}: ` : ""}${e.title}` : id;
};

function Back({ it, done, manifest }: { it: Item; done: Set<string>; manifest: Manifest }) {
  const role = roleLabel(it.role, done);
  return (
    <div className="fcb">
      <p className="fcm">
        <Rich text={it.back} />
      </p>
      {role && <p className={`fcr r-${it.role}`}>{role}</p>}
      {it.note && (
        <p className="fcn">
          <Rich text={it.note} />
        </p>
      )}
      <p className="fcl">From {lessonName(manifest, it.lesson)}</p>
    </div>
  );
}

export function ReviewSession({ done, manifest, onExit }: Props) {
  // The session's cards are fixed when it opens; a "Not yet" card comes back once at the end.
  const [queue, setQueue] = useState<Item[]>(() => dueItems(done));
  const [i, setI] = useState(0);
  const [open, setOpen] = useState(false);
  const [knew, setKnew] = useState(0);
  const [again, setAgain] = useState<Set<string>>(new Set());
  const total = useMemo(() => queue.length - again.size, [queue.length, again.size]);
  const it: Item | undefined = queue[i];
  const finished = queue.length > 0 && !it;

  useEffect(() => {
    if (finished) {
      recordToday();
      cue("lessonDone");
    }
  }, [finished]);

  const answer = (k: boolean) => {
    if (!it) return;
    grade(it.id, k);
    cue(k ? "right" : "tap");
    if (k && !again.has(it.id)) setKnew((n) => n + 1);
    if (!k && !again.has(it.id)) {
      setAgain(new Set(again).add(it.id));
      setQueue([...queue, it]);
    }
    setOpen(false);
    setI(i + 1);
  };

  const tomorrow = unlocked(done).filter((x) => whenDue(x.id) === "Tomorrow").length;

  return (
    <div className="app">
      <div className="top">
        <div className="row">
          <button className="brand" onClick={onExit} aria-label="Back to the path">
            ‹ Daily review
          </button>
          {!finished && queue.length > 0 && (
            <span className="count">
              {Math.min(i + 1, queue.length)} of {queue.length}
            </span>
          )}
        </div>
        <div className="bar" aria-hidden="true" style={{ gridTemplateColumns: "1fr" }}>
          <i>
            <b style={{ width: `${queue.length ? Math.round((Math.min(i, queue.length) / queue.length) * 100) : 0}%` }} />
          </i>
        </div>
      </div>
      <div className="screen" aria-live="polite">
        <div className="inner">
          {queue.length === 0 ? (
            <div className="rvend">
              <h2>Nothing to review today</h2>
              <p className="calm">Your cards come back when it's time. Finish a lesson to add new ones.</p>
            </div>
          ) : !it ? (
            <div className="rvend">
              <div className="medal">✓</div>
              <h2>Review done</h2>
              <p className="calm">
                You knew {knew} of {total} straight away. {tomorrow ? `${tomorrow} ${tomorrow === 1 ? "card comes" : "cards come"} back tomorrow.` : "Well done."}
              </p>
              <p className="calm">It counts for today, just like a lesson.</p>
            </div>
          ) : (
            <>
              <p className="calm">{it.kind === "term" ? "What does this term mean?" : "What does this word mean, and what's its job?"}</p>
              <button className={`fc${open ? " open" : ""}`} onClick={() => !open && (cue("tap"), setOpen(true))} aria-expanded={open}>
                <Ar className="fca">{it.ar}</Ar>
                {it.latin && <span className="fclat">{it.latin}</span>}
                {!open && <span className="fchint">Tap to see the answer</span>}
              </button>
              {open && <Back it={it} done={done} manifest={manifest} />}
            </>
          )}
        </div>
      </div>
      <div className="nav">
        {!it ? (
          <button className="go" onClick={onExit}>
            Back to the path
          </button>
        ) : open ? (
          <>
            <button onClick={() => answer(false)}>Not yet</button>
            <button className="go" onClick={() => answer(true)}>
              I knew it
            </button>
          </>
        ) : (
          <button className="go" onClick={() => (cue("tap"), setOpen(true))}>
            Show the answer
          </button>
        )}
      </div>
    </div>
  );
}

/** The word bank and key takeaways, as a section of the Review tab. */
export function WordBankBody({ done, manifest, base }: { done: Set<string>; manifest: Manifest; base: string }) {
  const [tab, setTab] = useState<"words" | "takeaways">("words");
  const [lessons, setLessons] = useState<BundledLesson[] | null>(null);
  const items = unlocked(done);
  const ids = manifest.lessons.filter((l) => done.has(l.id)).map((l) => l.id).join(",");

  useEffect(() => {
    if (tab !== "takeaways" || lessons) return;
    const want = ids ? ids.split(",") : [];
    Promise.all(want.map((id) => fetch(`${base}/lessons/${id}.json`).then((r) => r.json() as Promise<BundledLesson>))).then(setLessons, () => setLessons([]));
  }, [tab, lessons, ids, base]);

  return (
    <section className="wbs" aria-label="Word bank and key takeaways">
      <div className="seg" role="tablist">
        <button role="tab" aria-selected={tab === "words"} onClick={() => setTab("words")}>
          Word bank · {items.length}
        </button>
        <button role="tab" aria-selected={tab === "takeaways"} onClick={() => setTab("takeaways")}>
          Key takeaways
        </button>
      </div>
      {tab === "words" ? (
        <>
          {items.length > 0 && (
            <ul className="wb card">
              {items.map((it) => {
                const role = roleLabel(it.role, done);
                return (
                  <li key={it.id}>
                    <Ar className="wba">{it.ar}</Ar>
                    <span>
                      <b>
                        {it.latin ? `${it.latin}: ` : ""}
                        <Rich text={it.back} />
                      </b>
                      <small>
                        {role ? `${role} · ` : ""}
                        {whenDue(it.id)}
                      </small>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
          {items.length < ITEMS.length && (
            <p className="hint">
              {items.length ? `${ITEMS.length - items.length} more unlock as you learn.` : "Finish a lesson, and its words and terms appear here."}
            </p>
          )}
        </>
      ) : !lessons ? (
        <p className="hint">Loading…</p>
      ) : lessons.length === 0 ? (
        <p className="hint">Finish a lesson, and its key takeaways appear here.</p>
      ) : (
        lessons.map((L) => (
          <section key={L.id} className="inls tk">
            <span>{lessonName(manifest, L.id)}</span>
            <ul>
              {L.cards
                .filter((c) => c.takeaway)
                .map((c, k) => (
                  <li key={k}>
                    <Rich text={c.takeaway!} />
                  </li>
                ))}
            </ul>
          </section>
        ))
      )}
    </section>
  );
}
