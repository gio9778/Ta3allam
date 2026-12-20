/* rounds.js — the round repository: lesson rounds + generated math rounds, adventure levels,
 * endless / daily pickers, lesson titles. */
(function () {
  'use strict';
  var ALL = (window.TA3ALLAM_BUBBLE_ROUNDS || []).slice();
  var CAT = window.TA3ALLAM_CATALOG;
  var mathCache = {};

  function subjects() { return CAT.subjects; }
  function subjectInfo(id) {
    for (var i = 0; i < CAT.subjects.length; i++) if (CAT.subjects[i].id === id) return CAT.subjects[i];
    return { id: id, name: id, short: id, color: '#2563EB' };
  }
  function gradeInfo(grade) {
    grade = clampGrade(grade);
    return CAT.grades[grade] || { subjects: [], lessons: {} };
  }
  function clampGrade(g) { g = g | 0; return g < 1 ? 1 : g > 6 ? 6 : g; }

  function mathRounds(grade) {
    grade = clampGrade(grade);
    if (!mathCache[grade]) {
      var out = [];
      try { out = window.BubbleMath ? window.BubbleMath.generate(grade, 16, 20261219 + grade * 101) : []; } catch (e) { out = []; }
      mathCache[grade] = out;
    }
    return mathCache[grade];
  }
  function pool(grade, subject) {
    grade = clampGrade(grade);
    var out = [];
    for (var i = 0; i < ALL.length; i++) if (ALL[i].grade === grade && ALL[i].subject === subject) out.push(ALL[i]);
    if (subject === 'math') out = out.concat(mathRounds(grade));
    return out;
  }
  function hasSubject(grade, subject) {
    return gradeInfo(grade).subjects.indexOf(subject) !== -1;
  }
  function lessonTitle(grade, lessonId, subject) {
    var list = (gradeInfo(grade).lessons[subject] || []);
    for (var i = 0; i < list.length; i++) if (list[i].id === lessonId) return list[i].title;
    return '';
  }
  function lessonOf(round) {
    return { id: round.lessonId, title: lessonTitle(round.grade, round.lessonId, round.subject) };
  }
  /* lessons of a subject+grade that have at least one round (in lesson order) */
  function lessonsWithRounds(grade, subject) {
    var p = pool(grade, subject), by = {};
    p.forEach(function (r) { (by[r.lessonId] = by[r.lessonId] || []).push(r); });
    var order = (gradeInfo(grade).lessons[subject] || []).map(function (l) { return l.id; });
    var out = [];
    order.forEach(function (id) {
      if (by[id]) out.push({ id: id, title: lessonTitle(grade, id, subject), rounds: by[id] });
    });
    Object.keys(by).forEach(function (id) { if (order.indexOf(id) === -1) out.push({ id: id, title: lessonTitle(grade, id, subject), rounds: by[id] }); });
    return out;
  }
  function hashStr(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  /* ---- adventure levels: 5 normal + 1 boss (boss = 2 fast rounds, mixed rules) ---- */
  var LEVELS = 6;
  var levelCache = {};
  function levels(grade, subject) {
    grade = clampGrade(grade);
    var key = grade + '-' + subject;
    if (levelCache[key]) return levelCache[key];
    var p = pool(grade, subject).slice();
    p.sort(function (a, b) { return hashStr('lv' + key + a.id) - hashStr('lv' + key + b.id); });
    var out = [];
    for (var i = 0; i < 5 && i < p.length; i++) {
      out.push({ key: 'g' + grade + '-' + subject + '-' + i, index: i, subject: subject, boss: false, rounds: [p[i]] });
    }
    if (p.length > 5) {
      // boss: two different rounds from the same world (mixed rules), fast bubbles
      var bossRounds = [p[5], p.length > 6 ? p[6] : p[5]];
      out.push({ key: 'g' + grade + '-' + subject + '-boss', index: 5, subject: subject, boss: true, rounds: bossRounds });
    }
    levelCache[key] = out;
    return out;
  }
  function worldStars(grade, subject) {
    var lv = levels(grade, subject), total = 0, got = 0;
    lv.forEach(function (l) { total += 3; got += window.BubbleState.levelStars(grade, l.key); });
    return { got: got, total: total };
  }
  function levelUnlocked(grade, subject, idx) {
    if (idx === 0) return true;
    var lv = levels(grade, subject);
    return window.BubbleState.levelStars(grade, lv[idx - 1].key) > 0;
  }
  function nextLevel(grade, subject) {
    var lv = levels(grade, subject);
    for (var i = 0; i < lv.length; i++) if (levelUnlocked(grade, subject, i) && window.BubbleState.levelStars(grade, lv[i].key) === 0) return i;
    return -1;
  }

  /* ---- endless / daily ---- */
  function randomRound(grade, subject, rand) {
    grade = clampGrade(grade);
    var subs = gradeInfo(grade).subjects;
    var subj = subject || subs[Math.floor((rand || Math.random)() * subs.length)];
    var p = pool(grade, subj);
    if (!p.length) return null;
    return p[Math.floor((rand || Math.random)() * p.length)];
  }
  function allRounds(grade) {
    grade = clampGrade(grade);
    var out = [];
    gradeInfo(grade).subjects.forEach(function (s) { out = out.concat(pool(grade, s)); });
    return out;
  }
  function dailyRound(grade, dateKey) {
    grade = clampGrade(grade);
    var all = allRounds(grade);
    if (!all.length) return null;
    var h = hashStr('daily-' + grade + '-' + dateKey);
    return all[h % all.length];
  }

  window.BubbleRounds = {
    subjects: subjects, subjectInfo: subjectInfo, gradeInfo: gradeInfo, pool: pool, hasSubject: hasSubject,
    mathRounds: mathRounds, lessonTitle: lessonTitle, lessonOf: lessonOf, lessonsWithRounds: lessonsWithRounds,
    levels: levels, worldStars: worldStars, levelUnlocked: levelUnlocked, nextLevel: nextLevel, LEVELS: LEVELS,
    randomRound: randomRound, allRounds: allRounds, dailyRound: dailyRound, hashStr: hashStr, all: ALL
  };
})();
