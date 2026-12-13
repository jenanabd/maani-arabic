import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Card } from "../src/schema.js";
import { bundle, CONTENT, loadAll, textVersion } from "../src/node.js";
import { audioDirFor, cardFile, leftoverTransliteration, parseWav, recordingStatus, splitLesson, spoken, spokenHash, wavToMp3, wholeScript, writeApproval, writeLock } from "../src/voice.js";

const card = (teach: string, voice?: string) => ({ stage: 0, type: "quiz", title: "t", teach, voice, q: "q", options: [] }) as unknown as Card;

describe("spoken script", () => {
  it("uses the reading text, with markup removed and terms in Arabic script", () => {
    expect(spoken(card("Only an **ism** can take al-, never a *fiʿl*."), {})).toBe("Only an اِسْم can take أَلْ, never a فِعِل.");
    expect(spoken(card("No word for “==is==”."), {})).toBe("No word for “is”.");
    expect(spoken(card("Assalamu alaikum, and welcome."), {})).toBe("اَلسَّلَامُ عَلَيْكُمْ, and welcome.");
  });
  it("prefers the card's own voice script", () => {
    expect(spoken(card("read me", "say me"), {})).toBe("say me");
  });
  it("applies the lesson's say list, longest first, and leaves English words alone", () => {
    const L = { say: { "al-ḥamdu lillāh": "ٱلْحَمْدُ لِلَّهِ", "rakʿah": "رَكْعَة" } };
    expect(spoken(card("Say al-ḥamdu lillāh in every rakʿah. Islamism, prism."), L)).toBe("Say ٱلْحَمْدُ لِلَّهِ in every رَكْعَة. Islamism, prism.");
  });
  it("flags Latin-letter Arabic words the voice may misread", () => {
    expect(leftoverTransliteration("Say naʿbudu and kitāb, then Allah.")).toEqual(["naʿbudu", "kitāb"]);
  });
});

