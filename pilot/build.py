"""Build pilot/index.html: the learner-only pilot page (Lesson 1 A/B and Lesson 10) for pioneer testing.

Run from the repo root:  py -3 -I pilot/build.py

Reviewer notes, status and approach are removed here, so they are not in the page at all.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# Feedback goes to the pioneers' WhatsApp group (founder decision, 2026-12-08), not a form.

# Uthmani (Hafs) text as fetched via quran.ai on 2026-12-08.
AYAHS = {
    "1:2": {"ar": "ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ", "name": "Al-Fātiḥah"},
    "1:5": {"ar": "إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ", "name": "Al-Fātiḥah"},
    "39:66": {"ar": "بَلِ ٱللَّهَ فَٱعْبُدْ وَكُن مِّنَ ٱلشَّـٰكِرِينَ", "name": "Az-Zumar"},
}
DROP = {"reviewer", "status", "approach"}


def clean(x):
    if isinstance(x, dict):
        return {k: clean(v) for k, v in x.items() if k not in DROP}
    if isinstance(x, list):
        return [clean(v) for v in x]
    return x


def load(name):
    return clean(json.loads((ROOT / "lessons/en" / name).read_text(encoding="utf-8")))


lessons = [
    {
        "key": "l1", "num": 1, "minutes": 5,
        "title": "Ism, fiʿl, ḥarf: the three kinds of words",
        "who": "New to Arabic grammar? Start here.",
        "doneLine": "You can now tell an ism, a fiʿl and a ḥarf apart in the ayah you recite in every rakʿah.",
        "variants": {"A": load("lesson-01-a.json"), "B": load("lesson-01-b.json")},
    },
    {
        "key": "l10", "num": 10, "minutes": 10,
        "title": "Al-Fāʿil and al-Mafʿūl bihi: the doer and the done-to",
        "who": "Studied some grammar before? Try this one.",
        "note": "This lesson is from later in the course. It assumes you know the endings -u, -a and -i, and what a pronoun is.",
        "doneLine": "You can now find the doer and the done-to in an ayah, and you know why iyyāka comes first.",
        "variants": {"": load("lesson-10.json")},
    },
]
used = {s["ayah"] for l in lessons for v in l["variants"].values() for s in v["steps"] if s.get("ayah")}
assert used <= AYAHS.keys(), f"missing ayah text: {used - AYAHS.keys()}"

data = {"ayahs": AYAHS, "lessons": lessons}
blob = json.dumps(data, ensure_ascii=False).replace("<", "\\u003c")
assert "reviewer" not in blob and "CHECK" not in blob
tpl = (ROOT / "pilot/template.html").read_text(encoding="utf-8")
out = tpl.replace("/*__DATA__*/", "const DATA=" + blob + ";")
(ROOT / "pilot/index.html").write_text(out, encoding="utf-8")
print("wrote pilot/index.html", len(out), "bytes")
