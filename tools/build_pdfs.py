"""Ta3allam - clean lesson PDFs.
- Lesson cards: remove the old author branding (header name/logo, footer credit)
  and add Ta3allam branding. All lesson content stays the same.
- Third-party summaries: keep as-is, set Ta3allam metadata.
Run: python tools/build_pdfs.py [--test]
"""
import pymupdf, glob, re, os, sys, shutil, json

SRC_ROOT = "grade-6"
OUT = "pdf"
LOGO = "assets/logo.png"
FONTS = "assets/fonts"
TEST = "--test" in sys.argv

SUBJECT_MAP = {
    "arabic": "اللغة العربية",
    "french": "الفرنسية",
    "islamic": "التربية الإسلامية",
    "math": "الرياضيات",
    "science": "النشاط العلمي",
    "social": "الاجتماعيات",
}

BRAND_RE = re.compile(
    r"(Prof\s*Ismail|Ismail|Barka|lprof|prof_ismail|@prof|إسماعيل|اسماعيل|الأستاذ|األستاذ|إعداد|Préparé|\bPI\b|^@)",
    re.I,
)
# words that are part of the lesson content, never branding
KEEP_WORDS = re.compile(r"(النبي|موالي|المولى|إسماعيل عليه)", re.I)


def is_brand_span(span, y_limit):
    t = span["text"].strip()
    if not t or span["bbox"][3] > y_limit:
        return False
    if KEEP_WORDS.search(t):
        return False
    if re.fullmatch(r"PI", t):
        return True
    if BRAND_RE.search(t):
        return True
    return False


def band_info(page):
    r = page.rect
    hdr = None
    ftr = None
    for g in page.get_drawings():
        rc = g["rect"]
        fill = g.get("fill")
        if not fill:
            continue
        if rc.width > r.width * 0.85 and rc.y0 < 5 and 80 < rc.y1 < 260 and rc.y1 < r.height * 0.35:
            # keep the tallest header band
            if hdr is None or rc.y1 > hdr[0].y1:
                hdr = (rc, fill)
        if rc.y1 > r.height - 3 and rc.y0 > r.height * 0.85:
            if ftr is None or rc.y0 > ftr[0].y0:
                ftr = (rc, fill)
    return hdr, ftr


def find_header_brand_rect(page):
    r = page.rect
    y_limit = 80
    rects = []
    d = page.get_text("dict")
    for b in d["blocks"]:
        if b.get("type") != 0:
            continue
        for l in b["lines"]:
            for s in l["spans"]:
                if is_brand_span(s, y_limit):
                    rects.append(pymupdf.Rect(s["bbox"]))
    if not rects:
        return None
    x0 = min(rc.x0 for rc in rects) - 32
    y0 = min(rc.y0 for rc in rects) - 12
    x1 = max(rc.x1 for rc in rects) + 10
    y1 = max(rc.y1 for rc in rects) + 12
    return pymupdf.Rect(max(0, x0), max(0, y0), min(r.width, x1), min(r.height, y1))


def has_brand(page):
    txt = page.get_text("text").lower()
    keys = ["ismail", "prof", "barka", "lprof", "إعداد", "إسماعيل", "اسماعيل", "préparé"]
    return any(k in txt for k in keys)


