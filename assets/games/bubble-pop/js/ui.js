/* ui.js — screens, menus, HUD, shop, rule card, results, pause, credits. */
(function () {
  'use strict';
  var VERSION = '1.0.0';
  var $ = function (id) { return document.getElementById(id); };
  var ST = window.BubbleState, SH = window.BubbleShop, RT = window.BubbleRounds, AU = window.BubbleAudio, EN = window.BubbleEngine;
  var GRADE_WORD = ['', 'الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس'];
  var ANCHORS = { welcome: { l: 36.5, t: 10.9, w: 50, h: 85.5 }, proud: { l: 30.0, t: 10.1, w: 44, h: 86.2 } };

  var App = {
    cur: 'splash', overlay: null, overlayKind: null,
    shopTab: 'outfit', shopSel: null,
    practice: { subject: null, lessonId: null },
    session: null, result: null, feedbackTimer: null, lastRule: '', booted: false
  };

  /* ---------- tiny helpers ---------- */
  function ic(name, cls) { return '<img class="' + (cls || 'ic') + '" src="assets/art/' + name + '.svg" alt="">'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function subjectColor(id) { return RT.subjectInfo(id).color || '#2563EB'; }
  function subjectName(id) { return RT.subjectInfo(id).short || id; }
  function outfitFor(pose, outfit) {
    outfit = outfit === undefined ? ST.data.equip.outfit : outfit;
    var a = ANCHORS[pose];
    if (!outfit || outfit === 'none' || !a) return '';
    return '<img class="outfit" src="assets/art/outfits/' + outfit + '.svg" alt="" style="left:' + a.l + '%;top:' + a.t + '%;width:' + a.w + '%;height:' + a.h + '%">';
  }
  function mascotHTML(pose, w, outfit, cls) {
    return '<div class="mascot ' + (cls || '') + '" style="width:' + w + 'px"><img class="pose" src="assets/mascots/' + pose + '.webp" alt="">' + outfitFor(pose, outfit) + '</div>';
  }
  function setMascot(el, pose, cls, w, outfit) {
    if (!el) return;
    el.className = 'mascot ' + (cls || '');
    el.style.width = w ? w + 'px' : '';
    el.innerHTML = '<img class="pose" src="assets/mascots/' + pose + '.webp" alt="">' + outfitFor(pose, outfit);
  }
  function toast(msg, ms) {
    var t = $('toast'); if (!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove('show'); }, ms || 2200);
  }
  function buzz(ms) { try { if (ST.data.vibration && navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* ignore */ } }
  function vibrateShort() { buzz(12); }

  /* ---------- screens ---------- */
  function show(id) {
    if (App.cur !== id && AU) { AU.play(App.cur === 'splash' ? 'open' : 'ui'); }
    var list = document.querySelectorAll('.screen');
    for (var i = 0; i < list.length; i++) list[i].classList.toggle('active', list[i].id === id);
    App.cur = id;
    var scr = $(id); if (scr) scr.scrollTop = 0;
    if (id === 'home') renderHome();
    else if (id === 'adventure') renderAdventure();
    else if (id === 'practice') renderPractice();
    else if (id === 'shop') renderShop();
    else if (id === 'settings') renderSettings();
    else if (id === 'credits') renderCredits();
  }

  /* ---------- overlay ---------- */
  function openOverlay(html, kind) {
    $('overlayCard').innerHTML = html;
    $('overlay').hidden = false;
    App.overlay = true; App.overlayKind = kind || 'info';
  }
  function closeOverlay() {
    $('overlay').hidden = true;
    $('overlayCard').innerHTML = '';
    App.overlay = false; App.overlayKind = null;
    clearTimeout(App.feedbackTimer); App.feedbackTimer = null;
  }

  /* ---------- name screen ---------- */
  function renderGradeChips(container, selected, onPick) {
    if (!container) return;
    var html = '';
    for (var g = 1; g <= 6; g++) {
      html += '<button class="grade-chip' + (g === selected ? ' on' : '') + '" type="button" data-grade="' + g + '" aria-pressed="' + (g === selected) + '">' + g + '<small>' + GRADE_WORD[g] + '</small></button>';
    }
    container.innerHTML = html;
    container.onclick = function (ev) {
      var b = ev.target.closest ? ev.target.closest('[data-grade]') : null;
      if (!b) return;
      var g = +b.getAttribute('data-grade');
      onPick(g);
    };
  }
  function renderNameScreen() {
    setMascot($('nameMascot'), 'welcome', 'mascot-hero');
    var input = $('nameInput');
    input.value = ST.data.name || '';
    var go = $('nameGo');
    function sync() { go.disabled = !(input.value.trim().length > 0); }
    input.oninput = sync; sync();
    var pickGrade = function (g) { ST.data.grade = g; ST.save(); AU.play('ui'); renderGradeChips($('gradePick'), g, pickGrade); };
    renderGradeChips($('gradePick'), ST.data.grade, pickGrade);
    go.onclick = function () {
      var name = input.value.trim();
      if (!name) { toast('اكتب اسمك أولاً'); return; }
      ST.data.name = name; ST.saveNow();
      AU.unlock(); AU.play('open');
      show('home');
    };
  }

  /* ---------- home ---------- */
  function titleName() { var t = SH.find('title', ST.data.equip.title); return t ? t.name : ''; }
  function renderHome() {
    var S = ST.data;
    var card = $('homeNameCard');
    card.className = 'name-card frame-' + (S.equip.frame || 'default');
    card.innerHTML = '<span class="avatar">' + ic('user') + '</span><span class="nm"><b>' + esc(S.name || 'بطل') + '</b><small>' + esc(titleName()) + '</small></span>';
    $('homeCoins').innerHTML = ic('coin') + '<span>' + S.coins + '</span>';
    $('homeStars').innerHTML = ic('star') + '<span>' + S.stars + '</span>';
    $('homeSound').innerHTML = ic(S.sound ? 'sound-on' : 'sound-off');
    $('homeSound').onclick = function () { S.sound = !S.sound; ST.save(); AU.setSfx(S.sound); if (S.sound) AU.play('ui'); renderHome(); };
    renderGradeChips($('homeGrades'), S.grade, function (g) { S.grade = g; ST.save(); AU.play('ui'); renderHome(); });
    setMascot($('homeMascot'), 'welcome', 'mascot-home');
    var today = ST.todayKey();
    var dailyDone = S.daily.date === today && S.daily.done;
    var speech;
    if (!dailyDone) speech = 'أهلاً ' + (S.name || 'بطل') + '! عندك تحدٍّ يومي جديد.';
    else if (S.streak.count > 0) speech = 'أحسنت يا ' + (S.name || 'بطل') + '! واصل التقدم.';
    else speech = 'أهلاً ' + (S.name || 'بطل') + '! اضغط على الفقاعات الصحيحة فقط.';
    $('homeSpeech').textContent = speech;
    $('homeStreak').innerHTML = S.streak.count > 0 ? ic('flame') + '<span>سلسلة ' + S.streak.count + ' ' + (S.streak.count === 1 ? 'يوم' : 'أيام') + '</span>' : '';
    var subs = RT.gradeInfo(S.grade).subjects || [];
    $('advSub').textContent = subs.length + ' عوالم • ' + (subs.length * RT.LEVELS) + ' محطة';
    $('dailySub').textContent = dailyDone ? 'أكملت تحدي اليوم' : 'فقاعة خاصة كل يوم';
    $('endlessSub').textContent = S.endless.best > 0 ? 'أفضل نتيجة: ' + S.endless.best : 'القاعدة تتغير كل 30 ثانية';
    $('versionLine').textContent = 'الإصدار ' + VERSION;
    $('goAdventure').onclick = function () { show('adventure'); };
    $('goDaily').onclick = startDaily;
    $('goEndless').onclick = startEndless;
    $('goPractice').onclick = function () { App.practice = { subject: null, lessonId: null }; show('practice'); };
    $('goShop').onclick = function () { App.shopTab = 'outfit'; App.shopSel = ST.data.equip.outfit; show('shop'); };
    $('goSettings').onclick = function () { show('settings'); };
    $('goCredits').onclick = function () { show('credits'); };
    $('homeNameCard').onclick = function () { App.shopTab = 'title'; App.shopSel = ST.data.equip.title; show('shop'); };
  }

  /* ---------- adventure ---------- */
  function renderAdventure() {
    var S = ST.data, grade = S.grade, info = RT.gradeInfo(grade);
    $('advGrade').textContent = 'المستوى ' + GRADE_WORD[grade];
    var html = '';
    (info.subjects || []).forEach(function (sub) {
      var si = RT.subjectInfo(sub), lv = RT.levels(grade, sub), ws = RT.worldStars(grade, sub);
      var done = 0; lv.forEach(function (l) { if (ST.levelStars(grade, l.key) > 0) done++; });
      var next = RT.nextLevel(grade, sub);
      var subLine = next === -1 ? 'أكملت العالم! يمكنك إعادة أي محطة' : 'المحطة التالية: ' + (next === lv.length - 1 ? 'تحدي البطل' : 'المحطة ' + (next + 1)) + ' — ' + (lv[next] ? lv[next].rounds[0].rule : '');
      html += '<button class="world-card" type="button" data-sub="' + sub + '" style="--wc:' + si.color + '">' +
        '<img class="w-ico" src="assets/art/sub-' + sub + '.svg" alt="">' +
        '<span class="w-info"><b>' + esc(si.name) + '</b><small>' + esc(subLine) + '</small>' +
        '<span class="w-bar"><i style="width:' + (ws.total ? Math.round(ws.got / ws.total * 100) : 0) + '%"></i></span></span>' +
        '<span class="w-side"><span class="w-stars">' + ic('star') + ws.got + '/' + ws.total + '</span><small class="muted small">' + done + ' من ' + lv.length + '</small></span></button>';
    });
    $('worldList').innerHTML = html;
    $('worldList').onclick = function (ev) {
      var b = ev.target.closest ? ev.target.closest('[data-sub]') : null; if (!b) return;
      renderWorld(b.getAttribute('data-sub'));
      show('world');
    };
    Array.prototype.forEach.call(document.querySelectorAll('#adventure .js-back'), function (b) { b.onclick = function () { show('home'); }; });
  }
  function shortRule(r) { return r.length > 44 ? r.slice(0, 42) + '…' : r; }
  function renderWorld(subject) {
    var S = ST.data, grade = S.grade, si = RT.subjectInfo(subject), lv = RT.levels(grade, subject), ws = RT.worldStars(grade, subject);
    $('worldTitle').textContent = si.name;
    $('worldStars').innerHTML = ic('star') + ws.got + ' من ' + ws.total;
    var next = RT.nextLevel(grade, subject);
    var heroRule = next >= 0 && lv[next] ? lv[next].rounds[0] : (lv[0] ? lv[0].rounds[0] : null);
    $('worldHero').innerHTML = mascotHTML('think', 84) + '<p><b>' + (next === -1 ? 'عالم مكتمل!' : 'استعد للمحطة التالية') + '</b>' + (heroRule ? esc(shortRule(heroRule.rule)) : '') + '</p>';
    var html = '';
    lv.forEach(function (l, idx) {
      var st = ST.levelStars(grade, l.key), unlocked = RT.levelUnlocked(grade, subject, idx), isNext = idx === next;
      var cls = 'level-node' + (l.boss ? ' boss' : '') + (st > 0 ? ' done' : '') + (!unlocked ? ' locked' : '') + (isNext ? ' current' : '');
      var stars = '';
      for (var k = 0; k < 3; k++) stars += ic(k < st ? 'star' : 'star-empty');
      var num = l.boss ? ic('crown', 'ic') : String(idx + 1);
      if (!unlocked) num = ic('lock', 'ic');
      html += '<button class="' + cls + '" type="button" data-idx="' + idx + '"' + (unlocked ? '' : ' aria-disabled="true"') + '>' +
        '<span class="lv-num">' + num + '</span>' +
        '<span class="lv-rule">' + (l.boss ? '<b>تحدي البطل</b><br>' + esc(shortRule(l.rounds[0].rule)) + ' + ' + esc(shortRule(l.rounds[1].rule)) : esc(shortRule(l.rounds[0].rule))) + '</span>' +
        (!l.boss ? '<span class="lv-stars">' + stars + '</span>' : '<span class="lv-stars">' + stars + '</span>') + '</button>';
    });
    $('levelPath').innerHTML = html;
    $('levelPath').onclick = function (ev) {
      var b = ev.target.closest ? ev.target.closest('[data-idx]') : null; if (!b) return;
      var idx = +b.getAttribute('data-idx');
      if (!RT.levelUnlocked(grade, subject, idx)) { AU.play('deny'); toast('أكمل المحطة السابقة أولاً'); return; }
      startAdventureLevel(subject, idx);
    };
    Array.prototype.forEach.call(document.querySelectorAll('#world .js-back'), function (b) { b.onclick = function () { show('adventure'); }; });
  }

  /* ---------- practice ---------- */
  function renderPractice() {
    var S = ST.data, grade = S.grade, P = App.practice;
    $('practiceGrade').textContent = 'المستوى ' + GRADE_WORD[grade];
    var back = document.querySelector('#practice .js-back');
    if (!P.subject) {
      $('practiceTitle').textContent = 'التدريب';
      $('practiceHint').textContent = 'اختر مادة، ثم درساً، ثم قاعدة. في التدريب لا تخسر قلوباً.';
      var html = '';
      (RT.gradeInfo(grade).subjects || []).forEach(function (sub) {
        var si = RT.subjectInfo(sub), p = RT.pool(grade, sub);
        html += '<button class="list-item" type="button" data-sub="' + sub + '"><img class="li-ico" src="assets/art/sub-' + sub + '.svg" alt=""><span class="li-text"><b>' + esc(si.name) + '</b><small>' + p.length + ' قاعدة للتدريب</small></span><span class="li-side">›</span></button>';
      });
      $('practiceList').innerHTML = html;
      $('practiceList').onclick = function (ev) {
        var b = ev.target.closest ? ev.target.closest('[data-sub]') : null; if (!b) return;
        P.subject = b.getAttribute('data-sub'); P.lessonId = null; AU.play('ui'); renderPractice();
      };
      back.onclick = function () { show('home'); };
    } else if (!P.lessonId) {
      $('practiceTitle').textContent = subjectName(P.subject);
      $('practiceHint').textContent = 'اختر درساً من دروس هذه المادة.';
      var list = RT.lessonsWithRounds(grade, P.subject);
      var h2 = '';
      list.forEach(function (l) {
        h2 += '<button class="list-item" type="button" data-lesson="' + esc(l.id) + '" data-t="' + esc(l.title) + '"><span class="li-ico" style="width:40px;height:40px;border-radius:12px;background:' + subjectColor(P.subject) + ';display:flex;align-items:center;justify-content:center">' + ic('book') + '</span><span class="li-text"><b>' + esc(l.title) + '</b><small>' + l.rounds.length + ' قاعدة</small></span><span class="li-side">›</span></button>';
      });
      if (!list.length) h2 = '<p class="muted center">لا توجد قواعد لهذه المادة بعد.</p>';
      $('practiceList').innerHTML = h2;
      $('practiceList').onclick = function (ev) {
        var b = ev.target.closest ? ev.target.closest('[data-lesson]') : null; if (!b) return;
        P.lessonId = b.getAttribute('data-lesson'); P.lessonTitle = b.getAttribute('data-t'); AU.play('ui'); renderPractice();
      };
      back.onclick = function () { P.subject = null; P.lessonId = null; renderPractice(); };
    } else {
      $('practiceTitle').textContent = 'قواعد الدرس';
      $('practiceHint').textContent = P.lessonTitle || '';
      var rs = RT.pool(grade, P.subject).filter(function (r) { return r.lessonId === P.lessonId; });
      var h3 = '';
      rs.forEach(function (r, i) {
        h3 += '<button class="list-item" type="button" data-ri="' + RT.pool(grade, P.subject).indexOf(r) + '"><img class="li-ico" src="assets/art/sub-' + P.subject + '.svg" alt=""><span class="li-text"><b>' + esc(r.rule) + '</b><small>' + (r.kind === 'classify' ? 'اضغط على كل الفقاعات الصحيحة' : 'اضغط على الجواب الصحيح') + '</small></span><span class="li-side">›</span></button>';
      });
      $('practiceList').innerHTML = h3;
      $('practiceList').onclick = function (ev) {
        var b = ev.target.closest ? ev.target.closest('[data-ri]') : null; if (!b) return;
        var r = RT.pool(grade, P.subject)[+b.getAttribute('data-ri')];
        if (r) showRuleCard(r, { mode: 'practice', grade: grade, subject: P.subject });
      };
      back.onclick = function () { P.lessonId = null; renderPractice(); };
    }
  }

  /* ---------- shop ---------- */
  function shopArt(cat, item) {
    switch (cat) {
      case 'outfit': return mascotHTML('proud', 74, item.id === 'none' ? 'none' : item.id);
      case 'bubble': return '<canvas data-bub="' + item.id + '" width="148" height="148" style="width:74px;height:74px"></canvas>';
      case 'bg': return '<canvas data-bg="' + item.id + '" width="148" height="148" style="width:74px;height:74px;border-radius:14px;border:2px solid #14213D"></canvas>';
      case 'effect': return '<canvas data-fx="' + item.id + '" width="148" height="148" style="width:74px;height:74px"></canvas>';
      case 'sound': return ic('sound-on', 'ic-lg');
      case 'power': return ic(item.icon || 'gift', 'ic-lg');
      case 'title': return ic('crown', 'ic-lg');
      case 'frame': return ic('star', 'ic-lg');
    }
    return '';
  }
  function cardPreview(cat, item) {
    var S = ST.data;
    return '<div class="name-card frame-' + (cat === 'frame' ? item.id : (S.equip.frame || 'default')) + '" style="max-width:100%;margin:0 auto"><span class="avatar">' + ic('user') + '</span><span class="nm"><b>' + esc(S.name || 'بطل') + '</b><small>' + esc(cat === 'title' ? item.name : titleName()) + ' • المستوى ' + GRADE_WORD[S.grade] + '</small></span></div>';
  }
  function paintShopCanvases(root) {
    Array.prototype.forEach.call(root.querySelectorAll('canvas[data-bub]'), function (cv) {
      var c = cv.getContext('2d'); var id = cv.getAttribute('data-bub');
      var subjects = ['arabic', 'math', 'science'];
      c.clearRect(0, 0, cv.width, cv.height);
      var pts = [[44, 72, 40, 'arabic', 'علم'], [100, 52, 36, 'math', '12'], [78, 112, 34, 'science', 'نبات']];
      pts.forEach(function (p) {
        window.BubbleArt.drawBubble(c, { x: p[0], y: p[1], r: p[2], rot: -0.06, item: p[4], subject: p[3], skin: id === 'default' ? null : id, scale: 1, alpha: 1 });
      });
    });
    Array.prototype.forEach.call(root.querySelectorAll('canvas[data-bg]'), function (cv) {
      var c = cv.getContext('2d'); var id = cv.getAttribute('data-bg');
      window.BubbleArt.drawBackground(c, cv.width, cv.height, id, 0.6, false);
    });
    Array.prototype.forEach.call(root.querySelectorAll('canvas[data-fx]'), function (cv) {
      var c = cv.getContext('2d'); var id = cv.getAttribute('data-fx');
      drawEffectPreview(cv, c, id);
    });
  }
  function drawEffectPreview(cv, c, effect) {
    var W = cv.width, H = cv.height;
    c.clearRect(0, 0, W, H);
    c.fillStyle = '#EAF4FF'; c.fillRect(0, 0, W, H);
    var cx = W / 2, cy = H / 2, pals = ['#F59E0B', '#10B981', '#3B82F6', '#E5484D', '#FBBF24', '#F4A6A0', '#93C5FD', '#D9F99D'];
    var parts = [];
    parts.push({ alive: true, kind: 'ring', x: cx, y: cy, rot: 0, life: 6, maxLife: 10, size: 16, color: 'rgba(255,255,255,0.9)' });
    var n = effect === 'confetti' ? 14 : effect === 'sparkle' ? 10 : effect === 'stars' ? 9 : effect === 'ink' ? 8 : 12;
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2 + 0.3, d = 22 + (i % 4) * 10;
      var p = { alive: true, x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d * 0.85, rot: i * 0.9, life: 6, maxLife: 10 };
      if (effect === 'ink') { p.kind = 'ink'; p.size = 11 + (i % 3) * 4; p.color = i % 2 ? '#14213D' : '#2563EB'; }
      else if (effect === 'confetti') { p.kind = 'confetti'; p.size = 7; p.color = pals[i % pals.length]; }
      else if (effect === 'sparkle') { p.kind = 'sparkle'; p.size = 10 + (i % 3) * 3; p.color = i % 2 ? '#FBBF24' : '#FFFFFF'; }
      else if (effect === 'stars') { p.kind = 'star'; p.size = 10 + (i % 3) * 2; p.color = i % 3 ? '#FBBF24' : '#FFF7DC'; }
      else { p.kind = 'drop'; p.size = 6 + (i % 3) * 2; p.color = i % 3 === 0 ? '#FFFFFF' : (i % 3 === 1 ? '#3B82F6' : '#9BD8FF'); }
      parts.push(p);
    }
    window.BubbleArt.drawParticles(c, parts);
  }
  function itemState(cat, item) {
    if (cat === 'power') return { owned: false, equipped: false };
    return { owned: SH.owns(cat, item.id), equipped: SH.isEquipped(cat, item.id) };
  }
  function priceLabel(n) { return n === 0 ? 'مجاني' : ic('coin') + ' ' + n; }
  function stageHTML(cat) {
    var item = SH.find(cat, App.shopSel) || SH.list(cat)[0];
    if (!item) return '';
    var st = itemState(cat, item), S = ST.data;
    var info = '<div class="stage-info"><b>' + esc(item.name) + '</b><small>' + esc(item.desc || '') + '</small>';
    if (cat === 'power') info += '<small>عندك الآن: ' + (S.powerups[item.id] || 0) + '</small>';
    else if (st.equipped) info += '<small>مجهّز الآن</small>';
    else if (st.owned) info += '<small>تملكه — اضغط «تجهيز»</small>';
    else info += '<small>السعر: ' + item.price + ' عملة</small>';
    info += '</div>';
    if (cat === 'outfit') return mascotHTML('proud', 150, item.id === 'none' ? 'none' : item.id) + info;
    if (cat === 'bubble') return '<div class="stage-bubbles">' + [['arabic', 'علم'], ['math', '12'], ['science', 'نبات'], ['social', 'الرباط']].map(function (p) {
      return '<canvas data-bubstage="' + p[0] + '" data-skin="' + (item.id === 'default' ? '' : item.id) + '" width="168" height="168" style="width:84px;height:84px"></canvas>';
    }).join('') + '</div>';
    if (cat === 'bg') return '<canvas data-bgfull="' + item.id + '" style="position:absolute;inset:0;width:100%;height:100%;border-radius:18px"></canvas><div style="position:relative;text-align:center;background:rgba(255,247,232,.92);border:2px solid #14213D;border-radius:14px;padding:6px 12px"><b>' + esc(item.name) + '</b><br><small>' + esc(item.desc) + '</small></div>';
    if (cat === 'effect') return '<canvas data-fxbig="' + item.id + '" width="320" height="168" style="width:160px;height:84px;border-radius:16px;border:2px solid #14213D"></canvas>' + info;
    if (cat === 'title' || cat === 'frame') return '<div style="width:100%;display:flex;flex-direction:column;gap:8px;align-items:center;justify-content:center">' + cardPreview(cat, item) + '<small class="muted">' + esc(item.desc) + '</small></div>';
    if (cat === 'sound') return '<div style="display:flex;flex-direction:column;align-items:center;gap:6px">' + ic('music-on', 'ic-lg') + '<button class="btn btn-sm" type="button" id="stageTrySound">' + 'تجربة الصوت' + '</button></div>' + info;
    return ic(item.icon || 'gift', 'ic-lg') + info;
  }
  function paintStage() {
    var stage = $('shopStage'); if (!stage) return;
    Array.prototype.forEach.call(stage.querySelectorAll('canvas[data-bubstage]'), function (cv) {
      var c = cv.getContext('2d'); var subj = cv.getAttribute('data-bubstage'); var skin = cv.getAttribute('data-skin') || null;
      var items = { arabic: 'علم', math: '12', science: 'نبات', social: 'الرباط' };
      c.clearRect(0, 0, cv.width, cv.height);
      window.BubbleArt.drawBubble(c, { x: 84, y: 84, r: 72, rot: -0.07, item: items[subj] || 'علم', subject: subj, skin: skin, scale: 1, alpha: 1 });
    });
    Array.prototype.forEach.call(stage.querySelectorAll('canvas[data-bgfull]'), function (cv) {
      var rect = cv.getBoundingClientRect();
      var w = Math.max(200, Math.round(rect.width || 320)), h = Math.max(120, Math.round(rect.height || 178));
      cv.width = w; cv.height = h;
      window.BubbleArt.drawBackground(cv.getContext('2d'), w, h, cv.getAttribute('data-bgfull'), 0.8, false);
    });
    Array.prototype.forEach.call(stage.querySelectorAll('canvas[data-fxbig]'), function (cv) {
      drawEffectPreview(cv, cv.getContext('2d'), cv.getAttribute('data-fxbig'));
    });
    var tryBtn = $('stageTrySound'); if (tryBtn) tryBtn.onclick = function () { var old = ST.data.equip.sound; ST.data.equip.sound = App.shopSel; AU.setSfx(true); AU.play('pop', 3); ST.data.equip.sound = old; };
  }
  function renderShop() {
    var S = ST.data;
    $('shopCoins').innerHTML = ic('coin') + S.coins;
    var tabs = '';
    SH.TABS.forEach(function (t) { tabs += '<button class="tab' + (t.id === App.shopTab ? ' on' : '') + '" type="button" data-tab="' + t.id + '">' + t.name + '</button>'; });
    $('shopTabs').innerHTML = tabs;
    $('shopTabs').onclick = function (ev) {
      var b = ev.target.closest ? ev.target.closest('[data-tab]') : null; if (!b) return;
      App.shopTab = b.getAttribute('data-tab');
      var first = SH.list(App.shopTab)[0];
      App.shopSel = ST.data.equip[App.shopTab] || (first && first.id);
      AU.play('ui'); renderShop();
    };
    if (!App.shopSel || !SH.find(App.shopTab, App.shopSel)) {
      var first2 = SH.list(App.shopTab)[0];
      App.shopSel = ST.data.equip[App.shopTab] || (first2 && first2.id);
    }
    $('shopStage').innerHTML = stageHTML(App.shopTab);
    var grid = '';
    SH.list(App.shopTab).forEach(function (item) {
      var st = itemState(App.shopTab, item);
      var btn = '';
      if (App.shopTab === 'power') btn = '<button class="btn btn-sm btn-primary si-btn" type="button" data-buy="' + item.id + '">شراء</button>';
      else if (st.equipped) btn = '<button class="btn btn-sm si-btn is-equipped" type="button" disabled>مجهّز</button>';
      else if (st.owned) btn = '<button class="btn btn-sm si-btn btn-amber" type="button" data-equip="' + item.id + '">تجهيز</button>';
      else btn = '<button class="btn btn-sm si-btn btn-primary" type="button" data-buy="' + item.id + '">شراء</button>';
      grid += '<div class="shop-item' + (st.equipped ? ' equipped' : '') + '" data-item="' + item.id + '">' +
        '<button class="si-art" type="button" data-sel="' + item.id + '" style="border:0;background:transparent;padding:0" aria-label="' + esc(item.name) + '">' + shopArt(App.shopTab, item) + '</button>' +
        '<span class="si-name">' + esc(item.name) + '</span>' +
        (App.shopTab === 'power' ? '<span class="si-price">عندك: ' + (S.powerups[item.id] || 0) + '</span>' : '<span class="si-price">' + (st.owned ? 'تملكه' : priceLabel(item.price)) + '</span>') +
        btn + '</div>';
    });
    $('shopGrid').innerHTML = grid;
    paintShopCanvases($('shopGrid')); paintStage();
    $('shopGrid').onclick = function (ev) {
      var t = ev.target;
      var sel = t.closest ? t.closest('[data-sel]') : null;
      if (sel) { App.shopSel = sel.getAttribute('data-sel'); AU.play('ui'); renderShop(); return; }
      var buy = t.closest ? t.closest('[data-buy]') : null;
      if (buy) { doBuy(buy.getAttribute('data-buy')); return; }
      var eq = t.closest ? t.closest('[data-equip]') : null;
      if (eq) {
        var id = eq.getAttribute('data-equip');
        if (SH.equip(App.shopTab, id)) { AU.play('equip'); App.shopSel = id; toast('تم التجهيز!'); renderShop(); }
      }
    };
    Array.prototype.forEach.call(document.querySelectorAll('#shop .js-back'), function (b) { b.onclick = function () { show('home'); }; });
  }
  function doBuy(id) {
    var cat = App.shopTab, item = SH.find(cat, id);
    if (!item) return;
    var res = SH.buy(cat, id);
    if (!res.ok) {
      AU.play('deny');
      toast(res.need != null ? ('تحتاج إلى ' + res.need + ' عملة أخرى. العب جولة واكسب المزيد!') : 'لا يمكن الشراء الآن', 2800);
      return;
    }
    App.shopSel = id;
    if (cat === 'power') { AU.play('buy'); toast('وصلت القوة! استعملها في الجولة.'); }
    else { SH.equip(cat, id); AU.play('buy'); toast('مبروك! ' + item.name + ' ملكك الآن.'); }
    renderShop();
  }

  /* ---------- settings ---------- */
  function renderSettings() {
    var S = ST.data;
    function row(key, icon, label) {
      return '<button class="toggle-row" type="button" data-toggle="' + key + '" role="switch" aria-checked="' + (!!S[key]) + '"><span class="tg-info">' + ic(icon) + label + '</span><span class="switch' + (S[key] ? ' on' : '') + '"></span></button>';
    }
    var html = row('sound', 'sound-on', 'الأصوات') + row('music', 'music-on', 'الموسيقى') + row('vibration', 'bolt', 'الاهتزاز') + row('shake', 'target', 'اهتزاز الشاشة');
    html += '<button class="list-item" type="button" id="setName"><span class="avatar" style="width:40px;height:40px;border-radius:12px;background:#DCE9FF;border:2px solid #14213D;display:flex;align-items:center;justify-content:center">' + ic('edit') + '</span><span class="li-text"><b>اسمي</b><small>' + esc(S.name || '—') + '</small></span><span class="li-side">تعديل</span></button>';
    html += '<button class="list-item" type="button" id="setGrade"><span class="avatar" style="width:40px;height:40px;border-radius:12px;background:#FFE9A8;border:2px solid #14213D;display:flex;align-items:center;justify-content:center">' + ic('book') + '</span><span class="li-text"><b>مستواي</b><small>المستوى ' + GRADE_WORD[S.grade] + '</small></span><span class="li-side">تغيير</span></button>';
    html += '<button class="list-item" type="button" id="setReset" style="background:#FFE4E4"><span class="avatar" style="width:40px;height:40px;border-radius:12px;background:#fff;border:2px solid #14213D;display:flex;align-items:center;justify-content:center">' + ic('reset') + '</span><span class="li-text"><b>إعادة ضبط التقدم</b><small>يحذف الاسم والعملات وكل ما جمعته</small></span></button>';
    html += '<p class="muted small center">كل التقدم محفوظ على جهازك فقط. اللعبة تعمل بدون إنترنت.</p>';
    $('settingsBody').innerHTML = html;
    $('settingsBody').onclick = function (ev) {
      var t = ev.target.closest ? ev.target.closest('[data-toggle]') : null;
      if (t) {
        var k = t.getAttribute('data-toggle');
        S[k] = !S[k]; ST.save();
        if (k === 'sound') AU.setSfx(S.sound); if (k === 'music') AU.setMusic(S.music && S.sound !== undefined && true);
        AU.play('ui'); renderSettings(); return;
      }
      var byId = ev.target.closest ? ev.target.closest('button') : null; if (!byId) return;
      if (byId.id === 'setName') openNameEdit();
      else if (byId.id === 'setGrade') openGradeEdit();
      else if (byId.id === 'setReset') openResetConfirm();
    };
    Array.prototype.forEach.call(document.querySelectorAll('#settings .js-back'), function (b) { b.onclick = function () { show('home'); }; });
  }
  function openNameEdit() {
    openOverlay('<h2 class="h-title">تعديل الاسم</h2><input id="editNameInput" class="input" type="text" maxlength="16" autocomplete="off" value="' + esc(ST.data.name) + '"><div class="row"><button class="btn btn-ghost" type="button" id="ovCancel">إلغاء</button><button class="btn btn-primary" type="button" id="ovSave">حفظ</button></div>', 'dialog');
    $('ovCancel').onclick = closeOverlay;
    $('ovSave').onclick = function () {
      var v = $('editNameInput').value.trim(); if (!v) { toast('اكتب اسماً'); return; }
      ST.data.name = v; ST.saveNow(); closeOverlay(); AU.play('equip'); renderSettings();
    };
  }
  function openGradeEdit() {
    openOverlay('<h2 class="h-title">اختر مستواك</h2><div id="ovGrades" class="grade-row" style="width:100%"></div><button class="btn btn-ghost" type="button" id="ovCancel" style="width:100%">إغلاق</button>', 'dialog');
    renderGradeChips($('ovGrades'), ST.data.grade, function (g) {
      ST.data.grade = g; ST.saveNow(); AU.play('ui'); closeOverlay(); renderSettings();
    });
    $('ovCancel').onclick = closeOverlay;
  }
  function openResetConfirm() {
    openOverlay(mascotHTML('think', 130, 'none', 'mascot-card') + '<h2 class="h-title">إعادة ضبط التقدم؟</h2><p class="confirm-text">سيُحذف الاسم والعملات والنجوم وكل المشتريات من هذا الجهاز. لا يمكن الرجوع.</p><div class="row"><button class="btn btn-ghost" type="button" id="ovCancel">إلغاء</button><button class="btn btn-danger" type="button" id="ovNext">نعم، متابعة</button></div>', 'dialog');
    $('ovCancel').onclick = closeOverlay;
    $('ovNext').onclick = function () {
      openOverlay('<h2 class="h-title">تأكيد أخير</h2><p class="confirm-text">هل أنت متأكد؟ سنبدأ من جديد.</p><div class="row"><button class="btn btn-ghost" type="button" id="ovCancel">لا، احتفظ بتقدمي</button><button class="btn btn-danger" type="button" id="ovReset">نعم، امسح الكل</button></div>', 'dialog');
      $('ovCancel').onclick = closeOverlay;
      $('ovReset').onclick = function () {
        ST.reset(); AU.setSfx(ST.data.sound); AU.setMusic(ST.data.music);
        closeOverlay(); show('name'); renderNameScreen();
      };
    };
  }

  /* ---------- credits ---------- */
  function renderCredits() {
    $('creditsVersion').textContent = VERSION;
    setMascot($('creditsMascot'), 'party', 'mascot-credits');
    var poses = ['welcome', 'proud', 'party', 'jump', 'think', 'sad', 'read', 'wave', 'surprised'];
    $('creditsPoses').innerHTML = poses.map(function (p) { return '<img src="assets/mascots/' + p + '.webp" alt="">'; }).join('');
    Array.prototype.forEach.call(document.querySelectorAll('#credits .js-back'), function (b) { b.onclick = function () { show('home'); }; });
  }

  /* ---------- rule card ---------- */
  function showRuleCard(round, ctx) {
    AU.play('open');
    var lesson = RT.lessonOf(round);
    var tag = '<span class="tag" style="background:' + subjectColor(round.subject) + '22"><img src="assets/art/sub-' + round.subject + '.svg" alt="">' + esc(subjectName(round.subject)) + (lesson.title ? ' • ' + esc(lesson.title) : '') + '</span>';
    var how = round.kind === 'classify' ? 'اضغط على كل الفقاعات التي تحقق القاعدة. اترك الفقاعات الأخرى.' : 'اضغط على الفقاعة التي فيها الجواب الصحيح. اترك الفقاعات الأخرى.';
    var html = mascotHTML('welcome', 150, undefined, 'mascot-card') + tag +
      '<div class="rule-text">' + esc(round.rule) + '</div>' +
      '<p class="how">' + how + '</p>' +
      '<p class="lesson-line">' + ic('book') + ' من درس: ' + esc(lesson.title || subjectName(round.subject)) + '</p>' +
      '<div class="row"><button class="btn btn-ghost" type="button" id="ovCancel">رجوع</button><button class="btn btn-primary" type="button" id="ovGo">' + ic('play') + ' هيا نبدأ!</button></div>';
    openOverlay(html, 'rule');
    $('ovCancel').onclick = function () { AU.play('back'); closeOverlay(); };
    $('ovGo').onclick = function () {
      AU.play('ui');
      closeOverlay();
      if (round.kind === 'classify') toast('اضغط على الفقاعات الصحيحة فقط', 1800);
      launchSession(ctx, [round]);
    };
  }

  /* ---------- sessions ---------- */
  function launchSession(ctx, rounds, extra) {
    extra = extra || {};
    var S = ST.data;
    var cfg = {
      mode: ctx.mode, grade: ctx.grade, subject: ctx.subject || (rounds[0] && rounds[0].subject) || null,
      levelKey: ctx.levelKey || null, levelIdx: ctx.levelIdx, rounds: rounds, boss: !!extra.boss, fast: !!extra.fast,
      endless: !!extra.endless, provider: extra.provider || null, hearts: ctx.mode === 'practice' ? 0 : 3
    };
    App.session = cfg;
    closeOverlay();
    show('game');
    $('bossBanner').classList.toggle('on', !!cfg.boss);
    $('hudTimerWrap').classList.toggle('on', !!cfg.endless);
    $('feverTag').classList.remove('on');
    App.lastRule = '';
    AU.unlock(); if (S.music) AU.setMusic(true);
    AU.setFever(false);
    // power bar
    var pb = '';
    SH.POWER_IDS.forEach(function (id) { pb += '<button class="power-btn" type="button" data-power="' + id + '" aria-label="' + id + '"><img src="assets/art/' + SH.POWER_ICON[id] + '.svg" alt=""><span class="cnt">0</span></button>'; });
    $('powerBar').innerHTML = pb;
    $('powerBar').onclick = function (ev) {
      var b = ev.target.closest ? ev.target.closest('[data-power]') : null; if (!b) return;
      usePower(b.getAttribute('data-power'));
    };
    EN.start({
      grade: cfg.grade, mode: cfg.mode, rounds: rounds, provider: cfg.provider, endless: cfg.endless, boss: cfg.boss, fast: cfg.fast, hearts: cfg.hearts,
      cb: { hud: onHud, mistake: onMistake, end: onEnd, sound: function (name, arg) { AU.play(name, arg); }, pop: function () { vibrateShort(); }, fever: onFever, round: onRound }
    });
    EN.resize();
    updatePowerBar(null);
  }
  function onRound(round, idx) {
    $('ruleText').textContent = round.rule;
    var rb = $('ruleBanner'); rb.classList.remove('flash'); void rb.offsetWidth; rb.classList.add('flash');
    if (App.session && App.session.mode === 'endless') { AU.play('open'); }
  }
  function updatePowerBar(h) {
    var S = ST.data;
    Array.prototype.forEach.call($('powerBar').querySelectorAll('[data-power]'), function (b) {
      var id = b.getAttribute('data-power'), n = S.powerups[id] || 0;
      b.querySelector('.cnt').textContent = n;
      b.classList.toggle('empty', n <= 0);
      var active = h && ((id === 'freeze' && h.freeze) || (id === 'magnet' && h.magnet) || (id === 'double' && h.double) || (id === 'shield' && h.shield));
      b.classList.toggle('active', !!active);
    });
  }
  function usePower(id) {
    if (!EN.isRunning() || EN.isPaused() || EN.isHold()) return;
    if ((ST.data.powerups[id] || 0) <= 0) { AU.play('deny'); toast('لا تملك هذه القوة. اشترها من المتجر.'); return; }
    var ok = EN.activatePower(id);
    if (!ok) { AU.play('deny'); toast(id === 'bomb' ? 'لا توجد فقاعات خاطئة الآن' : id === 'hint' ? 'لا توجد فقاعة صحيحة الآن' : id === 'shield' ? 'الدرع مفعّل أصلاً' : 'جرّب بعد قليل'); return; }
    ST.usePower(id);
    updatePowerBar(App.lastHud);
  }
  function onHud(h) {
    App.lastHud = h;
    var rt = $('ruleText');
    if (App.lastRule !== h.rule + '|' + h.roundIdx) {
      App.lastRule = h.rule + '|' + h.roundIdx;
      rt.textContent = h.rule;
      var rb = $('ruleBanner'); rb.classList.remove('flash'); void rb.offsetWidth; rb.classList.add('flash');
    }
    // hearts
    var hearts = '';
    if (h.maxHearts > 0) {
      for (var i = 0; i < h.maxHearts; i++) hearts += '<img src="assets/art/' + (i < h.hearts ? 'heart' : 'heart-empty') + '.svg" alt="">';
    }
    $('hearts').innerHTML = hearts;
    $('hudScore').innerHTML = ic('star') + ' ' + h.score;
    $('hudLeft').textContent = 'باقي: ' + h.left;
    var hc = $('hudCombo');
    if (h.combo >= 2) { hc.textContent = 'تسلسل ' + h.combo + ' × ' + h.mult; hc.classList.add('on'); hc.classList.toggle('hot', h.combo >= 8); }
    else { hc.classList.remove('on'); hc.classList.remove('hot'); }
    var tw = $('hudTimerWrap'), tb = $('hudTimer');
    if (tw) {
      tw.classList.toggle('on', h.timeLeft >= 0);
      if (h.timeLeft >= 0) { tb.style.width = Math.round(h.timeFrac * 100) + '%'; }
    }
    if (h.fever && !App._fever) { App._fever = true; var ft = $('feverTag'); ft.classList.remove('on'); void ft.offsetWidth; ft.classList.add('on'); }
    if (!h.fever) App._fever = false;
    AU.setFever(!!h.fever);
    updatePowerBar(h);
  }
  function onFever(on) { /* handled in onHud */ }
  function onMistake(m) {
    AU.duck(true);
    buzz(80);
    rmFeedback();
    var html = mascotHTML('sad', 130, 'none', 'mascot-card') +
      '<p class="fb-title">لا بأس! هكذا نتعلّم</p>' +
      '<p class="fb-wrong">اخترت: <s>' + esc(m.item) + '</s> — الصحيح: <b>' + esc(m.correctText) + '</b></p>' +
      '<div class="rule-text" style="font-size:18px">' + esc(m.explanation) + '</div>' +
      '<button class="btn btn-primary" type="button" id="ovCont" style="width:100%">' + ic('play') + ' فهمت، أتابع</button>';
    openOverlay(html, 'feedback');
    $('ovCont').onclick = dismissFeedback;
    App.feedbackTimer = setTimeout(dismissFeedback, 4200);
  }
  function rmFeedback() { clearTimeout(App.feedbackTimer); App.feedbackTimer = null; }
  function dismissFeedback() {
    if (App.overlayKind !== 'feedback') return;
    rmFeedback();
    closeOverlay();
    AU.duck(false);
    EN.resumeFromFeedback();
  }

  /* ---------- adventure level start ---------- */
  function startAdventureLevel(subject, idx) {
    var S = ST.data, grade = S.grade, lv = RT.levels(grade, subject)[idx];
    if (!lv) return;
    var firstRound = lv.rounds[0];
    var ctx = { mode: 'adventure', grade: grade, subject: subject, levelKey: lv.key, levelIdx: idx, boss: lv.boss };
    // boss shows the first rule card, then the second round follows automatically
    AU.play('open');
    var lesson = RT.lessonOf(firstRound);
    var tag = '<span class="tag" style="background:' + subjectColor(firstRound.subject) + '22"><img src="assets/art/sub-' + firstRound.subject + '.svg" alt="">' + esc(subjectName(firstRound.subject)) + (lv.boss ? ' • تحدي البطل' : '') + '</span>';
    var extraBoss = lv.boss ? '<p class="how">تحدي البطل: قاعدتان متتاليتان وفقاعات أسرع. ركّز جيداً!</p>' : '';
    var html = mascotHTML(lv.boss ? 'surprised' : 'welcome', 150, undefined, 'mascot-card') + tag +
      '<div class="rule-text">' + esc(firstRound.rule) + '</div>' + extraBoss +
      '<p class="how">' + (firstRound.kind === 'classify' ? 'اضغط على كل الفقاعات التي تحقق القاعدة.' : 'اضغط على الفقاعة التي فيها الجواب الصحيح.') + '</p>' +
      '<p class="lesson-line">' + ic('book') + ' من درس: ' + esc(lesson.title || subjectName(firstRound.subject)) + '</p>' +
      '<div class="row"><button class="btn btn-ghost" type="button" id="ovCancel">رجوع</button><button class="btn btn-primary" type="button" id="ovGo">' + ic('play') + ' هيا نبدأ!</button></div>';
    openOverlay(html, 'rule');
    $('ovCancel').onclick = function () { closeOverlay(); AU.play('back'); };
    $('ovGo').onclick = function () {
      closeOverlay(); AU.play('ui');
      launchSession(ctx, lv.rounds, { boss: lv.boss, fast: lv.boss });
    };
  }

  /* ---------- daily / endless ---------- */
  function startDaily() {
    var S = ST.data, grade = S.grade;
    var today = ST.todayKey();
    if (S.daily.date === today && S.daily.done) { AU.play('deny'); toast('أكملت تحدي اليوم! عد غداً لتحدٍّ جديد.'); return; }
    ST.touchStreak();
    var r = RT.dailyRound(grade, today);
    if (!r) { toast('لا توجد أسئلة لهذا المستوى بعد'); return; }
    AU.play('open');
    var html = mascotHTML('read', 150, undefined, 'mascot-card') + '<span class="tag">' + ic('gift') + ' التحدي اليومي</span>' +
      '<div class="rule-text">' + esc(r.rule) + '</div>' +
      '<p class="how">' + (r.kind === 'classify' ? 'اضغط على كل الفقاعات التي تحقق القاعدة.' : 'اضغط على الفقاعة التي فيها الجواب الصحيح.') + '</p>' +
      '<p class="how">أكمل الجولة لتحصل على صندوق العملات. سلسلتك: ' + Math.max(1, ST.data.streak.count) + ' يوم.</p>' +
      '<div class="row"><button class="btn btn-ghost" type="button" id="ovCancel">رجوع</button><button class="btn btn-primary" type="button" id="ovGo">' + ic('play') + ' ابدأ التحدي!</button></div>';
    openOverlay(html, 'rule');
    $('ovCancel').onclick = function () { closeOverlay(); AU.play('back'); };
    $('ovGo').onclick = function () { closeOverlay(); AU.play('ui'); launchSession({ mode: 'daily', grade: grade, subject: r.subject }, [r], {}); };
  }
  function startEndless() {
    var S = ST.data, grade = S.grade;
    var seen = {};
    function next() {
      for (var i = 0; i < 12; i++) {
        var r = RT.randomRound(grade, null); if (!r) return null;
        if (!seen[r.id]) { seen[r.id] = 1; return r; }
      }
      return RT.randomRound(grade, null);
    }
    var first = next();
    if (!first) { toast('لا توجد قواعد لهذا المستوى'); return; }
    AU.play('open');
    var html = mascotHTML('wave', 150, undefined, 'mascot-card') + '<span class="tag">' + ic('bubbles') + ' سباق لا نهائي</span>' +
      '<div class="rule-text" style="font-size:19px">القاعدة تتغير كل 30 ثانية. اجمع أكبر عدد من النقاط قبل أن تخسر قلوبك الثلاثة!</div>' +
      '<p class="how">أفضل نتيجة لك: ' + (S.endless.best || 0) + '</p>' +
      '<div class="row"><button class="btn btn-ghost" type="button" id="ovCancel">رجوع</button><button class="btn btn-primary" type="button" id="ovGo">' + ic('play') + ' انطلق!</button></div>';
    openOverlay(html, 'rule');
    $('ovCancel').onclick = function () { closeOverlay(); AU.play('back'); };
    $('ovGo').onclick = function () { closeOverlay(); AU.play('ui'); launchSession({ mode: 'endless', grade: grade, subject: null }, [], { endless: true, provider: next, fast: true }); };
  }

  /* ---------- pause ---------- */
  function openPause() {
    if (!EN.isRunning() || EN.isPaused()) return;
    EN.pause();
    AU.duck(true);
    var S = ST.data;
    var html = mascotHTML('think', 140, undefined, 'mascot-card') + '<h2 class="h-title">توقف مؤقت</h2>' +
      '<div class="row"><button class="btn btn-primary" type="button" id="pvResume" style="flex:2">' + ic('play') + ' متابعة</button><button class="btn btn-ghost" type="button" id="pvRestart">' + ic('reset') + ' إعادة</button></div>' +
      '<div class="row"><button class="btn btn-ghost" type="button" id="pvSound">' + (S.sound ? 'الصوت: تشغيل' : 'الصوت: إيقاف') + '</button><button class="btn btn-ghost" type="button" id="pvMusic">' + (S.music ? 'الموسيقى: تشغيل' : 'الموسيقى: إيقاف') + '</button></div>' +
      '<button class="btn btn-amber" type="button" id="pvQuit" style="width:100%">' + ic('home') + ' الخروج للقائمة</button>';
    openOverlay(html, 'pause');
    $('pvResume').onclick = resumePause;
    $('pvRestart').onclick = function () { var s = App.session; closeOverlay(); AU.duck(false); EN.stop(); if (s) launchSession(s, s.rounds, { boss: s.boss, fast: s.fast, endless: s.endless, provider: s.provider }); };
    $('pvSound').onclick = function () { ST.data.sound = !ST.data.sound; ST.save(); AU.setSfx(ST.data.sound); AU.play('ui'); AU.duck(false); EN.pause(); EN.pause(); openPauseRefresh(); };
    $('pvMusic').onclick = function () { ST.data.music = !ST.data.music; ST.save(); AU.setMusic(ST.data.music); openPauseRefresh(); };
    $('pvQuit').onclick = function () { closeOverlay(); AU.duck(false); AU.setFever(false); EN.stop(); leaveGame(); };
  }
  function openPauseRefresh() {
    // rebuild the pause card keeping the engine paused
    $('overlay').hidden = true; App.overlay = false;
    var S = ST.data;
    var html = mascotHTML('think', 140, undefined, 'mascot-card') + '<h2 class="h-title">توقف مؤقت</h2>' +
      '<div class="row"><button class="btn btn-primary" type="button" id="pvResume" style="flex:2">' + ic('play') + ' متابعة</button><button class="btn btn-ghost" type="button" id="pvRestart">' + ic('reset') + ' إعادة</button></div>' +
      '<div class="row"><button class="btn btn-ghost" type="button" id="pvSound">' + (S.sound ? 'الصوت: تشغيل' : 'الصوت: إيقاف') + '</button><button class="btn btn-ghost" type="button" id="pvMusic">' + (S.music ? 'الموسيقى: تشغيل' : 'الموسيقى: إيقاف') + '</button></div>' +
      '<button class="btn btn-amber" type="button" id="pvQuit" style="width:100%">' + ic('home') + ' الخروج للقائمة</button>';
    openOverlay(html, 'pause');
    $('pvResume').onclick = resumePause;
    $('pvRestart').onclick = function () { var s = App.session; closeOverlay(); AU.duck(false); EN.stop(); if (s) launchSession(s, s.rounds, { boss: s.boss, fast: s.fast, endless: s.endless, provider: s.provider }); };
    $('pvSound').onclick = function () { ST.data.sound = !ST.data.sound; ST.save(); AU.setSfx(ST.data.sound); openPauseRefresh(); };
    $('pvMusic').onclick = function () { ST.data.music = !ST.data.music; ST.save(); AU.setMusic(ST.data.music); openPauseRefresh(); };
    $('pvQuit').onclick = function () { closeOverlay(); AU.duck(false); AU.setFever(false); EN.stop(); leaveGame(); };
  }
  function resumePause() {
    closeOverlay(); AU.duck(false); AU.resumeAll(); EN.resume();
  }
  function leaveGame() {
    EN.stop();
    var s = App.session;
    if (s && s.mode === 'adventure' && s.subject) { renderWorld(s.subject); show('world'); }
    else if (s && s.mode === 'practice') { show('practice'); }
    else show('home');
  }
  function restartSession() {
    var s = App.session; if (!s) { show('home'); return; }
    closeOverlay(); AU.duck(false); EN.stop();
    launchSession(s, s.rounds, { boss: s.boss, fast: s.fast, endless: s.endless, provider: s.provider });
  }

  /* ---------- result ---------- */
  function onEnd(r) {
    AU.setFever(false); AU.duck(false);
    var S = ST.data, coins = 0, extra = [];
    if (r.mode === 'practice') {
      coins = r.correct + (r.correct > 0 ? 3 : 0);
    } else if (r.mode === 'endless') {
      coins = Math.min(60, Math.floor(r.score / 12)) + r.golden * 2;
      if (r.score > S.endless.best) { S.endless.best = r.score; extra.push('رقم قياسي جديد!'); }
    } else {
      if (r.win) coins = 8 + r.correct + Math.min(8, Math.floor(r.maxCombo / 2)) + r.stars * 10;
      else coins = 3 + Math.floor(r.correct / 2);
      if (r.boss) coins = Math.round(coins * 1.5);
      coins += r.golden * 5;
    }
    if (r.mode === 'daily' && r.win) {
      var streak = ST.touchStreak().streak || 1;
      var chest = 30 + 10 * Math.min(7, streak) + (streak % 7 === 0 ? 50 : 0);
      coins += chest;
      S.daily.date = ST.todayKey(); S.daily.done = true;
      extra.push('صندوق اليوم: +' + chest + ' عملة (سلسلة ' + streak + ' يوم)');
      AU.play('chest');
    }
    ST.addCoins(coins);
    var sess = App.session || {};
    if (r.mode === 'adventure' && sess.levelKey) {
      var prev = ST.levelStars(r.grade, sess.levelKey);
      if (r.win) { ST.setLevelStars(r.grade, sess.levelKey, r.stars); if (r.stars > prev) ST.addStars(r.stars - prev); }
    }
    // stats + smart difficulty (not in practice)
    S.stats.rounds++; S.stats.correct += r.correct; S.stats.wrong += r.wrong; S.stats.golden += r.golden;
    if (r.mode !== 'practice') ST.smartResult(r.win || r.mode === 'endless' && r.score > 0, r.stars);
    ST.saveNow();
    App.result = r;
    if (r.mode !== 'practice') { if (r.win || r.mode === 'daily') AU.play(r.stars === 3 ? 'levelup' : 'win'); else AU.play('fail'); }
    renderResult(r, coins, extra);
    show('result');
  }
  function starsRow(n, lit) {
    var h = '<div class="stars-row">';
    for (var i = 0; i < 3; i++) h += '<span class="star-slot' + (i < n ? ' lit' : '') + '"><img src="assets/art/' + (i < n ? 'star' : 'star-empty') + '.svg" alt=""></span>';
    return h + '</div>';
  }
  function renderResult(r, coins, extra) {
    var S = ST.data, sess = App.session || {};
    var pose = r.win ? (r.stars >= 3 ? 'party' : 'proud') : 'sad';
    if (r.mode === 'endless' && r.score >= 300) pose = 'party';
    var title;
    if (r.mode === 'practice') title = 'انتهى التدريب!';
    else if (r.mode === 'endless') title = 'انتهى السباق!';
    else if (r.mode === 'daily') title = r.win ? 'أكملت تحدي اليوم!' : 'حاول مرة أخرى';
    else title = r.win ? (r.boss ? 'انتصرت على البطل!' : 'أحسنت!') : 'لا بأس، حاول مرة أخرى';
    var html = '<div class="result-card">' +
      '<div class="mascot mascot-big" id="resultMascot"></div>' +
      '<div class="result-title">' + esc(title) + '</div>';
    if (r.mode !== 'practice') html += starsRow(r.stars, r.stars);
    html += '<div class="coin-line">' + ic('coin') + ' <span dir="ltr">+' + coins + '</span> عملة</div>';
    if (extra && extra.length) html += '<div class="muted small">' + extra.map(esc).join(' • ') + '</div>';
    html += '<div class="result-stats">' +
      '<span class="rs"><b>' + r.score + '</b><small>النقاط</small></span>' +
      '<span class="rs"><b>' + r.correct + '</b><small>فقاعات صحيحة</small></span>' +
      '<span class="rs"><b>' + r.maxCombo + '</b><small>أطول تسلسل</small></span>' +
      '</div>';
    if (r.mode === 'endless') html += '<div class="muted small">أفضل نتيجة لك: ' + S.endless.best + '</div>';
    // review
    var review = '';
    if (r.misses && r.misses.length) {
      review += '<h3>فقاعات صحيحة فاتتك</h3><div class="review-list">';
      r.misses.forEach(function (m) {
        review += '<div class="review-item"><b>' + esc(m.item) + '</b><span class="ri-rule">' + esc(m.rule) + '</span>' + esc(m.explanation) + '</div>';
      });
      review += '</div>';
    }
    if (r.mistakes && r.mistakes.length) {
      review += '<h3>أخطاء وتصحيحها</h3><div class="review-list">';
      r.mistakes.forEach(function (m) {
        review += '<div class="review-item"><s>' + esc(m.item) + '</s> — الصحيح: <b>' + esc(m.correctText) + '</b><span class="ri-rule">' + esc(m.rule) + '</span>' + esc(m.explanation) + '</div>';
      });
      review += '</div>';
    }
    if (review) html += '<div class="review">' + review + '</div>';
    // actions
    var acts = '';
    if (r.mode === 'adventure') {
      acts += '<button class="btn btn-primary" type="button" id="rsAgain">' + ic('reset') + ' إعادة</button>';
      var lv = RT.levels(r.grade, sess.subject || 'arabic');
      var nextIdx = (sess.levelIdx != null ? sess.levelIdx + 1 : -1);
      if (r.win && nextIdx >= 0 && nextIdx < lv.length && RT.levelUnlocked(r.grade, sess.subject, nextIdx)) acts += '<button class="btn btn-amber" type="button" id="rsNext">' + ic('play') + ' المحطة التالية</button>';
      acts += '<button class="btn btn-ghost" type="button" id="rsWorld">' + ic('map') + ' العالم</button>';
    } else if (r.mode === 'daily') {
      if (!(S.daily.date === ST.todayKey() && S.daily.done)) acts += '<button class="btn btn-primary" type="button" id="rsAgain">' + ic('reset') + ' إعادة</button>';
      acts += '<button class="btn btn-amber" type="button" id="rsHome">' + ic('home') + ' القائمة</button>';
    } else if (r.mode === 'endless') {
      acts += '<button class="btn btn-primary" type="button" id="rsAgain">' + ic('reset') + ' مرة أخرى</button><button class="btn btn-amber" type="button" id="rsHome">' + ic('home') + ' القائمة</button>';
    } else {
      acts += '<button class="btn btn-primary" type="button" id="rsAgain">' + ic('reset') + ' إعادة</button><button class="btn btn-ghost" type="button" id="rsPractice">' + ic('book') + ' التدريب</button><button class="btn btn-amber" type="button" id="rsHome">' + ic('home') + ' القائمة</button>';
    }
    html += '<div class="result-actions">' + acts + '</div></div>';
    $('resultPage').innerHTML = html;
    setMascot($('resultMascot'), pose, 'mascot-big');
    var again = $('rsAgain'); if (again) again.onclick = restartSession;
    var nx = $('rsNext');
    if (nx) nx.onclick = function () { EN.stop(); startAdventureLevel(sess.subject, sess.levelIdx + 1); };
    var wd = $('rsWorld'); if (wd) wd.onclick = function () { renderWorld(sess.subject); show('world'); };
    var hm = $('rsHome'); if (hm) hm.onclick = function () { show('home'); };
    var pr = $('rsPractice'); if (pr) pr.onclick = function () { App.practice = { subject: null, lessonId: null }; show('practice'); };
    var rm = $('resultMascot');
    if (rm && r.win) { rm.classList.add('hop'); setTimeout(function () { rm.classList.remove('hop'); }, 700); }
  }

  /* ---------- back button ---------- */
  function onBack() {
    if (App.overlay) {
      if (App.overlayKind === 'feedback') { dismissFeedback(); return true; }
      if (App.overlayKind === 'pause') { resumePause(); return true; }
      closeOverlay(); return true;
    }
    if (App.cur === 'game') { openPause(); return true; }
    if (App.cur === 'splash') return true;
    if (App.cur === 'name') return true;
    if (App.cur === 'world') { show('adventure'); return true; }
    if (App.cur === 'practice' && App.practice.lessonId) { App.practice.lessonId = null; renderPractice(); return true; }
    if (App.cur === 'practice' && App.practice.subject) { App.practice.subject = null; renderPractice(); return true; }
    if (App.cur !== 'home') { show('home'); return true; }
    return false; // home: let the app layer handle double-press exit
  }

  /* ---------- boot ---------- */
  function boot() {
    App.booted = true;
    $('versionLine').textContent = 'الإصدار ' + VERSION;
    $('creditsVersion').textContent = VERSION;
    renderNameScreen();
    setMascot($('homeMascot'), 'welcome', 'mascot-home');
    setMascot($('creditsMascot'), 'party', 'mascot-credits');
    $('btnPause').onclick = function () { AU.play('ui'); openPause(); };
    document.querySelectorAll('#adventure .js-back, #world .js-back, #credits .js-back').forEach(function (b) { b.onclick = function () { AU.play('back'); show(b.closest('#world') ? 'adventure' : 'home'); }; });
    // input
    var cv = $('gameCanvas');
    cv.addEventListener('pointerdown', function (ev) {
      ev.preventDefault();
      if (!EN.isRunning() || EN.isPaused() || EN.isHold()) return;
      var rect = cv.getBoundingClientRect();
      EN.tapAt(ev.clientX - rect.left, ev.clientY - rect.top);
    }, { passive: false });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        if (App.cur === 'game' && EN.isRunning() && !EN.isPaused() && !App.overlay) openPause();
        AU.pauseAll();
      } else {
        if (App.cur === 'game' && EN.isPaused()) { /* wait for the student to resume */ }
        else AU.resumeAll();
      }
    });
    // splash: 1.5 s then name or home
    var done = false;
    function leaveSplash() {
      if (done) return; done = true;
      AU.unlock();
      if (ST.data.name) show('home'); else { show('name'); renderNameScreen(); }
    }
    $('splashSkip').onclick = leaveSplash;
    setTimeout(leaveSplash, 1500);
  }

  window.BubbleUI = { boot: boot, show: show, onBack: onBack, version: VERSION, _app: App, _toast: toast };
})();