function sineWav(seconds = 0.5, rate = 24000): Buffer {
  const n = Math.floor(seconds * rate);
  const b = Buffer.alloc(44 + n * 2);
  b.write("RIFF", 0); b.writeUInt32LE(36 + n * 2, 4); b.write("WAVE", 8);
  b.write("fmt ", 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write("data", 36); b.writeUInt32LE(n * 2, 40);
  for (let k = 0; k < n; k++) b.writeInt16LE(Math.round(8000 * Math.sin((2 * Math.PI * 220 * k) / rate)), 44 + k * 2);
  return b;
}

describe("WAV → MP3", () => {
  it("reads AI Studio's 16-bit PCM WAV and makes a small MP3", () => {
    const wav = sineWav();
    expect(parseWav(wav).sampleRate).toBe(24000);
    const mp3 = wavToMp3(wav);
    expect(mp3.length).toBeGreaterThan(1000);
    expect(mp3.length).toBeLessThan(wav.length / 3);
    expect(mp3[0]).toBe(0xff); // MP3 frame sync
    expect(mp3[1]! & 0xe0).toBe(0xe0);
  });
  it("refuses other formats with a clear message", () => {
    expect(() => parseWav(Buffer.from("not audio at all, just text...."))).toThrow(/not a WAV/);
  });
});

describe("approval and recordings", () => {
  // Work on a copy of content/, so the real one is untouched.
  const dir = mkdtempSync(join(tmpdir(), "maani-voice-"));
  cpSync(CONTENT, dir, { recursive: true, filter: (s) => !s.includes(`${join("content", "audio")}`) && !s.endsWith("approvals.json") });

  it("ties approval to the content, and warns when it changes", () => {
    let loaded = loadAll(dir);
    const { lesson: L } = loaded.lessons.find((x) => x.lesson.id === "lesson-01")!;
    writeApproval(dir, "en/lesson-01", textVersion(L, loaded.ayahs), "2026-12-14");
    expect(loadAll(dir).issues.filter((i) => i.where === "approval")).toEqual([]);

    const f = join(dir, "en", "lesson-01.json");
    const raw = JSON.parse(readFileSync(f, "utf8"));
    raw.cards[0].teach += " Changed.";
    writeFileSync(f, JSON.stringify(raw));
    loaded = loadAll(dir);
    expect(loaded.issues.find((i) => i.where === "approval")?.msg).toMatch(/changed since it was approved/);
  });

  it("uses a recording only while it matches its card's script", () => {
    const loaded = loadAll(dir);
    const { lesson: L } = loaded.lessons.find((x) => x.lesson.id === "lesson-01")!;
    const adir = audioDirFor(dir, "en", "lesson-01");
    mkdirSync(adir, { recursive: true });
    writeFileSync(join(adir, cardFile(0)), wavToMp3(sineWav(0.2)));
    writeFileSync(join(adir, cardFile(1)), wavToMp3(sineWav(0.2)));
    writeLock(adir, {
      [cardFile(0)]: { spokenHash: spokenHash(spoken(L.cards[0]!, L)), acceptedAt: "x" },
      [cardFile(1)]: { spokenHash: "old", acceptedAt: "x" },
    });
    const st = recordingStatus(L, adir);
    expect(st[0]).toBe("ok");
    expect(st[1]).toBe("stale");
    expect(st[2]).toBe("missing");
    expect(loadAll(dir).issues.some((i) => i.msg.includes("card02.mp3 is for an older script"))).toBe(true);

    const out = mkdtempSync(join(tmpdir(), "maani-voice-out-"));
    bundle(loadAll(dir), out);
    const b = JSON.parse(readFileSync(join(out, "en", "lessons", "lesson-01.json"), "utf8"));
    expect(Object.keys(b.audio)).toEqual(["0"]);
    expect(existsSync(join(out, "en", b.audio["0"]))).toBe(true);
  });
});

describe("one recording for the whole lesson", () => {
  const RATE = 24000;
  /** Speech-like audio: bursts of tone (seconds) separated by silences (seconds). */
  const audio = (parts: number[]) => {
    const out: number[] = [];
    parts.forEach((s, k) => {
      for (let i = 0; i < Math.round(s * RATE); i++) out.push(k % 2 ? 0 : Math.round(8000 * Math.sin(i / 7)));
    });
    return Int16Array.from(out);
  };
  const x = (n: number) => "x".repeat(n);

  it("puts a <long pause> tag between the cards' scripts", () => {
    expect(wholeScript(["One.", "Two."])).toBe("One.\n\n<long pause>\n\nTwo.");
  });

  it("cuts at the long pauses between cards, not the pauses between sentences", () => {
    // card 1: 2 s of speech in two sentences; card 2: 3 s in three; card 3: 1 s
    const pcm = audio([1, 0.5, 1, 1.8, 1, 0.5, 1, 0.5, 1, 1.8, 1]);
    const sp = splitLesson(pcm, RATE, [x(200), x(300), x(100)]);
    expect(sp.problems).toEqual([]);
    expect(sp.clips).toHaveLength(3);
    expect(sp.gaps).toEqual([1.8, 1.8]);
    sp.secs.forEach((s, j) => expect(Math.abs(s - [2.5, 4.0, 1.0][j]!)).toBeLessThan(0.6));
  });

  it("won't accept a cut when the pauses between cards aren't clearly longer", () => {
    const pcm = audio([1, 0.6, 1, 0.6, 1, 0.6, 1, 0.6, 1, 0.6, 1]);
    const sp = splitLesson(pcm, RATE, [x(200), x(300), x(100)]);
    expect(sp.problems.join(" ")).toMatch(/aren't clearly longer/);
  });

  it("flags a clip whose length doesn't fit its script", () => {
    const pcm = audio([1, 1.8, 1, 1.8, 1]);
    const sp = splitLesson(pcm, RATE, [x(100), x(500), x(100)]);
    expect(sp.problems.join(" ")).toMatch(/card 2's clip looks too short/);
  });

  it("refuses silence, and too few pauses", () => {
    expect(splitLesson(new Int16Array(RATE), RATE, [x(10), x(10)]).problems).toEqual(["the recording is silent"]);
    expect(splitLesson(audio([2]), RATE, [x(10), x(10)]).problems[0]).toMatch(/found only 0 pause/);
  });
});
