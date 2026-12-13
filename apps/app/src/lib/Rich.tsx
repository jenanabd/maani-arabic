/**
 * Lesson text markup → React nodes, without innerHTML.
 *   **ism**  → bold, coloured by role when it names one (ism / ḥarf / fiʿl)
 *   *word*   → italic
 *   ==word== → highlighted in brand orange (a word the learner just found or should notice)
 *   Arabic runs are wrapped with lang="ar" dir="rtl" in the Quranic font, and kept on one line where they fit
 *   (an Arabic phrase split across lines of English reads in the wrong order).
 *   Transliterations with a hyphen (al-ḥamdu, al-ʿUkbarī) never break at the hyphen.
 */
import { Fragment, type ReactNode } from "react";

const AR = /([؀-ۿࢠ-ࣿﭐ-﷿ﹰ-﻿]+(?:\s+[؀-ۿࢠ-ࣿﭐ-﷿ﹰ-﻿]+)*)/;

export const roleOf = (t: string) =>
  /^ism/i.test(t) ? "ism" : /^ḥarf/i.test(t) ? "harf" : /^fiʿl/i.test(t) ? "fiil" : "";

export function Ar({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <span className={`ar ${className}`} lang="ar" dir="rtl" translate="no">
      {children}
    </span>
  );
}

const TRANSLIT = /([A-Za-zÀ-žḀ-ỿʿʾ]+-[A-Za-zÀ-žḀ-ỿʿʾ]+)/;

function latin(s: string, key: string): ReactNode[] {
  return s.split(TRANSLIT).map((part, i) => (i % 2 ? <span key={`${key}n${i}`} className="nw">{part}</span> : part ? <Fragment key={`${key}l${i}`}>{part}</Fragment> : null));
}

function arabic(s: string, key: string): ReactNode[] {
  return s.split(AR).map((part, i) => (i % 2 ? <Ar key={`${key}a${i}`} className="run">{part}</Ar> : part ? <Fragment key={`${key}t${i}`}>{latin(part, `${key}t${i}`)}</Fragment> : null));
}

function italics(s: string, key: string): ReactNode[] {
  return s.split(/\*(.+?)\*/).map((part, i) => (i % 2 ? <i key={`${key}i${i}`}>{arabic(part, `${key}i${i}`)}</i> : arabic(part, `${key}p${i}`)));
}

export function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split(/==(.+?)==/).map((seg, j) =>
        j % 2 ? (
          <b key={`h${j}`} className="hl">
            {arabic(seg, `h${j}`)}
          </b>
        ) : (
          <Fragment key={`s${j}`}>
            <Bold text={seg} />
          </Fragment>
        ),
      )}
    </>
  );
}

function Bold({ text }: { text: string }) {
  return (
    <>
      {text.split(/\*\*(.+?)\*\*/).map((part, i) => {
        if (i % 2 === 0) return <Fragment key={i}>{italics(part, String(i))}</Fragment>;
        const r = roleOf(part);
        return (
          <b key={i} className={r ? `t-${r}` : undefined}>
            {arabic(part, `b${i}`)}
          </b>
        );
      })}
    </>
  );
}
