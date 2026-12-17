# تعلّم | Ta3allam

موقع عربي ثابت (HTML + CSS + JavaScript) لتلاميذ المستوى السادس ابتدائي.
A static Arabic RTL learning website for 6th grade students.

## What is in the site

- **Home** (`index.html`): logo, hero, subject cards, search, features.
- **Subjects**: 6 subjects (العربية، الفرنسية، التربية الإسلامية، الرياضيات، النشاط العلمي، الاجتماعيات).
- **Lessons**: 203 lessons with a clean PDF for each lesson in `pdf/`.
  Each lesson page has a PDF viewer, a download button, a print button and a "done" button.
- **Progress**: saved in the browser (`localStorage`).
- **Tools**: study timer and notes (saved in the browser).
- **Games** (`#/games`): four games in Arabic:
  - **Space**: 100 questions, shuffled every round (10, 25 or all 100).
  - **Countries**: 60 questions about capitals, countries and landmarks.
  - **Math**: fresh random questions (arithmetic, fractions, geometry, measurement).
  - **Guessing**: guess the secret number (1-100) and "Who am I?" riddles.
- **About**: credits the student ريان بلفاطمي (Ryane Belfatmi).

## Folder map

```
index.html            site shell
css/style.css         styles
js/app.js             views, router, progress, tools
js/games.js           games UI and logic
data/lessons.js       lesson catalog (generated)
data/games.js         space, countries and riddle question banks
pdf/<subject>-<num>.pdf  clean lesson PDFs (published)
assets/               logo, fonts
tools/                build + check scripts
grade-6/              ORIGINAL lesson PDFs (private, not published)
```

## Build

```bash
python tools/build_pdfs.py     # rebuild clean PDFs from grade-6/ into pdf/
python tools/build_data.py     # rebuild data/lessons.js and PROGRESS.md
python tools/check_clean.py    # check that no old author branding is left
```

Open `index.html` or run a local server:

```bash
python -m http.server 8080
```

Then open `http://127.0.0.1:8080/`.

## Deploy

GitHub Pages from the repo root: https://gio9778.github.io/Ta3allam/

## Credits

Made by primary school student Ryane Belfatmi. Big thanks to everyone who helped him.
