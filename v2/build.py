"""Build v2/index.html: Lessons 1 and 2 in the v2 format (Lesson screen rules [F], 2026-12-09).

Run from the repo root:  py -3 -I v2/build.py

Reviewer notes and status are removed here, so they are not in the page at all.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# Uthmani (Hafs) text as fetched via quran.ai (1:2 on 2026-12-08, 1:5 on 2026-12-09);
# Sahih International via quran.com. 1:2's closing " -" (the sentence runs on into 1:3)
# is left off at the founder's request (2026-12-09).
# wbw: meanings shown under each word [F, 2026-12-09], in the lesson's own wording (e.g. "the worlds"),
# checked against quran.com's word-by-word (via quran.ai). The full translation moves to Sources.
AYAHS = {
    "1:2": {"ar": "ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ", "name": "Al-Fātiḥah",
            "en": "[All] praise is [due] to Allāh, Lord of the worlds",
            "wbw": ["the praise", "for Allah", "Lord", "the worlds"]},
    "1:5": {"ar": "إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ", "name": "Al-Fātiḥah",
            "en": "It is You we worship and You we ask for help.",
            "wbw": ["You", "we worship", "and You", "we ask for help"]},
}
# (lesson file, storage key, audio folder under v2/). Lesson 1 keeps its first key and folder,
# so pioneers' progress and the audio already published stay valid.
LESSONS = [
    ("lessons/en/lesson-01-v2.json", "l1", "audio"),
    ("lessons/en/lesson-02-v2.json", "l2", "audio/l2"),
]
DROP = {"reviewer", "status", "voice", "voiceStyle"}


def clean(x):
    if isinstance(x, dict):
        return {k: clean(v) for k, v in x.items() if k not in DROP}
    if isinstance(x, list):
        return [clean(v) for v in x]
    return x


lessons, audios = [], []
for num, (path, key, adir) in enumerate(LESSONS, 1):
    lesson = clean(json.loads((ROOT / path).read_text(encoding="utf-8")))
    lesson["num"], lesson["key"] = num, key
    for c in lesson["cards"]:
        if c.get("ayah"):
            assert c["ayah"] in AYAHS, c["ayah"]
            n = len(AYAHS[c["ayah"]]["ar"].split(" "))
            assert len(AYAHS[c["ayah"]]["wbw"]) == n, c["ayah"]
            assert all(0 <= k < n for k in c["targets"])
        for k in c.get("sources", []):
            assert k in lesson["sources"], (path, k)
        if c.get("quote"):
            assert c["quote"]["source"] in lesson["sources"], (path, c["quote"]["source"])
        assert c["stage"] in (0, 1, 2)
    # Teacher voice made by v2/voice.mjs; ?v=<script hash> so a re-voiced card is never served from cache.
    d = ROOT / "v2" / adir
    man = json.loads((d / "manifest.json").read_text(encoding="utf-8")) if (d / "manifest.json").exists() else {}
    audio = {str(i): f"{adir}/c{i}.mp3?v={man.get(f'c{i}.mp3', '0')}"
             for i in range(len(lesson["cards"])) if (d / f"c{i}.mp3").exists()}
    print(f"lesson {num}: {len(lesson['cards'])} cards, audio for cards", [int(k) + 1 for k in audio] or "none yet")
    lessons.append(lesson)
    audios.append(audio)

blob = json.dumps({"ayahs": AYAHS, "lessons": lessons, "audio": audios}, ensure_ascii=False).replace("<", "\\u003c")
assert "reviewer" not in blob and "CHECK" not in blob
tpl = (ROOT / "v2/template.html").read_text(encoding="utf-8")
out = tpl.replace("/*__DATA__*/", "const DATA=" + blob + ";")
(ROOT / "v2/index.html").write_text(out, encoding="utf-8")
print("wrote v2/index.html", len(out), "bytes")
