/* ============ Ta3allam — تعلّم : subject quizzes "اختبر نفسك" ============
   10-question quiz per subject + current grade. Reuses the games quiz UI.
   Storage: ta3allam:quiz:v1  -> { "<grade>:<subject>": { best, badge } }
*/
(function () {
  "use strict";

  var BANK = window.TA3ALLAM_SUBJECT_QUIZ || { questions: {}, bands: {}, info: {} };
  var QUIZ_KEY = "ta3allam:quiz:v1";

  var stage = null;
  var quiz = null;          // { subjectId, grade, pool, index, score, locked }
  var currentSubject = null;
  var currentGrade = 0;

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function shuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  function rnd(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pick(arr) {
    return arr[rnd(0, arr.length - 1)];
  }

  function bandOf(grade) {
    if (grade <= 2) return 1;
    if (grade <= 4) return 2;
    return 3;
  }

  function qKey(grade, subjectId) {
    return String(grade) + ":" + subjectId;
  }

  function loadQuizScores() {
    try {
      var raw = localStorage.getItem(QUIZ_KEY);
      var obj = raw ? JSON.parse(raw) : {};
      return obj && typeof obj === "object" ? obj : {};
    } catch (e) { return {}; }
  }

  function saveQuizScores(obj) {
    try { localStorage.setItem(QUIZ_KEY, JSON.stringify(obj)); } catch (e) {}
  }

  function best(grade, subjectId) {
    var s = loadQuizScores();
    var v = s[qKey(grade, subjectId)];
    return v && typeof v.best === "number" ? v.best : 0;
  }

  function badgeEarned(grade, subjectId) {
    var s = loadQuizScores();
    var v = s[qKey(grade, subjectId)];
    return !!(v && v.badge);
  }

  function saveResult(grade, subjectId, pct) {
    var s = loadQuizScores();
    var k = qKey(grade, subjectId);
    var v = s[k] || {};
    var prev = typeof v.best === "number" ? v.best : 0;
    var nb = Math.max(prev, pct);
    s[k] = { best: nb, badge: v.badge || nb >= 80 };
    saveQuizScores(s);
    return s[k];
  }

  /* ---------- public API ---------- */
  function has(subjectId, grade) {
    var g = grade && grade >= 1 && grade <= 6 ? grade : 6;
    if (subjectId === "math") return true;
    var arr = (BANK.questions && BANK.questions[subjectId]) || [];
    var b = bandOf(g);
    var count = 0;
    for (var i = 0; i < arr.length; i++) if (arr[i].band === b) count++;
    return count > 0;
  }

  var SUBJECT_NAMES = { arabic: "اللغة العربية", french: "الفرنسية", islamic: "التربية الإسلامية", math: "الرياضيات", science: "النشاط العلمي", social: "الاجتماعيات" };
  function subjectName(subjectId) {
    try {
      if (window.SUBJECT_BY_ID && window.SUBJECT_BY_ID[subjectId]) return window.SUBJECT_BY_ID[subjectId].name;
    } catch (e) {}
    return SUBJECT_NAMES[subjectId] || subjectId || "";
  }

  function title(subjectId) {
    return "اختبار — " + subjectName(subjectId);
  }

  /* build a pool of 10 questions for <subjectId, grade> */
  function buildPool(subjectId, grade) {
    var g = grade && grade >= 1 && grade <= 6 ? grade : 6;
    var pool = [];

    if (subjectId === "math") {
      var engine = window.TA3ALLAM_GAMES_UI && window.TA3ALLAM_GAMES_UI._engine;
      var gen = engine && engine.generateMathRoundForGrade ? engine.generateMathRoundForGrade : null;
      if (gen) {
        pool = gen(10, g);
      }
      return pool;
    }

    var arr = (BANK.questions && BANK.questions[subjectId]) || [];
    var b = bandOf(g);
    var filtered = [];
    for (var i = 0; i < arr.length; i++) {
      if (arr[i] && arr[i].band === b) filtered.push(arr[i]);
    }
    shuffle(filtered);
    var take = filtered.slice(0, Math.min(10, filtered.length));

    for (var j = 0; j < take.length; j++) {
      var q = take[j];
      var items = q.options.map(function (opt, i) {
        return { html: esc(opt), ok: i === q.a };
      });
      shuffle(items);
      var correct = 0;
      for (var k = 0; k < items.length; k++) if (items[k].ok) correct = k;
      pool.push({
        promptHtml: esc(q.q),
        optionsHtml: items.map(function (it) { return it.html; }),
        correct: correct,
        factHtml: q.fact ? esc(q.fact) : "",
        topic: q.topic || ""
      });
    }
    return pool;
  }

  function dirAttrs(subjectId) {
    var isFrench = subjectId === "french";
    return isFrench ? ' lang="fr" dir="ltr"' : ' dir="auto"';
  }

  /* ---------- screens ---------- */
  function renderStart() {
    if (!stage) return;
    var info = (BANK.info && BANK.info[currentSubject]) || { icon: "🎯", topics: "" };
    var b = best(currentGrade, currentSubject);
    var hasBadge = badgeEarned(currentGrade, currentSubject);
    var bestHtml = b > 0 ? '<p class="best-line">🏆 أفضل نتيجة لك: ' + b + '% ' + (hasBadge ? '🏅 بطل ' : '') + '</p>' : '';
    var topicsHtml = info.topics ? '<p class="start-desc">' + esc(info.topics) + '</p>' : '';

    stage.innerHTML = '' +
      '<div class="game-start">' +
        '<div class="start-illustration" aria-hidden="true"><img class="quiz-mascot" src="assets/mascot/think.webp" alt=""></div>' +
        '<h2>اختبار نفسك في ' + esc(subjectName(currentSubject)) + '</h2>' +
        '<p class="start-desc">10 أسئلة سريعة في ' + esc(subjectName(currentSubject)) + ' — ' + (window.ta3allamGradeName ? window.ta3allamGradeName : "") + '</p>' +
        topicsHtml +
        '<div class="start-facts"><span>🎯 10 أسئلة</span><span>🔀 ترتيب عشوائي</span><span>💡 شرح بعد كل سؤال</span></div>' +
        bestHtml +
        '<div class="start-actions">' +
          '<button type="button" class="btn btn-primary btn-lg" id="startQuizBtn">▶ ابدأ الاختبار</button>' +
        '</div>' +
      '</div>';

    var b = document.getElementById("startQuizBtn");
    if (b) b.addEventListener("click", function () { startQuiz(); });
  }

  function startQuiz() {
    if (!stage) return;
    var pool = buildPool(currentSubject, currentGrade);
    if (!pool.length) {
      stage.innerHTML = '<div class="game-start"><h2>لا توجد أسئلة متاحة</h2><p>جرّب مادة أخرى أو مستوى آخر.</p><button type="button" class="btn btn-outline" id="backBtn">← العودة</button></div>';
      var bb = document.getElementById("backBtn");
      if (bb) bb.addEventListener("click", function () { location.hash = "#/subject/" + currentSubject; });
      return;
    }
    quiz = { subjectId: currentSubject, grade: currentGrade, pool: pool, index: 0, score: 0, locked: false };
    renderQuestion();
  }

  function renderQuestion() {
    if (!stage || !quiz) return;
    var q = quiz.pool[quiz.index];
    var letters = ["أ", "ب", "ج", "د"];
    var da = dirAttrs(currentSubject);
    var opts = q.optionsHtml.map(function (html, i) {
      return '<button type="button" class="option-btn" data-opt="' + i + '"' + da + '>' +
        '<span class="option-letter" aria-hidden="true">' + letters[i] + '</span>' +
        '<span class="option-text"' + da + '>' + html + '</span></button>';
    }).join("");
    var topicChip = q.topic ? '<span class="chip" style="font-size:.78rem;margin-bottom:8px;display:inline-block;background:color-mix(in srgb, var(--accent,var(--blue)) 10%, var(--card));color:var(--accent);border:1px solid color-mix(in srgb, var(--accent,var(--blue)) 18%, var(--line));border-radius:999px;padding:3px 9px;">' + esc(q.topic) + '</span>' : "";
    var pct = Math.round((quiz.index / quiz.pool.length) * 100);

    stage.innerHTML = '' +
      '<div class="quiz">' +
        '<div class="quiz-top">' +
          '<div class="quiz-count">السؤال <strong>' + (quiz.index + 1) + '</strong> من ' + quiz.pool.length + '</div>' +
          '<div class="quiz-score">النقاط: <strong>' + quiz.score + '</strong></div>' +
        '</div>' +
        '<div class="progress-track quiz-progress" aria-hidden="true"><div class="progress-fill" style="width:' + pct + '%"></div></div>' +
        '<div class="quiz-card">' +
          topicChip +
          '<div class="question-text"' + da + '>' + q.promptHtml + '</div>' +
          '<div class="options-grid" id="optionsGrid">' + opts + '</div>' +
          '<div id="feedbackBox" class="feedback" hidden aria-live="polite"></div>' +
          '<div class="quiz-actions"><button type="button" class="btn btn-primary" id="nextBtn" hidden></button></div>' +
        '</div>' +
      '</div>';

    quiz.locked = false;
    Array.prototype.forEach.call(stage.querySelectorAll(".option-btn"), function (btn) {
      btn.addEventListener("click", function () {
        answerQuestion(parseInt(btn.getAttribute("data-opt"), 10));
      });
    });
  }

  function answerQuestion(choice) {
    if (!quiz || quiz.locked) return;
    quiz.locked = true;
    var q = quiz.pool[quiz.index];
    var correct = choice === q.correct;
    if (correct) quiz.score++;

    var btns = stage.querySelectorAll(".option-btn");
    Array.prototype.forEach.call(btns, function (b, i) {
      b.disabled = true;
      if (i === q.correct) b.classList.add("correct");
      else if (i === choice) b.classList.add("wrong");
      else b.classList.add("dim");
    });

    var fb = document.getElementById("feedbackBox");
    if (fb) {
      fb.hidden = false;
      fb.className = "feedback " + (correct ? "ok" : "no");
      fb.innerHTML = '<div class="fb-title">' +
        (correct ? "✅ أحسنت! إجابة صحيحة." : "❌ ليس تماماً. الإجابة الصحيحة هي: " + q.optionsHtml[q.correct]) +
        '</div>' + (q.factHtml ? '<div class="fb-fact">💡 ' + q.factHtml + '</div>' : "");
    }

    var fill = stage.querySelector(".quiz-progress .progress-fill");
    if (fill) fill.style.width = Math.round(((quiz.index + 1) / quiz.pool.length) * 100) + "%";

    var next = document.getElementById("nextBtn");
    if (next) {
      next.hidden = false;
      next.textContent = quiz.index === quiz.pool.length - 1 ? "عرض النتيجة 🏁" : "السؤال التالي ←";
      next.addEventListener("click", function () {
        if (!quiz) return;
        if (quiz.index === quiz.pool.length - 1) showResult();
        else { quiz.index++; renderQuestion(); }
      });
      next.focus();
    }
  }

  function showResult() {
    if (!stage || !quiz) return;
    var total = quiz.pool.length;
    var score = quiz.score;
    var pct = Math.round((score / total) * 100);
    var saved = saveResult(quiz.grade, quiz.subjectId, pct);
    var emoji, msg;
    if (pct === 100) { emoji = "🏆"; msg = "علامة كاملة! أنت أسطورة!"; }
    else if (pct >= 90) { emoji = "🌟"; msg = "ممتاز! أنت نجم حقيقي!"; }
    else if (pct >= 70) { emoji = "👏"; msg = "عمل رائع! استمر هكذا."; }
    else if (pct >= 50) { emoji = "💪"; msg = "جيد! يمكنك أن تتحسن أكثر."; }
    else { emoji = "🌱"; msg = "لا بأس! حاول مرة أخرى وستنجح."; }

    var badgeMsg = saved.badge ? '<p class="best-line">🏅 حصلت على وسام بطل ' + esc(subjectName(quiz.subjectId)) + '!</p>' : '';
    var bestLine = saved.best > 0 ? '<p class="best-line">🏆 أفضل نتيجة لك: ' + saved.best + '%</p>' : '';

    stage.innerHTML = '' +
      '<div class="result-card">' +
        '<img class="result-mascot" src="assets/mascot/' + (pct >= 70 ? "party" : pct >= 50 ? "proud" : "sad") + '.webp" alt="">' +
        '<div class="result-emoji" aria-hidden="true">' + emoji + '</div>' +
        '<h2>' + msg + '</h2>' +
        '<div class="result-score"><strong>' + score + '</strong><span>من ' + total + '</span></div>' +
        '<div class="result-bar"><div class="progress-track"><div class="progress-fill" style="width:' + pct + '%"></div></div><span>' + pct + '%</span></div>' +
        bestLine + badgeMsg +
        '<div class="result-actions">' +
          '<button type="button" class="btn btn-primary" id="againBtn">🔄 أعد المحاولة</button>' +
          '<a class="btn btn-outline" href="#/subject/' + escAttr(quiz.subjectId) + '">📚 العودة إلى المادة</a>' +
          '<a class="btn btn-ghost" href="#/games">🎮 كل الألعاب</a>' +
        '</div>' +
      '</div>';

    var again = document.getElementById("againBtn");
    if (again) again.addEventListener("click", function () { startQuiz(); });
  }

  function escAttr(str) {
    return String(str == null ? "" : str).replace(/"/g, "&quot;");
  }

  /* full shell HTML for the quiz route (header/crumbs/stage) */
  function shellHtml(subjectId, grade) {
    var g = grade && grade >= 1 && grade <= 6 ? grade : 6;
    var info = (BANK.info && BANK.info[subjectId]) || { icon: "🎯", topics: "" };
    var subjName = subjectName(subjectId);
    var accent = "";
    try {
      if (window.SUBJECT_BY_ID && window.SUBJECT_BY_ID[subjectId] && window.SUBJECT_BY_ID[subjectId].color) accent = ' style="--accent:' + window.SUBJECT_BY_ID[subjectId].color + '"';
    } catch (e) {}
    var b = best(g, subjectId);
    var bestHtml = b > 0 ? '<span class="quiz-best">🏆 أفضل نتيجة: ' + b + '%</span>' : '';
    var badgeHtml = badgeEarned(g, subjectId) ? '<span class="quiz-badge">🏅 بطل ' + esc(subjName) + '</span>' : '';

    return '' +
      '<nav class="crumbs" aria-label="مسار التنقل"><a href="#/">الرئيسية</a><span class="sep">/</span>' +
        '<a href="#/subjects">المواد</a><span class="sep">/</span><a href="#/subject/' + escAttr(subjectId) + '">' + esc(subjName) + '</a><span class="sep">/</span><span>اختبار نفسك</span></nav>' +
      '<section class="game-shell" accent-target"' + accent + '>' +
        '<div class="game-head">' +
          '<div class="game-head-title"><div class="game-icon" aria-hidden="true">' + info.icon + '</div>' +
            '<div><h1>اختبار نفسك</h1><p>' + esc(subjName) + ' • ' + (window.ta3allamGradeName ? window.ta3allamGradeName : "") + '</p></div></div>' +
          '<div class="quiz-header-meta">' + bestHtml + badgeHtml + '</div>' +
          '<a class="btn btn-outline btn-sm" href="#/subject/' + escAttr(subjectId) + '">← العودة إلى المادة</a>' +
        '</div>' +
        '<div id="quizStage" class="game-stage"></div>' +
      '</section>';
  }

  /* render into an existing stage element (used by app.js) */
  function init(subjectId, grade) {
    cleanup();
    currentSubject = subjectId;
    currentGrade = grade && grade >= 1 && grade <= 6 ? grade : 6;
    stage = document.getElementById("quizStage");
    if (!stage) return;
    renderStart();
  }

  function cleanup() {
    stage = null;
    quiz = null;
    currentSubject = null;
    currentGrade = 0;
  }

  window.TA3ALLAM_QUIZ_UI = {
    has: has,
    title: title,
    best: best,
    badge: function (grade, subjectId) { return badgeEarned(grade, subjectId) ? "🏅 بطل " + subjectName(subjectId) : ""; },
    shellHtml: shellHtml,
    init: init,
    cleanup: cleanup
  };
})();
