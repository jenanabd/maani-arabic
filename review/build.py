"""Build review/lesson-drafts.html from the lesson JSON files.

Run from the repo root:  py -3 -I review/build.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# Uthmani (Hafs) text as fetched via quran.ai on 2026-12-08, for this draft review page only.
# The app itself fetches ayahs from the Quran Foundation Content API at run time.
AYAHS = {
    "1:2": {"ar": "ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ", "name": "Al-Fātiḥah"},
    "1:5": {"ar": "إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ", "name": "Al-Fātiḥah"},
    "39:66": {"ar": "بَلِ ٱللَّهَ فَٱعْبُدْ وَكُن مِّنَ ٱلشَّـٰكِرِينَ", "name": "Az-Zumar"},
}


def load(name):
    return json.loads((ROOT / "lessons/en" / name).read_text(encoding="utf-8"))


data = {
    "ayahs": AYAHS,
    "lessons": [
        {
            "key": "l1",
            "name": "Lesson 1",
            "sub": "Three kinds of words",
            "blurb": "Two orders for the same first lesson, for the A/B test. Same concepts, same ending; only the order differs.",
            "variants": {"A": load("lesson-01-a.json"), "B": load("lesson-01-b.json")},
        },
        {
            "key": "l10",
            "name": "Lesson 10",
            "sub": "The doer and the done-to",
            "blurb": "Unit 1, Lesson 10 (see the curriculum map): al-fāʿil and al-mafʿūl bihi, with attached and independent pronouns, and why إِيَّاكَ comes first.",
            "variants": {"": load("lesson-10.json")},
        },
    ],
}
blob = json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
tpl = (ROOT / "review/template.html").read_text(encoding="utf-8")
out = tpl.replace("/*__DATA__*/", "const DATA=" + blob + ";")
(ROOT / "review/lesson-drafts.html").write_text(out, encoding="utf-8")
print("wrote review/lesson-drafts.html", len(out), "bytes")