def clean_card(src, out, title, subject_name):
    doc = pymupdf.open(src)
    page = doc[0]
    r = page.rect
    hdr, ftr = band_info(page)
    hdr_color = hdr[1] if hdr else (0.145, 0.388, 0.922)
    ftr_color = ftr[1] if ftr else (0.145, 0.388, 0.922)

    area = find_header_brand_rect(page)
    if area is not None:
        page.add_redact_annot(area, fill=hdr_color)

    # footer band: rebuild completely
    ftop = (ftr[0].y0 if ftr else r.height - 46) - 0.5
    frect = pymupdf.Rect(0, ftop, r.width, r.height)
    page.add_redact_annot(frect, fill=ftr_color)
    page.apply_redactions(images=pymupdf.PDF_REDACT_IMAGE_REMOVE)

    arch = pymupdf.Archive(FONTS)

    # ---- Ta3allam brand in header (where the old brand was) ----
    if area is not None:
        bh = 32
        by = area.y0 + (area.height - bh) / 2
        if by < 6:
            by = 6
        bx = area.x0 + 2
        badge = pymupdf.Rect(bx, by, bx + bh, by + bh)
        page.draw_rect(badge, color=None, fill=(1, 1, 1), radius=0.22)
        page.insert_image(pymupdf.Rect(bx + 2, by + 2, bx + bh - 2, by + bh - 2), filename=LOGO, keep_proportion=True)
        hcss = """
        @font-face { font-family: Tajawal; src: url(Tajawal-Regular.ttf); }
        @font-face { font-family: Tajawal; font-weight: bold; src: url(Tajawal-Bold.ttf); }
        * { font-family: Tajawal; direction: rtl; margin: 0; padding: 0; }
        .ar { color: #ffffff; font-size: 12.5pt; font-weight: bold; line-height: 1.05; }
        .en { color: #e6f0ff; font-size: 6.5pt; direction: ltr; line-height: 1.05; }
        """
        hhtml = '<div><div class="ar">تعلّم</div><div class="en">Ta3allam</div></div>'
        tx0 = badge.x1 + 5
        tx1 = max(area.x1 + 8, tx0 + 34)
        tx1 = min(tx1, r.width - 6)
        page.insert_htmlbox(pymupdf.Rect(tx0, by - 1, tx1, by + bh + 2), hhtml, css=hcss, archive=arch)

    # ---- footer ----
    fcss_base = """
    @font-face { font-family: Tajawal; src: url(Tajawal-Regular.ttf); }
    @font-face { font-family: Tajawal; font-weight: bold; src: url(Tajawal-Bold.ttf); }
    * { font-family: Tajawal; color: #ffffff; margin: 0; padding: 0; }
    """
    fy0 = ftop + 8
    fy1 = r.height - 6
    # left: site url (LTR)
    page.insert_htmlbox(
        pymupdf.Rect(18, fy0, 250, fy1),
        '<div style="text-align:left; direction:ltr; font-size:8pt;">https://gio9778.github.io/Ta3allam/</div>',
        css=fcss_base, archive=arch,
    )
    # center: Ta3allam
    page.insert_htmlbox(
        pymupdf.Rect(230, fy0, r.width - 230, fy1),
        '<div style="text-align:center; direction:ltr; font-size:9pt; font-weight:bold;">Ta3allam</div>',
        css=fcss_base, archive=arch,
    )
    # right: page number (Arabic)
    page.insert_htmlbox(
        pymupdf.Rect(r.width - 210, fy0, r.width - 18, fy1),
        '<div style="text-align:right; direction:rtl; font-size:8.5pt;">صفحة 1 من 1</div>',
        css=fcss_base, archive=arch,
    )

    doc.set_metadata({
        "title": title,
        "author": "Ta3allam",
        "creator": "Ta3allam",
        "producer": "Ta3allam",
        "subject": subject_name,
        "keywords": "Ta3allam, تعلّم",
    })
    os.makedirs(os.path.dirname(out), exist_ok=True)
    doc.save(out, garbage=4, deflate=True)
    doc.close()


def copy_summary(src, out, title, subject_name):
    doc = pymupdf.open(src)
    doc.set_metadata({
        "title": title,
        "author": "Ta3allam",
        "creator": "Ta3allam",
        "producer": "Ta3allam",
        "subject": subject_name,
        "keywords": "Ta3allam, تعلّم",
    })
    os.makedirs(os.path.dirname(out), exist_ok=True)
    if doc.is_pdf:
        doc.save(out, garbage=3, deflate=True)
    else:
        doc.save(out)
    doc.close()


def main():
    files = sorted(glob.glob(os.path.join(SRC_ROOT, "*", "lessons", "*.pdf")))
    manifest = []
    report = {"cards": 0, "summaries": 0, "no_brand_header": [], "errors": []}
    for f in files:
        subject = f.replace("\\", "/").split("/")[1]
        base = os.path.basename(f)
        m = re.match(r"^(\d+)\s*-\s*(.+?)\.pdf$", base)
        if not m:
            report["errors"].append("bad name: " + f)
            continue
        num, title = m.group(1), m.group(2).strip()
        lid = f"{subject}-{num}"
        out = os.path.join(OUT, lid + ".pdf")
        subject_name = SUBJECT_MAP[subject]
        doc = pymupdf.open(f)
        pages = doc.page_count
        is_card = pages == 1 and has_brand(doc[0])
        doc.close()
        try:
            if is_card:
                clean_card(f, out, title, subject_name)
                report["cards"] += 1
            else:
                copy_summary(f, out, title, subject_name)
                report["summaries"] += 1
        except Exception as e:
            report["errors"].append(f"{f}: {e}")
            continue
        manifest.append({"id": lid, "subject": subject, "num": int(num), "title": title, "pdf": out.replace("\\", "/"), "pages": pages})
        print(("OK " if not TEST else "TEST ") + out, pages)
    os.makedirs("data", exist_ok=True)
    # keep manifest info for the JS data generator
    with open(".work/manifest.json", "w", encoding="utf-8") as fh:
        json.dump(manifest, fh, ensure_ascii=False, indent=1)
    print("cards:", report["cards"], "summaries:", report["summaries"], "errors:", report["errors"])


if __name__ == "__main__":
    main()
