/** The lesson player: one idea per card, the teacher's voice (or full reading text) on every card, feedback always in view. */
import type { BundledLesson, Card } from "@maani-arabic/content";
import { useEffect, useMemo, useRef, useState } from "react";
import { cue, type Cue } from "../lib/feedback";
import { Rich } from "../lib/Rich";
import { reducedMotion, useSettings } from "../lib/settings";
import { track } from "../lib/track";
import { context, SUGGESTIONS, tutorError, useTutor, type Msg, type Sample } from "../lib/tutor";
import { BuildBody, ChallengeBody, CompareBody, FillBody, IntroBody, MatchBody, MissingBody, OrderBody, PatternBody, QuizBody, SortBody, SplitBody, SpotBody, TapBody, TilesBody } from "./Cards";
import { complete, score, stageProgress, step, type Action, type LessonState } from "./state";
import { useTeacherVoice } from "./useTeacherVoice";

const OUT_CUE: Record<string, Cue | null> = { right: "right", wrong: "wrong", open: "open", move: null, none: null };

export type PlayerProps = {
  lesson: BundledLesson;
  /** Base URL for the lesson's language folder (audio paths are relative to it). */
  base: string;
  initial: LessonState;
  onSave: (s: LessonState) => void;
  onComplete: (r: { right: number; total: number }) => void;
  onExit: () => void;
  nextLabel?: string | undefined;
  onNext?: (() => void) | undefined;
};

