/* ============ Ta3allam — تعلّم : app ============ */
(function () {
  "use strict";

  var DATA = window.TA3ALLAM_DATA || { subjects: [], lessons: [] };
  var OTHER = window.TA3ALLAM_OTHER || { grades: [], subjects: [], subjects_by_grade: {}, lessons: [] };
  var GRADE_KEY = "ta3allam:grade:v1";
  var GRADE_NAMES = { 1: "المستوى الأول", 2: "المستوى الثاني", 3: "المستوى الثالث", 4: "المستوى الرابع", 5: "المستوى الخامس", 6: "المستوى السادس" };
  var SUBJECT_BY_ID = {};
  var LESSON_BY_ID = {};
  var PROGRESS_KEY = "ta3allam:progress:v1";
  var NOTES_KEY = "ta3allam:notes:v1";
  var FAV_KEY = "ta3allam:favorites:v1";
  var THEME_KEY = "ta3allam:theme:v1";

  DATA.subjects.forEach(function (s) { SUBJECT_BY_ID[s.id] = s; });
  OTHER.subjects.forEach(function (s) { if (!SUBJECT_BY_ID[s.id]) SUBJECT_BY_ID[s.id] = s; });

  var LESSONS = [];
  DATA.lessons.forEach(function (l) {
    var c = {};
    for (var k in l) if (Object.prototype.hasOwnProperty.call(l, k)) c[k] = l[k];
    c.grade = 6;
    LESSONS.push(c);
  });
  OTHER.lessons.forEach(function (l) { LESSONS.push(l); });
  LESSONS.forEach(function (l) { LESSON_BY_ID[l.id] = l; });

  var SUBJECTS_BY_GRADE = { 6: DATA.subjects.map(function (s) { return s.id; }) };
  Object.keys(OTHER.subjects_by_grade || {}).forEach(function (g) { SUBJECTS_BY_GRADE[g] = OTHER.subjects_by_grade[g]; });

  function loadGrade() {
    try {
      var g = parseInt(localStorage.getItem(GRADE_KEY), 10);
      if (g >= 1 && g <= 6) return g;
    } catch (e) {}
    return 6;
  }
  var grade = loadGrade();
  window.ta3allamGradeName = gradeName();
  function saveGrade() { try { localStorage.setItem(GRADE_KEY, String(grade)); } catch (e) {} }
  function gradeName(g) { return GRADE_NAMES[g || grade]; }
  function gradeLessons() { return LESSONS.filter(function (l) { return l.grade === grade; }); }
  function gradeSubjects() {
    var ids = SUBJECTS_BY_GRADE[grade] || [];
    return ids.map(function (id) { return SUBJECT_BY_ID[id]; }).filter(Boolean);
  }
  function lessonCount(gradeNo, subjectId) {
    return LESSONS.filter(function (l) { return l.grade === gradeNo && (!subjectId || l.subject === subjectId); }).length;
  }
  function subjectDesc(s) {
    var d = s.desc || "";
    if (grade === 6) return d;
    return d.replace("للمستوى السادس", gradeName());
  }

  function subjectOf(l) { return SUBJECT_BY_ID[l.subject]; }

  function loadProgress() {
    try { return JSON.parse(localStorage.getItem(PROGRESS_KEY)) || {}; } catch (e) { return {}; }
  }
  function saveProgress() {
    try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress)); } catch (e) {}
  }
  var progress = loadProgress();

  function isDone(id) { return !!progress[id]; }

  /* ---------- favorites ---------- */
  function loadFavorites() {
    try { return JSON.parse(localStorage.getItem(FAV_KEY)) || {}; } catch (e) { return {}; }
  }
  function saveFavorites() {
    try { localStorage.setItem(FAV_KEY, JSON.stringify(favorites)); } catch (e) {}
  }
  var favorites = loadFavorites();
  function isFav(id) { return !!favorites[id]; }

  function favLabel(on) { return on ? "إزالة من المفضلة" : "إضافة إلى المفضلة"; }

  function updateFavButtons(id) {
    var on = isFav(id);
    Array.prototype.forEach.call(document.querySelectorAll('[data-fav="' + id + '"]'), function (b) {
      if (b.id === "favBtn") {
        b.className = "btn " + (on ? "btn-fav" : "btn-outline");
        b.textContent = on ? "★ في مفضلاتي" : "☆ أضف إلى المفضلة";
      } else {
        b.classList.toggle("active", on);
        b.textContent = on ? "★" : "☆";
      }
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.setAttribute("aria-label", favLabel(on));
      b.setAttribute("title", favLabel(on));
    });
  }

  /* ---------- theme (light / dark) ---------- */
  function applyTheme(theme) {
    var dark = theme === "dark";
    if (dark) document.documentElement.setAttribute("data-theme", "dark");
    else document.documentElement.removeAttribute("data-theme");
    var btn = document.getElementById("themeToggle");
    if (btn) {
      btn.textContent = dark ? "☀️" : "🌙";
      btn.setAttribute("aria-pressed", dark ? "true" : "false");
      btn.setAttribute("aria-label", dark ? "تفعيل الوضع النهاري" : "تفعيل الوضع الليلي");
      btn.setAttribute("title", dark ? "الوضع النهاري" : "الوضع الليلي");
    }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#0b1220" : "#2563eb");
  }

  function initTheme() {
    var saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
    if (!saved) {
      saved = (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) ? "dark" : "light";
    }
    applyTheme(saved);
    var btn = document.getElementById("themeToggle");
    if (btn) btn.addEventListener("click", function () {
      var dark = document.documentElement.getAttribute("data-theme") === "dark";
      var next = dark ? "light" : "dark";
      applyTheme(next);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
    });
  }
  function doneCount(subjectId) {
    return LESSONS.filter(function (l) { return l.grade === grade && l.subject === subjectId && progress[l.id]; }).length;
  }
  function totalDone() {
    return LESSONS.filter(function (l) { return l.grade === grade && progress[l.id]; }).length;
  }
  function pct(done, total) {
    if (!total) return 0;
    return Math.round((done / total) * 100);
  }

  /* ---------- grade chooser ---------- */
  function setGrade(g) {
    if (!(g >= 1 && g <= 6) || g === grade) return;
    grade = g;
    saveGrade();
    window.ta3allamGradeName = gradeName();
    var r = parseHash();
    if (r.name === "lesson" && LESSON_BY_ID[r.id] && LESSON_BY_ID[r.id].grade !== grade) {
      location.hash = "#/";
      return;
    }
    if (r.name === "subject" && (SUBJECTS_BY_GRADE[grade] || []).indexOf(r.id) === -1) {
      location.hash = "#/subjects";
      return;
    }
    if (r.name === "quiz" && window.TA3ALLAM_QUIZ_UI && !window.TA3ALLAM_QUIZ_UI.has(r.id, grade)) {
      location.hash = "#/subjects";
      return;
    }
    render();
  }

  function initGradeSelect() {
    var sel = document.getElementById("gradeSelect");
    if (!sel) return;
    var html = "";
    for (var g = 1; g <= 6; g++) html += '<option value="' + g + '">' + GRADE_NAMES[g] + '</option>';
    sel.innerHTML = html;
    sel.value = String(grade);
    sel.addEventListener("change", function () { setGrade(parseInt(sel.value, 10)); });
  }

  function syncGradeSelect() {
    var sel = document.getElementById("gradeSelect");
    if (sel) sel.value = String(grade);
  }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  var app = document.getElementById("app");
  var navToggle = document.getElementById("navToggle");
  var mainNav = document.getElementById("mainNav");

  var currentSearch = "";
  var timerId = null;
  var timerRunning = false;
  var timerRemaining = 25 * 60;
  var timerTotal = 25 * 60;

  /* ---------- small UI helpers ---------- */
  function subjectCard(s) {
    var list = LESSONS.filter(function (l) { return l.grade === grade && l.subject === s.id; });
    var done = doneCount(s.id);
    var p = pct(done, list.length);
    return '' +
      '<a class="subject-card" href="#/subject/' + s.id + '" style="--accent:' + s.color + '">' +
        '<div class="subject-icon" aria-hidden="true">' + s.icon + '</div>' +
        '<h3>' + esc(s.name) + '</h3>' +
        '<p style="margin:0;color:var(--muted);font-size:.92rem">' + esc(subjectDesc(s)) + '</p>' +
        '<div class="progress-track" aria-hidden="true"><div class="progress-fill" style="width:' + p + '%"></div></div>' +
        '<div class="subject-meta"><span>' + list.length + ' درساً</span><span>' + done + ' / ' + list.length + ' منجز</span></div>' +
        '<span class="arrow">افتح المادة ←</span>' +
      '</a>';
  }

  function lessonRow(l) {
    var s = subjectOf(l);
    var done = isDone(l.id);
    var fav = isFav(l.id);
    return '' +
      '<div class="lesson-row' + (done ? ' done' : '') + '" style="--accent:' + s.color + '">' +
        '<span class="lesson-num" aria-hidden="true">' + l.num + '</span>' +
        '<a class="lesson-info" href="#/lesson/' + l.id + '">' +
          '<h3>' + esc(l.title) + '</h3>' +
          '<div class="meta"><span>' + esc(s.name) + '</span><span>' + gradeName(l.grade) + '</span><span>' + l.pages + ' صفحة</span>' +
          (done ? '<span style="color:var(--green);font-weight:700">✓ منجز</span>' : '') +
          '</div>' +
        '</a>' +
        '<div class="lesson-actions">' +
          '<button type="button" class="fav-btn' + (fav ? ' active' : '') + '" data-fav="' + l.id + '" ' +
            'aria-pressed="' + (fav ? 'true' : 'false') + '" aria-label="' + favLabel(fav) + '" title="' + favLabel(fav) + '">' + (fav ? '★' : '☆') + '</button>' +
          '<button type="button" class="status-dot' + (done ? ' done' : '') + '" data-toggle="' + l.id + '" ' +
            'aria-label="' + (done ? "إلغاء إنجاز الدرس" : "تحديد الدرس كمنجز") + '" title="' +
            (done ? "إلغاء الإنجاز" : "تحديد كمنجز") + '">✓</button>' +
          '<a class="btn btn-ghost btn-sm" href="#/lesson/' + l.id + '">فتح الدرس</a>' +
        '</div>' +
      '</div>';
  }

  function gradeChooser() {
    var btns = [1, 2, 3, 4, 5, 6].map(function (g) {
      var on = g === grade;
      return '<button type="button" class="grade-btn' + (on ? ' active' : '') + '" data-grade="' + g + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        '<span class="grade-num" aria-hidden="true">' + g + '</span>' +
        '<strong>' + GRADE_NAMES[g] + '</strong>' +
        '<small>' + lessonCount(g) + ' درساً</small>' +
      '</button>';
    }).join("");
    return '<div class="grade-grid" role="group" aria-label="اختر مستواك الدراسي">' + btns + '</div>';
  }

  /* ---------- welcome splash (صفحة الترحيب) ---------- */
  function initWelcome() {
    var splash = document.getElementById("welcomeSplash");
    if (!splash) return;
    var KEY = "ta3allam:welcome:v1";
    var seen = false;
    try { seen = sessionStorage.getItem(KEY) === "1"; } catch (e) {}
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (seen || reduce) { splash.remove(); return; }
    function markChips() {
      splash.querySelectorAll("[data-welcome-grade]").forEach(function (b) {
        var on = parseInt(b.getAttribute("data-welcome-grade"), 10) === grade;
        b.classList.toggle("active", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
    }
    markChips();
    document.body.classList.add("welcome-open");
    var done = false;
    function close() {
      if (done) return;
      done = true;
      try { sessionStorage.setItem(KEY, "1"); } catch (e) {}
      document.body.classList.remove("welcome-open");
      splash.classList.add("closing");
      setTimeout(function () { if (splash.parentNode) splash.parentNode.removeChild(splash); }, 380);
    }
    splash.querySelectorAll("[data-welcome-grade]").forEach(function (b) {
      b.addEventListener("click", function (ev) {
        ev.stopPropagation();
        setGrade(parseInt(b.getAttribute("data-welcome-grade"), 10));
        markChips();
      });
    });
    var startBtn = document.getElementById("welcomeStart");
    if (startBtn) startBtn.addEventListener("click", function (ev) { ev.stopPropagation(); close(); });
    splash.addEventListener("click", function () { close(); });
    document.addEventListener("keydown", function onKey(ev) {
      if (ev.key !== "Escape" && ev.key !== "Enter") return;
      if (ev.key === "Enter" && ev.target && ev.target.closest && ev.target.closest("[data-welcome-grade]")) return;
      document.removeEventListener("keydown", onKey);
      close();
    });
    setTimeout(close, 8000);
  }

  /* ---------- daily question (سؤال اليوم) ---------- */
  var DAILY_KEY = "ta3allam:daily:v1";

  function dailyHash(s) {
    var h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
    return h;
  }
  function dailyDateStr(d) {
    d = d || new Date();
    var p = function (n) { return (n < 10 ? "0" : "") + n; };
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }
  function dailyShiftStr(days) {
    var d = new Date();
    d.setDate(d.getDate() + days);
    return dailyDateStr(d);
  }
  function dailyPick() {
    var bank = window.TA3ALLAM_SUBJECT_QUIZ;
    if (!bank || !bank.questions) return null;
    var band = grade <= 2 ? 1 : grade <= 4 ? 2 : 3;
    var subjects = gradeSubjects().map(function (s) { return s.id; }).filter(function (id) {
      var arr = bank.questions[id] || [];
      return arr.some(function (q) { return q && q.band === band; });
    });
    if (!subjects.length) return null;
    var today = dailyDateStr();
    var subjectId = subjects[dailyHash(today + ":" + grade) % subjects.length];
    var pool = (bank.questions[subjectId] || []).filter(function (q) { return q && q.band === band; });
    if (!pool.length) return null;
    var q = pool[dailyHash(today + ":" + subjectId + ":" + grade) % pool.length];
    var rotate = dailyHash(today + ":opt") % 4;
    var rotated = q.options.slice(rotate).concat(q.options.slice(0, rotate));
    var correctIdx = (((q.a - rotate) % 4) + 4) % 4;
    return { date: today, subjectId: subjectId, question: q.q, options: rotated, correctIdx: correctIdx, fact: q.fact || "", topic: q.topic || "" };
  }
  function dailyState() {
    try {
      var s = JSON.parse(localStorage.getItem(DAILY_KEY) || "null");
      if (s && typeof s === "object") return s;
    } catch (e) {}
    return {};
  }
  function dailySave(s) { try { localStorage.setItem(DAILY_KEY, JSON.stringify(s)); } catch (e) {} }
  function dailyAnsweredInfo(pick) {
    if (!pick) return null;
    var s = dailyState();
    if (s.date === pick.date && s.grade === grade && s.subjectId === pick.subjectId && typeof s.picked === "number" && s.picked >= 0) return s;
    return null;
  }
  function dailyBodyHtml(pick, answered) {
    if (!pick) return '<p class="daily-empty">لا توجد أسئلة اليوم لهذا المستوى. جرّب الاختبارات في المواد 🎯</p>';
    var s = SUBJECT_BY_ID[pick.subjectId];
    var letters = ["أ", "ب", "ج", "د"];
    var opts = pick.options.map(function (opt, i) {
      var cls = "daily-opt";
      var disabled = "";
      if (answered) {
        disabled = " disabled";
        if (i === pick.correctIdx) cls += " correct";
        else if (i === answered.picked) cls += " wrong";
        else cls += " dim";
      }
      return '<button type="button" class="' + cls + '" data-daily-opt="' + i + '"' + disabled + '><span class="daily-letter" aria-hidden="true">' + letters[i] + "</span><span>" + esc(opt) + "</span></button>";
    }).join("");
    var feedback = "";
    if (answered) {
      var right = answered.picked === pick.correctIdx;
      feedback = '<div class="daily-feedback ' + (right ? "ok" : "no") + '" role="status">' +
        '<img class="feedback-mascot" src="assets/mascot/' + (right ? "party" : "sad") + '.webp" alt="">' +
        (right ? "✅ أحسنت! إجابة صحيحة." : "❌ ليس تماماً. الإجابة الصحيحة هي: " + esc(pick.options[pick.correctIdx])) +
        (pick.fact ? '<div class="daily-fact">💡 ' + esc(pick.fact) + "</div>" : "") +
        '<div class="daily-again">📅 عد غداً لسؤال جديد!</div></div>';
    }
    var streak = answered && answered.streak > 0 ? '<span class="daily-streak">🔥 سلسلة أيام: ' + answered.streak + "</span>" : "";
    return "" +
      '<div class="daily-meta"><span class="chip">' + (s ? esc(s.icon + " " + s.name) : esc(pick.subjectId)) + "</span>" +
      (pick.topic ? '<span class="chip">' + esc(pick.topic) + "</span>" : "") + streak + "</div>" +
      '<p class="daily-q">' + esc(pick.question) + "</p>" +
      '<div class="daily-options">' + opts + "</div>" + feedback;
  }
  function dailyQuestionHtml() {
    var pick = dailyPick();
    var answered = dailyAnsweredInfo(pick);
    return '<section class="section" aria-labelledby="dailyTitle"><div class="daily-card" id="dailyCard">' +
      '<div class="daily-head"><img class="daily-mascot" src="assets/mascot/think.webp" alt=""><h2 id="dailyTitle">📅 سؤال اليوم</h2><span class="daily-date">' + esc(dailyDateStr()) + "</span></div>" +
      '<div id="dailyBody">' + dailyBodyHtml(pick, answered) + "</div>" +
      "</div></section>";
  }
  function initDailyQuestion() {
    var body = document.getElementById("dailyBody");
    if (!body) return;
    body.addEventListener("click", function (ev) {
      var btn = ev.target.closest ? ev.target.closest("[data-daily-opt]") : null;
      if (!btn || btn.disabled) return;
      var pick = dailyPick();
      if (!pick) return;
      var picked = parseInt(btn.getAttribute("data-daily-opt"), 10);
      var prev = dailyState();
      var streak = 1;
      if (prev.lastDate === dailyShiftStr(-1) && prev.streak > 0) streak = prev.streak + 1;
      else if (prev.lastDate === pick.date && prev.streak > 0) streak = prev.streak;
      var answered = { date: pick.date, grade: grade, subjectId: pick.subjectId, picked: picked, streak: streak, lastDate: pick.date };
      dailySave(answered);
      var fresh = document.getElementById("dailyBody");
      if (fresh) fresh.innerHTML = dailyBodyHtml(pick, answered);
    });
  }

  /* ---------- views ---------- */
  function viewHome() {
    var gLessons = gradeLessons();
    var gSubjects = gradeSubjects();
    var total = gLessons.length;
    var done = totalDone();
    var cards = gSubjects.map(subjectCard).join("");
    return '' +
      '<section class="hero">' +
        '<div class="hero-content">' +
          '<span class="hero-badge">🎓 ' + gradeName() + ' ابتدائي</span>' +
          '<h1>مرحباً بك في موقع تعلّم!</h1>' +
          '<p>كل دروس ' + gradeName() + ' في مكان واحد، مع ألعاب ممتعة: الفضاء، الدول، الحيوانات، الرياضيات والمزيد. تعلّم، العب، وتابع تقدمك.</p>' +
          '<div class="hero-actions">' +
            '<a class="btn btn-white" href="#/subjects">📚 ابدأ التعلم</a>' +
            '<a class="btn btn-hero-game" href="#/games">🎮 العب الآن</a>' +
            '<a class="btn btn-hero-ghost" href="#/about">👋 عن الموقع</a>' +
          '</div>' +
          '<div class="hero-stats">' +
            '<div class="hero-stat">المواد <span>' + gSubjects.length + '</span></div>' +
            '<div class="hero-stat">الدروس <span>' + total + '</span></div>' +
            '<div class="hero-stat">الألعاب <span>8</span></div>' +
            '<div class="hero-stat">تقدمك <span>' + pct(done, total) + '%</span></div>' +
          '</div>' +
        '</div>' +
        '<div class="hero-art">' +
          '<img src="assets/mascot/jump.webp" alt="تميمة تعلّم" width="150" height="150" class="hero-mascot">' +
        '</div>' +
      '</section>' +

      dailyQuestionHtml() +

      '<section class="section" id="grade">' +
        '<div class="section-head"><div><h2>اختر مستواك الدراسي</h2><p>اختر مستواك لتظهر لك دروسه. يمكنك تغييره في أي وقت.</p></div></div>' +
        gradeChooser() +
      '</section>' +

      '<section class="section">' +
        '<div class="section-head"><div><h2>ابحث عن درس</h2><p>اكتب اسم الدرس أو اسم المادة.</p></div></div>' +
        '<div class="search-box"><span class="icon" aria-hidden="true">🔍</span>' +
          '<input type="search" id="homeSearch" placeholder="مثال: الهواء، الكسور، التربية الإسلامية…" value="' + esc(currentSearch) + '" aria-label="البحث عن درس"></div>' +
        '<div class="lessons-list" id="homeResults"></div>' +
      '</section>' +

      '<section class="section" id="subjects">' +
        '<div class="section-head"><div><h2>المواد الدراسية</h2><p>اختر مادة لترى كل دروس ' + gradeName() + '.</p></div></div>' +
        '<div class="subjects-grid">' + cards + '</div>' +
      '</section>' +

      '<section class="section">' +
        '<div class="section-head"><div><h2>ماذا يجد التلميذ هنا؟</h2></div></div>' +
        '<div class="features-grid">' +
          '<div class="feature"><div class="emoji">📚</div><h3>دروس مرتبة</h3><p>كل دروس المرحلة الابتدائية من المستوى الأول إلى السادس، جاهزة للقراءة والتحميل بصيغة PDF.</p></div>' +
          '<a class="feature feature-link" href="#/games"><div class="emoji">🎮</div><h3>ألعاب تعليمية</h3><p>ثماني ألعاب: الفضاء، الدول، الحيوانات، لغتي، المغرب، الرياضيات، التخمين وترتيب الحروف. اضغط وابدأ اللعب! واختبر نفسك في كل مادة من صفحة الدرس أو المادة.</p></a>' +
          '<div class="feature"><div class="emoji">📈</div><h3>تتبع التقدم</h3><p>حدد الدروس التي أنهيتها وشاهد تقدمك في كل مادة.</p></div>' +
          '<div class="feature"><div class="emoji">🧰</div><h3>أدوات الدراسة</h3><p>مؤقت للدراسة ودفتر ملاحظات صغير، يعملان في متصفحك.</p></div>' +
        '</div>' +
      '</section>';
  }

  function viewSubjects() {
    var gSubjects = gradeSubjects();
    return '' +
      '<div class="page-head">' +
        '<div class="title-wrap"><div class="big-icon" aria-hidden="true">📚</div><div><h1>المواد الدراسية</h1><p class="sub">' + gSubjects.length + ' مواد و' + gradeLessons().length + ' درساً في ' + gradeName() + '.</p></div></div>' +
      '</div>' +
      '<div class="section"><div class="subjects-grid">' + gSubjects.map(subjectCard).join("") + '</div></div>';
  }

  function viewSubject(subjectId) {
    var s = SUBJECT_BY_ID[subjectId];
    if (!s || (SUBJECTS_BY_GRADE[grade] || []).indexOf(subjectId) === -1) return viewNotFound();
    var list = LESSONS.filter(function (l) { return l.grade === grade && l.subject === subjectId; });
    var done = doneCount(subjectId);
    var p = pct(done, list.length);
    var q = currentSearch.trim().toLowerCase();
    var shown = q ? list.filter(function (l) { return l.title.toLowerCase().indexOf(q) !== -1; }) : list;
    var rows = shown.length ? shown.map(lessonRow).join("") :
      '<div class="empty-state"><img class="empty-mascot" src="assets/mascot/surprised.webp" alt=""><h3>لا يوجد درس بهذا الاسم</h3><p>جرب كلمة أخرى.</p></div>';
    return '' +
      '<nav class="crumbs" aria-label="مسار التنقل"><a href="#/">الرئيسية</a><span class="sep">/</span><a href="#/subjects">المواد</a><span class="sep">/</span><span>' + esc(s.name) + '</span></nav>' +
      '<div class="page-head" style="--accent:' + s.color + '">' +
        '<div class="title-wrap"><div class="big-icon" aria-hidden="true">' + s.icon + '</div>' +
          '<div><h1>' + esc(s.name) + '</h1><p class="sub">' + list.length + ' درساً • ' + gradeName() + ' • ' + esc(subjectDesc(s)) + '</p></div></div>' +
        '<div class="head-progress"><div class="label"><span>تقدمك في المادة</span><span>' + done + ' / ' + list.length + '</span></div>' +
          '<div class="progress-track" style="--accent:' + s.color + '" aria-hidden="true"><div class="progress-fill" style="width:' + p + '%"></div></div></div>' +
      '</div>' +
      '<div class="quiz-cta-row"><img class="page-mascot" src="assets/mascot/proud.webp" alt="">' +
        (window.TA3ALLAM_QUIZ_UI && window.TA3ALLAM_QUIZ_UI.has(subjectId, grade) ?
          '<a class="btn btn-primary btn-lg" href="#/quiz/' + subjectId + '">🎯 اختبر نفسك</a>' +
          '<span class="quiz-best">' + (window.TA3ALLAM_QUIZ_UI.best(grade, subjectId) > 0 ? '🏆 أفضل نتيجة: ' + window.TA3ALLAM_QUIZ_UI.best(grade, subjectId) + '%' : '') + '</span>' +
          '<span class="quiz-badge">' + (window.TA3ALLAM_QUIZ_UI.badge(grade, subjectId) || '') + '</span>' : '') +
      '</div>' +
      '<div class="search-row"><div class="search-box"><span class="icon" aria-hidden="true">🔍</span>' +
        '<input type="search" id="subjectSearch" placeholder="ابحث في دروس ' + esc(s.name) + '…" value="' + esc(currentSearch) + '" aria-label="البحث في الدروس"></div></div>' +
      '<div class="lessons-list" id="subjectLessons">' + rows + '</div>';
  }

  function viewFavorites() {
    var list = LESSONS.filter(function (l) { return favorites[l.id]; });
    var rows = list.length ? list.map(lessonRow).join("") :
      '<div class="empty-state"><img class="empty-mascot" src="assets/mascot/sad.webp" alt=""><h3>لا توجد دروس في مفضلاتك بعد</h3>' +
      '<p>اضغط على النجمة ☆ بجانب أي درس لإضافته هنا.</p>' +
      '<p style="margin-top:12px"><a class="btn btn-primary btn-sm" href="#/subjects">تصفح المواد</a></p></div>';
    return '' +
      '<div class="page-head" style="--accent:#f59e0b">' +
        '<div class="title-wrap"><div class="big-icon" aria-hidden="true">★</div>' +
          '<div><h1>مفضلاتي</h1><p class="sub">' +
            (list.length ? list.length + ' درساً محفوظاً في هذا المتصفح.' : 'احفظ الدروس المهمة بنقرة واحدة.') +
          '</p></div></div>' +
      '</div>' +
      '<div class="lessons-list" id="favLessons">' + rows + '</div>';
  }

  function viewLesson(lessonId) {
    var l = LESSON_BY_ID[lessonId];
    if (!l) return viewNotFound();
    var s = subjectOf(l);
    var list = LESSONS.filter(function (x) { return x.subject === l.subject && x.grade === l.grade; });
    var idx = list.findIndex(function (x) { return x.id === l.id; });
    var prev = idx > 0 ? list[idx - 1] : null;
    var next = idx < list.length - 1 ? list[idx + 1] : null;
    var done = isDone(l.id);
    var fav = isFav(l.id);
    return '' +
      '<nav class="crumbs" aria-label="مسار التنقل"><a href="#/">الرئيسية</a><span class="sep">/</span><a href="#/subjects">المواد</a><span class="sep">/</span><a href="#/subject/' + s.id + '">' + esc(s.name) + '</a><span class="sep">/</span><span>الدرس ' + l.num + '</span></nav>' +
      '<article class="lesson-head" style="--accent:' + s.color + '">' +
        '<div class="lesson-tags"><span class="chip">' + s.icon + ' ' + esc(s.name) + '</span><span class="chip">' + gradeName(l.grade) + '</span><span class="chip">الدرس ' + l.num + '</span><span class="chip">' + l.pages + ' صفحة</span></div>' +
        '<h1>' + esc(l.title) + '</h1>' +
        '<img class="lesson-mascot no-print" src="assets/mascot/read.webp" alt="" aria-hidden="true">' +
        '<div class="lesson-toolbar">' +
          '<a class="btn btn-primary" href="' + l.pdf + '" download>📄 تحميل الدرس PDF</a>' +
          '<button type="button" class="btn btn-outline" id="printBtn">🖨️ طباعة</button>' +
          '<button type="button" class="btn ' + (fav ? 'btn-fav' : 'btn-outline') + '" id="favBtn" data-fav="' + l.id + '" aria-pressed="' + (fav ? 'true' : 'false') + '" aria-label="' + favLabel(fav) + '" title="' + favLabel(fav) + '">' + (fav ? '★ في مفضلاتي' : '☆ أضف إلى المفضلة') + '</button>' +
          '<button type="button" class="btn ' + (done ? 'btn-green' : 'btn-ghost') + '" id="doneBtn" data-toggle="' + l.id + '">' + (done ? '✓ تم إنجاز الدرس' : 'تحديد الدرس كمنجز') + '</button>' +
          (window.TA3ALLAM_QUIZ_UI && window.TA3ALLAM_QUIZ_UI.has(l.subject, l.grade) ? '<a class="btn btn-primary" href="#/quiz/' + esc(l.subject) + '">🎯 اختبر نفسك في هذه المادة</a>' : '') +
        '</div>' +
      '</article>' +
      '<div class="pdf-wrap"><iframe id="pdfFrame" src="' + l.pdf + '#view=FitH" title="' + esc(l.title) + ' — ملف الدرس PDF"></iframe>' +
        '<p class="pdf-note">إذا لم يظهر الملف داخل الصفحة، استعمل زر «تحميل الدرس PDF» أو افتحه في نافذة جديدة.</p></div>' +
      '<div class="lesson-nav">' +
        (prev ? '<a class="btn btn-ghost" href="#/lesson/' + prev.id + '">→ الدرس السابق: ' + esc(prev.title) + '</a>' : '<span></span>') +
        (next ? '<a class="btn btn-ghost" href="#/lesson/' + next.id + '">الدرس التالي: ' + esc(next.title) + ' ←</a>' : '<span></span>') +
      '</div>';
  }

  function viewProgress() {
    var gLessons = gradeLessons();
    var gSubjects = gradeSubjects();
    var total = gLessons.length;
    var done = totalDone();
    var p = pct(done, total);
    var items = gSubjects.map(function (s) {
      var list = gLessons.filter(function (l) { return l.subject === s.id; });
      var d = doneCount(s.id);
      var pp = pct(d, list.length);
      return '' +
        '<div class="progress-item" style="--accent:' + s.color + '">' +
          '<div class="p-icon" aria-hidden="true">' + s.icon + '</div>' +
          '<div class="p-info"><strong>' + esc(s.name) + '</strong>' +
            '<div class="progress-track" style="margin:6px 0"><div class="progress-fill" style="width:' + pp + '%"></div></div>' +
            '<small>' + d + ' من ' + list.length + ' درساً</small></div>' +
          '<div class="p-right">' + pp + '%</div>' +
        '</div>';
    }).join("");
    return '' +
      '<div class="page-head">' +
        '<div class="title-wrap"><img class="page-mascot" src="assets/mascot/party.webp" alt=""><div class="big-icon" aria-hidden="true">📈</div><div><h1>تقدمي</h1><p class="sub">' + gradeName() + ' • هذه النتائج محفوظة في هذا المتصفح فقط.</p></div></div>' +
        '<button type="button" class="btn btn-danger" id="resetProgress">↺ إعادة ضبط التقدم</button>' +
        '<a class="btn btn-primary" href="#/report">🏅 تقرير التقدم / شهادة</a>' +
      '</div>' +
      '<div class="stats-grid">' +
        '<div class="stat-card"><div class="num">' + done + '</div><div class="lab">درساً منجزاً</div></div>' +
        '<div class="stat-card"><div class="num">' + (total - done) + '</div><div class="lab">درساً متبقياً</div></div>' +
        '<div class="stat-card"><div class="num">' + p + '%</div><div class="lab">من مجموع الدروس</div></div>' +
      '</div>' +
      '<div class="progress-list">' + items + '</div>';
  }

  function viewReport() {
    var gLessons = gradeLessons();
    var gSubjects = gradeSubjects();
    var total = gLessons.length;
    var done = totalDone();
    var p = pct(done, total);
    var student = "";
    try { student = localStorage.getItem("ta3allam:student:v1") || ""; } catch (e) {}
    var studentDisplay = student || "التلميذ(ة)";
    var dateStr = "";
    try {
      dateStr = new Date().toLocaleDateString("ar-MA", { year: "numeric", month: "long", day: "numeric" });
    } catch (e) {
      dateStr = new Date().toLocaleDateString();
    }

    var subjRows = gSubjects.map(function (s) {
      var list = gLessons.filter(function (l) { return l.subject === s.id; });
      var d = doneCount(s.id);
      var pp = pct(d, list.length);
      var qb = window.TA3ALLAM_QUIZ_UI ? window.TA3ALLAM_QUIZ_UI.best(grade, s.id) : 0;
      var qbadge = window.TA3ALLAM_QUIZ_UI && window.TA3ALLAM_QUIZ_UI.badge(grade, s.id);
      return '' +
        '<div class="report-subj" style="--accent:' + s.color + '">' +
          '<div class="rs-icon" aria-hidden="true">' + s.icon + '</div>' +
          '<div class="rs-info"><strong>' + esc(s.name) + '</strong>' +
            '<div class="progress-track" style="margin:4px 0"><div class="progress-fill" style="width:' + pp + '%"></div></div>' +
            '<small>' + d + ' من ' + list.length + ' درساً' + (qb > 0 ? ' • اختبار ' + qb + '%' : '') + '</small></div>' +
          '<div class="rs-right">' + pp + '%' + (qbadge ? ' ' + qbadge : '') + '</div>' +
        '</div>';
    }).join("");

    var gameList = [
      { icon: "🚀", title: "رحلة إلى الفضاء", key: "space" },
      { icon: "🌍", title: "جولة حول العالم", key: "countries" },
      { icon: "🧮", title: "تحدي الرياضيات", key: "math" },
      { icon: "🕵️", title: "لعبة التخمين", key: "riddles" },
      { icon: "🦁", title: "عالم الحيوان", key: "animals" },
      { icon: "📖", title: "لغتي الجميلة", key: "arabic" },
      { icon: "🇲🇦", title: "المغرب بلدي", key: "morocco" },
      { icon: "🔤", title: "رتّب الحروف", key: "scramble" }
    ];
    var gScores = {};
    try { gScores = JSON.parse(localStorage.getItem("ta3allam:games:v1")) || {}; } catch (e) {}
    var gameRows = gameList.map(function (gm) {
      var b = typeof gScores[gm.key] === "number" ? gScores[gm.key] : 0;
      return '' +
        '<div class="report-game">' +
          '<span class="rg-icon" aria-hidden="true">' + gm.icon + '</span>' +
          '<div class="rg-info"><strong>' + gm.title + '</strong><small>' + (b > 0 ? '🏆 أفضل نتيجة ' + b + '%' : 'لم تُجرَّب بعد') + '</small></div>' +
          '<div class="rg-right">' + (b > 0 ? b + '%' : '—') + '</div>' +
        '</div>';
    }).join("");

    var quizRows = gSubjects.map(function (s) {
      var b = window.TA3ALLAM_QUIZ_UI ? window.TA3ALLAM_QUIZ_UI.best(grade, s.id) : 0;
      var bd = window.TA3ALLAM_QUIZ_UI && window.TA3ALLAM_QUIZ_UI.badge(grade, s.id);
      return '' +
        '<div class="report-quiz">' +
          '<span class="rq-icon" aria-hidden="true">' + s.icon + '</span>' +
          '<div class="rq-info"><strong>اختبار ' + esc(s.name) + '</strong><small>' + (b > 0 ? '🏆 أفضل نتيجة ' + b + '%' : 'لم يُجرَّب بعد') + '</small></div>' +
          '<div class="rq-right">' + (b > 0 ? (b + '%' + (bd ? ' ' + bd : '')) : '—') + '</div>' +
        '</div>';
    }).join("");

    var overallMsg = p === 100 ? "أتممتَ جميع دروس هذا المستوى! 🎉" :
      p >= 75 ? "عمل رائع! واصل هذا الاجتهاد." :
      p >= 50 ? "تقدم جيد، واصل المراجعة." :
      p >= 1 ? "بداية موفقة، واصل التعلم." :
      "رحلة التعلم تبدأ بخطوة — هيّا نبدأ!";

    return '' +
      '<div class="page-head">' +
        '<div class="title-wrap"><div class="big-icon" aria-hidden="true">🏅</div><div><h1>تقرير التقدم والشهادة</h1><p class="sub">' + gradeName() + ' • محفوظ في هذا المتصفح فقط، لا يُرسل لأي خادم.</p></div></div>' +
      '</div>' +

      '<div class="report-actions no-print">' +
        '<a class="btn btn-outline btn-sm" href="#/progress">← العودة إلى تقدمي</a>' +
        '<label class="report-name-label" for="reportStudentName">اسم التلميذ(ة):</label>' +
        '<input type="text" id="reportStudentName" maxlength="60" placeholder="اكتب اسم التلميذ(ة)" dir="auto" value="' + esc(student) + '" aria-label="اسم التلميذ">' +
        '<button type="button" class="btn btn-primary" id="reportPrintBtn">🖨️ طباعة / حفظ PDF</button>' +
      '</div>' +

      '<div class="report-sheet">' +
        '<div class="report-header">' +
          '<img src="assets/logo.svg" alt="شعار تعلّم" class="report-logo" width="48" height="48">' +
          '<div><div class="report-site">تعلّم — Ta3allam</div><div class="report-title">🏅 شهادة تقدير وتقرير التقدم</div></div>' +
        '</div>' +
        '<div class="report-student">' +
          '<div><strong>التلميذ(ة):</strong> <strong id="reportStudentNameDisplay">' + esc(studentDisplay) + '</strong></div>' +
          '<div><strong>المستوى:</strong> ' + esc(gradeName()) + '</div>' +
          '<div><strong>التاريخ:</strong> ' + esc(dateStr) + '</div>' +
        '</div>' +
        '<div class="report-message">' + esc(overallMsg) + '</div>' +

        '<div class="report-summary">' +
          '<div class="report-sum-item"><div class="rsi-num">' + done + '</div><div class="rsi-lab">درساً منجزاً</div></div>' +
          '<div class="report-sum-item"><div class="rsi-num">' + (total - done) + '</div><div class="rsi-lab">درساً متبقياً</div></div>' +
          '<div class="report-sum-item"><div class="rsi-num">' + p + '%</div><div class="rsi-lab">نسبة التقدم</div></div>' +
        '</div>' +

        '<div class="report-section">' +
          '<div class="report-section-head">الدروس المكتملة حسب المادة</div>' +
          '<div class="report-list">' + subjRows + '</div>' +
        '</div>' +

        '<div class="report-section">' +
          '<div class="report-section-head">نتائج الألعاب التعليمية 🎮</div>' +
          '<div class="report-list">' + gameRows + '</div>' +
        '</div>' +

        '<div class="report-section">' +
          '<div class="report-section-head">اختبارات المواد 🎯</div>' +
          '<div class="report-list">' + quizRows + '</div>' +
        '</div>' +

        '<div class="report-signs">' +
          '<div class="report-sign"><div class="sign-line"></div><div class="sign-label">توقيع الولي</div></div>' +
          '<div class="report-sign"><div class="sign-line"></div><div class="sign-label">توقيع المعلم(ة)</div></div>' +
        '</div>' +
        '<div class="report-footer">تم إنشاء هذا التقرير من موقع تعلّم — Ta3allam • ' + esc(dateStr) + '</div>' +
      '</div>';
  }

  function viewTools() {
    return '' +
      '<div class="page-head">' +
        '<div class="title-wrap"><div class="big-icon" aria-hidden="true">🧰</div><div><h1>أدواتي</h1><p class="sub">أدوات صغيرة تساعدك على الدراسة.</p></div></div>' +
      '</div>' +
      '<div class="tools-grid">' +
        '<section class="tool-card">' +
          '<h2>⏱️ مؤقت الدراسة</h2><p>اختر مدة، ثم ابدأ الدراسة. سيرن تنبيه عند النهاية.</p>' +
          '<div class="timer-display" id="timerDisplay">25:00</div>' +
          '<div class="timer-presets">' +
            '<button type="button" class="btn btn-outline btn-sm" data-min="15">15 دقيقة</button>' +
            '<button type="button" class="btn btn-outline btn-sm" data-min="25" >25 دقيقة</button>' +
            '<button type="button" class="btn btn-outline btn-sm" data-min="45">45 دقيقة</button>' +
          '</div>' +
          '<div class="timer-actions">' +
            '<button type="button" class="btn btn-primary" id="timerStart">▶ ابدأ</button>' +
            '<button type="button" class="btn btn-outline" id="timerReset">↺ إعادة</button>' +
          '</div>' +
        '</section>' +
        '<section class="tool-card">' +
          '<h2>📝 دفتر ملاحظاتي</h2><p>اكتب ملاحظاتك. يحفظها الموقع تلقائياً في هذا المتصفح.</p>' +
          '<textarea class="notes-area" id="notesArea" placeholder="اكتب هنا ما تريد تذكره…" aria-label="دفتر الملاحظات"></textarea>' +
          '<div class="notes-status" id="notesStatus"></div>' +
        '</section>' +
      '</div>';
  }

  function viewGames() {
    if (window.TA3ALLAM_GAMES_UI) return window.TA3ALLAM_GAMES_UI.hubHtml();
    return '<div class="empty-state"><div class="big">🎮</div><h3>الألعاب غير متاحة الآن</h3><p>حاول تحديث الصفحة.</p></div>';
  }

  function viewGame(gameId) {
    if (window.TA3ALLAM_GAMES_UI && window.TA3ALLAM_GAMES_UI.has(gameId)) {
      return window.TA3ALLAM_GAMES_UI.gameHtml(gameId);
    }
    return viewNotFound();
  }

  function viewOurGames() {
    return '' +
      '<div class="page-head">' +
        '<div class="title-wrap"><img class="page-mascot" src="assets/mascot/jump.webp" alt=""><div class="big-icon" aria-hidden="true">🕹️</div>' +
          '<div><h1>ألعابنا</h1><p class="sub">ألعاب من صُنع الطالب <strong>ريان بلفاطمي</strong> — العب هنا مباشرة في المتصفح أو حمّل اللعبة على هاتفك.</p></div></div>' +
      '</div>' +

      '<article class="our-game-card">' +
        '<div class="our-game-top">' +
          '<img class="our-game-cover" src="assets/games/bubble-pop/assets/icons/icon-192.png" alt="أيقونة لعبة فقاعات تعلّم" width="84" height="84">' +
          '<div class="our-game-info">' +
            '<h2>فقاعات تعلّم <span class="chip">جديد ✨</span></h2>' +
            '<p class="our-game-by">من صُنع <strong>ريان بلفاطمي</strong> — من عائلة تطبيقات تعلّم</p>' +
            '<p class="our-game-desc">اضغط على الفقاعات الصحيحة وتعلّم قواعد كل مادة وأنت تلعب! سافر عبر عوالم المواد، واجه تحدي البطل في نهاية كل عالم، واجمع العملات والنجوم لشراء أزياء للتميمة من المتجر.</p>' +
            '<div class="our-game-chips"><span>🗺️ عوالم المواد</span><span>📅 تحدي يومي</span><span>♾️ سباق لا نهائي</span><span>✏️ تدريب بالدروس</span><span>🛒 متجر أزياء</span><span>🔊 أصوات وموسيقى</span></div>' +
          '</div>' +
        '</div>' +
        '<div class="our-game-actions">' +
          '<a class="btn btn-primary btn-lg" href="assets/games/ta3allam-bubble-pop.apk" download>📱 حمّل تطبيق الأندرويد (5 MB)</a>' +
          '<a class="btn btn-outline btn-lg" href="assets/games/bubble-pop/index.html" target="_blank" rel="noopener">🎮 العب بملء الشاشة</a>' +
        '</div>' +
        '<div class="our-game-preview">' +
          '<iframe src="assets/games/bubble-pop/index.html" title="فقاعات تعلّم — العب مباشرة" loading="lazy" allow="autoplay"></iframe>' +
        '</div>' +
        '<p class="our-game-caption">👆 جرّب اللعبة هنا مباشرة: تعمل باللمس والفأرة، وبدون إنترنت بعد أول تحميل.</p>' +
      '</article>' +

      '<article class="our-game-card our-game-soon">' +
        '<div class="our-game-top">' +
          '<div class="our-game-cover soon-cover" aria-hidden="true">🇲🇦</div>' +
          '<div class="our-game-info">' +
            '<h2>Moroccan Rise <span class="chip">قريباً</span></h2>' +
            '<p class="our-game-by">من صُنع <strong>ريان بلفاطمي</strong></p>' +
            '<p class="our-game-desc">🏃 لعبة جري ثلاثية الأبعاد عبر تاريخ المغرب: اركض مع الأبطال الحقيقيين من الأدارسة إلى اليوم، اجمع العملات والآثار من كل عصر، واشترِ القبعات والأصدقاء من المتجر.</p>' +
          '</div>' +
        '</div>' +
        '<div class="our-game-actions"><button type="button" class="btn btn-ghost btn-lg" disabled>⏳ قريباً على أندرويد</button></div>' +
      '</article>';
  }

  function viewAbout() {
    return '' +
      '<article class="about-card">' +
        '<div class="about-hero"><img src="assets/mascot/wave.webp" alt="تميمة تعلّم" width="110" height="110" class="about-mascot-img">' +
          '<div><h1>عن موقع تعلّم</h1><p>موقع عربي لتلاميذ المرحلة الابتدائية</p></div></div>' +
        '<p><strong>تعلّم</strong> مكان واحد يجمع كل ما يحتاجه تلميذ المرحلة الابتدائية من المستوى الأول إلى السادس: دروس المواد مرتبة حسب الأقسام، وملفات PDF جاهزة للقراءة والتحميل والطباعة، مع ألعاب تعليمية وتتبع للتقدم وأدوات صغيرة للدراسة.</p>' +
        '<h2>ماذا يجد التلميذ في الموقع؟</h2>' +
        '<ul class="about-list">' +
          '<li>دروس المرحلة الابتدائية من المستوى الأول إلى السادس، في مواد مرتبة حسب الأقسام.</li>' +
          '<li>ملف PDF لكل درس: للقراءة والتحميل والطباعة.</li>' +
          '<li>تتبع التقدم: يحدد التلميذ الدروس التي أنهيتها ويعرف نسبته في كل مادة.</li>' +
          '<li>أدوات دراسة صغيرة: مؤقت للدراسة ودفتر ملاحظات.</li>' +
          '<li>ثماني ألعاب تعليمية: الفضاء، الدول، الحيوانات، لغتي، المغرب، الرياضيات، التخمين وترتيب الحروف.</li>' +
        '</ul>' +
        '<div class="credit-box">' +
          '<div class="label">من صنع هذا الموقع؟</div>' +
          '<p class="name">الطالب ريان بلفاطمي</p>' +
          '<p>هذا الموقع من صنع الطالب <strong>ريان بلفاطمي</strong> من التعليم الابتدائي.</p>' +
          '<p class="thanks">💙 شكر كبير لكل من ساعده في إنجاز هذا العمل.</p>' +
        '</div>' +
      '</article>';
  }

  function viewNotFound() {
    return '<div class="empty-state"><img class="empty-mascot" src="assets/mascot/sad.webp" alt=""><h3>الصفحة غير موجودة</h3>' +
      '<p>قد يكون الرابط قديماً أو خاطئاً.</p>' +
      '<p style="margin-top:12px"><a class="btn btn-primary btn-sm" href="#/">العودة إلى الرئيسية</a></p></div>';
  }

  /* ---------- home search results ---------- */
  function updateHomeResults() {
    var box = document.getElementById("homeResults");
    if (!box) return;
    var q = currentSearch.trim().toLowerCase();
    if (!q) { box.innerHTML = ""; return; }
    var hits = gradeLessons().filter(function (l) {
      var s = subjectOf(l);
      return l.title.toLowerCase().indexOf(q) !== -1 || s.name.toLowerCase().indexOf(q) !== -1;
    }).slice(0, 12);
    box.innerHTML = hits.length ? hits.map(lessonRow).join("") :
      '<div class="empty-state"><img class="empty-mascot" src="assets/mascot/surprised.webp" alt=""><h3>لا يوجد درس بهذا الاسم</h3><p>جرب كلمة أخرى، أو اختر مادة من الأسفل.</p></div>';
  }

  /* ---------- exams ---------- */
  var EXAMS = window.TA3ALLAM_EXAMS || { grades: {} };
  var examFilter = "all";

  function pad2(n) { return (n < 10 ? "0" : "") + n; }

  function examsForGrade() {
    return (EXAMS.grades && EXAMS.grades[grade]) || [];
  }

  function examSubjectIds() {
    var seen = {}, out = [];
    examsForGrade().forEach(function (e) {
      (e.subjects || []).forEach(function (id) { if (!seen[id]) { seen[id] = true; out.push(id); } });
    });
    var order = SUBJECTS_BY_GRADE[grade] || [];
    out.sort(function (a, b) { return order.indexOf(a) - order.indexOf(b); });
    return out;
  }

  function examSubject(id) {
    return SUBJECT_BY_ID[id] || { id: id, name: id, icon: "📘", color: "#2563eb" };
  }

  function examTitle(e) {
    if (e.mode === "subject" && e.subjects && e.subjects.length === 1) return examSubject(e.subjects[0]).name;
    return "امتحان شامل";
  }

  function examImageUrl(e, answers) {
    return "exams/grade-" + grade + "/exam-" + pad2(grade) + "-" + pad2(e.n) + (answers ? "-answers" : "") + ".png";
  }

  function examSubChips(e) {
    return (e.subjects || []).map(function (id) {
      var s = examSubject(id);
      return '<span class="exam-sub-chip" style="--accent:' + s.color + '">' + s.icon + ' ' + esc(s.name) + '</span>';
    }).join("");
  }

  function examLessonsBox(e, open) {
    var items = (e.lessons || []).map(function (l) {
      return '<li><span class="exam-lcode">' + esc(l.code) + '</span><span>' + esc(l.title) + '</span></li>';
    }).join("");
    return '<details class="exam-lessons-box"' + (open ? ' open' : '') + '><summary>📖 الدروس المشمولة (' + (e.lessons || []).length + ')</summary>' +
      '<ul class="exam-lessons">' + items + '</ul></details>';
  }

  function examCard(e) {
    return '' +
      '<article class="exam-card">' +
        '<div class="exam-card-top">' +
          '<span class="exam-num">امتحان رقم ' + e.n + '</span>' +
          '<span class="exam-kind ' + (e.mode === "subject" ? "is-subject" : "is-mixed") + '">' + (e.mode === "subject" ? "مادة واحدة" : "مواد متنوعة") + '</span>' +
        '</div>' +
        '<h2>🧾 ' + esc(examTitle(e)) + '</h2>' +
        '<div class="exam-subs">' + examSubChips(e) + '</div>' +
        examLessonsBox(e, false) +
        '<div class="exam-card-actions">' +
          '<a class="btn btn-primary btn-sm" href="#/exam/' + e.n + '">📝 فتح الامتحان</a>' +
          '<a class="btn btn-outline btn-sm" href="#/exam/' + e.n + '/answers">✅ ورقة الأجوبة</a>' +
        '</div>' +
      '</article>';
  }

  function viewExams() {
    var list = examsForGrade();
    var ids = examSubjectIds();
    var f = examFilter;
    if (f !== "all" && ids.indexOf(f) === -1) { f = "all"; examFilter = "all"; }
    var shown = f === "all" ? list : list.filter(function (e) { return (e.subjects || []).indexOf(f) !== -1; });
    var chips = '<button type="button" class="exam-filter' + (f === "all" ? " active" : "") + '" data-exam-filter="all" aria-pressed="' + (f === "all" ? "true" : "false") + '">📚 كل الامتحانات <span>' + list.length + '</span></button>';
    ids.forEach(function (id) {
      var s = examSubject(id);
      var count = list.filter(function (e) { return (e.subjects || []).indexOf(id) !== -1; }).length;
      var on = f === id;
      chips += '<button type="button" class="exam-filter' + (on ? " active" : "") + '" data-exam-filter="' + esc(id) + '" aria-pressed="' + (on ? "true" : "false") + '" style="--accent:' + s.color + '">' + s.icon + ' ' + esc(s.name) + ' <span>' + count + '</span></button>';
    });
    var fName = f === "all" ? "" : examSubject(f).name;
    var cards = shown.length ? shown.map(examCard).join("") :
      '<div class="empty-state"><div class="big">🧾</div><h3>لا توجد امتحانات لهذه المادة</h3><p>اختر مادة أخرى أو غيّر مستواك من الأعلى.</p></div>';
    return '' +
      '<div class="page-head" style="--accent:#7c3aed">' +
        '<div class="title-wrap"><div class="big-icon" aria-hidden="true">🧾</div>' +
          '<div><h1>الامتحانات</h1><p class="sub">' + gradeName() + ' • ' + list.length + ' امتحانات مع ورقة الأجوبة. اختر مادة لتظهر لك امتحاناتها.</p></div></div>' +
      '</div>' +
      '<div class="exam-filter-row" role="group" aria-label="اختر مادة">' + chips + '</div>' +
      (f !== "all" ? '<div class="exam-filter-note">امتحانات <strong>' + esc(fName) + '</strong> في ' + gradeName() + ': ' + shown.length + ' (منها امتحانات مشتركة مع مواد أخرى).</div>' : '') +
      '<div class="exams-grid">' + cards + '</div>' +
      '<div class="exam-tip no-print">💡 لتغيير المستوى، استعمل قائمة المستوى في أعلى الصفحة.</div>';
  }

  function viewExam(n, answers) {
    var list = examsForGrade();
    var e = null;
    list.forEach(function (x) { if (x.n === n) e = x; });
    if (!e) return viewNotFound();
    var s = examSubject((e.subjects || [])[0]);
    var src = examImageUrl(e, answers);
    var prev = n > 1 ? n - 1 : null;
    var next = n < list.length ? n + 1 : null;
    var alt = "امتحان رقم " + n + " — " + examTitle(e) + " — " + gradeName() + (answers ? " — الأجوبة" : "");
    return '' +
      '<nav class="crumbs" aria-label="مسار التنقل"><a href="#/">الرئيسية</a><span class="sep">/</span><a href="#/exams">الامتحانات</a><span class="sep">/</span><span>امتحان رقم ' + n + '</span></nav>' +
      '<div class="page-head exam-head" style="--accent:' + s.color + '">' +
        '<div class="title-wrap"><div class="big-icon" aria-hidden="true">🧾</div>' +
          '<div><h1>امتحان رقم ' + n + ' — ' + esc(examTitle(e)) + '</h1>' +
            '<p class="sub">' + gradeName() + ' • ورقة الأسئلة مع ورقة الأجوبة جاهزة للطباعة</p>' +
            '<div class="lesson-tags">' + examSubChips(e) + '</div>' +
          '</div></div>' +
        '<div class="exam-head-actions no-print">' +
          '<a class="btn btn-outline btn-sm" href="#/exam/' + n + (answers ? '' : '/answers') + '">' + (answers ? '📝 ورقة الأسئلة' : '✅ إظهار الأجوبة') + '</a>' +
          '<button type="button" class="btn btn-primary btn-sm" id="examPrintBtn">🖨️ طباعة / حفظ PDF</button>' +
        '</div>' +
      '</div>' +
      '<div class="exam-meta">' + examLessonsBox(e, false) + '</div>' +
      '<div class="exam-toolbar no-print">' +
        '<a class="btn btn-ghost btn-sm" href="' + src + '" target="_blank" rel="noopener">🔗 فتح الصورة</a>' +
        '<a class="btn btn-ghost btn-sm" href="' + src + '" download>⬇️ تحميل الصورة</a>' +
      '</div>' +
      '<div class="exam-sheet' + (answers ? ' show-answers' : '') + '" id="examSheet">' +
        '<div class="exam-sheet-label">' + (answers ? '✅ ورقة الأجوبة' : '📝 ورقة الأسئلة') + ' — امتحان رقم ' + n + ' — ' + esc(examTitle(e)) + '</div>' +
        '<img id="examImage" src="' + src + '" alt="' + esc(alt) + '" width="2480" height="3508" decoding="async">' +
      '</div>' +
      '<div class="exam-nav no-print">' +
        (prev ? '<a class="btn btn-outline btn-sm" href="#/exam/' + prev + (answers ? '/answers' : '') + '">السابق</a>' : '<span></span>') +
        '<a class="btn btn-outline btn-sm" href="#/exams">🧾 كل الامتحانات</a>' +
        (next ? '<a class="btn btn-outline btn-sm" href="#/exam/' + next + (answers ? '/answers' : '') + '">التالي</a>' : '<span></span>') +
      '</div>';
  }

  /* ---------- router ---------- */
  function parseHash() {
    var h = (location.hash || "#/").replace(/^#/, "");
    if (!h || h === "/") return { name: "home" };
    var parts = h.split("/").filter(Boolean);
    if (parts[0] === "subjects") return { name: "subjects" };
    if (parts[0] === "subject" && parts[1]) return { name: "subject", id: decodeURIComponent(parts[1]) };
    if (parts[0] === "lesson" && parts[1]) return { name: "lesson", id: decodeURIComponent(parts[1]) };
    if (parts[0] === "favorites") return { name: "favorites" };
    if (parts[0] === "progress") return { name: "progress" };
    if (parts[0] === "tools") return { name: "tools" };
    if (parts[0] === "games") {
      if (!parts[1]) return { name: "games" };
      return { name: "game", id: decodeURIComponent(parts[1]) };
    }
    if (parts[0] === "our-games") return { name: "our-games" };
    if (parts[0] === "about") return { name: "about" };
    if (parts[0] === "quiz" && parts[1]) return { name: "quiz", id: decodeURIComponent(parts[1]) };
    if (parts[0] === "report") return { name: "report" };
    if (parts[0] === "exams") return { name: "exams" };
    if (parts[0] === "exam" && parts[1]) {
      var en = parseInt(parts[1], 10);
      if (!(en >= 1)) return { name: "notfound" };
      return { name: "exam", n: en, answers: parts[2] === "answers" };
    }
    return { name: "notfound" };
  }

  function setActiveNav(routeName) {
    var map = { home: "home", subjects: "subjects", subject: "subjects", lesson: "subjects", quiz: "subjects", exams: "exams", exam: "exams", favorites: "favorites", progress: "progress", report: "progress", tools: "tools", games: "games", game: "games", "our-games": "our-games", about: "about" };
    var target = map[routeName] || "";
    Array.prototype.forEach.call(document.querySelectorAll(".main-nav a, .mobile-tabbar a"), function (a) {
      var on = a.getAttribute("data-nav") === target;
      a.classList.toggle("active", on);
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
  }

  function render() {
    if (timerId) { clearInterval(timerId); timerId = null; }
    timerRunning = false;
    if (window.TA3ALLAM_GAMES_UI) window.TA3ALLAM_GAMES_UI.cleanup();
    if (window.TA3ALLAM_QUIZ_UI) window.TA3ALLAM_QUIZ_UI.cleanup();

    var r = parseHash();
    var html = "";
    if (r.name === "home") html = viewHome();
    else if (r.name === "subjects") html = viewSubjects();
    else if (r.name === "subject") html = viewSubject(r.id);
    else if (r.name === "quiz") html = window.TA3ALLAM_QUIZ_UI ? window.TA3ALLAM_QUIZ_UI.shellHtml(r.id, grade) : "";
    else if (r.name === "favorites") html = viewFavorites();
    else if (r.name === "lesson") html = viewLesson(r.id);
    else if (r.name === "progress") html = viewProgress();
    else if (r.name === "report") html = viewReport();
    else if (r.name === "exams") html = viewExams();
    else if (r.name === "exam") html = viewExam(r.n, r.answers);
    else if (r.name === "tools") html = viewTools();
    else if (r.name === "games") html = viewGames();
    else if (r.name === "game") html = viewGame(r.id);
    else if (r.name === "our-games") html = viewOurGames();
    else if (r.name === "about") html = viewAbout();
    else html = viewNotFound();

    app.innerHTML = html;
    syncGradeSelect();
    setActiveNav(r.name);
    document.title = pageTitle(r) + " | تعلّم Ta3allam";
    if (mainNav) mainNav.classList.remove("open");
    if (navToggle) navToggle.setAttribute("aria-expanded", "false");

    if (r.name === "game" && window.TA3ALLAM_GAMES_UI) window.TA3ALLAM_GAMES_UI.init(r.id);
    if (r.name === "quiz" && window.TA3ALLAM_QUIZ_UI) window.TA3ALLAM_QUIZ_UI.init(r.id, grade);

    if (r.name === "home") {
      initDailyQuestion();
      updateHomeResults();
      var hs = document.getElementById("homeSearch");
      if (hs) hs.addEventListener("input", function () { currentSearch = hs.value; updateHomeResults(); });
    }
    if (r.name === "subject") {
      var ss = document.getElementById("subjectSearch");
      if (ss) ss.addEventListener("input", function () {
        currentSearch = ss.value;
        var list = document.getElementById("subjectLessons");
        var s = SUBJECT_BY_ID[r.id];
        var all = LESSONS.filter(function (l) { return l.grade === grade && l.subject === r.id; });
        var q = currentSearch.trim().toLowerCase();
        var shown = q ? all.filter(function (l) { return l.title.toLowerCase().indexOf(q) !== -1; }) : all;
        list.innerHTML = shown.length ? shown.map(lessonRow).join("") :
          '<div class="empty-state"><img class="empty-mascot" src="assets/mascot/surprised.webp" alt=""><h3>لا يوجد درس بهذا الاسم</h3><p>جرب كلمة أخرى.</p></div>';
      });
    }
    if (r.name === "lesson") {
      var pb = document.getElementById("printBtn");
      if (pb) pb.addEventListener("click", function () {
        var l = LESSON_BY_ID[r.id];
        var frame = document.getElementById("pdfFrame");
        try {
          if (frame && frame.contentWindow && frame.contentWindow.print) { frame.contentWindow.focus(); frame.contentWindow.print(); return; }
        } catch (e) {}
        window.open(l.pdf, "_blank");
      });
    }
    if (r.name === "progress") {
      var rp = document.getElementById("resetProgress");
      if (rp) rp.addEventListener("click", function () {
        if (window.confirm("هل تريد إعادة ضبط تقدمك وإلغاء كل الدروس المنجزة؟")) {
          progress = {}; saveProgress(); render();
        }
      });
    }
    if (r.name === "report") {
      var rp = document.getElementById("reportPrintBtn");
      if (rp) rp.addEventListener("click", function () { window.print(); });
      var sn = document.getElementById("reportStudentName");
      var disp = document.getElementById("reportStudentNameDisplay");
      if (sn && disp) {
        sn.addEventListener("input", function () {
          try { localStorage.setItem("ta3allam:student:v1", sn.value); } catch (e) {}
          disp.textContent = sn.value || "التلميذ(ة)";
        });
      }
    }
    if (r.name === "exam") {
      var ep = document.getElementById("examPrintBtn");
      if (ep) ep.addEventListener("click", function () { window.print(); });
    }
    if (r.name === "tools") initTools();
  }

  function pageTitle(r) {
    if (r.name === "home") return "الرئيسية";
    if (r.name === "subjects") return "المواد الدراسية";
    if (r.name === "subject" && SUBJECT_BY_ID[r.id]) return SUBJECT_BY_ID[r.id].name;
    if (r.name === "lesson" && LESSON_BY_ID[r.id]) return LESSON_BY_ID[r.id].title;
    if (r.name === "favorites") return "مفضلاتي";
    if (r.name === "progress") return "تقدمي";
    if (r.name === "tools") return "أدواتي";
    if (r.name === "games") return "الألعاب";
    if (r.name === "game" && window.TA3ALLAM_GAMES_UI) return window.TA3ALLAM_GAMES_UI.title(r.id) || "الألعاب";
    if (r.name === "quiz") return "اختبار نفسك — " + (SUBJECT_BY_ID[r.id] ? SUBJECT_BY_ID[r.id].name : r.id);
    if (r.name === "our-games") return "ألعابنا";
    if (r.name === "about") return "عن الموقع";
    if (r.name === "report") return "تقرير التقدم والشهادة";
    if (r.name === "exams") return "الامتحانات";
    if (r.name === "exam") return "امتحان رقم " + r.n + " — " + gradeName();
    return "الصفحة غير موجودة";
  }

  /* ---------- tools ---------- */
  function fmtTime(sec) {
    var m = Math.floor(sec / 60), s = sec % 60;
    return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
  }

  function updateTimerDisplay() {
    var el = document.getElementById("timerDisplay");
    if (el) el.textContent = fmtTime(timerRemaining);
  }

  function stopTimer() {
    if (timerId) { clearInterval(timerId); timerId = null; }
    timerRunning = false;
    var btn = document.getElementById("timerStart");
    if (btn) btn.textContent = "▶ ابدأ";
  }

  function initTools() {
    var disp = document.getElementById("timerDisplay");
    if (!disp) return;
    timerRemaining = timerTotal;
    updateTimerDisplay();
    markPreset();
    var startBtn = document.getElementById("timerStart");
    var resetBtn = document.getElementById("timerReset");
    Array.prototype.forEach.call(document.querySelectorAll(".timer-presets button"), function (b) {
      b.addEventListener("click", function () {
        stopTimer();
        timerTotal = parseInt(b.getAttribute("data-min"), 10) * 60;
        timerRemaining = timerTotal;
        markPreset();
        updateTimerDisplay();
      });
    });
    startBtn.addEventListener("click", function () {
      if (timerRunning) { stopTimer(); return; }
      timerRunning = true;
      startBtn.textContent = "⏸ إيقاف مؤقت";
      timerId = setInterval(function () {
        if (timerRemaining > 0) {
          timerRemaining -= 1;
          updateTimerDisplay();
        } else {
          stopTimer();
          var el = document.getElementById("timerDisplay");
          if (el) el.textContent = "انتهى الوقت! 🎉";
          try {
            var AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
              var ctx = new AudioCtx();
              var o = ctx.createOscillator(); var g = ctx.createGain();
              o.connect(g); g.connect(ctx.destination);
              o.frequency.value = 660; g.gain.value = 0.12;
              o.start(); setTimeout(function () { o.stop(); ctx.close(); }, 500);
            }
          } catch (e) {}
        }
      }, 1000);
    });
    resetBtn.addEventListener("click", function () {
      stopTimer();
      timerRemaining = timerTotal;
      updateTimerDisplay();
    });

    var notes = document.getElementById("notesArea");
    var status = document.getElementById("notesStatus");
    try { notes.value = localStorage.getItem(NOTES_KEY) || ""; } catch (e) {}
    var saveT = null;
    notes.addEventListener("input", function () {
      if (status) status.textContent = "جارٍ الحفظ…";
      clearTimeout(saveT);
      saveT = setTimeout(function () {
        try { localStorage.setItem(NOTES_KEY, notes.value); status.textContent = "تم الحفظ ✓"; } catch (e) { status.textContent = "تعذر الحفظ في هذا المتصفح"; }
      }, 350);
    });
  }

  function markPreset() {
    Array.prototype.forEach.call(document.querySelectorAll(".timer-presets button"), function (b) {
      b.classList.toggle("active", parseInt(b.getAttribute("data-min"), 10) * 60 === timerTotal);
    });
  }

  /* ---------- global events ---------- */
  app.addEventListener("click", function (ev) {
    var examBtn = ev.target.closest ? ev.target.closest("[data-exam-filter]") : null;
    if (examBtn) {
      ev.preventDefault();
      examFilter = examBtn.getAttribute("data-exam-filter") || "all";
      var ey = window.scrollY;
      render();
      window.scrollTo(0, ey);
      return;
    }
    var gradeBtn = ev.target.closest ? ev.target.closest("[data-grade]") : null;
    if (gradeBtn) {
      ev.preventDefault();
      setGrade(parseInt(gradeBtn.getAttribute("data-grade"), 10));
      return;
    }
    var favBtn = ev.target.closest ? ev.target.closest("[data-fav]") : null;
    if (favBtn) {
      ev.preventDefault();
      var fid = favBtn.getAttribute("data-fav");
      if (favorites[fid]) delete favorites[fid]; else favorites[fid] = true;
      saveFavorites();
      if (parseHash().name === "favorites") render();
      else updateFavButtons(fid);
      return;
    }
    var btn = ev.target.closest ? ev.target.closest("[data-toggle]") : null;
    if (!btn) return;
    ev.preventDefault();
    var id = btn.getAttribute("data-toggle");
    if (progress[id]) delete progress[id]; else progress[id] = true;
    saveProgress();
    var r = parseHash();
    // keep scroll position and search text
    var y = window.scrollY;
    render();
    window.scrollTo(0, y);
  });

  if (navToggle && mainNav) {
    navToggle.addEventListener("click", function () {
      var open = mainNav.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  window.addEventListener("hashchange", function () {
    currentSearch = "";
    render();
    window.scrollTo(0, 0);
    app.focus({ preventScroll: true });
  });

  // back-to-top button
  var toTop = document.getElementById("toTop");
  if (toTop) {
    window.addEventListener("scroll", function () {
      toTop.classList.toggle("show", (window.scrollY || 0) > 420);
    }, { passive: true });
    toTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  // initial theme + grade select + render
  initWelcome();
  initTheme();
  initGradeSelect();
  if (!location.hash) location.hash = "#/";
  render();
})();
