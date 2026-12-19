/* ============ Ta3allam — تعلّم : games ============ */
(function () {
  "use strict";

  var DATA = window.TA3ALLAM_GAMES || { space: [], countries: [], riddles: [] };
  var SCORES_KEY = "ta3allam:games:v1";

  var META = {
    space: {
      title: "رحلة إلى الفضاء",
      icon: "🚀",
      color: "#4338ca",
      color2: "#7c3aed",
      tagline: "130 سؤالاً عشوائياً عن الفضاء والكواكب والنجوم.",
      tags: ["130 سؤالاً", "عشوائي", "اختيار من متعدد"],
      startTitle: "هل أنت مستعد لرحلة إلى الفضاء؟",
      startDesc: "اختبر معلوماتك عن الكواكب والنجوم والشمس والقمر ورواد الفضاء. البنك فيه 130 سؤالاً، وكل جولة تختار أسئلة عشوائية.",
      facts: ["📚 130 سؤالاً في البنك", "🔀 ترتيب عشوائي", "✅ 4 اختيارات لكل سؤال"]
    },
    countries: {
      title: "جولة حول العالم",
      icon: "🌍",
      color: "#0f766e",
      color2: "#0d9488",
      tagline: "90 سؤالاً عن الدول وعواصمها ومعالمها.",
      tags: ["90 سؤالاً", "عواصم ومعالم", "عشوائي"],
      startTitle: "جولة حول العالم!",
      startDesc: "أسئلة عن عواصم الدول والجغرافيا والمعالم الشهيرة. اختر عدد الأسئلة وابدأ الجولة.",
      facts: ["🌍 90 سؤالاً في البنك", "🏛️ عواصم ودول ومعالم", "🔀 ترتيب عشوائي"]
    },
    math: {
      title: "تحدي الرياضيات",
      icon: "🧮",
      color: "#c2410c",
      color2: "#ea580c",
      tagline: "أسئلة حسابية جديدة تُبنى عشوائياً في كل مرة.",
      tags: ["أسئلة جديدة", "حساب وهندسة", "عشوائي"],
      startTitle: "تحدي الرياضيات!",
      startDesc: "أسئلة حسابية وهندسية جديدة تُبنى عشوائياً في كل جولة. اقرأ السؤال جيداً واختر الجواب الصحيح.",
      facts: ["🧮 أسئلة جديدة كل جولة", "➕ حساب وهندسة وقياس", "🔀 ترتيب عشوائي"]
    },
    guess: {
      title: "لعبة التخمين",
      icon: "🕵️",
      color: "#be185d",
      color2: "#db2777",
      tagline: "خمّن العدد السرّي أو اعرف الإجابة من اللغز.",
      tags: ["خمّن العدد", "من أنا؟", "ذكاء"],
      startTitle: "من أنا؟",
      startDesc: "اقرأ الألغاز واعرف الإجابة الصحيحة من بين الاختيارات. كل جولة تختار ألغازاً عشوائية.",
      facts: ["🕵️ 40 لغزاً في البنك", "💡 4 اختيارات لكل لغز", "🔀 ترتيب عشوائي"]
    },
    animals: {
      title: "عالم الحيوان",
      icon: "🦁",
      color: "#15803d",
      color2: "#16a34a",
      tagline: "60 سؤالاً عن الحيوانات والطيور وكائنات البحر.",
      tags: ["60 سؤالاً", "حيوانات وطيور", "عشوائي"],
      startTitle: "مرحباً إلى عالم الحيوان!",
      startDesc: "اختبر معلوماتك عن الحيوانات والطيور وكائنات البحر. اختر عدد الأسئلة وابدأ اللعب.",
      facts: ["🦁 60 سؤالاً في البنك", "🐠 حيوانات وطيور وبحر", "🔀 ترتيب عشوائي"]
    },
    arabic: {
      title: "لغتي الجميلة",
      icon: "📝",
      color: "#4d7c0f",
      color2: "#65a30d",
      tagline: "60 سؤالاً في اللغة العربية: مرادف، ضد، جمع ومفرد.",
      tags: ["60 سؤالاً", "مرادف وضد", "عشوائي"],
      startTitle: "لغتي الجميلة!",
      startDesc: "أسئلة ممتعة في اللغة العربية: المرادف والضد والجمع والمفرد والهمزة. اختر عدد الأسئلة وابدأ.",
      facts: ["📝 60 سؤالاً في البنك", "🔤 مرادف وضد وجمع", "🔀 ترتيب عشوائي"]
    },
    morocco: {
      title: "المغرب بلدي",
      icon: "🇲🇦",
      color: "#b91c1c",
      color2: "#dc2626",
      tagline: "50 سؤالاً عن المغرب: المدن والجغرافيا والتاريخ.",
      tags: ["50 سؤالاً", "مدن وجغرافيا", "عشوائي"],
      startTitle: "المغرب بلدي!",
      startDesc: "أظهر معرفتك بالمغرب: المدن والجبال والبحار والتاريخ والثقافة. اختر عدد الأسئلة وابدأ.",
      facts: ["🇲🇦 50 سؤالاً في البنك", "🏔️ مدن وجغرافيا وتاريخ", "🔀 ترتيب عشوائي"]
    },
    scramble: {
      title: "رتّب الحروف",
      icon: "🔤",
      color: "#6d28d9",
      color2: "#8b5cf6",
      tagline: "رتّب الحروف لتكوّن الكلمة الصحيحة من التلميح.",
      tags: ["60 كلمة", "تهجئة", "ذكاء"],
      startTitle: "رتّب الحروف!",
      startDesc: "اقرأ التلميح ثم اضغط على الحروف بالترتيب لتكوّن الكلمة الصحيحة. أمامك 10 كلمات في كل جولة.",
      facts: ["🔤 60 كلمة في البنك", "💡 تلميح لكل كلمة", "🔀 ترتيب عشوائي"]
    }
  };

  var stage = null;
  var activeGame = null;
  var quiz = null;
  var guessState = null;
  var scramble = null;

  /* ---------- helpers ---------- */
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

  function has(id) {
    return Object.prototype.hasOwnProperty.call(META, id);
  }

  function countLabel(n) {
    if (n === 10) return "10 أسئلة";
    if (n === 100) return "100 سؤال";
    return n + " سؤالاً";
  }

  /* ---------- best scores (localStorage) ---------- */
  function loadScores() {
    try {
      var raw = localStorage.getItem(SCORES_KEY);
      var obj = raw ? JSON.parse(raw) : {};
      return obj && typeof obj === "object" ? obj : {};
    } catch (e) { return {}; }
  }

  function bestFor(game) {
    var scores = loadScores();
    return typeof scores[game] === "number" ? scores[game] : 0;
  }

  function saveBest(game, pct) {
    var scores = loadScores();
    var prev = typeof scores[game] === "number" ? scores[game] : 0;
    var best = Math.max(prev, pct);
    scores[game] = best;
    try { localStorage.setItem(SCORES_KEY, JSON.stringify(scores)); } catch (e) {}
    return best;
  }

  /* ---------- hub + shell ---------- */
  function hubHtml() {
    var cards = Object.keys(META).map(function (id) {
      var m = META[id];
      var best = id === "guess" ? bestFor("riddles") : bestFor(id);
      var badge = best > 0 ? '<span class="game-best">🏆 أفضل نتيجة ' + best + '%</span>' : '<span class="game-best new">جديد</span>';
      return '' +
        '<a class="game-card" href="#/games/' + id + '" style="--accent:' + m.color + ';--accent2:' + m.color2 + '">' +
          '<div class="game-card-top"><span class="game-card-icon" aria-hidden="true">' + m.icon + '</span>' + badge + '</div>' +
          '<h2>' + esc(m.title) + '</h2>' +
          '<p>' + esc(m.tagline) + '</p>' +
          '<div class="game-card-meta">' + m.tags.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join("") + '</div>' +
          '<span class="game-play">العب الآن ←</span>' +
        '</a>';
    }).join("");

    return '' +
      '<div class="page-head games-head">' +
        '<div class="title-wrap"><img class="page-mascot" src="assets/mascot/jump.webp" alt=""><div class="big-icon" aria-hidden="true">🎮</div>' +
          '<div><h1>الألعاب</h1><p class="sub">ثماني ألعاب ممتعة: الفضاء، الدول، الحيوانات، لغتي، المغرب، الرياضيات، التخمين وترتيب الحروف.</p></div></div>' +
        '<div class="games-head-badge">🚀 130 سؤال فضاء • 🌍 90 سؤال دول • 🔤 60 كلمة</div>' +
      '</div>' +
      '<div class="games-grid">' + cards + '</div>' +
      '<p class="games-note">💡 كل جولة تختار الأسئلة بترتيب عشوائي، لذلك يمكنك اللعب مرات كثيرة دون تكرار.</p>';
  }

  function gameHtml(id) {
    if (!has(id)) return "";
    var m = META[id];
    return '' +
      '<nav class="crumbs" aria-label="مسار التنقل"><a href="#/">الرئيسية</a><span class="sep">/</span>' +
        '<a href="#/games">الألعاب</a><span class="sep">/</span><span>' + esc(m.title) + '</span></nav>' +
      '<section class="game-shell" style="--accent:' + m.color + ';--accent2:' + m.color2 + '">' +
        '<div class="game-head">' +
          '<div class="game-head-title"><div class="game-icon" aria-hidden="true">' + m.icon + '</div>' +
            '<div><h1>' + esc(m.title) + '</h1><p>' + esc(m.tagline) + '</p></div></div>' +
          '<a class="btn btn-outline btn-sm" href="#/games">← كل الألعاب</a>' +
        '</div>' +
        '<div id="gameStage" class="game-stage"></div>' +
      '</section>';
  }

  /* ---------- quiz engine ---------- */
  function buildQuizPool(gameId, count) {
    if (gameId === "math") return generateMathRound(count);
    var bank = (DATA[gameId] || []).slice();
    shuffle(bank);
    return bank.slice(0, Math.min(count, bank.length)).map(function (q) {
      var items = q.options.map(function (opt, i) {
        return { html: esc(opt), ok: i === q.a };
      });
      shuffle(items);
      var correct = 0;
      for (var i = 0; i < items.length; i++) if (items[i].ok) correct = i;
      return {
        promptHtml: esc(q.q),
        optionsHtml: items.map(function (it) { return it.html; }),
        correct: correct,
        factHtml: q.fact ? esc(q.fact) : ""
      };
    });
  }

  function openQuizStart(gameId) {
    if (!stage || !(has(gameId) || gameId === "riddles")) return;
    var m = gameId === "riddles" ? META.guess : META[gameId];
    var counts = gameId === "space" ? [10, 25, 50, 100] :
      gameId === "countries" ? [10, 20, 60] :
      gameId === "animals" ? [10, 20, 40] :
      gameId === "arabic" ? [10, 20, 40] :
      gameId === "morocco" ? [10, 15, 30] :
      gameId === "riddles" ? [10, 20, 40] : [10, 20];
    var best = gameId === "riddles" ? bestFor("riddles") : bestFor(gameId);
    var selected = counts[0];

    stage.innerHTML = '' +
      '<div class="game-start">' +
        '<div class="start-illustration" aria-hidden="true">' + m.icon + '</div>' +
        '<h2>' + esc(m.startTitle) + '</h2>' +
        '<p class="start-desc">' + esc(m.startDesc) + '</p>' +
        '<div class="start-facts">' + m.facts.map(function (f) { return '<span>' + esc(f) + '</span>'; }).join("") + '</div>' +
        '<div class="round-picker" role="group" aria-label="عدد الأسئلة">' +
          '<span class="picker-label">كم سؤالاً تريد؟</span>' +
          counts.map(function (c, i) {
            return '<button type="button" class="round-btn' + (i === 0 ? ' active' : '') + '" data-count="' + c + '" aria-pressed="' + (i === 0 ? 'true' : 'false') + '">' + countLabel(c) + '</button>';
          }).join("") +
        '</div>' +
        '<div class="start-actions">' +
          '<button type="button" class="btn btn-primary btn-lg" id="startQuizBtn">▶ ابدأ اللعب</button>' +
          (gameId === "riddles" ? '<button type="button" class="btn btn-outline" id="backToGuessBtn">↩ العودة إلى التخمين</button>' : '') +
        '</div>' +
        (best > 0 ? '<p class="best-line">🏆 أفضل نتيجة لك: ' + best + '%</p>' : '') +
      '</div>';

    var btns = stage.querySelectorAll(".round-btn");
    Array.prototype.forEach.call(btns, function (b) {
      b.addEventListener("click", function () {
        selected = parseInt(b.getAttribute("data-count"), 10);
        Array.prototype.forEach.call(btns, function (x) {
          var on = x === b;
          x.classList.toggle("active", on);
          x.setAttribute("aria-pressed", on ? "true" : "false");
        });
      });
    });

    var startBtn = document.getElementById("startQuizBtn");
    if (startBtn) startBtn.addEventListener("click", function () { startQuiz(gameId, selected); });
    var backBtn = document.getElementById("backToGuessBtn");
    if (backBtn) backBtn.addEventListener("click", openGuessHub);
  }

  function startQuiz(gameId, count) {
    if (!stage) return;
    var pool = buildQuizPool(gameId, count);
    if (!pool.length) return;
    quiz = { game: gameId, pool: pool, index: 0, score: 0, locked: false };
    renderQuestion();
  }

  function renderQuestion() {
    if (!stage || !quiz) return;
    var q = quiz.pool[quiz.index];
    var letters = ["أ", "ب", "ج", "د"];
    var opts = q.optionsHtml.map(function (html, i) {
      return '<button type="button" class="option-btn" data-opt="' + i + '">' +
        '<span class="option-letter" aria-hidden="true">' + letters[i] + '</span>' +
        '<span class="option-text">' + html + '</span></button>';
    }).join("");
    var pct = Math.round((quiz.index / quiz.pool.length) * 100);

    stage.innerHTML = '' +
      '<div class="quiz">' +
        '<div class="quiz-top">' +
          '<div class="quiz-count">السؤال <strong>' + (quiz.index + 1) + '</strong> من ' + quiz.pool.length + '</div>' +
          '<div class="quiz-score">النقاط: <strong>' + quiz.score + '</strong></div>' +
        '</div>' +
        '<div class="progress-track quiz-progress" aria-hidden="true"><div class="progress-fill" style="width:' + pct + '%"></div></div>' +
        '<div class="quiz-card">' +
          '<div class="question-text">' + q.promptHtml + '</div>' +
          '<div class="options-grid" id="optionsGrid">' + opts + '</div>' +
          '<div id="feedbackBox" class="feedback" hidden></div>' +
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
    var gameId = quiz.game;
    var total = quiz.pool.length;
    var score = quiz.score;
    var pct = Math.round((score / total) * 100);
    var best = saveBest(gameId, pct);
    var emoji, msg;
    if (pct === 100) { emoji = "🏆"; msg = "علامة كاملة! أنت أسطورة!"; }
    else if (pct >= 90) { emoji = "🌟"; msg = "ممتاز! أنت نجم حقيقي!"; }
    else if (pct >= 70) { emoji = "👏"; msg = "عمل رائع! استمر هكذا."; }
    else if (pct >= 50) { emoji = "💪"; msg = "جيد! يمكنك أن تتحسن أكثر."; }
    else { emoji = "🌱"; msg = "لا بأس! حاول مرة أخرى وستنجح."; }

    stage.innerHTML = '' +
      '<div class="result-card">' +
        '<div class="result-emoji" aria-hidden="true">' + emoji + '</div>' +
        '<h2>' + msg + '</h2>' +
        '<div class="result-score"><strong>' + score + '</strong><span>من ' + total + '</span></div>' +
        '<div class="result-bar"><div class="progress-track"><div class="progress-fill" style="width:' + pct + '%"></div></div><span>' + pct + '%</span></div>' +
        (best > 0 ? '<p class="best-line">🏆 أفضل نتيجة لك: ' + best + '%</p>' : '') +
        '<div class="result-actions">' +
          '<button type="button" class="btn btn-primary" id="againBtn">🔄 العب مرة أخرى</button>' +
          '<button type="button" class="btn btn-outline" id="changeBtn">⚙️ اختر عدداً آخر</button>' +
          (gameId === "riddles"
            ? '<button type="button" class="btn btn-ghost" id="guessBackBtn">🕵️ لعبة التخمين</button>'
            : '<a class="btn btn-ghost" href="#/games">🎮 كل الألعاب</a>') +
        '</div>' +
      '</div>';

    var again = document.getElementById("againBtn");
    if (again) again.addEventListener("click", function () { startQuiz(gameId, total); });
    var change = document.getElementById("changeBtn");
    if (change) change.addEventListener("click", function () { openQuizStart(gameId); });
    var guessBack = document.getElementById("guessBackBtn");
    if (guessBack) guessBack.addEventListener("click", openGuessHub);
  }

  /* ---------- guessing games ---------- */
  function openGuessHub() {
    if (!stage) return;
    activeGame = "guess";
    guessState = { secret: rnd(1, 100), attempts: 0, max: 7, min: 1, maxRange: 100, over: false };

    stage.innerHTML = '' +
      '<div class="guess-grid">' +
        '<section class="guess-card">' +
          '<div class="guess-card-head"><span class="guess-emoji" aria-hidden="true">🔢</span>' +
            '<div><h2>خمّن العدد السرّي</h2><p>اختر عدداً من 1 إلى 100. أمامك 7 محاولات فقط!</p></div></div>' +
          '<div class="guess-range" id="guessRange">العدد بين <strong>1</strong> و<strong>100</strong></div>' +
          '<form id="guessForm" class="guess-form" novalidate>' +
            '<input type="number" id="guessInput" class="guess-input" min="1" max="100" inputmode="numeric" placeholder="اكتب تخمينك…" aria-label="اكتب تخمينك">' +
            '<button type="submit" class="btn btn-primary" id="guessBtn">خمّن</button>' +
          '</form>' +
          '<div class="guess-feedback" id="guessFeedback" aria-live="polite">أدخل عدداً واضغط «خمّن».</div>' +
          '<div class="guess-history" id="guessHistory" aria-label="محاولاتك السابقة"></div>' +
          '<div class="guess-footer"><span id="guessAttempts">المحاولات المتبقية: 7</span>' +
            '<button type="button" class="btn btn-outline btn-sm" id="newNumberBtn">🔄 عدد جديد</button></div>' +
        '</section>' +
        '<section class="guess-card riddle-card">' +
          '<div class="guess-card-head"><span class="guess-emoji" aria-hidden="true">🕵️</span>' +
            '<div><h2>من أنا؟</h2><p>اقرأ اللغز واختر الإجابة الصحيحة من بين أربعة اختيارات.</p></div></div>' +
          '<ul class="riddle-points">' +
            '<li>40 لغزاً متنوعاً في البنك.</li>' +
            '<li>كل جولة تختار 10 ألغاز عشوائية.</li>' +
            '<li>اقرأ بهدوء وفكر قبل الاختيار.</li>' +
          '</ul>' +
          '<button type="button" class="btn btn-primary" id="startRiddlesBtn">▶ ابدأ لعبة «من أنا؟»</button>' +
        '</section>' +
      '</div>';

    bindGuessEvents();
  }

  function bindGuessEvents() {
    var form = document.getElementById("guessForm");
    var input = document.getElementById("guessInput");
    var newBtn = document.getElementById("newNumberBtn");
    var startRiddles = document.getElementById("startRiddlesBtn");
    if (form) form.addEventListener("submit", function (ev) { ev.preventDefault(); submitGuess(); });
    if (newBtn) newBtn.addEventListener("click", openGuessHub);
    if (startRiddles) startRiddles.addEventListener("click", function () { openQuizStart("riddles"); });
    if (input) input.focus();
  }

  function setGuessFeedback(text, cls) {
    var fb = document.getElementById("guessFeedback");
    if (!fb) return;
    fb.className = "guess-feedback" + (cls ? " " + cls : "");
    fb.innerHTML = text;
  }

  function updateGuessRange() {
    var el = document.getElementById("guessRange");
    if (el && guessState) el.innerHTML = "العدد بين <strong>" + guessState.min + "</strong> و<strong>" + guessState.maxRange + "</strong>";
  }

  function submitGuess() {
    if (!guessState || guessState.over) return;
    var input = document.getElementById("guessInput");
    var btn = document.getElementById("guessBtn");
    if (!input) return;
    var raw = input.value.trim();
    if (!/^\d+$/.test(raw)) {
      setGuessFeedback("⚠️ اكتب عدداً صحيحاً من 1 إلى 100.", "error");
      input.focus();
      return;
    }
    var guess = parseInt(raw, 10);
    if (guess < 1 || guess > 100) {
      setGuessFeedback("⚠️ العدد يجب أن يكون بين 1 و100.", "error");
      input.focus();
      return;
    }

    guessState.attempts++;
    var secret = guessState.secret;
    var diff = Math.abs(guess - secret);
    var history = document.getElementById("guessHistory");
    var chipClass = guess === secret ? "win" : (guess < secret ? "low" : "high");
    if (history) {
      history.innerHTML += '<span class="guess-chip ' + chipClass + '">' + guess + (guess === secret ? " ✓" : (guess < secret ? " ⬆️" : " ⬇️")) + '</span>';
    }

    var attemptsEl = document.getElementById("guessAttempts");
    if (attemptsEl) attemptsEl.textContent = "المحاولات المتبقية: " + Math.max(0, guessState.max - guessState.attempts);

    if (guess === secret) {
      guessState.over = true;
      var tries = guessState.attempts === 1 ? "محاولة واحدة" : guessState.attempts + " محاولات";
      setGuessFeedback("🎉 أحسنت! العدد السرّي هو <strong>" + secret + "</strong>. وجدته في " + tries + ".", "win");
      if (input) { input.value = ""; input.disabled = true; }
      if (btn) { btn.disabled = true; btn.textContent = "تم ✓"; }
      return;
    }

    if (guessState.attempts >= guessState.max) {
      guessState.over = true;
      setGuessFeedback("😅 انتهت المحاولات! العدد السرّي كان <strong>" + secret + "</strong>. جرّب عدداً جديداً.", "lose");
      if (input) { input.value = ""; input.disabled = true; }
      if (btn) { btn.disabled = true; btn.textContent = "انتهت"; }
      return;
    }

    if (guess < secret) guessState.min = Math.max(guessState.min, guess + 1);
    else guessState.maxRange = Math.min(guessState.maxRange, guess - 1);
    updateGuessRange();

    var dir = guess < secret ? "العدد أكبر من تخمينك ⬆️" : "العدد أصغر من تخمينك ⬇️";
    if (diff <= 5) setGuessFeedback("🔥 قريب جداً! " + dir, "close");
    else setGuessFeedback(dir, guess < secret ? "low" : "high");

    input.value = "";
    input.focus();
  }

  /* ---------- word scramble game ---------- */
  function toLetters(s) {
    return Array.from ? Array.from(s) : s.split("");
  }

  function shuffledLetters(word) {
    var letters = toLetters(word);
    var orig = letters.join("");
    if (letters.length < 2) return letters;
    for (var t = 0; t < 25; t++) {
      for (var i = letters.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = letters[i]; letters[i] = letters[j]; letters[j] = tmp;
      }
      if (letters.join("") !== orig) break;
    }
    return letters;
  }

  function openScrambleStart() {
    if (!stage) return;
    var m = META.scramble;
    var best = bestFor("scramble");
    stage.innerHTML = '' +
      '<div class="game-start">' +
        '<div class="start-illustration" aria-hidden="true">' + m.icon + '</div>' +
        '<h2>' + esc(m.startTitle) + '</h2>' +
        '<p class="start-desc">' + esc(m.startDesc) + '</p>' +
        '<div class="start-facts">' + m.facts.map(function (f) { return '<span>' + esc(f) + '</span>'; }).join("") + '</div>' +
        '<div class="start-actions"><button type="button" class="btn btn-primary btn-lg" id="startScrambleBtn">▶ ابدأ اللعب</button></div>' +
        (best > 0 ? '<p class="best-line">🏆 أفضل نتيجة لك: ' + best + '%</p>' : '') +
      '</div>';
    var b = document.getElementById("startScrambleBtn");
    if (b) b.addEventListener("click", function () { startScramble(); });
  }

  function startScramble() {
    if (!stage) return;
    var bank = (DATA.scramble || []).slice();
    shuffle(bank);
    var list = bank.slice(0, Math.min(10, bank.length));
    if (!list.length) return;
    scramble = { list: list, index: 0, score: 0, letters: [], placed: [], locked: false };
    loadScrambleWord();
  }

  function loadScrambleWord() {
    var w = scramble.list[scramble.index];
    scramble.letters = shuffledLetters(w.word);
    scramble.placed = [];
    scramble.locked = false;
    renderScramble();
  }

  function renderScramble() {
    if (!stage || !scramble) return;
    var w = scramble.list[scramble.index];
    var chars = toLetters(w.word);
    var placed = scramble.placed;
    var slots = "";
    for (var i = 0; i < chars.length; i++) {
      var li = placed[i];
      var filled = li !== undefined;
      slots += '<button type="button" class="scramble-slot' + (filled ? ' filled' : '') + '" data-slot="' + i + '"' + (filled ? '' : ' disabled') + ' aria-label="' + (filled ? 'حرف ' + esc(scramble.letters[li]) : 'مكان فارغ') + '">' + (filled ? esc(scramble.letters[li]) : '') + '</button>';
    }
    var letters = "";
    for (var k = 0; k < scramble.letters.length; k++) {
      var used = placed.indexOf(k) !== -1;
      letters += '<button type="button" class="letter-btn' + (used ? ' used' : '') + '" data-letter="' + k + '"' + (used ? ' disabled' : '') + '>' + esc(scramble.letters[k]) + '</button>';
    }
    var pct = Math.round((scramble.index / scramble.list.length) * 100);
    stage.innerHTML = '' +
      '<div class="quiz scramble">' +
        '<div class="quiz-top">' +
          '<div class="quiz-count">الكلمة <strong>' + (scramble.index + 1) + '</strong> من ' + scramble.list.length + '</div>' +
          '<div class="quiz-score">النقاط: <strong>' + scramble.score + '</strong></div>' +
        '</div>' +
        '<div class="progress-track quiz-progress" aria-hidden="true"><div class="progress-fill" style="width:' + pct + '%"></div></div>' +
        '<div class="quiz-card scramble-card">' +
          '<p class="scramble-hint">💡 تلميح: ' + esc(w.hint) + '</p>' +
          '<div class="scramble-slots" id="scrambleSlots">' + slots + '</div>' +
          '<div class="scramble-letters" id="scrambleLetters">' + letters + '</div>' +
          '<div id="feedbackBox" class="feedback" hidden></div>' +
          '<div class="scramble-actions">' +
            '<button type="button" class="btn btn-outline btn-sm" id="scrambleClearBtn">🧹 مسح</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" id="scrambleSkipBtn">تخطي ←</button>' +
            '<button type="button" class="btn btn-primary" id="scrambleNextBtn" hidden></button>' +
          '</div>' +
        '</div>' +
      '</div>';
    bindScramble();
  }

  function bindScramble() {
    Array.prototype.forEach.call(stage.querySelectorAll(".letter-btn"), function (b) {
      b.addEventListener("click", function () {
        if (!scramble || scramble.locked) return;
        var k = parseInt(b.getAttribute("data-letter"), 10);
        if (scramble.placed.indexOf(k) !== -1) return;
        scramble.placed.push(k);
        renderScramble();
        checkScramble();
      });
    });
    Array.prototype.forEach.call(stage.querySelectorAll(".scramble-slot.filled"), function (b) {
      b.addEventListener("click", function () {
        if (!scramble || scramble.locked) return;
        var i = parseInt(b.getAttribute("data-slot"), 10);
        scramble.placed.splice(i, 1);
        renderScramble();
      });
    });
    var clear = document.getElementById("scrambleClearBtn");
    if (clear) clear.addEventListener("click", function () {
      if (!scramble || scramble.locked) return;
      scramble.placed = [];
      renderScramble();
    });
    var skip = document.getElementById("scrambleSkipBtn");
    if (skip) skip.addEventListener("click", function () { nextScramble(); });
    var next = document.getElementById("scrambleNextBtn");
    if (next) next.addEventListener("click", function () { nextScramble(); });
  }

  function checkScramble() {
    if (!scramble || scramble.locked) return;
    var w = scramble.list[scramble.index];
    var chars = toLetters(w.word);
    if (scramble.placed.length !== chars.length) return;
    var guess = scramble.placed.map(function (k) { return scramble.letters[k]; }).join("");
    var fb = document.getElementById("feedbackBox");
    var slots = stage.querySelectorAll(".scramble-slot");
    if (guess === w.word) {
      scramble.locked = true;
      scramble.score++;
      var scoreEl = stage.querySelector(".quiz-score strong");
      if (scoreEl) scoreEl.textContent = String(scramble.score);
      Array.prototype.forEach.call(slots, function (s) { s.classList.add("correct"); });
      var fill = stage.querySelector(".quiz-progress .progress-fill");
      if (fill) fill.style.width = Math.round(((scramble.index + 1) / scramble.list.length) * 100) + "%";
      if (fb) {
        fb.hidden = false;
        fb.className = "feedback ok";
        fb.innerHTML = '<div class="fb-title">✅ أحسنت! الكلمة هي: ' + esc(w.word) + '</div>';
      }
      var next = document.getElementById("scrambleNextBtn");
      if (next) {
        next.hidden = false;
        next.textContent = scramble.index === scramble.list.length - 1 ? "عرض النتيجة 🏁" : "الكلمة التالية ←";
        next.focus();
      }
    } else {
      Array.prototype.forEach.call(slots, function (s) { s.classList.add("wrong"); });
      if (fb) {
        fb.hidden = false;
        fb.className = "feedback no";
        fb.innerHTML = '<div class="fb-title">❌ ليس بعد! اضغط على حرف في الأعلى لإزالته وجرّب من جديد.</div>';
      }
    }
  }

  function nextScramble() {
    if (!scramble) return;
    if (scramble.index >= scramble.list.length - 1) { showScrambleResult(); return; }
    scramble.index++;
    loadScrambleWord();
  }

  function showScrambleResult() {
    if (!stage || !scramble) return;
    var total = scramble.list.length;
    var score = scramble.score;
    var pct = Math.round((score / total) * 100);
    var best = saveBest("scramble", pct);
    var emoji, msg;
    if (pct === 100) { emoji = "🏆"; msg = "علامة كاملة! أنت أسطورة!"; }
    else if (pct >= 90) { emoji = "🌟"; msg = "ممتاز! أنت نجم حقيقي!"; }
    else if (pct >= 70) { emoji = "👏"; msg = "عمل رائع! استمر هكذا."; }
    else if (pct >= 50) { emoji = "💪"; msg = "جيد! يمكنك أن تتحسن أكثر."; }
    else { emoji = "🌱"; msg = "لا بأس! حاول مرة أخرى وستنجح."; }
    stage.innerHTML = '' +
      '<div class="result-card">' +
        '<div class="result-emoji" aria-hidden="true">' + emoji + '</div>' +
        '<h2>' + msg + '</h2>' +
        '<div class="result-score"><strong>' + score + '</strong><span>من ' + total + '</span></div>' +
        '<div class="result-bar"><div class="progress-track"><div class="progress-fill" style="width:' + pct + '%"></div></div><span>' + pct + '%</span></div>' +
        (best > 0 ? '<p class="best-line">🏆 أفضل نتيجة لك: ' + best + '%</p>' : '') +
        '<div class="result-actions">' +
          '<button type="button" class="btn btn-primary" id="againBtn">🔄 العب مرة أخرى</button>' +
          '<a class="btn btn-ghost" href="#/games">🎮 كل الألعاب</a>' +
        '</div>' +
      '</div>';
    var again = document.getElementById("againBtn");
    if (again) again.addEventListener("click", function () { startScramble(); });
  }

  /* ---------- math question generator ---------- */
  function mathSpan(text) {
    return '<span class="math-ltr" dir="ltr">' + text + '</span>';
  }

  function numSpan(n) {
    return mathSpan(String(n));
  }

  function makeMcq(promptHtml, correctHtml, wrongHtmls, factHtml) {
    var wrongs = [];
    wrongHtmls.forEach(function (w) {
      if (w !== correctHtml && wrongs.indexOf(w) === -1) wrongs.push(w);
    });
    var items = [{ html: correctHtml, ok: true }];
    wrongs.slice(0, 3).forEach(function (w) { items.push({ html: w, ok: false }); });
    if (items.length < 4) return null;
    shuffle(items);
    var correct = 0;
    for (var i = 0; i < items.length; i++) if (items[i].ok) correct = i;
    return {
      promptHtml: promptHtml,
      optionsHtml: items.map(function (it) { return it.html; }),
      correct: correct,
      factHtml: factHtml || ""
    };
  }

  function numMcq(promptHtml, answer, wrongNums, factHtml) {
    var wrongs = [];
    wrongNums.forEach(function (n) {
      n = Number(n);
      if (isFinite(n) && n >= 0 && n !== answer && wrongs.indexOf(n) === -1) wrongs.push(n);
    });
    var step = 1;
    while (wrongs.length < 3 && step < 200) {
      var cand = answer + step;
      if (cand !== answer && cand >= 0 && wrongs.indexOf(cand) === -1) wrongs.push(cand);
      step++;
    }
    if (wrongs.length < 3) return null;
    return makeMcq(promptHtml, numSpan(answer), wrongs.map(numSpan), factHtml);
  }

  function textMcq(promptHtml, correctText, wrongTexts, factHtml) {
    return makeMcq(promptHtml, mathSpan(correctText), wrongTexts.map(mathSpan), factHtml);
  }

  var MATH_GENERATORS = [
    function add() {
      var a = rnd(120, 899), b = rnd(120, 899), ans = a + b;
      return numMcq("ما ناتج " + mathSpan(a + " + " + b) + "؟", ans, [ans + 1, ans - 1, ans + 10, ans - 10, ans + 100], "نجمع الآحاد ثم العشرات ثم المئات.");
    },
    function sub() {
      var a = rnd(350, 950), b = rnd(80, a - 100), ans = a - b;
      return numMcq("ما ناتج " + mathSpan(a + " - " + b) + "؟", ans, [ans + 1, ans - 1, ans + 10, ans - 10, a + b], "نطرح الآحاد ثم العشرات ثم المئات.");
    },
    function mul() {
      var a = rnd(12, 45), b = rnd(3, 9), ans = a * b;
      return numMcq("ما ناتج " + mathSpan(a + " × " + b) + "؟", ans, [ans + b, ans - b, ans + a, ans + 10], "راجع جدول الضرب ثم اجمع النواتج الجزئية.");
    },
    function div() {
      var b = rnd(3, 12), q = rnd(3, 12), a = b * q;
      return numMcq("ما ناتج " + mathSpan(a + " ÷ " + b) + "؟", q, [q + 1, q - 1, q + 2, q + b, a - b], "ابحث عن العدد الذي إذا ضربته في " + b + " حصلت على " + a + ".");
    },
    function missingAdd() {
      var a = rnd(120, 500), ans = rnd(50, 400), c = a + ans;
      return numMcq("ما العدد الناقص؟ " + mathSpan(a + " + ? = " + c), ans, [ans + 1, ans - 1, ans + 10, ans - 10, ans + 100], "اطرح " + a + " من " + c + ".");
    },
    function missingFactor() {
      var a = rnd(3, 9), ans = rnd(4, 12), c = a * ans;
      return numMcq("ما العدد الناقص؟ " + mathSpan(a + " × ? = " + c), ans, [ans + 1, ans - 1, ans + 2, ans + a, c - a], "اقسم " + c + " على " + a + ".");
    },
    function fractionSum() {
      var d = pick([5, 6, 8, 10, 12]);
      var a = rnd(1, d - 3);
      var b = rnd(1, d - a - 1);
      var ansNum = a + b;
      var correct = ansNum + "/" + d;
      var wrongs = [(ansNum + 1) + "/" + d, (ansNum - 1) + "/" + d, ansNum + "/" + (d + 1), (a * b) + "/" + d, (ansNum + 2) + "/" + d];
      return textMcq("ما ناتج " + mathSpan(a + "/" + d + " + " + b + "/" + d) + "؟", correct, wrongs, "نجمع البسطين ونحافظ على المقام نفسه.");
    },
    function percentOf() {
      var pct = pick([10, 25, 50]);
      var n, ans;
      if (pct === 10) { n = rnd(2, 20) * 10; ans = n / 10; }
      else if (pct === 25) { n = rnd(2, 12) * 4; ans = n / 4; }
      else { n = rnd(2, 20) * 2; ans = n / 2; }
      return numMcq("ما ناتج " + mathSpan(pct + "%") + " من " + numSpan(n) + "؟", ans, [ans + 1, ans - 1, ans + 2, ans * 2, n - ans], "النسبة المئوية تعني القسمة على 100، ثم نضرب في العدد.");
    },
    function rectArea() {
      var l = rnd(4, 15), w = rnd(3, 12), ans = l * w;
      return numMcq("مستطيل طوله " + numSpan(l) + " سم وعرضه " + numSpan(w) + " سم. ما مساحته بالسنتيمتر المربع؟", ans, [2 * (l + w), l + w, ans + l, ans - w, ans + 10], "مساحة المستطيل = الطول × العرض.");
    },
    function rectPerimeter() {
      var l = rnd(4, 15), w = rnd(3, 12), ans = 2 * (l + w);
      return numMcq("ما محيط مستطيل طوله " + numSpan(l) + " سم وعرضه " + numSpan(w) + " سم؟ (بالسنتيمتر)", ans, [l * w, l + w, ans + 2, ans - 2, 2 * l + w], "محيط المستطيل = 2 × (الطول + العرض).");
    },
    function squareArea() {
      var s = rnd(3, 15), ans = s * s;
      return numMcq("ما مساحة مربع طول ضلعه " + numSpan(s) + " سم؟ (بالسنتيمتر المربع)", ans, [4 * s, 2 * s, ans + s, ans - s, ans + 1], "مساحة المربع = الضلع × الضلع.");
    },
    function average() {
      var base = rnd(6, 20), d = pick([-4, -3, -2, -1, 1, 2, 3, 4]);
      var nums = shuffle([base, base + d, base - d]);
      var prompt = "ما معدل الأعداد " + nums.map(numSpan).join("، ") + "؟";
      return numMcq(prompt, base, [base + 1, base - 1, base + 2, base + d, nums[0] + nums[1]], "المعدل = مجموع الأعداد ÷ عددها.");
    },
    function rounding() {
      var n, ans, prompt, wrongs;
      if (Math.random() < 0.5) {
        n = rnd(110, 989);
        while (n % 100 === 0) n++;
        ans = Math.round(n / 100) * 100;
        prompt = "قرّب العدد " + numSpan(n) + " إلى أقرب مائة.";
        wrongs = [ans + 100, ans - 100, ans + 10, ans - 10, n];
      } else {
        n = rnd(21, 989);
        while (n % 10 === 0) n++;
        ans = Math.round(n / 10) * 10;
        prompt = "قرّب العدد " + numSpan(n) + " إلى أقرب عشرة.";
        wrongs = [ans + 10, ans - 10, ans + 1, ans - 1, n];
      }
      return numMcq(prompt, ans, wrongs, "ننظر إلى الرقم الذي على يمين المنزلة المطلوبة.");
    },
    function orderOps() {
      var a = rnd(2, 9), b = rnd(2, 9), c = rnd(4, 20), ans = a + b * c;
      return numMcq("ما ناتج " + mathSpan(a + " + " + b + " × " + c) + "؟", ans, [(a + b) * c, a * b + c, b * c - a, ans + 1, ans - 1], "نبدأ بالضرب قبل الجمع.");
    },
    function timeMinutes() {
      var h = rnd(2, 5), m = pick([5, 10, 15, 20, 25, 30, 35, 40, 45, 50]), ans = h * 60 + m;
      return numMcq("كم دقيقة في " + numSpan(h) + " ساعة و" + numSpan(m) + " دقيقة؟", ans, [h * 60, h * 100 + m, ans + 10, ans - 10, ans + 60], "كل ساعة تساوي 60 دقيقة.");
    },
    function placeValue() {
      var n = rnd(120, 989);
      var hundreds = Math.floor(n / 100), tens = Math.floor(n / 10) % 10, units = n % 10;
      var choices = [];
      if (tens > 0) choices.push({ d: tens, place: 10 });
      if (hundreds > 0) choices.push({ d: hundreds, place: 100 });
      if (units > 0) choices.push({ d: units, place: 1 });
      var ch = pick(choices), ans = ch.d * ch.place;
      return numMcq("في العدد " + numSpan(n) + "، ما قيمة الرقم " + numSpan(ch.d) + "؟", ans, [ch.d, ch.d * 10, ch.d * 100, ans + 10, ans - 10], "قيمة الرقم تتحدد حسب منزلته: آحاد أو عشرات أو مئات.");
    },
    function equation() {
      var x = rnd(3, 20), a = rnd(5, 40), b = x + a;
      return numMcq("ما قيمة " + mathSpan("x") + " في المعادلة " + mathSpan("x + " + a + " = " + b) + "؟", x, [x + 1, x - 1, x + a, a, b], "اطرح " + a + " من الطرفين.");
    },
    function triangleAngle() {
      var a = rnd(35, 80), b = rnd(35, 140 - a), c = 180 - a - b;
      return numMcq("في مثلث، قياس زاويتين هو " + mathSpan(a + "°") + " و" + mathSpan(b + "°") + ". ما قياس الزاوية الثالثة؟", c, [c + 10, c - 10, 180 - c, c + 20, 90 - c], "مجموع زوايا المثلث 180 درجة.");
    },
    function prime() {
      var primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47];
      var composites = [4, 6, 8, 9, 10, 12, 14, 15, 16, 18, 20, 21, 22, 24, 25, 26, 27, 28, 30, 32, 33, 34, 35, 36, 38, 39, 40, 42, 44, 45, 46, 48, 49, 50];
      var p = pick(primes), wrongs = [];
      while (wrongs.length < 3) {
        var c = pick(composites);
        if (wrongs.indexOf(c) === -1) wrongs.push(c);
      }
      return numMcq("أي من الأعداد الآتية عدد أولي؟", p, wrongs, "العدد الأولي لا يقبل القسمة إلا على 1 وعلى نفسه.");
    },
    function divisible() {
      var divisor = pick([3, 5, 9]);
      var mult = rnd(4, Math.floor(99 / divisor));
      var correct = divisor * mult, wrongs = [];
      while (wrongs.length < 3) {
        var c = rnd(21, 99);
        if (c % divisor !== 0 && c !== correct && wrongs.indexOf(c) === -1) wrongs.push(c);
      }
      return numMcq("أي عدد من الأعداد الآتية يقبل القسمة على " + numSpan(divisor) + "؟", correct, wrongs, "نفحص قابلية القسمة على " + divisor + ".");
    },
    function kmToM() {
      var km = rnd(2, 6), ans = km * 1000;
      return numMcq("كم متراً في " + numSpan(km) + " كيلومتراً؟", ans, [km * 100, km * 10, ans + 100, ans - 100, km + 1000], "كل كيلومتر يساوي 1000 متر.");
    },
    function cubeVolume() {
      var s = rnd(2, 8), ans = s * s * s;
      return numMcq("ما حجم مكعب طول حرفه " + numSpan(s) + " سم؟ (بالسنتيمتر المكعب)", ans, [s * s, 6 * s * s, s * 3, ans + s, ans - s], "حجم المكعب = الضلع × الضلع × الضلع.");
    },
    function speed() {
      var speed = pick([40, 45, 50, 55, 60, 65, 70, 75, 80, 90]);
      var t = rnd(2, 4), d = speed * t;
      return numMcq("قطعت سيارة مسافة " + numSpan(d) + " كيلومتراً في " + numSpan(t) + " ساعات. ما سرعتها المتوسطة بالكيلومتر في الساعة؟", speed, [speed + 10, speed - 10, speed + 5, d - t, d + t], "السرعة المتوسطة = المسافة ÷ الزمن.");
    },
    function proportion() {
      var unit = rnd(2, 9), q1 = rnd(2, 5), q2 = rnd(2, 6);
      if (q2 === q1) q2 = q1 === 6 ? 2 : q1 + 1;
      var total1 = unit * q1, ans = unit * q2;
      return numMcq("إذا كان ثمن " + numSpan(q1) + " أقلام هو " + numSpan(total1) + " دراهم، فما ثمن " + numSpan(q2) + " أقلام؟", ans, [ans + unit, ans - unit, total1 + q2, ans + 1, ans - 1], "نحسب ثمن القلم الواحد ثم نضرب في عدد الأقلام.");
    }
  ];

  /* ---------- grade-aware math generators (for subject quizzes) ---------- */
  function g1_add20() {
    var a = rnd(1, 15), b = rnd(1, 20 - a), ans = a + b;
    return numMcq("ما ناتج " + mathSpan(a + " + " + b) + "؟", ans, [ans + 1, ans - 1, ans + 2, ans + 5, ans - 5], "نجمع الآحاد.");
  }
  function g1_sub20() {
    var a = rnd(10, 20), b = rnd(1, a), ans = a - b;
    return numMcq("ما ناتج " + mathSpan(a + " - " + b) + "؟", ans, [ans + 1, ans - 1, ans + 2, ans + 5, ans - 5], "نطرح الآحاد.");
  }
  function g1_compare() {
    var a = rnd(1, 99), b = rnd(1, 99);
    var ans = a > b ? a : b;
    var smaller = a === ans ? b : a;
    return numMcq("أي عدد أكبر: " + mathSpan(a) + " أم " + mathSpan(b) + "؟", ans, [smaller, ans + 1, ans - 1, ans + 5], "نقارن عدد الآحاد ثم العشرات.");
  }
  function g1_pattern() {
    var start = rnd(2, 8), step = rnd(1, 3);
    var n1 = start, n2 = start + step, n3 = start + 2 * step, ans = start + 3 * step;
    return numMcq("أكمل النمط: " + mathSpan(n1) + "، " + mathSpan(n2) + "، " + mathSpan(n3) + "، …؟", ans, [ans - step, ans + step, ans + 2 * step, n3 + 1], "نضيف نفس الرقم في كل مرة.");
  }
  function g1_shapes() {
    var shapes = [
      { q: "كم ضلعاً للمثلث؟", a: 3 },
      { q: "كم ضلعاً للمربع؟", a: 4 },
      { q: "كم ضلعاً للمستطيل؟", a: 4 },
      { q: "كم ضلعاً للمخمس؟", a: 5 },
      { q: "كم ضلعاً للمسدس؟", a: 6 }
    ];
    var s = pick(shapes);
    return numMcq(s.q, s.a, [s.a - 1, s.a + 1, s.a + 2, s.a - 2], "نعدّ أضلاع الشكل.");
  }
  var MATH_GEN_G1 = [g1_add20, g1_sub20, g1_compare, g1_pattern, g1_shapes];

  function g2_mul() {
    var a = rnd(2, 10), b = rnd(2, 10), ans = a * b;
    return numMcq("ما ناتج " + mathSpan(a + " × " + b) + "؟", ans, [ans + a, ans - a, ans + b, ans + 10, ans - 10], "راجع جدول الضرب.");
  }
  function g2_div() {
    var b = rnd(2, 12), q = rnd(2, 12), a = b * q;
    return numMcq("ما ناتج " + mathSpan(a + " ÷ " + b) + "؟", q, [q + 1, q - 1, q + 2, q + b, a - b], "ابحث عن العدد الذي إذا ضربته في " + b + " حصلت على " + a + ".");
  }
  function g2_frac() {
    var d = pick([2, 3, 4, 5, 6, 8]);
    var a = rnd(1, d - 1), b = rnd(1, d - a);
    var ansNum = a + b;
    var correct = ansNum + "/" + d;
    var wrongs = [(ansNum + 1) + "/" + d, (ansNum - 1 + d) + "/" + d, ansNum + "/" + (d + 1), a + "/" + d, b + "/" + d];
    wrongs = wrongs.filter(function (w) { return w !== correct; });
    while (wrongs.length < 3) wrongs.push((ansNum + wrongs.length) + "/" + d);
    return textMcq("ما ناتج " + mathSpan(a + "/" + d + " + " + b + "/" + d) + "؟", correct, wrongs.slice(0, 3), "نجمع البسطين ونحافظ على المقام.");
  }
  function g2_perimeter() {
    var l = rnd(3, 10), w = rnd(2, 8), ans = 2 * (l + w);
    return numMcq("ما محيط مستطيل طوله " + numSpan(l) + " سم وعرضه " + numSpan(w) + " سم؟", ans, [l * w, l + w, ans + 2, ans - 2, ans + 5], "محيط المستطيل = 2 × (الطول + العرض).");
  }
  function g2_place() {
    var n = rnd(100, 999);
    var hundreds = Math.floor(n / 100), tens = Math.floor(n / 10) % 10, units = n % 10;
    var choices = [];
    if (tens > 0) choices.push({ d: tens, place: 10, label: "عشرات" });
    if (hundreds > 0) choices.push({ d: hundreds, place: 100, label: "مئات" });
    if (units > 0) choices.push({ d: units, place: 1, label: "آحاد" });
    var ch = pick(choices), ans = ch.d * ch.place;
    return numMcq("في العدد " + numSpan(n) + "، ما قيمة الرقم " + numSpan(ch.d) + " (" + ch.label + ")?", ans, [ch.d, ch.d * 10, ch.d * 100, ans + 10, ans - 10], "قيمة الرقم تتحدد حسب منزلته.");
  }
  var MATH_GEN_G2 = [g2_mul, g2_div, g2_frac, g2_perimeter, g2_place];

  function generateMathRoundForGrade(count, grade) {
    var g = grade && grade >= 1 && grade <= 6 ? grade : 6;
    var gens = g <= 2 ? MATH_GEN_G1 : (g <= 4 ? MATH_GEN_G2 : MATH_GENERATORS);
    var pool = [], seen = {}, tries = 0;
    while (pool.length < count && tries < count * 80) {
      var q = gens[rnd(0, gens.length - 1)]();
      tries++;
      if (!q || seen[q.promptHtml]) continue;
      seen[q.promptHtml] = true;
      pool.push(q);
    }
    return pool;
  }

  function generateMathRound(count) {
    return generateMathRoundForGrade(count, 6);
  }

  /* ---------- public API ---------- */
  function cleanup() {
    stage = null;
    activeGame = null;
    quiz = null;
    guessState = null;
    scramble = null;
  }

  function init(id) {
    cleanup();
    if (!has(id)) return;
    activeGame = id;
    stage = document.getElementById("gameStage");
    if (!stage) return;
    if (id === "guess") openGuessHub();
    else if (id === "scramble") openScrambleStart();
    else openQuizStart(id);
  }

  window.TA3ALLAM_GAMES_UI = {
    has: has,
    title: function (id) { return has(id) ? META[id].title : ""; },
    hubHtml: hubHtml,
    gameHtml: gameHtml,
    init: init,
    cleanup: cleanup,
    _engine: {
      generateMathRound: generateMathRound,
      generateMathRoundForGrade: generateMathRoundForGrade,
      buildQuizPool: buildQuizPool,
      mathGeneratorCount: MATH_GENERATORS.length
    }
  };
})();
