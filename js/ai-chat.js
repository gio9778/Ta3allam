/* Ta3allam — Artificial Intelligence tab (الذكاء الاصطناعي).
   Chat UI that talks to the same-origin Vercel function POST /api/chat.
   Works for every grade: grade-6 lessons are retrieved from the site
   lessons when available, otherwise the assistant answers generally. */
(function () {
  "use strict";

  var STORAGE_KEY = "ta3allam:ai-chat:v1";
  var MAX_HISTORY = 30;

  var SUBJECTS = [
    { id: "", name: "كل المواد" },
    { id: "arabic", name: "اللغة العربية" },
    { id: "french", name: "الفرنسية" },
    { id: "islamic", name: "التربية الإسلامية" },
    { id: "math", name: "الرياضيات" },
    { id: "science", name: "النشاط العلمي" },
    { id: "social", name: "الاجتماعيات" }
  ];

  var MODES = [
    { id: "chat", icon: "💬", label: "دردشة" },
    { id: "explain", icon: "📖", label: "اشرح لي" },
    { id: "summarize", icon: "✂️", label: "لخّص" },
    { id: "quiz", icon: "🎯", label: "اختبرني" },
    { id: "exercise", icon: "✏️", label: "تمرين" }
  ];

  var SUGGESTIONS = [
    "اشرح لي درساً ببساطة",
    "لخّص لي أهم فكرة في درس اليوم",
    "اختبرني في ما تعلمته",
    "أعطني تمريناً لأتدرّب",
    "ما محيط المستطيل؟"
  ];

  var state = {
    history: [], // {role:"user"|"model", text, sources?:[{id,title}]}
    mode: "chat",
    subjectId: "",
    lessonId: "",
    lessonTitle: "",
    busy: false,
    abortCtl: null
  };

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Safe Markdown-lite: escape first, then bold/code and line breaks only.
  function mdLite(text) {
    var html = esc(text)
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/`([^`]+)`/g, "<code>$1</code>");
    return html.replace(/\n/g, "<br>");
  }

  function saveHistory() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.history.slice(-MAX_HISTORY)));
    } catch (e) {}
  }

  function loadHistory() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      if (Array.isArray(arr)) {
        state.history = arr.filter(function (m) {
          return m && (m.role === "user" || m.role === "model") && typeof m.text === "string" && m.text.trim();
        }).slice(-MAX_HISTORY);
      }
    } catch (e) { state.history = []; }
  }

  function shellHtml(grade, ctx) {
    ctx = ctx || {};
    var subjectOptions = SUBJECTS.map(function (s) {
      var sel = ctx.subjectId && s.id === ctx.subjectId ? " selected" : "";
      return '<option value="' + esc(s.id) + '"' + sel + ">" + esc(s.name) + "</option>";
    }).join("");

    var modeChips = MODES.map(function (m, i) {
      return '<button type="button" class="ai-mode-chip' + (i === 0 ? " active" : "") + '" data-ai-mode="' + m.id + '" aria-pressed="' + (i === 0 ? "true" : "false") + '">' + m.icon + " " + esc(m.label) + "</button>";
    }).join("");

    var suggestChips = SUGGESTIONS.map(function (t) {
      return '<button type="button" class="ai-suggest-chip" data-ai-suggest="' + esc(t) + '">' + esc(t) + "</button>";
    }).join("");

    return "" +
      '<div class="page-head" style="--accent:#7c3aed">' +
        '<div class="title-wrap"><div class="big-icon" aria-hidden="true">🤖</div>' +
          '<div><h1>الذكاء الاصطناعي</h1><p class="sub">اسأل مساعدك الذكي عن أي درس أو سؤال في دراستك، في أي مادة ومن أي مستوى — يشرح ويلخّص ويختبرك ويعطيك تمارين.</p></div>' +
        "</div>" +
      "</div>" +

      '<section class="ai-card" aria-label="المحادثة مع الذكاء الاصطناعي">' +
        '<div class="ai-controls">' +
          '<label class="ai-control-field"><span>المادة</span>' +
            '<select id="aiSubject" aria-label="اختر المادة">' + subjectOptions + "</select>" +
          "</label>" +
          '<div class="ai-modes" role="group" aria-label="طريقة المساعدة">' + modeChips + "</div>" +
          '<button type="button" class="btn btn-outline btn-sm" id="aiNewChat">＋ محادثة جديدة</button>' +
        "</div>" +

        '<div class="ai-ctx" id="aiLessonCtx" hidden></div>' +

        '<div class="ai-log" id="aiLog" role="log" aria-live="polite" aria-label="رسائل المحادثة">' +
          '<div class="ai-welcome" id="aiWelcome">' +
            '<div class="ai-welcome-emoji" aria-hidden="true">🤖</div>' +
            "<h2>أهلاً! أنا مساعد تعلّم الذكي</h2>" +
            "<p>اسألني عن أي شيء في دراستك: شرح درس، تلخيص، تمرين، أو اختبار قصير.</p>" +
            '<div class="ai-suggests" id="aiSuggests">' + suggestChips + "</div>" +
          "</div>" +
        "</div>" +

        '<form class="ai-form" id="aiForm">' +
          '<textarea id="aiInput" class="ai-input" rows="2" maxlength="800" placeholder="اكتب سؤالك هنا…" aria-label="اكتب سؤالك" required></textarea>' +
          '<button type="submit" class="btn btn-primary ai-send" id="aiSend">إرسال 💬</button>' +
        "</form>" +
        '<p class="ai-disclaimer">🔒 الذكاء الاصطناعي قد يخطئ أحياناً — تأكد من معلمك. لا تكتب معلوماتك الشخصية. المحادثة تُحفظ على جهازك فقط.</p>' +
      "</section>" +

      '<section class="section"><div class="features-grid">' +
        '<div class="feature"><div class="emoji">📖</div><h3>اشرح لي</h3><p>اختر «اشرح لي» وسأبسّط لك الدرس خطوة بخطوة مع مثال سهل.</p></div>' +
        '<div class="feature"><div class="emoji">✂️</div><h3>لخّص</h3><p>ملخص قصير بأهم الأفكار من أي درس أو سؤال تكتبه.</p></div>' +
        '<div class="feature"><div class="emoji">🎯</div><h3>اختبرني</h3><p>أسئلة واحداً تلو الآخر مع تصحيح لطيف ونقاط.</p></div>' +
        '<div class="feature"><div class="emoji">✏️</div><h3>تمرين</h3><p>تمرين قصير للتدرب، وأنت تحاول أولاً قبل الحل.</p></div>' +
      "</div></section>";
  }

  function sourceLinksHtml(sources) {
    if (!sources || !sources.length) return "";
    var links = sources.slice(0, 5).map(function (s) {
      return '<a class="ai-source-link" href="#/lesson/' + encodeURIComponent(s.id) + '">📘 ' + esc(s.title || s.id) + "</a>";
    }).join("");
    return '<div class="ai-sources">' + links + "</div>";
  }

  function renderMessage(msg) {
    var wrap = document.createElement("div");
    wrap.className = "ai-msg " + (msg.role === "user" ? "ai-msg-user" : "ai-msg-bot");
    var bubble = document.createElement("div");
    bubble.className = "ai-bubble";
    if (msg.role === "model") {
      bubble.innerHTML = mdLite(msg.text);
    } else {
      bubble.textContent = msg.text;
    }
    wrap.appendChild(bubble);
    if (msg.sources && msg.sources.length) {
      var holder = document.createElement("div");
      holder.innerHTML = sourceLinksHtml(msg.sources);
      if (holder.firstChild) wrap.appendChild(holder.firstChild);
    }
    return wrap;
  }

  function scrollToBottom(log) {
    try { log.scrollTop = log.scrollHeight; } catch (e) {}
  }

  function setLessonContext(ctx) {
    var box = document.getElementById("aiLessonCtx");
    if (!box) return;
    if (ctx && ctx.lessonId) {
      state.lessonId = ctx.lessonId;
      state.lessonTitle = ctx.lessonTitle || "";
      box.hidden = false;
      box.innerHTML =
        "<span>📘 تسأل عن درس: <strong>" + esc(state.lessonTitle || ctx.lessonId) + "</strong></span>" +
        '<button type="button" class="btn btn-ghost btn-sm" id="aiClearLesson" aria-label="إلغاء ربط الدرس">✕ إلغاء</button>';
      var clearBtn = document.getElementById("aiClearLesson");
      if (clearBtn) clearBtn.addEventListener("click", function () {
        state.lessonId = "";
        state.lessonTitle = "";
        box.hidden = true;
        box.innerHTML = "";
      });
    } else {
      state.lessonId = "";
      state.lessonTitle = "";
      box.hidden = true;
      box.innerHTML = "";
    }
  }

  function friendlyError(status, code) {
    if (status === 404 || status === 405) {
      return "🤖 الذكاء الاصطناعي يعمل على نسخة Vercel من موقع تعلّم. افتح الموقع من ta3allam-five.vercel.app لتجربته هنا.";
    }
    if (status === 429 || code === "rate_limited") return "تعلّومة تعبت قليلاً 😴 جرّب بعد دقيقة.";
    if (status === 503 || code === "disabled") return "المساعد في صيانة قصيرة الآن 🔧 جرّب بعد قليل.";
    return "حدثت مشكلة صغيرة. جرّب مرة أخرى بعد قليل.";
  }

  async function sendJson(payload, signal) {
    var res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
      signal: signal
    });
    var data = null;
    try { data = await res.json(); } catch (e) {}
    if (!res.ok || !data || data.error) {
      var code = data && data.error ? data.error.code : "";
      var msg = data && data.error && data.error.message ? data.error.message : friendlyError(res.status, code);
      throw new Error(msg);
    }
    return data; // {reply, sources}
  }

  async function ask(question, bubbleEl, sourcesEl) {
    var payload = {
      messages: state.history.slice(-8).map(function (m) { return { role: m.role, text: m.text.slice(0, 800) }; }),
      mode: state.mode
    };
    if (state.subjectId) payload.subjectId = state.subjectId;
    if (state.lessonId) payload.lessonId = state.lessonId;

    if (state.abortCtl) { try { state.abortCtl.abort(); } catch (e) {} }
    state.abortCtl = "AbortController" in window ? new AbortController() : null;
    var signal = state.abortCtl ? state.abortCtl.signal : undefined;

    var res;
    try {
      res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
        body: JSON.stringify(payload),
        signal: signal
      });
    } catch (e) {
      if (e && e.name === "AbortError") throw e;
      // Network failed (offline, or static hosting without the API): JSON retry once, then friendly error.
      var data = await sendJson(payload, signal);
      return { text: String(data.reply || ""), sources: Array.isArray(data.sources) ? data.sources : [] };
    }

    if (!res.ok) {
      var errData = null;
      try { errData = await res.json(); } catch (e) {}
      var code = errData && errData.error ? errData.error.code : "";
      var msg = errData && errData.error && errData.error.message ? errData.error.message : friendlyError(res.status, code);
      throw new Error(msg);
    }

    var ct = String(res.headers.get("content-type") || "");
    if (!ct.includes("text/event-stream") || !res.body) {
      var jsonData = null;
      try { jsonData = await res.json(); } catch (e) {}
      if (!jsonData || jsonData.error) throw new Error(friendlyError(res.status, jsonData && jsonData.error ? jsonData.error.code : ""));
      return { text: String(jsonData.reply || ""), sources: Array.isArray(jsonData.sources) ? jsonData.sources : [] };
    }

    var reader = res.body.getReader();
    var decoder = new TextDecoder();
    var buffer = "";
    var fullText = "";
    var sources = [];
    var streamError = null;

    function handleEvent(ev) {
      if (!ev || !ev.type) return;
      if (ev.type === "sources") {
        sources = Array.isArray(ev.items) ? ev.items : [];
      } else if (ev.type === "delta" && typeof ev.text === "string") {
        fullText += ev.text;
        bubbleEl.innerHTML = mdLite(fullText) + '<span class="ai-typing" aria-hidden="true">▍</span>';
        var log = document.getElementById("aiLog");
        if (log) scrollToBottom(log);
      } else if (ev.type === "error") {
        streamError = ev.message || friendlyError(0, ev.code);
      }
    }

    while (true) {
      var r = await reader.read();
      if (r.done) break;
      buffer += decoder.decode(r.value, { stream: true });
      var idx;
      while ((idx = buffer.indexOf("\n")) !== -1) {
        var line = buffer.slice(0, idx).replace(/\r$/, "");
        buffer = buffer.slice(idx + 1);
        if (line.indexOf("data:") === 0) {
          var payloadText = line.slice(5).trim();
          if (!payloadText) continue;
          try { handleEvent(JSON.parse(payloadText)); } catch (e) {}
        }
      }
    }
    buffer += decoder.decode();
    if (buffer.indexOf("data:") === 0) {
      try { handleEvent(JSON.parse(buffer.slice(5).trim())); } catch (e) {}
    }
    if (streamError && !fullText) throw new Error(streamError);
    return { text: fullText, sources: sources };
  }

  function init(grade, ctx) {
    var log = document.getElementById("aiLog");
    var form = document.getElementById("aiForm");
    var input = document.getElementById("aiInput");
    var sendBtn = document.getElementById("aiSend");
    var subjectSel = document.getElementById("aiSubject");
    if (!log || !form || !input) return;

    state.mode = "chat";
    state.busy = false;
    state.lessonId = "";
    state.lessonTitle = "";
    loadHistory();
    state.subjectId = ctx && ctx.subjectId ? ctx.subjectId : "";

    // Restore previous conversation (this device only).
    var welcome = document.getElementById("aiWelcome");
    if (state.history.length) {
      if (welcome) welcome.remove();
      state.history.forEach(function (m) { log.appendChild(renderMessage(m)); });
    }

    if (subjectSel) {
      if (state.subjectId) subjectSel.value = state.subjectId;
      subjectSel.addEventListener("change", function () { state.subjectId = subjectSel.value || ""; });
    }

    document.querySelectorAll("[data-ai-mode]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.mode = btn.getAttribute("data-ai-mode") || "chat";
        document.querySelectorAll("[data-ai-mode]").forEach(function (b) {
          var on = b === btn;
          b.classList.toggle("active", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
        });
        if (input) input.focus();
      });
    });

    document.querySelectorAll("[data-ai-suggest]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        input.value = btn.getAttribute("data-ai-suggest") || "";
        form.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
      });
    });

    var newBtn = document.getElementById("aiNewChat");
    if (newBtn) newBtn.addEventListener("click", function () {
      if (state.busy) return;
      state.history = [];
      saveHistory();
      render();
    });

    setLessonContext(ctx);

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (state.busy) return;
      var question = input.value.trim();
      if (!question) return;
      input.value = "";

      var w = document.getElementById("aiWelcome");
      if (w) w.remove();

      state.history.push({ role: "user", text: question });
      log.appendChild(renderMessage({ role: "user", text: question }));
      scrollToBottom(log);

      var botMsg = { role: "model", text: "", sources: [] };
      var wrap = document.createElement("div");
      wrap.className = "ai-msg ai-msg-bot";
      var bubble = document.createElement("div");
      bubble.className = "ai-bubble";
      bubble.innerHTML = '<span class="ai-typing" aria-hidden="true">…</span>';
      wrap.appendChild(bubble);
      var sourcesHolder = document.createElement("div");
      wrap.appendChild(sourcesHolder);
      log.appendChild(wrap);
      scrollToBottom(log);

      state.busy = true;
      if (sendBtn) { sendBtn.disabled = true; sendBtn.textContent = "يفكّر… ⏳"; }

      ask(question, bubble, sourcesHolder)
        .then(function (result) {
          botMsg.text = result.text || "لم تصل إجابة. جرّب مرة أخرى.";
          botMsg.sources = result.sources || [];
          bubble.innerHTML = mdLite(botMsg.text);
          if (botMsg.sources.length) sourcesHolder.innerHTML = sourceLinksHtml(botMsg.sources);
          state.history.push(botMsg);
          saveHistory();
        })
        .catch(function (err) {
          if (err && err.name === "AbortError") {
            bubble.innerHTML = mdLite("تم إيقاف الرد.");
          } else {
            botMsg.text = err && err.message ? err.message : friendlyError(0, "");
            bubble.innerHTML = mdLite(botMsg.text);
            state.history.push(botMsg);
            saveHistory();
          }
        })
        .then(function () {
          state.busy = false;
          if (sendBtn) { sendBtn.disabled = false; sendBtn.textContent = "إرسال 💬"; }
          scrollToBottom(log);
          if (input) input.focus();
        });
    });

    input.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter" && !ev.shiftKey) {
        ev.preventDefault();
        if (form.requestSubmit) form.requestSubmit(); else form.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
      }
    });

    if (input) input.focus();
  }

  function cleanup() {
    if (state.abortCtl) {
      try { state.abortCtl.abort(); } catch (e) {}
      state.abortCtl = null;
    }
    state.busy = false;
  }

  function render() {
    // Re-run the current route render after clearing the conversation.
    if (typeof window !== "undefined" && window.location.hash.indexOf("#/ai") === 0) {
      window.location.hash = "#/";
      setTimeout(function () { window.location.hash = "#/ai"; }, 30);
    }
  }

  window.TA3ALLAM_AI_UI = { shellHtml: shellHtml, init: init, cleanup: cleanup };
})();