export function Player({ lesson: L, base, initial, onSave, onComplete, onExit, nextLabel, onNext }: PlayerProps) {
  const [st, setSt] = useState(initial);
  const [just, setJust] = useState("");
  const [sheet, setSheet] = useState(false);
  const [ask, setAsk] = useState(false);
  const tutor = useTutor();
  const settings = useSettings();
  const c = L.cards[st.i]!;
  const isDone = c.type === "done";
  const audioPath = L.audio[String(st.i)];
  const voice = useTeacherVoice(audioPath ? `${base}/${audioPath}` : undefined, `${L.id}:${st.i}`);
  const lessonHasVoice = Object.keys(L.audio).length > 0;
  // Read mode, or a card with no recording: the teacher's explanation is shown as text.
  const reading = settings.lessonMode === "read" || !voice.available;
  const screenRef = useRef<HTMLDivElement>(null);
  /** Set by an answer: after the render, bring the newest feedback into view (Read mode can be taller than the screen). */
  const followRef = useRef(false);
  const sheetCloseRef = useRef<HTMLButtonElement>(null);
  const srcBtnRef = useRef<HTMLButtonElement>(null);

  const ev = (name: string, extra: Record<string, string | number | boolean | null> = {}) =>
    track(name, { lessonId: L.id, contentVersion: L.contentVersion, card: st.i, cardType: c.type, ...extra });

  useEffect(() => {
    ev("lesson_started", { resumed: st.i > 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [L.id]);

  const act = (a: Action) => {
    const r = step(L, st, a);
    if (r.s === st) return;
    setSt(r.s);
    onSave(r.s);
    const k = OUT_CUE[r.out];
    if (k) cue(k);
    if (r.out === "right" || r.out === "wrong") ev("answer", { correct: r.out === "right" });
    setJust(a.t === "openTile" ? `t${a.k}` : a.t === "spot" ? `s${a.k}` : a.t === "go" || a.t === "restart" ? "" : "x");
    followRef.current = a.t !== "go" && a.t !== "restart";
    if (a.t === "go" || a.t === "restart") {
      screenRef.current?.scrollTo?.({ top: 0 });
      const nc = L.cards[r.s.i]!;
      if (nc.type === "done") {
        const sc = score(r.s);
        cue("lessonDone");
        setJust("done");
        ev("lesson_completed", { right: sc.right, total: sc.total });
        onComplete(sc);
      }
    }
  };

  const canGo = complete(c, st.ans[st.i]);
  const waiting = settings.waitForTeacher && !voice.finished && !voice.muted;
  const progress = useMemo(() => stageProgress(L, st), [L, st]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAsk(false);
        return setSheet(false);
      }
      if (sheet || ask || (e.target as Element | null)?.closest?.("button")) return;
      if (e.key === "ArrowRight" && canGo && !waiting) act({ t: "go", d: 1 });
      if (e.key === "ArrowLeft") act({ t: "go", d: -1 });
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    if (sheet) sheetCloseRef.current?.focus();
  }, [sheet]);

  useEffect(() => {
    if (!followRef.current) return;
    followRef.current = false;
    const id = requestAnimationFrame(() => {
      const last = [...(screenRef.current?.querySelectorAll(".key, .fb, .pop, .big") ?? [])].at(-1);
      last?.scrollIntoView?.({ block: "nearest", behavior: reducedMotion(settings) ? "auto" : "smooth" });
    });
    return () => cancelAnimationFrame(id);
  }, [st, settings]);

  const hasSources = !!(c.sources?.length || c.quote || isDone);
  const nextText = isDone ? (onNext ? (nextLabel ?? "Next lesson") : "Back to the path") : L.cards[st.i + 1]?.type === "done" ? "Finish" : "Continue";

  return (
    <div className="app">
      <div className="top">
        <div className="row">
          <button className="brand" onClick={onExit} aria-label="Back to the path">
            ‹ {L.title}
          </button>
          <span className="rt">
            {hasSources && (
              <button ref={srcBtnRef} className="srcbtn" onClick={() => setSheet(true)}>
                Sources
              </button>
            )}
            <span className="count">{isDone ? "Done" : `${st.i + 1} of ${L.cards.length - 1}`}</span>
            {lessonHasVoice && (
              <button
                className={`mute mode${voice.blocked && !voice.muted ? " wait" : ""}`}
                data-voice-toggle
                aria-label={voice.muted ? "Reading. Switch to listening (AI voice)" : "Listening (AI voice). Switch to reading"}
                title={voice.muted ? "Reading · tap to listen" : "Listening (AI voice) · tap to read"}
                onClick={voice.toggle}
              >
                {voice.muted ? <BookIcon /> : <SpeakerIcon off={false} />}
                <span>{voice.muted ? "Read" : "Listen"}</span>
              </button>
            )}
          </span>
        </div>
        <div className="bar" aria-hidden="true" style={{ gridTemplateColumns: `repeat(${L.stages.length},1fr)` }}>
          {progress.map((p, i) => (
            <i key={i}>
              <b style={{ width: `${Math.round(p * 100)}%` }} />
            </i>
          ))}
        </div>
        <div className="stage">
          Stage {c.stage + 1} of {L.stages.length} · <b>{L.stages[c.stage]}</b>
        </div>
      </div>

      <div className="screen" ref={screenRef} aria-live="polite">
        <div className="inner">
          {isDone ? <Done c={c} st={st} burst={just === "done"} /> : <CardView c={c} st={st} just={just} act={act} ayahs={L.ayahs} reading={reading} />}
          {tutor && !isDone && (
            <button className="askbtn" onClick={() => setAsk(true)}>
              Question about this card? <b>Ask the tutor</b>
            </button>
          )}
        </div>
      </div>

      <div className="nav">
        <button
          onClick={() => (isDone ? act({ t: "restart" }) : act({ t: "go", d: -1 }))}
          disabled={!isDone && st.i === 0}
        >
          {isDone ? "Repeat" : "Back"}
        </button>
        <button
          className={`go${voice.finished && canGo && !isDone ? " ready" : ""}`}
          disabled={!isDone && (!canGo || waiting)}
          onClick={() => {
            if (!isDone) return act({ t: "go", d: 1 });
            if (onNext) onNext();
            else onExit();
          }}
        >
          {waiting && canGo ? "Listening…" : nextText}
        </button>
      </div>

      {ask && tutor && (
        <Tutor
          key={st.i}
          sample={tutor}
          ctx={context(L, c, canGo)}
          onClose={() => setAsk(false)}
          onAsk={(q) => ev("tutor_asked", { suggested: SUGGESTIONS.includes(q) })}
        />
      )}

      {sheet && (
        <div className="sheet" onClick={(e) => e.target === e.currentTarget && setSheet(false)}>
          <div className="sh" role="dialog" aria-modal="true" aria-labelledby="shT">
            <div className="shh">
              <b id="shT">{isDone ? "About this lesson" : "Where this comes from"}</b>
              <button
                ref={sheetCloseRef}
                className="link"
                onClick={() => {
                  setSheet(false);
                  srcBtnRef.current?.focus();
                }}
              >
                Close
              </button>
            </div>
            <Sources L={L} c={c} />
          </div>
        </div>
      )}
    </div>
  );
}

function CardView({
  c,
  st,
  just,
  act,
  ayahs,
  reading,
}: {
  c: Card;
  st: LessonState;
  just: string;
  act: (a: Action) => void;
  ayahs: BundledLesson["ayahs"];
  reading: boolean;
}) {
  const a = st.ans[st.i] ?? {};
  const p = { a, just, act, ayahs };
  return (
    <>
      <h2>
        <Rich text={c.title} />
      </h2>
      {c.calm && (
        <p className="calm">
          <Rich text={c.calm} />
        </p>
      )}
      {reading &&
        c.teach &&
        c.type !== "intro" && // the intro card shows its text itself, in both modes
        // Full until the card is answered; then it folds to one line, leaving room for the feedback.
        (complete(c, a) ? (
          <details className="teach folded">
            <summary>Teacher's note</summary>
            <Rich text={c.teach} />
          </details>
        ) : (
          <p className="teach">
            <Rich text={c.teach} />
          </p>
        ))}
      {c.type === "intro" && <IntroBody c={c} {...p} />}
      {c.type === "tap" && <TapBody c={c} {...p} />}
      {c.type === "tiles" && <TilesBody c={c} {...p} />}
      {c.type === "build" && <BuildBody c={c} {...p} />}
      {c.type === "split" && <SplitBody c={c} {...p} />}
      {c.type === "quiz" && <QuizBody c={c} {...p} />}
      {c.type === "compare" && <CompareBody c={c} {...p} />}
      {c.type === "sort" && <SortBody c={c} {...p} />}
      {c.type === "challenge" && <ChallengeBody c={c} {...p} />}
      {c.type === "fill" && <FillBody c={c} {...p} />}
      {c.type === "match" && <MatchBody c={c} {...p} i={st.i} />}
      {c.type === "order" && <OrderBody c={c} {...p} i={st.i} />}
      {c.type === "pattern" && <PatternBody c={c} {...p} />}
      {c.type === "missing" && <MissingBody c={c} {...p} />}
      {c.type === "spot" && <SpotBody c={c} {...p} />}
    </>
  );
}

function Done({ c, st, burst }: { c: Extract<Card, { type: "done" }>; st: LessonState; burst: boolean }) {
  const sc = score(st);
  return (
    <div className="done">
      <div className="medal" aria-hidden="true">
        {burst &&
          Array.from({ length: 16 }, (_, k) => (
            <i key={k} style={{ ["--a" as string]: `${k * 22.5}deg`, ["--d" as string]: `${58 + (k % 3) * 16}px` }} />
          ))}
        ✓
      </div>
      <h2>
        <Rich text={c.title} />
      </h2>
      <p>
        <Rich text={c.body} />
      </p>
      {sc.total > 0 && (
        <p className="score">
          {sc.right} of {sc.total} right first time
        </p>
      )}
      <div className="key pop">
        <span>In your next prayer</span>
        <p>
          <Rich text={c.prayer} />
        </p>
      </div>
      <p>
        <Rich text={c.next} />
      </p>
    </div>
  );
}

function Sources({ L, c }: { L: BundledLesson; c: Card }) {
  if (c.type === "done")
    return (
      <>
        <p>
          A lesson from Maani, written with AI help from the classical sources below and checked by Maani's founder. Quran text: Uthmani
          script (Ḥafṣ). Translation: Sahih International. Quran data provided by Quran Foundation (quran.com). The teacher's voice is AI-generated (Gemini).
        </p>
        <ul>
          {Object.entries(L.sources).map(([k, s]) => (
            <li key={k}>{s}</li>
          ))}
        </ul>
      </>
    );
  const ay = c.type === "tap" ? L.ayahs[c.ayah] : undefined;
  return (
    <>
      {c.quote && (
        <p className="qt">
          <span className="ar" lang="ar" dir="rtl" translate="no">
            {c.quote.ar}
          </span>
          <Rich text={c.quote.en} />
        </p>
      )}
      <ul>
        {(c.sources ?? []).map((k) => (
          <li key={k}>{L.sources[k]}</li>
        ))}
        {ay && c.type === "tap" && (
          <li>
            Meanings under the words: Maani's own short wording, checked against quran.com's word-by-word. Full translation of {ay.name}{" "}
            {c.ayah} (Sahih International, via quran.com): “{ay.en}”
          </li>
        )}
      </ul>
    </>
  );
}

function BookIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M4 5.5C4 4.7 4.7 4 5.5 4H11v15H5.5c-.8 0-1.5.5-1.5 1V5.5zM20 5.5c0-.8-.7-1.5-1.5-1.5H13v15h5.5c.8 0 1.5.5 1.5 1V5.5z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SpeakerIcon({ off }: { off: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M4 9v6h4l5 4V5L8 9H4z" />
      {off ? (
        <path d="M16.5 9.5l5 5M21.5 9.5l-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      ) : (
        <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      )}
    </svg>
  );
}

/** The tutor sheet: suggested questions, a free question, and the answer, streamed. One short conversation per card. */
function Tutor({ sample, ctx, onClose, onAsk }: { sample: Sample; ctx: string; onClose: () => void; onAsk: (q: string) => void }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [live, setLive] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const closeRef = useRef<HTMLButtonElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
  }, []);
  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [msgs, live]);

  const send = async (q: string) => {
    const question = q.trim().slice(0, 500);
    if (!question || busy) return;
    onAsk(question);
    const history: Msg[] = [...msgs, { role: "user", content: question }];
    setMsgs(history);
    setDraft("");
    setErr("");
    setBusy(true);
    setLive("");
    // The first message carries the lesson and card; follow-ups keep the thread.
    const input: Msg[] = history.map((m, i) => (i === 0 ? { role: "user", content: `${ctx}\n\nLEARNER'S QUESTION: ${m.content}` } : m));
    try {
      const r = await sample(input, { onText: ({ text }) => setLive(text), modelTier: "default", cache: false });
      setMsgs([...history, { role: "assistant", content: r.text.trim() }]);
    } catch (e) {
      setErr(tutorError(e));
      setMsgs(msgs);
      setDraft(question);
    } finally {
      setLive("");
      setBusy(false);
    }
  };

  return (
    <div className="sheet" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sh tu" role="dialog" aria-modal="true" aria-labelledby="tuT">
        <div className="shh">
          <b id="tuT">Ask the tutor</b>
          <button ref={closeRef} className="link" onClick={onClose}>
            Close
          </button>
        </div>
        <p className="tunote">AI answers about this card. They can be wrong: check anything important with a teacher.</p>
        <div className="tulog" aria-live="polite">
          {msgs.map((m, i) => (
            <p key={i} className={m.role === "user" ? "tuq" : "tua"}>
              {m.role === "user" ? m.content : <Rich text={m.content} />}
            </p>
          ))}
          {busy && <p className="tua">{live ? <Rich text={live} /> : "Thinking…"}</p>}
          {err && <p className="fb">{err}</p>}
          <div ref={endRef} />
        </div>
        {!msgs.length && !busy && (
          <div className="chips">
            {SUGGESTIONS.map((q) => (
              <button key={q} className="chip" onClick={() => void send(q)}>
                {q}
              </button>
            ))}
          </div>
        )}
        <form
          className="tuin"
          onSubmit={(e) => {
            e.preventDefault();
            void send(draft);
          }}
        >
          <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Ask in any language…" aria-label="Your question" maxLength={500} disabled={busy} />
          <button type="submit" disabled={busy || !draft.trim()}>
            Ask
          </button>
        </form>
      </div>
    </div>
  );
}
