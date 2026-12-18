"""Check that no old author branding is left in the published files.
Scans pdf/, data/lesons.js, README.md and site files (the About/footer thank-you files are excluded only for the
thank-you note; here nothing should contain the old author name).
Run: python tools/check_clean.py
"""
import pymupdf, glob, re, os, sys

PAT = re.compile(r"(Ismail|Ismael|Ismaeel|Ismaïl|إسماعيل|اسماعيل|lprof_ismail|prof_ismail|Prof\s*Ismail|Barka|الأستاذ إسماعيل|األستاذ إسماعيل)", re.I)
KEEP = re.compile(r"(النبي إسماعيل|النبي اسماعيل|موالي إسماعيل|موالي اسماعيل|المولى إسماعيل|المولى اسماعيل|إسماعيل عليه السلام|اسماعيل عليه السلام|إسماعيل بن|اسماعيل بن)")

problems = []

# 1) PDFs: text + metadata
pdfs = sorted(glob.glob("pdf/**/*.pdf", recursive=True))
print("PDFs:", len(pdfs))
for f in pdfs:
    try:
        d = pymupdf.open(f)
    except Exception as e:
        problems.append(f"{f}: cannot open: {e}")
        continue
    md = d.metadata or {}
    bad_md = {k: v for k, v in md.items() if v and PAT.search(str(v))}
    if bad_md:
        problems.append(f"{f}: metadata has old author: {bad_md}")
    if md.get("author") not in ("Ta3allam", None, ""):
        problems.append(f"{f}: author metadata = {md.get('author')!r}")
    for pno, page in enumerate(d):
        txt = page.get_text("text")
        for m in PAT.finditer(txt):
            ctx = txt[max(0, m.start() - 40):m.end() + 40].replace("\n", " ")
            if KEEP.search(ctx):
                continue
            problems.append(f"{f} p{pno+1}: text match {m.group(0)!r} :: {ctx[:100]}")
    d.close()

# 2) text files
for path in ["data/lessons.js", "data/other-grades.json", "README.md"] + glob.glob("js/*.js") + glob.glob("*.html") + glob.glob("css/*.css"):
    if not os.path.exists(path):
        continue
    s = open(path, encoding="utf-8").read()
    for m in PAT.finditer(s):
        ctx = s[max(0, m.start() - 50):m.end() + 50].replace("\n", " ")
        if KEEP.search(ctx):
            continue
        problems.append(f"{path}: text match {m.group(0)!r} :: {ctx[:100]}")

# 3) every pdf path in data exists
import json
js = open("data/lessons.js", encoding="utf-8").read()
js = js[js.index("=") + 1:].rstrip().rstrip(";")
data = json.loads(js)
print("lessons in data:", len(data["lessons"]))
for l in data["lessons"]:
    if not os.path.exists(l["pdf"]):
        problems.append(f"missing pdf: {l['pdf']}")

if problems:
    print("FOUND", len(problems), "problem(s):")
    for p in problems[:60]:
        print(" -", p)
    sys.exit(1)
print("CLEAN: no old author branding found in pdf/ (all grades), data, js, css, html, README.")
