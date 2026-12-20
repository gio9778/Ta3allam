/* mathgen.js — math bubble rounds generated from numbers (grade aware).
 * Every rule is a math rule that exists in the Ta3allam math lessons.
 * Each round has the same shape as data/bubble-rounds.js rounds.
 * Exposes: window.BubbleMath.generate(grade, count, seed)
 *          window.BubbleMath.validate(round)  (used by tools/check-mathgen.js)
 */
(function () {
  'use strict';

  /* lesson anchor per grade: which Ta3allam math lesson the rule comes from */
  var LESSONS = {
    1: { compare: 'grade-1-math-14', add: 'grade-1-math-16', sub: 'grade-1-math-29' },
    2: { compare: 'grade-2-math-05', add: 'grade-2-math-07', sub: 'grade-2-math-10', mul: 'grade-2-math-11' },
    3: { compare: 'grade-3-math-01', add: 'grade-3-math-02', mul: 'grade-3-math-04', mult: 'grade-3-math-11', frac: 'grade-3-math-16', geom: 'grade-3-math-12' },
    4: { compare: 'grade-4-math-03', add: 'grade-4-math-05', mul: 'grade-4-math-07', mult: 'grade-4-math-07', div: 'grade-4-math-07', frac: 'grade-4-math-08', dec: 'grade-4-math-17', geom: 'grade-4-math-16' },
    5: { compare: 'grade-5-math-01', mul: 'grade-5-math-05', mult: 'grade-5-math-05', div: 'grade-5-math-05', frac: 'grade-5-math-29', dec: 'grade-5-math-04', geom: 'grade-5-math-11', percent: 'grade-5-math-23' },
    6: { compare: 'math-03', mul: 'math-03', mult: 'math-03', div: 'math-03', frac: 'math-04', mul10: 'math-02', geom: 'math-05' }
  };

  /* ---- seeded random (mulberry32) ---- */
  function makeRng(seed) {
    var s = (seed >>> 0) || 1;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function ri(R, a, b) { return a + Math.floor(R() * (b - a + 1)); }
  function pick(R, arr) { return arr[Math.floor(R() * arr.length)]; }
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = b; b = a % b; a = t; } return a; }
  function fmtDec(n) { return (Math.round(n * 10) / 10).toFixed(1); }
  function uniq(list) { var out = []; list.forEach(function (x) { if (out.indexOf(x) === -1) out.push(x); }); return out; }
  function numWrongs(R, answer, min, max, count, extra) {
    var pool = (extra || []).slice();
    var step = 1, guard = 0;
    while (pool.length < 12 && guard++ < 60) {
      pool.push(answer + step, answer - step, answer + step * 2, answer - step * 2, answer + 10, answer - 10, answer + 100, answer - 100);
      step++;
    }
    var out = [];
    pool.forEach(function (n) { if (out.indexOf(n) === -1 && n !== answer && n >= min && n <= max) out.push(n); });
    // shuffle with R
    for (var i = out.length - 1; i > 0; i--) { var j = Math.floor(R() * (i + 1)); var t = out[i]; out[i] = out[j]; out[j] = t; }
    return out.slice(0, count);
  }

  /* ---------- generators: each returns {kind, rule, correct[], wrong[], explanation, key} ---------- */
  function pickRound(R, prompt, answer, wrongs, explanation, key) {
    var w = uniq(wrongs.filter(function (x) { return x !== answer; })).slice(0, 3);
    if (w.length < 3) return null;
    return { kind: 'pick', rule: prompt, correct: [String(answer)], wrong: w.map(String), explanation: explanation, key: key };
  }

  /* --- band 1: grades 1-2 --- */
  function cmpRound(R, grade, bigger) {
    var max = grade === 1 ? 20 : 99;
    var minN = grade === 1 ? 4 : 15, maxN = grade === 1 ? 12 : 80;
    var N = ri(R, minN, maxN);
    var nums = [], guard = 0;
    while (nums.length < 7 && guard++ < 200) { var n = ri(R, 0, max); if (nums.indexOf(n) === -1 && n !== N) nums.push(n); }
    var ok = nums.filter(function (n) { return bigger ? n > N : n < N; }).slice(0, 3);
    var no = nums.filter(function (n) { return bigger ? n <= N : n >= N; }).slice(0, 3);
    if (ok.length < 2 || no.length < 3) return null;
    return {
      kind: 'classify',
      rule: (bigger ? 'اضغط على الأعداد الأكبر من ' : 'اضغط على الأعداد الأصغر من ') + N + ' فقط',
      correct: ok.map(String), wrong: no.map(String),
      explanation: bigger ? ('العدد الأكبر من ' + N + ' يأتي بعده في الترتيب.') : ('العدد الأصغر من ' + N + ' يأتي قبله في الترتيب.'),
      key: 'compare'
    };
  }
  function b1_g1_big(R) { return cmpRound(R, 1, true); }
  function b1_g1_small(R) { return cmpRound(R, 1, false); }
  function b1_g2_big(R) { return cmpRound(R, 2, true); }
  function b1_g2_small(R) { return cmpRound(R, 2, false); }
  function b1_add(R, grade) {
    var a, b, max;
    if (grade === 1) { a = ri(R, 2, 9); b = ri(R, 2, 9); max = 20; }
    else { a = ri(R, 105, 450); b = ri(R, 105, 450); max = 999; }
    var ans = a + b;
    return pickRound(R, 'ما ناتج ' + a + ' + ' + b + '؟', ans, numWrongs(R, ans, 0, max, 3), 'نجمع الآحاد ثم العشرات.', 'add');
  }
  function b1_sub(R, grade) {
    var a, b;
    if (grade === 1) { a = ri(R, 6, 18); b = ri(R, 1, a - 1); }
    else { a = ri(R, 200, 900); b = ri(R, 50, a - 50); }
    var ans = a - b;
    return pickRound(R, 'ما ناتج ' + a + ' - ' + b + '؟', ans, numWrongs(R, ans, 0, a, 3), 'نطرح الآحاد ثم العشرات.', 'sub');
  }
  function b1_mul(R) {
    var a = ri(R, 2, 9), b = ri(R, 2, 9), ans = a * b;
    return pickRound(R, 'ما ناتج ' + a + ' × ' + b + '؟', ans, numWrongs(R, ans, 0, 99, 3, [a + b, ans + a, ans - b]), 'راجع جدول الضرب.', 'mul');
  }

  /* --- band 2: grades 3-4 --- */
  function multiplesRound(R, grade) {
    var k, top;
    if (grade === 3) { k = pick(R, [3, 4, 5, 6, 7, 8, 9]); top = 60; }
    else { k = pick(R, [3, 4, 6, 7, 8, 9, 11, 12]); top = 100; }
    var mults = [], others = [], guard = 0;
    while (mults.length < 3 && guard++ < 100) { var m = k * ri(R, 2, Math.floor(top / k)); if (mults.indexOf(m) === -1) mults.push(m); }
    guard = 0;
    while (others.length < 3 && guard++ < 200) { var n = ri(R, k + 1, top); if (n % k !== 0 && others.indexOf(n) === -1 && mults.indexOf(n) === -1) others.push(n); }
    if (mults.length < 2 || others.length < 3) return null;
    return {
      kind: 'classify', rule: 'اضغط على مضاعفات ' + k + ' فقط',
      correct: mults.map(String), wrong: others.map(String),
      explanation: 'مضاعفات ' + k + ' هي نواتج ضرب ' + k + ' في الأعداد الصحيحة.', key: 'mult'
    };
  }
  function divisorsRound(R, grade) {
    var N = pick(R, grade === 4 ? [24, 36, 48, 60, 72, 96] : [24, 36, 40, 48, 60, 72, 84, 96, 108, 120]);
    var divs = [], others = [];
    for (var i = 2; i <= N / 2 && divs.length < 6; i++) if (N % i === 0) divs.push(i);
    if (divs.length < 4) return null;
    divs = divs.slice(1, 5); // skip 1 and N, keep middle divisors
    var guard = 0;
    while (others.length < 3 && guard++ < 200) { var n = ri(R, 2, N - 1); if (N % n !== 0 && others.indexOf(n) === -1) others.push(n); }
    if (divs.length < 2 || others.length < 3) return null;
    return {
      kind: 'classify', rule: 'اضغط على قواسم العدد ' + N + ' فقط',
      correct: divs.map(String), wrong: others.map(String),
      explanation: 'قواسم العدد ' + N + ' هي الأعداد التي يقبل ' + N + ' القسمة عليها.', key: 'div'
    };
  }
  var FRAC_TABLE = [
    { p: 1, q: 2, correct: ['1/2', '2/4', '3/6', '4/8'], wrong: ['1/3', '2/3', '3/4', '2/5', '4/6'] },
    { p: 1, q: 3, correct: ['1/3', '2/6', '3/9'], wrong: ['1/2', '2/4', '2/3', '3/4', '3/6'] },
    { p: 2, q: 3, correct: ['2/3', '4/6', '6/9'], wrong: ['1/2', '1/3', '3/4', '4/8', '2/4'] },
    { p: 3, q: 4, correct: ['3/4', '6/8', '9/12'], wrong: ['1/2', '2/3', '1/4', '3/5', '4/6'] },
    { p: 1, q: 4, correct: ['1/4', '2/8', '3/12'], wrong: ['1/2', '2/4', '1/3', '3/4', '2/3'] },
    { p: 2, q: 5, correct: ['2/5', '4/10', '6/15'], wrong: ['1/2', '2/3', '3/5', '1/5', '3/4'] },
    { p: 3, q: 5, correct: ['3/5', '6/10', '9/15'], wrong: ['1/2', '2/5', '4/5', '3/4', '2/3'] }
  ];
  function fracRound(R, grade) {
    var t = pick(R, grade === 3 ? FRAC_TABLE.slice(0, 2) : grade === 4 ? FRAC_TABLE.slice(0, 4) : FRAC_TABLE);
    var correct = t.correct.slice(), wrong = t.wrong.slice();
    // shuffle copies
    for (var i = wrong.length - 1; i > 0; i--) { var j = Math.floor(R() * (i + 1)); var tmp = wrong[i]; wrong[i] = wrong[j]; wrong[j] = tmp; }
    return {
      kind: 'classify', rule: 'اضغط على الكسور التي تساوي ' + t.p + '/' + t.q + ' فقط',
      correct: correct, wrong: wrong.slice(0, 4),
      explanation: 'الكسور المتساوية تمثل الجزء نفسه من الكل.', key: 'frac'
    };
  }
  function decCompare(R, grade, bigger) {
    var N10 = ri(R, 12, 88);
    var N = N10 / 10;
    var nums = [], guard = 0;
    while (nums.length < 7 && guard++ < 200) { var n10 = ri(R, 5, 99); if (n10 !== N10 && nums.indexOf(n10) === -1) nums.push(n10); }
    var ok = nums.filter(function (n) { return bigger ? n > N10 : n < N10; }).slice(0, 3);
    var no = nums.filter(function (n) { return bigger ? n <= N10 : n >= N10; }).slice(0, 3);
    if (ok.length < 2 || no.length < 3) return null;
    return {
      kind: 'classify',
      rule: (bigger ? 'اضغط على الأعداد الأكبر من ' : 'اضغط على الأعداد الأصغر من ') + fmtDec(N) + ' فقط',
      correct: ok.map(function (n) { return fmtDec(n / 10); }), wrong: no.map(function (n) { return fmtDec(n / 10); }),
      explanation: 'نقارن الجزء الصحيح أولا، ثم الجزء العشري.', key: grade === 4 ? 'dec' : 'compare'
    };
  }
  function b2_add(R, grade) {
    var a, b, max;
    if (grade === 3) { a = ri(R, 120, 480); b = ri(R, 120, 480); max = 999; }
    else { a = ri(R, 1200, 4800); b = ri(R, 1200, 4800); max = 9999; }
    var ans = a + b;
    return pickRound(R, 'ما ناتج ' + a + ' + ' + b + '؟', ans, numWrongs(R, ans, 0, max, 3, [ans + 10, ans - 10, a + b + 100]), 'نجمع الآحاد ثم العشرات ثم المئات.', 'add');
  }
  function b2_mul(R, grade) {
    var a = grade === 3 ? ri(R, 12, 49) : ri(R, 112, 489), b = ri(R, 3, 9), ans = a * b;
    return pickRound(R, 'ما ناتج ' + a + ' × ' + b + '؟', ans, numWrongs(R, ans, 0, 9999, 3, [ans + b, ans - b, a + b, ans + 10]), 'نضرب الآحاد ثم العشرات ثم المئات.', 'mul');
  }
  function geomRound(R, grade, key) {
    if (grade === 3) {
      var s = ri(R, 3, 12), ans = 4 * s;
      return pickRound(R, 'ما محيط مربع طول ضلعه ' + s + ' سم؟', ans, numWrongs(R, ans, 0, 100, 3, [s * s, s + 4, 2 * s]), 'محيط المربع = الضلع × 4.', key);
    }
    var l = ri(R, 5, 15), w = ri(R, 3, 9), area = l * w;
    if (R() < 0.5) {
      return pickRound(R, 'ما مساحة مربع طول ضلعه ' + l + ' سم؟', l * l, numWrongs(R, l * l, 0, 400, 3, [4 * l, 2 * l, l * l + l]), 'مساحة المربع = الضلع × الضلع.', key);
    }
    return pickRound(R, 'ما مساحة مستطيل طوله ' + l + ' سم وعرضه ' + w + ' سم؟', area, numWrongs(R, area, 0, 400, 3, [2 * (l + w), l + w, area + l]), 'مساحة المستطيل = الطول × العرض.', key);
  }

  /* --- band 3: grades 5-6 --- */
  function mul10Round(R, grade) {
    var k = pick(R, [10, 100, 1000]);
    if (R() < 0.5) {
      var a = ri(R, 12, 98), ans = a * k;
      return pickRound(R, 'ما ناتج ' + a + ' × ' + k + '؟', ans, numWrongs(R, ans, 0, 200000, 3, [a * (k / 10), a + k, ans * 10]), 'للضرب في ' + k + ' نضيف أصفارا على يمين العدد.', 'mul10');
    }
    var q = ri(R, 3, 99), n = q * k;
    return pickRound(R, 'ما ناتج ' + n + ' ÷ ' + k + '؟', q, numWrongs(R, q, 0, 9999, 3, [q * 10, q + 1, q * k]), 'للقسمة على ' + k + ' نحذف أصفارا من يمين العدد.', 'mul10');
  }
  function fracAddRound(R) {
    var d = pick(R, [5, 6, 7, 8, 9, 10, 12]);
    var a = ri(R, 1, d - 3), b = ri(R, 1, d - a - 1);
    var n = a + b;
    var ans = n + '/' + d;
    var wrongs = [(n + 1) + '/' + d, (n - 1) + '/' + d, n + '/' + (d + 1), (a + b) + '/' + (d + d), (a * b) + '/' + d];
    var w = uniq(wrongs.filter(function (x) { return x !== ans; })).slice(0, 3);
    if (w.length < 3) return null;
    return { kind: 'pick', rule: 'ما ناتج ' + a + '/' + d + ' + ' + b + '/' + d + '؟', correct: [ans], wrong: w, explanation: 'نجمع البسطين ونحافظ على المقام نفسه.', key: 'frac' };
  }
  function percentRound(R) {
    var p = pick(R, [10, 20, 25, 50]);
    var n = p === 25 ? ri(R, 2, 12) * 4 : ri(R, 2, 20) * 10;
    if (p === 20) n = ri(R, 2, 15) * 5;
    var ans = n * p / 100;
    if (!Number.isInteger(ans) || ans <= 0) return null;
    return pickRound(R, 'ما ناتج ' + p + '% من ' + n + '؟', ans, numWrongs(R, ans, 0, n, 3, [ans * 2, n - ans, ans + 1, ans - 1]), 'النسبة المئوية تعني القسمة على 100.', 'percent');
  }

  /* --- generator tables by band --- */
  var GENS = {
    1: [b1_g1_big, b1_g1_small, function (R, g) { return b1_add(R, g); }, function (R, g) { return b1_sub(R, g); }],
    2: [b1_g2_big, b1_g2_small, function (R, g) { return b1_add(R, g); }, function (R, g) { return b1_sub(R, g); }, function (R) { return b1_mul(R); }],
    3: [function (R, g) { return multiplesRound(R, g); }, function (R, g) { return fracRound(R, g); },
        function (R, g) { return b2_add(R, g); }, function (R, g) { return b2_mul(R, g); },
        function (R, g) { return geomRound(R, g, 'geom'); }],
    4: [function (R, g) { return multiplesRound(R, g); }, function (R, g) { return divisorsRound(R, g); }, function (R, g) { return fracRound(R, g); },
        function (R, g) { return decCompare(R, g, true); }, function (R, g) { return decCompare(R, g, false); },
        function (R, g) { return b2_add(R, g); }, function (R, g) { return b2_mul(R, g); }, function (R, g) { return geomRound(R, g, 'geom'); }],
    5: [function (R, g) { return multiplesRound(R, g); }, function (R, g) { return divisorsRound(R, g); }, function (R, g) { return fracRound(R, g); },
        function (R, g) { return decCompare(R, g, true); }, function (R, g) { return decCompare(R, g, false); }, fracAddRound,
        function (R, g) { return geomRound(R, g, 'geom'); }, percentRound],
    6: [function (R, g) { return multiplesRound(R, g); }, function (R, g) { return divisorsRound(R, g); }, function (R, g) { return fracRound(R, g); },
        function (R, g) { return decCompare(R, g, true); }, function (R, g) { return decCompare(R, g, false); }, fracAddRound, mul10Round,
        function (R, g) { return geomRound(R, g, 'geom'); }]
  };

  function lessonInfo(grade, key) {
    var id = (LESSONS[grade] || {})[key];
    var title = '';
    try {
      var cat = window.TA3ALLAM_CATALOG;
      var list = cat && cat.grades[grade] && cat.grades[grade].lessons.math || [];
      for (var i = 0; i < list.length; i++) if (list[i].id === id) title = list[i].title;
    } catch (e) { /* ignore */ }
    return { id: id, title: title };
  }

  var counter = 0;
  function generate(grade, count, seed) {
    grade = Math.max(1, Math.min(6, grade | 0));
    count = Math.max(1, Math.min(40, count | 0));
    var R = makeRng((seed >>> 0) ^ Math.imul(grade, 2654435761));
    var gens = GENS[grade];
    var out = [], seen = {}, tries = 0;
    while (out.length < count && tries < count * 60) {
      tries++;
      var g = gens[Math.floor(R() * gens.length)](R, grade);
      if (!g || seen[g.rule]) continue;
      if (!g.correct.length || g.wrong.length < 2) continue;
      var all = g.correct.concat(g.wrong);
      if (uniq(all).length !== all.length) continue;
      if (g.correct.some(function (x) { return g.wrong.indexOf(x) !== -1; })) continue;
      var info = lessonInfo(grade, g.key);
      if (!info.id) continue;
      seen[g.rule] = true;
      out.push({
        id: 'm-g' + grade + '-' + (++counter),
        grade: grade, subject: 'math', lessonId: info.id, kind: g.kind, rule: g.rule,
        correct: g.correct, wrong: g.wrong, explanation: g.explanation,
        source: 'درس الرياضيات: ' + info.title
      });
    }
    return out;
  }

  /* ---------- validation (a second, independent check of every rule) ---------- */
  function fracVal(s) { var p = s.split('/'); return p.length === 2 ? (+p[0]) / (+p[1]) + 1e-12 > 0 && Math.abs((+p[0]) / (+p[1]) - (+p[0]) / (+p[1])) < 1 : NaN; }
  function equalFrac(a, b) { var x = a.split('/'), y = b.split('/'); return x.length === 2 && y.length === 2 && (+x[0]) * (+y[1]) === (+y[0]) * (+x[1]); }
  function validate(r) {
    var errs = [];
    if (!r || !r.rule || !r.correct || !r.wrong) return ['bad shape'];
    var all = r.correct.concat(r.wrong);
    if (uniq(all).length !== all.length) errs.push('duplicate item');
    if (r.correct.length < 1) errs.push('no correct');
    if (r.wrong.length < 2) errs.push('too few wrong');
    if (all.some(function (x) { return typeof x !== 'string' || !x.length; })) errs.push('empty item');
    var m;
    if ((m = r.rule.match(/^اضغط على مضاعفات (\d+) فقط$/))) {
      var k = +m[1];
      r.correct.forEach(function (x) { if (+x % k !== 0) errs.push('correct not multiple: ' + x); });
      r.wrong.forEach(function (x) { if (+x % k === 0) errs.push('wrong is multiple: ' + x); });
    } else if ((m = r.rule.match(/^اضغط على قواسم العدد (\d+) فقط$/))) {
      var N = +m[1];
      r.correct.forEach(function (x) { if (N % +x !== 0) errs.push('correct not divisor: ' + x); });
      r.wrong.forEach(function (x) { if (N % +x === 0) errs.push('wrong is divisor: ' + x); });
    } else if ((m = r.rule.match(/^اضغط على الكسور التي تساوي (\d+\/\d+) فقط$/))) {
      r.correct.forEach(function (x) { if (!equalFrac(x, m[1])) errs.push('not equal fraction: ' + x); });
      r.wrong.forEach(function (x) { if (equalFrac(x, m[1])) errs.push('wrong equals fraction: ' + x); });
    } else if ((m = r.rule.match(/^اضغط على الأعداد (الأكبر|الأصغر) من ([\d.]+) فقط$/))) {
      var big = m[1] === 'الأكبر', lim = +m[2];
      r.correct.forEach(function (x) { if (big ? !(+x > lim) : !(+x < lim)) errs.push('correct not ' + m[1] + ': ' + x); });
      r.wrong.forEach(function (x) { if (big ? !(+x <= lim) : !(+x >= lim)) errs.push('wrong on the bad side: ' + x); });
    } else if ((m = r.rule.match(/^ما ناتج (\d+) ([+\-×÷]) (\d+)\??؟?$/))) {
      var a = +m[1], b = +m[3], op = m[2];
      var v = op === '+' ? a + b : op === '-' ? a - b : op === '×' ? a * b : a / b;
      if (String(v) !== r.correct[0]) errs.push('answer mismatch: ' + r.rule + ' expected ' + v + ' got ' + r.correct[0]);
    } else if ((m = r.rule.match(/^ما ناتج (\d+)\/(\d+) \+ (\d+)\/(\d+)؟$/))) {
      if (+m[2] !== +m[4]) errs.push('fraction add with different denominators');
      var num = +m[1] + +m[3];
      if (!equalFrac(r.correct[0], num + '/' + m[2])) errs.push('fraction sum mismatch');
    } else if ((m = r.rule.match(/^ما ناتج (\d+)% من (\d+)؟$/))) {
      var pv = +m[1], nv = +m[2];
      if (String(nv * pv / 100) !== r.correct[0]) errs.push('percent mismatch');
    } else if ((m = r.rule.match(/^ما محيط مربع طول ضلعه (\d+) سم؟$/))) {
      if (String(4 * +m[1]) !== r.correct[0]) errs.push('square perimeter mismatch');
    } else if ((m = r.rule.match(/^ما مساحة مربع طول ضلعه (\d+) سم؟$/))) {
      if (String(+m[1] * +m[1]) !== r.correct[0]) errs.push('square area mismatch');
    } else if ((m = r.rule.match(/^ما مساحة مستطيل طوله (\d+) سم وعرضه (\d+) سم؟$/))) {
      if (String(+m[1] * +m[2]) !== r.correct[0]) errs.push('rectangle area mismatch');
    } else {
      errs.push('unchecked rule pattern: ' + r.rule);
    }
    return errs;
  }

  window.BubbleMath = { generate: generate, validate: validate, _rng: makeRng };
})();
