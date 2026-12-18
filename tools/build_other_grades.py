"""Build clean Ta3allam lesson PDFs for grades 1-5 from private raw files.

Raw files (with the old author branding) stay in .work/other-src/ (gitignored).
Output goes to pdf/grade-1 ... pdf/grade-5 and data/other-grades.json.
The current site UI is not changed; data/other-grades.json is for a later AI step.
Run: python tools/build_other_grades.py
"""
import concurrent.futures
import json
import os
import re
import sys
import time

import pymupdf

sys.path.insert(0, os.path.dirname(__file__))
import build_pdfs as bp

SUBJECTS = [
    {"id": "arabic", "name": "اللغة العربية", "icon": "📖", "color": "#be123c"},
    {"id": "french", "name": "الفرنسية", "icon": "🗣️", "color": "#be185d"},
    {"id": "islamic", "name": "التربية الإسلامية", "icon": "🕌", "color": "#047857"},
    {"id": "math", "name": "الرياضيات", "icon": "➗", "color": "#4338ca"},
    {"id": "science", "name": "النشاط العلمي", "icon": "🔬", "color": "#c2410c"},
    {"id": "social", "name": "الاجتماعيات", "icon": "🌍", "color": "#0f766e"},
    {"id": "art", "name": "التربية الفنية", "icon": "🎨", "color": "#db2777"},
    {"id": "amazigh", "name": "اللغة الأمازيغية", "icon": "ⵣ", "color": "#7c3aed"},
]
SUBJECT_NAME = {s["id"]: s["name"] for s in SUBJECTS}

BRAND_PAT = re.compile(
    r"(Ismail|Ismael|Ismaeel|Ismaïl|Barka|lprof|prof_ismail|Prof\s*Ismail|9raytek|"
    r"إسماعيل بركة|اسماعيل بركة|الأستاذ إسماعيل|األستاذ إسماعيل|@lprof)",
    re.I,
)
KEEP = re.compile(
    r"(النبي إسماعيل|النبي اسماعيل|موالي إسماعيل|موالي اسماعيل|المولى إسماعيل|المولى اسماعيل|"
    r"إسماعيل عليه السلام|اسماعيل عليه السلام|إسماعيل بن|اسماعيل بن)"
)


def scan_pdf(path):
    problems = []
    d = pymupdf.open(path)
    md = d.metadata or {}
    for k in ("title", "author", "subject", "keywords", "creator", "producer"):
        v = md.get(k) or ""
        if BRAND_PAT.search(str(v)):
            problems.append(f"{path}: metadata {k}={v!r}")
    for pno, page in enumerate(d):
        txt = page.get_text("text")
        for m in BRAND_PAT.finditer(txt):
            ctx = txt[max(0, m.start() - 50):m.end() + 50].replace("\n", " ")
            if KEEP.search(ctx):
                continue
            problems.append(f"{path} p{pno+1}: {m.group(0)!r} :: {ctx[:120]}")
    d.close()
    return problems


def build_one(item):
    g = item["grade"]
    sub = item["subject"]
    num = item["num"]
    src = f".work/other-src/grade-{g}/{sub}-{num:02d}.pdf"
    out = f"pdf/grade-{g}/{sub}-{num:02d}.pdf"
    problems = []
    if not os.path.exists(src):
        return item, None, [f"missing source: {src}"]
    d = pymupdf.open(src)
    pages = d.page_count
    d.close()
    if pages != 1:
        return item, None, [f"multi-page ({pages}): {src}"]
    try:
        bp.clean_card(src, out, item["title"], SUBJECT_NAME.get(sub, sub))
    except Exception as e:
        return item, None, [f"error {src}: {e!r}"]
    problems.extend(scan_pdf(out))
    lesson = {
        "id": item["id"],
        "grade": g,
        "subject": sub,
        "num": num,
        "title": item["title"],
        "pdf": out,
        "pages": pages,
    }
    return item, lesson, problems


def main():
    manifest = json.load(open(".work/other_manifest.json", encoding="utf-8"))
    out_lessons = []
    problems = []
    counts = {}
    t0 = time.time()
    workers = min(8, os.cpu_count() or 4)
    with concurrent.futures.ProcessPoolExecutor(max_workers=workers) as ex:
        for i, (item, lesson, probs) in enumerate(ex.map(build_one, manifest, chunksize=8), 1):
            problems.extend(probs)
            if lesson:
                out_lessons.append(lesson)
                key = (item["grade"], item["subject"])
                counts[key] = counts.get(key, 0) + 1
            if i % 50 == 0:
                print(f"{i}/{len(manifest)} processed in {time.time()-t0:.0f}s", flush=True)

    out_lessons.sort(key=lambda l: (l["grade"], [s["id"] for s in SUBJECTS].index(l["subject"]), l["num"]))
    subjects_by_grade = {}
    for g in range(1, 6):
        present = [s["id"] for s in SUBJECTS if any(l["grade"] == g and l["subject"] == s["id"] for l in out_lessons)]
        subjects_by_grade[str(g)] = present
    data = {
        "grades": [1, 2, 3, 4, 5],
        "subjects": SUBJECTS,
        "subjects_by_grade": subjects_by_grade,
        "lessons": out_lessons,
    }
    os.makedirs("data", exist_ok=True)
    with open("data/other-grades.json", "w", encoding="utf-8") as fh:
        json.dump(data, fh, ensure_ascii=False, indent=1)

    print("cleaned lessons:", len(out_lessons))
    for g in range(1, 6):
        row = {s["id"]: counts.get((g, s["id"]), 0) for s in SUBJECTS}
        print("grade", g, row)
    print("total pages:", sum(l["pages"] for l in out_lessons))
    if problems:
        print("PROBLEMS", len(problems))
        for p in problems[:80]:
            print(" -", p)
        sys.exit(1)
    print("OK: no old branding found in cleaned PDFs.")


if __name__ == "__main__":
    main()
