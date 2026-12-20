/* engine.js — the bubble game engine (canvas, 60 fps target, object pools).
 * A session plays one round, a boss sequence (2 rounds) or endless rounds (provider).
 * The UI talks to it through BubbleEngine.start(config) and callbacks in config.cb. */
(function () {
  'use strict';
  var TAU = Math.PI * 2;
  var canvas = null, ctx = null, W = 0, H = 0, dpr = 1;

  var running = false, paused = false, hold = false; // hold = feedback card shown
  var rafId = 0, lastT = 0, bgT = 0;
  var cfg = null, S = null, R = null;

  var bubbles = [], pool = [], parts = [], partPool = [];
  var freezeT = 0, magnetT = 0, doubleT = 0, shieldOn = false;
  var fever = false, lastTier = 0;
  var shakeT = 0, shakeMag = 0;

  var PASTEL = ['#F59E0B', '#10B981', '#3B82F6', '#E5484D', '#FBBF24', '#F4A6A0', '#93C5FD', '#D9F99D'];

  function cb(name, a, b) { if (cfg && cfg.cb && typeof cfg.cb[name] === 'function') cfg.cb[name](a, b); }

  /* ---------- canvas sizing ---------- */
  function resize() {
    if (!canvas) return;
    var cw = canvas.clientWidth || window.innerWidth;
    var ch = canvas.clientHeight || window.innerHeight;
    var nd = Math.min(2, window.devicePixelRatio || 1);
    if (cw === W && ch === H && nd === dpr) return;
    var oldW = W, oldH = H;
    W = cw; H = ch; dpr = nd;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (oldW && oldH && bubbles.length) {
      var sx = W / oldW, sy = H / oldH;
      bubbles.forEach(function (b) { b.x *= sx; b.y *= sy; b.baseR *= Math.min(sx, sy); b.r = b.baseR * (b.sizeMul || 1); });
    }
    if (window.BubbleArt) window.BubbleArt.resetCache();
  }

  /* ---------- particle pool ---------- */
  function particle() {
    var p = partPool.pop();
    if (!p) p = { alive: false, x: 0, y: 0, vx: 0, vy: 0, g: 0, life: 0, maxLife: 1, size: 4, color: '#fff', rot: 0, vr: 0, kind: 'drop', text: '', drag: 0 };
    parts.push(p);
    if (parts.length > 230) { // drop the oldest dead one
      for (var i = 0; i < parts.length; i++) if (!parts[i].alive) { parts.splice(i, 1); break; }
      if (parts.length > 240) parts.shift();
    }
    return p;
  }
  function emit(kind, x, y, opt) {
    var p = particle();
    p.alive = true; p.kind = kind; p.x = x; p.y = y; p.life = p.maxLife = opt.life || 0.7;
    p.vx = opt.vx || 0; p.vy = opt.vy || 0; p.g = opt.g || 0; p.size = opt.size || 4; p.color = opt.color || '#fff';
    p.rot = opt.rot || 0; p.vr = opt.vr || 0; p.text = opt.text || ''; p.drag = opt.drag || 0;
    return p;
  }
  function burst(x, y, r, effect, baseColor) {
    var i, a, sp, col;
    emit('ring', x, y, { size: r * 0.55, color: 'rgba(255,255,255,0.85)', life: 0.32 });
    var n = effect === 'confetti' ? 13 : effect === 'sparkle' ? 9 : effect === 'stars' ? 8 : effect === 'ink' ? 7 : 11;
    for (i = 0; i < n; i++) {
      a = (i / n) * TAU + Math.random() * 0.6;
      sp = r * (1.6 + Math.random() * 2.2);
      var vx = Math.cos(a) * sp, vy = Math.sin(a) * sp - r * 0.8;
      if (effect === 'ink') { col = baseColor; emit('ink', x + Math.cos(a) * r * 0.4, y + Math.sin(a) * r * 0.4, { vx: vx * 0.55, vy: vy * 0.55, size: r * (0.12 + Math.random() * 0.1), color: col, life: 0.55, drag: 2.4 }); }
      else if (effect === 'confetti') { col = PASTEL[i % PASTEL.length]; emit('confetti', x, y, { vx: vx, vy: vy, g: r * 5.5, size: r * 0.1, color: col, life: 0.8 + Math.random() * 0.25, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 16, drag: 1.2 }); }
      else if (effect === 'sparkle') { emit('sparkle', x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.3, { vx: vx * 0.8, vy: vy * 0.8, size: r * (0.13 + Math.random() * 0.09), color: i % 2 ? '#FBBF24' : '#FFFFFF', life: 0.5 + Math.random() * 0.2, drag: 1.8 }); }
      else if (effect === 'stars') { emit('star', x, y, { vx: vx * 0.9, vy: vy * 0.9, g: r * 1.6, size: r * (0.12 + Math.random() * 0.08), color: i % 3 ? '#FBBF24' : '#FFF7DC', life: 0.7 + Math.random() * 0.2, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 10, drag: 1.4 }); }
      else { col = i % 3 === 0 ? '#FFFFFF' : (i % 3 === 1 ? baseColor : '#9BD8FF'); emit('drop', x, y, { vx: vx, vy: vy, g: r * 5, size: r * (0.07 + Math.random() * 0.06), color: col, life: 0.55 + Math.random() * 0.2, drag: 1.3 }); }
    }
  }
  function wrongBurst(x, y, r) {
    emit('ring', x, y, { size: r * 0.6, color: 'rgba(229,72,77,0.9)', life: 0.3 });
    for (var i = 0; i < 8; i++) {
      var a = (i / 8) * TAU + Math.random() * 0.5, sp = r * (1.4 + Math.random() * 1.8);
      emit('shard', x, y, { vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: r * 6, size: r * (0.09 + Math.random() * 0.06), color: i % 2 ? '#E5484D' : '#FFB4B4', life: 0.55, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 14, drag: 1.2 });
    }
  }
  function floatText(x, y, text, color, size) {
    emit('text', x, y, { text: text, color: color || '#FBBF24', size: size || 22, vy: -62, life: 0.85, drag: 1.5 });
  }
  function updateParticles(dt) {
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      if (!p.alive) { parts.splice(i, 1); if (partPool.length < 260) partPool.push(p); continue; }
      p.life -= dt;
      if (p.life <= 0) { p.alive = false; parts.splice(i, 1); if (partPool.length < 260) partPool.push(p); continue; }
      if (p.drag) { var k = Math.max(0, 1 - p.drag * dt); p.vx *= k; p.vy *= k; }
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    }
  }

  /* ---------- bubbles ---------- */
  function makeBubble(entry, startY) {
    var b = pool.pop() || {};
    var grade = S.grade;
    /* startY: optional spawn height so a round can begin with bubbles already on screen */
    var base = W * (grade <= 2 ? 0.128 : grade <= 4 ? 0.12 : 0.113);
    var len = entry.item.length;
    var sizeMul = 0.93 + Math.min(0.34, len / 55) + Math.random() * 0.08;
    b.baseR = base; b.sizeMul = sizeMul;
    b.r = base * sizeMul;
    b.maxR = W * 0.2;
    if (b.r > b.maxR) { b.r = b.maxR; b.baseR = b.r / sizeMul; }
    // pick an x that does not sit right on top of a fresh bubble
    var x = 0, tries = 0;
    while (tries++ < 6) {
      x = b.r + 6 + Math.random() * Math.max(1, W - 2 * b.r - 12);
      var clash = false;
      for (var i = 0; i < bubbles.length; i++) { var o = bubbles[i]; if (o.y > H - o.r * 4 && Math.abs(o.x - x) < (o.r + b.r) * 0.92) { clash = true; break; } }
      if (!clash) break;
    }
    var speedBase = H / (grade <= 2 ? 13 : grade <= 4 ? 11.5 : 10);
    b.x = x; b.y = startY != null ? startY : H + b.r * 0.25;
    b.vy = speedBase * (0.88 + Math.random() * 0.24) * (sizeMul > 1.08 ? 0.94 : 1.02) * (entry.speedMul || 1);
    b.vx = 0;
    b.phase = Math.random() * TAU; b.amp = W * (0.014 + Math.random() * 0.024); b.bobT = Math.random() * TAU;
    b.rot = (Math.random() - 0.5) * 0.1; b.rotSp = (Math.random() - 0.5) * 0.14; b.rotBase = 0;
    b.item = entry.item; b.isCorrect = !!entry.isCorrect; b.subject = S.round.subject;
    b.skin = window.BubbleState ? window.BubbleState.data.equip.bubble : 'default';
    b.gold = false; b.sticky = false; b.cracked = false; b.chain = false; b.hint = 0;
    b.state = 'rise'; b.popT = 0; b.alpha = 1; b.scale = 1; b.fever = false; b.text = true;
    // special bubbles
    if (entry.isCorrect && entry.special === 'gold') b.gold = true;
    if (entry.isCorrect && entry.special === 'sticky') b.sticky = true;
    if (entry.isCorrect && entry.special === 'chain') b.chain = true;
    bubbles.push(b);
    return b;
  }
  function releaseBubble(i) {
    var b = bubbles[i];
    bubbles.splice(i, 1);
    if (pool.length < 40) pool.push(b);
  }

  /* ---------- round setup ---------- */
  function comboMult(c) { return c >= 10 ? 5 : c >= 6 ? 3 : c >= 3 ? 2 : 1; }
  function shuffled(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function roundSize(round) {
    var g = S.grade;
    var n = g <= 2 ? 7 : g <= 4 ? 8 : 9;
    if (S.boss) n += 2;
    if (cfg.fast) n += 1;
    if (round.kind === 'classify' && round.correct.length >= 4) n += 1;
    return n;
  }
  function buildQueue(round) {
    var n = roundSize(round);
    var cN = Math.ceil(n * 0.5), wN = n - cN; // a short correct list repeats; the round ends when 'left' (correct) reaches 0
    var cSrc = shuffled(round.correct), wSrc = shuffled(round.wrong);
    var q = [], i;
    for (i = 0; i < cN; i++) q.push({ item: cSrc[i % cSrc.length], isCorrect: true });
    for (i = 0; i < wN; i++) q.push({ item: wSrc[i % wSrc.length], isCorrect: false });
    // shuffle until the first bubble is correct and there are never 3 wrong in a row
    for (var attempt = 0; attempt < 30; attempt++) {
      for (i = q.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = q[i]; q[i] = q[j]; q[j] = t; }
      if (!q[0].isCorrect) continue;
      var run = 0, ok = true;
      for (i = 0; i < q.length; i++) { if (q[i].isCorrect) run = 0; else { run++; if (run >= 3) { ok = false; break; } } }
      if (ok) break;
    }
    if (!q[0].isCorrect) { for (i = 1; i < q.length; i++) if (q[i].isCorrect) { var tmp = q[0]; q[0] = q[i]; q[i] = tmp; break; } }
    // specials: at most 1 gold, 1 sticky, 1 chain per round (grade 3+)
    var goldDone = false, stickyDone = false, chainDone = false;
    q.forEach(function (e) {
      if (!e.isCorrect) return;
      var roll = Math.random();
      if (!goldDone && roll < 0.1) { e.special = 'gold'; goldDone = true; }
      else if (S.grade >= 3 && !stickyDone && roll < 0.22) { e.special = 'sticky'; stickyDone = true; }
      else if (S.grade >= 3 && !chainDone && roll < 0.38) { e.special = 'chain'; chainDone = true; }
    });
    return { queue: q, n: n, cN: cN, wN: wN };
  }

  function setupRound(round) {
    R = buildQueue(round);
    R.round = round; R.correctTotal = R.cN; R.correctPopped = 0; R.escapedCorrect = 0; R.wrongPopped = 0; R.spawned = 0;
    R.spawnTimer = 0.25; R.elapsed = 0; R.timeLimit = cfg.endless ? 30 : 0; R.done = false; R.endTimer = 0;
    freezeT = 0; magnetT = 0; doubleT = 0;
    if (S.roundIdx > 0) { /* keep shield across boss rounds */ }
    S.round = round;
    R.spawnInterval = (S.grade <= 2 ? 1.5 : S.grade <= 4 ? 1.3 : 1.12) * (S.boss ? 0.82 : 1) * (cfg.fast ? 0.9 : 1) / (1 + 0.05 * (window.BubbleState ? window.BubbleState.data.smart.level : 0));
    R.maxAlive = W < 340 ? 4 : 5;
    // two bubbles already on screen at round start so the playfield is alive at once
    for (var pre = 0; pre < 2 && R.queue.length > 0; pre++) {
      var e0 = R.queue.shift(); R.spawned++;
      makeBubble(e0, H * (0.72 - pre * 0.24));
    }
    emitHud();
    cb('round', round, S.roundIdx);
  }

  function spawnNext() {
    if (!R || !R.queue.length) return null;
    var e = R.queue.shift();
    R.spawned++;
    return makeBubble(e);
  }

  /* ---------- session ---------- */
  function start(config) {
    cfg = config || {};
    canvas = document.getElementById('gameCanvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d', { alpha: false });
    W = 0; H = 0; dpr = 0; resize();
    running = true; paused = false; hold = false;
    bubbles.forEach(function () {}); bubbles.length = 0;
    parts.length = 0;
    freezeT = 0; magnetT = 0; doubleT = 0; shieldOn = false; fever = false; lastTier = 0; shakeT = 0;
    bgT = 0;
    var first = cfg.rounds && cfg.rounds[0] ? cfg.rounds[0] : (cfg.provider ? cfg.provider(0) : null);
    S = {
      grade: Math.max(1, Math.min(6, cfg.grade || 4)), round: first, roundIdx: 0, roundsTotal: cfg.rounds ? cfg.rounds.length : 0,
      boss: !!cfg.boss, fast: !!cfg.fast, endless: !!cfg.endless, mode: cfg.mode || 'adventure',
      hearts: cfg.hearts == null ? 3 : cfg.hearts, maxHearts: cfg.hearts == null ? 3 : cfg.hearts,
      score: 0, correctPops: 0, wrongPops: 0, escaped: 0, combo: 0, maxCombo: 0, golden: 0, roundsWon: 0,
      misses: [], mistakes: [], roundsDone: 0, failPending: false, startT: performance.now(), duration: 0, ended: false, chainPops: 0
    };
    if (!first) { running = false; return; }
    setupRound(first);
    lastT = 0;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }
  function stop() {
    running = false; paused = false; hold = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
  }
  function nextRound() {
    if (S.endless) {
      S.roundIdx++; S.roundsDone++;
      var r = cfg.provider ? cfg.provider(S.roundIdx) : null;
      if (!r) { endSession(true); return; }
      setupRound(r);
      return;
    }
    if (cfg.rounds && S.roundIdx + 1 < cfg.rounds.length) {
      S.roundIdx++;
      setupRound(cfg.rounds[S.roundIdx]);
      return;
    }
    endSession(true);
  }
  function endSession(win) {
    if (S.ended) return;
    S.ended = true;
    running = false; hold = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    S.duration = (performance.now() - S.startT) / 1000;
    var totalTarget = 0, totalCorrect = 0, i;
    // stars: share of the correct bubbles that the student popped
    var all = (cfg.rounds || []).length ? cfg.rounds : [S.round];
    for (i = 0; i < all.length; i++) { var t = roundSize(all[i]); totalTarget += Math.ceil(t * 0.5); }
    if (S.endless) totalTarget = Math.max(1, S.correctPops + S.escaped);
    totalCorrect = S.correctPops;
    var pct = totalTarget ? totalCorrect / totalTarget : 0;
    var stars = (S.mode === 'practice' || !win) ? 0 : (pct >= 0.9 ? 3 : pct >= 0.65 ? 2 : 1);
    if (stars === 3 && S.wrongPops >= 2) stars = 2;
    var res = {
      win: !!win, mode: S.mode, grade: S.grade, boss: S.boss, endless: S.endless,
      score: S.score, stars: stars, pct: pct, hearts: S.hearts, maxHearts: S.maxHearts,
      correct: S.correctPops, wrong: S.wrongPops, escaped: S.escaped, maxCombo: S.maxCombo, golden: S.golden,
      duration: S.duration, misses: S.misses.slice(0, 5), mistakes: S.mistakes.slice(0, 4), roundsDone: S.roundsDone + (win && !S.endless ? 1 : 0)
    };
    cb('end', res);
  }
  function emitHud() {
    if (!S || !R) return;
    var mult = comboMult(S.combo) * (doubleT > 0 ? 2 : 1);
    cb('hud', {
      score: S.score, hearts: S.hearts, maxHearts: S.maxHearts, combo: S.combo, mult: mult,
      rule: S.round.rule, subject: S.round.subject, kind: S.round.kind,
      roundIdx: S.roundIdx, roundsTotal: S.roundsTotal, boss: S.boss, mode: S.mode,
      left: Math.max(0, R.correctTotal - R.correctPopped - R.escapedCorrect),
      timeLeft: R.timeLimit ? Math.max(0, R.timeLimit - R.elapsed) : -1, timeFrac: R.timeLimit ? Math.max(0, (R.timeLimit - R.elapsed) / R.timeLimit) : 1,
      fever: fever, shield: shieldOn, freeze: freezeT > 0, magnet: magnetT > 0, double: doubleT > 0
    });
  }
  function emitHudSoon() { emitHud(); }

  /* ---------- taps ---------- */
  function tapAt(x, y) {
    if (!running || paused || hold || !S || S.ended) return;
    for (var i = bubbles.length - 1; i >= 0; i--) {
      var b = bubbles[i];
      if (b.state !== 'rise') continue;
      var dx = x - b.x, dy = y - b.y, rr = b.r * 1.06 + 6;
      if (dx * dx + dy * dy <= rr * rr) { tapBubble(b); return; }
    }
  }
  function tapBubble(b) {
    if (b.isCorrect) {
      if (b.sticky && !b.cracked) {
        b.cracked = true;
        emit('ring', b.x, b.y, { size: b.r * 0.7, color: 'rgba(20,33,61,0.5)', life: 0.25 });
        cb('sound', 'crack');
        return;
      }
      b.state = 'pop'; b.popT = 0;
      S.correctPops++;
      S.combo++;
      if (b.chain) { S.combo += 2; S.chainPops++; }
      if (S.combo > S.maxCombo) S.maxCombo = S.combo;
      var mult = comboMult(S.combo) * (doubleT > 0 ? 2 : 1);
      var pts = 10 * mult * (b.gold ? 2 : 1);
      S.score += pts;
      if (b.gold) S.golden++;
      var eff = window.BubbleState ? window.BubbleState.data.equip.effect : 'splash';
      var fam = window.BubbleArt ? window.BubbleArt.familyFor(b) : { dark: '#2563EB' };
      if (b.gold) { burst(b.x, b.y, b.r, 'sparkle', '#F59E0B'); burst(b.x, b.y, b.r * 0.8, 'stars', '#FBBF24'); }
      else burst(b.x, b.y, b.r, eff, fam.dark);
      floatText(b.x, b.y - b.r * 0.5, '+' + pts, b.gold ? '#F59E0B' : (mult >= 3 ? '#E5484D' : '#15803D'), mult >= 3 ? 26 : 22);
      cb('sound', b.gold ? 'golden' : (b.chain ? 'chain' : 'pop'), S.combo);
      cb('pop', { correct: true, combo: S.combo, gold: b.gold });
      if (!fever && S.combo >= 8) {
        fever = true;
        shake(7, 0.28);
        cb('fever', true);
        cb('sound', 'fever');
      }
      emitHud();
    } else {
      if (shieldOn) {
        shieldOn = false;
        b.state = 'pop'; b.popT = 0;
        emit('ring', b.x, b.y, { size: b.r * 0.9, color: 'rgba(59,130,246,0.95)', life: 0.4 });
        floatText(b.x, b.y - b.r * 0.4, 'الدرع حماك', '#2563EB', 20);
        cb('sound', 'shield');
        emitHud();
        return;
      }
      b.state = 'pop'; b.popT = 0; b.wrongPop = true;
      S.wrongPops++; S.combo = 0;
      var wasFever = fever; fever = false;
      S.hearts = Math.max(0, S.hearts - 1);
      wrongBurst(b.x, b.y, b.r);
      shake(9, 0.3);
      cb('sound', 'wrong');
      var round = S.round;
      var mistake = { item: b.item, rule: round.rule, correctText: round.correct.slice(0, 3).join('، '), explanation: round.explanation, source: round.source, subject: round.subject };
      if (S.mistakes.length < 8) S.mistakes.push(mistake);
      hold = true; // wait for the UI feedback card
      cb('mistake', mistake);
      if (S.hearts <= 0 && S.maxHearts > 0) S.failPending = true;
      emitHud();
    }
  }

  /* continue after the mistake explanation card */
  function resumeFromFeedback() {
    if (!S || S.ended) return;
    hold = false;
    if (S.failPending) { S.failPending = false; endSession(false); return; }
    lastT = 0;
  }

  /* ---------- power-ups ---------- */
  function activatePower(id) {
    if (!running || !S || S.ended) return false;
    switch (id) {
      case 'freeze': freezeT = 5; cb('sound', 'freeze'); floatText(W / 2, H * 0.42, 'تجميد!', '#3B82F6', 26); emitHud(); return true;
      case 'magnet': magnetT = 5; cb('sound', 'magnet'); floatText(W / 2, H * 0.42, 'مغناطيس!', '#E5484D', 26); emitHud(); return true;
      case 'double': doubleT = 8; cb('sound', 'double'); floatText(W / 2, H * 0.42, 'نقاط مضاعفة!', '#F59E0B', 26); emitHud(); return true;
      case 'shield': if (shieldOn) return false; shieldOn = true; cb('sound', 'shield'); floatText(W / 2, H * 0.42, 'درع!', '#2563EB', 26); emitHud(); return true;
      case 'bomb': {
        var any = false;
        for (var i = 0; i < bubbles.length; i++) {
          var b = bubbles[i];
          if (b.state === 'rise' && !b.isCorrect) { b.state = 'pop'; b.popT = 0; b.bombed = true; any = true; wrongBurst(b.x, b.y, b.r * 0.8); }
        }
        if (!any) return false;
        cb('sound', 'bomb'); shake(10, 0.32); floatText(W / 2, H * 0.42, 'قنبلة!', '#E5484D', 26);
        emitHud(); return true;
      }
      case 'hint': {
        var best = null;
        for (var k = 0; k < bubbles.length; k++) { var hb = bubbles[k]; if (hb.state === 'rise' && hb.isCorrect) { if (!best || hb.y > best.y - 20) best = hb; } }
        if (!best) {
          for (var q = 0; q < R.queue.length; q++) if (R.queue[q].isCorrect) { var e = R.queue.splice(q, 1)[0]; best = makeBubble(e); break; }
        }
        if (!best) return false;
        best.hint = 3.2;
        cb('sound', 'hint');
        emitHud(); return true;
      }
    }
    return false;
  }
  function shake(mag, dur) {
    if (window.BubbleState && !window.BubbleState.data.shake) return;
    shakeMag = mag; shakeT = Math.max(shakeT, dur); S.shakeDur = dur || 0.25;
  }

  /* ---------- update ---------- */
  function loop(ts) {
    rafId = requestAnimationFrame(loop);
    if (!running && !S) return;
    if (!lastT) lastT = ts;
    var dt = Math.min(0.05, (ts - lastT) / 1000);
    lastT = ts;
    if (!paused && !hold) update(dt);
    render();
  }
  function update(dt) {
    if (!S || !R) return;
    bgT += dt;
    if (shakeT > 0) shakeT -= dt;
    if (freezeT > 0) freezeT -= dt;
    if (magnetT > 0) magnetT -= dt;
    if (doubleT > 0) { doubleT -= dt; if (doubleT <= 0) emitHud(); }
    R.elapsed += dt;

    // endless: rule changes every 30 s
    if (R.timeLimit && R.elapsed >= R.timeLimit) { nextRound(); return; }

    // spawn
    var aliveCount = 0;
    for (var a = 0; a < bubbles.length; a++) if (bubbles[a].state === 'rise') aliveCount++;
    R.spawnTimer -= dt;
    if (R.queue.length && R.spawnTimer <= 0 && aliveCount < R.maxAlive) {
      spawnNext();
      R.spawnTimer = R.spawnInterval * (0.82 + Math.random() * 0.3);
    }

    // bubbles
    var slow = freezeT > 0 ? 0.3 : 1;
    var smart = window.BubbleState ? window.BubbleState.data.smart.level : 0;
    var diff = 1 + 0.06 * smart;
    var fastMul = (S.fast ? 1.22 : 1) * diff;
    for (var i = bubbles.length - 1; i >= 0; i--) {
      var b = bubbles[i];
      if (b.state === 'pop') {
        b.popT += dt;
        var pt = b.popT / 0.24;
        b.scale = 1 + 0.34 * Math.sin(Math.min(1, pt) * Math.PI);
        b.alpha = Math.max(0, 1 - pt * pt);
        if (pt >= 1) releaseBubble(i);
        continue;
      }
      // rising
      b.bobT += dt;
      b.y -= b.vy * slow * fastMul * dt;
      b.x += Math.sin(b.bobT * 1.3 + b.phase) * b.amp * dt * 1.4;
      if (magnetT > 0 && b.isCorrect) b.x += (W * 0.5 - b.x) * Math.min(1, dt * 2.6);
      if (b.x < b.r) b.x = b.r + (b.r - b.x) * 0.5;
      if (b.x > W - b.r) b.x = W - b.r - (b.x - (W - b.r)) * 0.5;
      b.rot = Math.sin(b.bobT * 1.1 + b.phase) * 0.085;
      if (b.hint > 0) { b.hint -= dt; if (b.hint <= 0) b.hint = 0; }
      if (b.y + b.r * 0.55 < 0) {
        // escaped through the top
        if (b.isCorrect) {
          S.escaped++; S.escapedCorrect++;
          S.score = Math.max(0, S.score - 2);
          var round = S.round;
          if (S.misses.length < 8) S.misses.push({ item: b.item, rule: round.rule, explanation: round.explanation, subject: round.subject });
          floatText(Math.max(30, Math.min(W - 30, b.x)), 54, '-2', '#E5484D', 18);
          cb('sound', 'escape');
          emitHud();
        }
        releaseBubble(i);
        continue;
      }
    }

    // round finished?
    if (!R.done && !R.queue.length) {
      var live = 0;
      for (var k = 0; k < bubbles.length; k++) if (bubbles[k].state === 'rise') live++;
      if (live === 0 && !hold) {
        R.done = true;
        R.endTimer = 0.35;
      }
    }
    if (R.done) {
      R.endTimer -= dt;
      if (R.endTimer <= 0 && !hold) nextRound();
    }

    updateParticles(dt);
    // throttle HUD updates while endless timer runs
    if (R.timeLimit) { hudTick = (hudTick || 0) + dt; if (hudTick > 0.15) { hudTick = 0; emitHud(); } }
  }
  var hudTick = 0;

  /* ---------- render ---------- */
  function render() {
    if (!ctx) return;
    var eq = window.BubbleState ? window.BubbleState.data.equip : { bg: 'default' };
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.save();
    if (shakeT > 0) {
      var m = shakeMag * (shakeT / (S && S.shakeDur ? S.shakeDur : 0.25));
      ctx.translate(Math.sin(bgT * 70) * m, Math.cos(bgT * 53) * m * 0.7);
    }
    window.BubbleArt.drawBackground(ctx, W, H, eq.bg || 'default', bgT, fever);
    for (var i = 0; i < bubbles.length; i++) {
      var b = bubbles[i];
      b.fever = fever;
      if (b.state === 'pop') { b.scale = b.scale || 1; b.alpha = b.alpha == null ? 1 : b.alpha; }
      else { b.scale = 1; b.alpha = 1; }
      window.BubbleArt.drawBubble(ctx, b);
    }
    window.BubbleArt.drawParticles(ctx, parts);
    ctx.restore();
  }

  /* ---------- public API ---------- */
  function pause() { if (!running) return; paused = true; }
  function resume() { paused = false; lastT = 0; }
  function isRunning() { return running; }
  function isPaused() { return paused; }
  function isHold() { return hold; }
  function getState() { return S ? { score: S.score, hearts: S.hearts, combo: S.combo, roundIdx: S.roundIdx, mode: S.mode } : null; }

  window.BubbleEngine = {
    start: start, stop: stop, pause: pause, resume: resume, resize: resize,
    tapAt: tapAt, activatePower: activatePower, resumeFromFeedback: resumeFromFeedback,
    isRunning: isRunning, isPaused: isPaused, isHold: isHold, getState: getState,
    _forceEnd: function (win) { endSession(!!win); }, _debugTap: tapBubble, _bubbles: function () { return bubbles; }
  };
  window.addEventListener('resize', function () { resize(); });
})();
