/** One component per card type. Ported from the v2 player; same look and rules. */
import type { Ayahs, Card, Question, Role } from "@maani-arabic/content";
import { Ar, Rich } from "../lib/Rich";
import { complete, shuffled, solved, type Action, type CardAns } from "./state";

type P<T extends Card["type"]> = {
  c: Extract<Card, { type: T }>;
  a: CardAns;
  just: string;
  act: (a: Action) => void;
  ayahs: Ayahs;
};

const pop = (on: boolean) => (on ? " pop" : "");

function Key({ text, label = "Key takeaway" }: { text?: string | undefined; label?: string }) {
  if (!text) return null;
  return (
    <div className="key pop">
      <span>{label}</span>
      <p>
        <Rich text={text} />
      </p>
    </div>
  );
}

/** What this lesson is about: always shown (it is the card), and spoken in Listen mode. */
export function IntroBody({ c }: P<"intro">) {
  return (
    <>
      <p className="about">
        <Rich text={c.teach} />
      </p>
      <div className="inls">
        <span>In this lesson</span>
        <ul>
          {c.points.map((t, j) => (
            <li key={j}>
              <Rich text={t} />
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

function Quiz({ q, tried = [], onPick, just }: { q: Question; tried?: number[] | undefined; onPick: (k: number) => void; just: boolean }) {
  const done = solved(q, tried);
  const last = tried[tried.length - 1];
  const two = q.options.length === 2 && q.options.every((o) => o.role);
  return (
    <>
      <p className="q">
        <Rich text={q.q} />
      </p>
      {q.ar && (
        <div className="qar" lang="ar" dir="rtl" translate="no">
          {q.ar}
        </div>
      )}
      <div className={`opts${two ? " two" : ""}`}>
        {q.options.map((o, k) => {
          // Options stay neutral until answered: no colour hints [F, 2026-12-09].
          const cl = tried.includes(k) ? (o.ok ? " ok" : " no") : "";
          return (
            <button key={k} className={`opt${o.role ? " ctr" : ""}${cl}`} disabled={done} onClick={() => onPick(k)}>
              <span>{o.t}</span>
              {o.ar && <Ar>{o.ar}</Ar>}
            </button>
          );
        })}
      </div>
      {last != null && (
        <div className={`fb${q.options[last]!.ok ? " good" : ""}${pop(just)}`} role="status">
          <Rich text={q.options[last]!.fb} />
        </div>
      )}
    </>
  );
}

export function TapBody({ c, a, just, act, ayahs }: P<"tap">) {
  const ay = ayahs[c.ayah]!;
  const words = ay.ar.split(" ");
  const found = a.found ?? [];
  const all = complete(c, a);
  const role = c.role ?? "ism";
  return (
    <>
      <div className="aw" lang="ar" dir="rtl" translate="no">
        {words.map((w, k) => (
          <button
            key={k}
            className={`w${found.includes(k) ? ` r-${role}` : ""}`}
            aria-label={`word ${k + 1}: ${ay.wbw[k]}`}
            disabled={all}
            onClick={() => act({ t: "tapWord", k })}
          >
            {w}
            <small className="wg" lang="en" dir="ltr">
              {ay.wbw[k]}
            </small>
          </button>
        ))}
      </div>
      <p className="tr">
        <span className="ref">
          {ay.name} {c.ayah}
        </span>
      </p>
      {!all ? (
        <>
          <p className="prompt">
            <Rich text={c.prompt} />
          </p>
          {a.miss != null ? (
            <p className={`hint${pop(!!just)}`} role="status">
              <Rich text={c.fb?.[String(a.miss)] ?? "Not that one. Look again."} />
            </p>
          ) : found.length ? (
            <p className={`hint${pop(!!just)}`} role="status">
              Yes! {found.length} of {c.targets.length} found.
            </p>
          ) : null}
        </>
      ) : (
        <div className={pop(!!just)}>
          <span className={`chip r-${role}`}>{c.label}</span>
          <p>
            <Rich text={c.reveal} />
          </p>
          <Key text={c.takeaway} />
        </div>
      )}
    </>
  );
}

export function TilesBody({ c, a, just, act }: P<"tiles">) {
  const seen = a.seen ?? [];
  return (
    <>
      <p className="prompt">
        <Rich text={c.prompt} />
      </p>
      <div className="tiles">
        {c.tiles.map((x, k) => {
          const o = seen.includes(k);
          return (
            <button key={k} className={`tile r-${x.role}${pop(o && just === `t${k}`)}`} aria-expanded={o} onClick={() => act({ t: "openTile", k })}>
              <b>{x.name}</b>
              <Ar>{x.ar}</Ar>
              {o ? (
                <>
                  <small className="m">{x.mean}</small>
                  <small>{x.en}</small>
                  {x.note && <small className="nt">{x.note}</small>}
                </>
              ) : (
                <small className="nt">Tap to open</small>
              )}
            </button>
          );
        })}
      </div>
      {seen.length === c.tiles.length && <Key text={c.takeaway} />}
    </>
  );
}

function Phrase({ x, cls = "" }: { x: { parts: { ar: string; role: Role }[]; en: string }; cls?: string }) {
  return (
    <div className={`big${cls}`}>
      <div className="phr" lang="ar" dir="rtl" translate="no">
        {x.parts.map((p, i) => (
          <span key={i} className={`t-${p.role}`}>
            {i ? " " : ""}
            {p.ar}
          </span>
        ))}
      </div>
      <small className="ben">{x.en}</small>
    </div>
  );
}

export function BuildBody({ c, a, just, act }: P<"build">) {
  if (!a.open)
    return (
      <>
        <Phrase x={c.from} />
        <div className="big">
          <button className="act" onClick={() => act({ t: "reveal" })}>
            {c.button}
          </button>
        </div>
      </>
    );
  return (
    <>
      <div className="faded">
        <Phrase x={c.from} />
      </div>
      <div className="arrow" aria-hidden="true">
        ↓
      </div>
      <Phrase x={c.to} cls={pop(!!just)} />
      <p className={pop(!!just)}>
        <Rich text={c.reveal} />
      </p>
      <Key text={c.takeaway} />
    </>
  );
}

export function SplitBody({ c, a, just, act }: P<"split">) {
  if (!a.open)
    return (
      <>
        <div className="big">
          <div className="whole" lang="ar" dir="rtl" translate="no">
            {c.whole}
          </div>
        </div>
        <div className="big">
          <button className="act" onClick={() => act({ t: "reveal" })}>
            {c.button}
          </button>
        </div>
      </>
    );
  return (
    <>
      <div className="big parts">
        {c.parts.map((p, i) => (
          <div key={i} className={`part${pop(!!just)}`}>
            <div className={`whole r-${p.role}`} lang="ar" dir="rtl" translate="no">
              {p.ar}
            </div>
            <small className={`t-${p.role}`}>{p.label}</small>
          </div>
        ))}
      </div>
      <p className={pop(!!just)}>
        <Rich text={c.reveal} />
      </p>
      <Key text={c.takeaway} />
    </>
  );
}

export function QuizBody({ c, a, just, act }: P<"quiz">) {
  return (
    <>
      <Quiz q={c} tried={a.tried} just={!!just} onPick={(k) => act({ t: "pick", k })} />
      {solved(c, a.tried) && <Key text={c.takeaway} />}
    </>
  );
}

function Side({ s, cls = "" }: { s: { label: string; ar: string; en: string; note: string }; cls?: string }) {
  return (
    <div className={`cmp${cls}`}>
      <small>{s.label}</small>
      <Ar>{s.ar}</Ar>
      <div className="en">{s.en}</div>
      <div className="nt">{s.note}</div>
    </div>
  );
}

export function CompareBody({ c, a, just, act }: P<"compare">) {
  return (
    <>
      <Side s={c.first} />
      {!a.open ? (
        <div className="big">
          <button className="act" onClick={() => act({ t: "reveal" })}>
            {c.button}
          </button>
        </div>
      ) : (
        <>
          <Side s={c.second} cls={` q2${pop(!!just)}`} />
          {c.reveal && (
            <p className={pop(!!just)}>
              <Rich text={c.reveal} />
            </p>
          )}
          <Key text={c.takeaway} />
        </>
      )}
    </>
  );
}

const ROLE_NAME: Record<Role, [string, string]> = { ism: ["an", "ism"], harf: ["a", "ḥarf"], fiil: ["a", "fiʿl"] };
const isRole = (x: string): x is Role => x in ROLE_NAME;

export function SortBody({ c, a, just, act }: P<"sort">) {
  const sorted = a.sorted ?? [];
  const k = Math.min(a.k ?? 0, c.items.length - 1);
  const it = c.items[k]!;
  const picked = sorted[k];
  const buckets = c.buckets ?? [
    ["ism", "Ism · naming"],
    ["harf", "Ḥarf · linking"],
  ];
  const three = buckets.length > 2;
  /** Plain buckets ("words" / "grammar"): no role colours, and the item's line is the thing to sort. */
  const roles = buckets.every(([r]) => isRole(r));
  const tint = (r: string) => (roles ? ` r-${r}` : "");
  return (
    <>
      <div className="dots" aria-label={`${roles ? "word" : "item"} ${k + 1} of ${c.items.length}`}>
        {c.items.map((x, j) => (
          <i key={j} className={sorted[j] == null ? "" : sorted[j] === x.ans ? "y" : "n"} />
        ))}
      </div>
      <p className="prompt">
        <Rich text={c.prompt} />
      </p>
      <div className={`sortw${roles ? "" : " say"}`}>
        <div className={`whole${picked ? tint(it.ans) : ""}`} lang="ar" dir="rtl" translate="no">
          {it.ar}
        </div>
        <small>
          <Rich text={it.gloss} />
        </small>
      </div>
      <div className={`opts ${three ? "three" : "two"}`}>
        {buckets.map(([r, t]) => (
          <button
            key={r}
            className={`opt${roles ? tint(r) : " ctr"}${picked === r ? (r === it.ans ? " ok" : " no") : ""}`}
            data-b={r}
            disabled={picked != null}
            onClick={() => act({ t: "sort", bucket: r })}
          >
            {three ? (
              t.split(" · ").map((x, j) => (j ? <small key={j}>{x}</small> : <span key={j}>{x}</span>))
            ) : (
              t
            )}
          </button>
        ))}
      </div>
      {picked != null && (
        <>
          <div className={`fb${picked === it.ans ? " good" : ""}${pop(!!just)}`} role="status">
            {picked === it.ans ? (
              "Yes. "
            ) : isRole(it.ans) ? (
              <>
                It's {ROLE_NAME[it.ans][0]} <b className={`t-${it.ans}`}>{ROLE_NAME[it.ans][1]}</b>.{" "}
              </>
            ) : (
              "Not quite. "
            )}
            <Rich text={it.fb} />
          </div>
          {k < c.items.length - 1 ? (
            <div className="big">
              <button className="act" onClick={() => act({ t: "nextItem" })}>
                {roles ? "Next word" : "Next"}
              </button>
            </div>
          ) : (
            <>
              <p className="prompt pop">{c.reveal ? <Rich text={c.reveal} /> : `All ${c.items.length} sorted!`}</p>
              <Key text={c.takeaway} />
            </>
          )}
        </>
      )}
    </>
  );
}

export function ChallengeBody({ c, a, just, act }: P<"challenge">) {
  const k = a.k ?? 0;
  const q = c.qs[k]!;
  const tried = a.triedQ?.[k];
  return (
    <>
      <div className="dots" aria-label={`question ${k + 1} of ${c.qs.length}`}>
        {c.qs.map((x, j) => (
          <i key={j} className={j < k || solved(x, a.triedQ?.[j]) ? "y" : ""} />
        ))}
      </div>
      <Quiz key={k} q={q} tried={tried} just={!!just} onPick={(o) => act({ t: "pickQ", qi: k, k: o })} />
      {solved(q, tried) && k < c.qs.length - 1 && (
        <div className="big">
          <button className="act" onClick={() => act({ t: "nextItem" })}>
            Next question
          </button>
        </div>
      )}
    </>
  );
}

export function FillBody({ c, a, just, act }: P<"fill">) {
  const done = solved(c, a.tried);
  const answer = c.options[c.options.findIndex((o) => o.ok)]!.ar!;
  const [right, left] = c.text.split("___") as [string, string];
  const tried = a.tried ?? [];
  const last = tried[tried.length - 1];
  return (
    <>
      <p className="prompt">
        <Rich text={c.prompt} />
      </p>
      <div className="fillq" lang="ar" dir="rtl" translate="no">
        {right}
        <span className={`blank${done ? " filled" + pop(!!just) : ""}`}>{done ? answer : "\u00a0"}</span>
        {left}
      </div>
      <p className="tr">
        <span className="ref">{c.en}</span>
      </p>
      <div className={`opts arop${c.options.length === 3 ? " three" : " two"}`}>
        {c.options.map((o, k) => (
          <button key={k} className={`opt ctr${tried.includes(k) ? (o.ok ? " ok" : " no") : ""}`} disabled={done} onClick={() => act({ t: "pick", k })}>
            <Ar>{o.ar}</Ar>
            <small>{o.t}</small>
          </button>
        ))}
      </div>
      {last != null && (
        <div className={`fb${c.options[last]!.ok ? " good" : ""}${pop(!!just)}`} role="status">
          <Rich text={c.options[last]!.fb} />
        </div>
      )}
      {done && <Key text={c.takeaway} />}
    </>
  );
}

export function MatchBody({ c, a, just, act, i }: P<"match"> & { i: number }) {
  const matched = a.matched ?? [];
  const all = matched.length === c.pairs.length;
  // Shuffled while matching; lined up as pairs once all are matched, so the finished card reads correctly.
  const order = all ? c.pairs.map((_, k) => k) : shuffled(c.pairs.length, `${i}:${c.title}`);
  return (
    <>
      <p className="prompt">
        <Rich text={c.prompt} />
      </p>
      <div className="match">
        <div className="mcol">
          {c.pairs.map((p, k) => (
            <button
              key={k}
              data-k={k}
              className={`mi ma${a.sel === k ? " sel" : ""}${matched.includes(k) ? " ok" : ""}`}
              disabled={matched.includes(k)}
              aria-pressed={a.sel === k}
              onClick={() => act({ t: "matchA", k })}
            >
              <Rich text={p.a} />
            </button>
          ))}
        </div>
        <div className="mcol">
          {order.map((k) => (
            <button
              key={k}
              data-k={k}
              className={`mi mb${matched.includes(k) ? " ok" : ""}${a.miss === k && just ? " shake" : ""}`}
              disabled={matched.includes(k) || a.sel == null}
              onClick={() => act({ t: "matchB", k })}
            >
              <Rich text={c.pairs[k]!.b} />
            </button>
          ))}
        </div>
      </div>
      {!all && (
        <p className={`hint${a.miss != null ? pop(!!just) : ""}`} role="status">
          {a.miss != null ? "Not a pair. Try another." : a.sel == null ? "Tap an Arabic word first." : "Now tap its meaning."}
        </p>
      )}
      {all && <Key text={c.takeaway} />}
    </>
  );
}

export function OrderBody({ c, a, just, act, i }: P<"order"> & { i: number }) {
  const used = a.used ?? [];
  const order = shuffled(c.words.length, `${i}:${c.title}`);
  const all = used.length === c.words.length;
  return (
    <>
      <p className="prompt">
        <Rich text={c.prompt} />
      </p>
      <div className={`line${all ? " full" + pop(!!just) : ""}`} lang="ar" dir="rtl" translate="no">
        {c.words.map((_, j) => (
          <span key={j} className={`slot${j < used.length ? " on" : ""}`}>
            {j < used.length ? c.words[used[j]!] : "\u00a0"}
          </span>
        ))}
      </div>
      <p className="tr">
        <span className="ref">{c.en}</span>
      </p>
      {!all && (
        <div className="bank" lang="ar" dir="rtl" translate="no">
          {order.map((k) => (
            <button
              key={k}
              data-k={k}
              className={`tok${used.includes(k) ? " used" : ""}${a.miss === k && just ? " shake" : ""}`}
              disabled={used.includes(k)}
              onClick={() => act({ t: "place", k })}
            >
              {c.words[k]}
            </button>
          ))}
        </div>
      )}
      {!all && a.miss != null && (
        <p className={`hint${pop(!!just)}`} role="status">
          Not yet. Which word comes next, reading right to left?
        </p>
      )}
      {all && <Key text={c.takeaway} />}
    </>
  );
}

export function PatternBody({ c, a, just, act }: P<"pattern">) {
  const found = a.letters ?? [];
  const all = complete(c, a);
  return (
    <>
      {!all && (
        <div className="big">
          <div className="whole" lang="ar" dir="rtl" translate="no">
            {c.word}
          </div>
          <small className="ben">{c.en}</small>
        </div>
      )}
      <div className="lets" dir="rtl">
        {c.letters.map((l, k) => (
          <button
            key={k}
            data-k={k}
            className={`let${found.includes(k) ? " root" : ""}${all && !l.root ? " pat" : ""}${a.miss === k && just ? " shake" : ""}`}
            disabled={all}
            lang="ar"
            onClick={() => act({ t: "letter", k })}
            aria-label={`letter ${k + 1}`}
          >
            {l.ar}
          </button>
        ))}
      </div>
      {all ? (
        <div className={pop(!!just)}>
          <div className="lets scale" dir="rtl" aria-label={`pattern ${c.pattern.name}`}>
            {c.pattern.letters.map((p, k) => (
              <span key={k} className={`let${c.letters[k]!.root ? " root" : " pat"}`} lang="ar">
                {p}
              </span>
            ))}
          </div>
          <p className="patname">
            Pattern <Ar>{c.pattern.name}</Ar>
          </p>
          <p>
            <Rich text={c.reveal} />
          </p>
          <Key text={c.takeaway} />
        </div>
      ) : (
        <>
          <p className="prompt">
            <Rich text={c.prompt} />
          </p>
          {a.miss != null ? (
            <p className={`hint${pop(!!just)}`} role="status">
              <Rich text={c.letters[a.miss]?.fb ?? "That one belongs to the pattern. Look again."} />
            </p>
          ) : found.length ? (
            <p className={`hint${pop(!!just)}`} role="status">
              Yes! {found.length} of {c.letters.filter((l) => l.root).length} found.
            </p>
          ) : null}
        </>
      )}
    </>
  );
}

export function MissingBody({ c, a, just, act, ayahs }: P<"missing">) {
  const ay = ayahs[c.ayah]!;
  const found = a.found ?? [];
  const all = complete(c, a);
  const miss = a.miss != null ? c.tokens[a.miss] : undefined;
  return (
    <>
      <div className="aw small" lang="ar" dir="rtl" translate="no">
        {ay.ar.split(" ").map((w, k) => (
          <span key={k} className="w">
            {w}
            <small className="wg" lang="en" dir="ltr">
              {ay.wbw[k]}
            </small>
          </span>
        ))}
      </div>
      <div className="toks" dir="ltr">
        {c.tokens.map((t, k) => (
          <button
            key={k}
            data-k={k}
            className={`etok${found.includes(k) ? " hit" : ""}${all && t.from ? " dim" : ""}${a.miss === k && just ? " shake" : ""}`}
            disabled={all}
            onClick={() => act({ t: "token", k })}
          >
            {t.t}
          </button>
        ))}
      </div>
      {!all ? (
        <>
          <p className="prompt">
            <Rich text={c.prompt} />
          </p>
          {miss?.from ? (
            <p className={`hint${pop(!!just)}`} role="status">
              “<b className="hl">{miss.t}</b>” is in the Arabic: <Ar>{miss.from}</Ar>
            </p>
          ) : found.length ? (
            <p className={`hint${pop(!!just)}`} role="status">
              Yes! {found.length} of {c.tokens.filter((t) => !t.from).length} found.
            </p>
          ) : null}
        </>
      ) : (
        <div className={pop(!!just)}>
          <p>
            <Rich text={c.reveal} />
          </p>
          <Key text={c.takeaway} />
        </div>
      )}
    </>
  );
}

export function SpotBody({ c, a, just, act }: P<"spot">) {
  const seen = a.seen ?? [];
  const all = seen.length === c.words.length;
  return (
    <>
      <div className="spots" dir="rtl">
        {c.words.map((w, k) => {
          const o = seen.includes(k);
          return (
            <button key={k} data-k={k} className={`spotw${o ? " on" : ""}${o && just === `s${k}` ? " pop" : ""}`} aria-expanded={o} onClick={() => act({ t: "spot", k })}>
              <Ar className="spw">{w.ar}</Ar>
              {o ? (
                <span className="spp" dir="ltr">
                  <Ar>{w.part}</Ar> <b>{w.label}</b>
                </span>
              ) : (
                <small className="nt">Tap</small>
              )}
              {w.gloss && <small className="spg">{w.gloss}</small>}
            </button>
          );
        })}
      </div>
      {!all ? (
        <p className="prompt">
          <Rich text={c.prompt} />
        </p>
      ) : (
        <div className={pop(!!just)}>
          <p>
            <Rich text={c.reveal} />
          </p>
          <Key text={c.takeaway} />
        </div>
      )}
    </>
  );
}
