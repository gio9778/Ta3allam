/* state.js — local save (localStorage). Everything stays on the device. */
(function () {
  'use strict';
  var KEY = 'ta3allam_bubble_pop_v1';

  function defaults() {
    return {
      v: 1,
      name: '',
      grade: 4,
      sound: true,
      music: true,
      vibration: true,
      shake: true,
      coins: 0,
      stars: 0,
      owned: {
        outfit: ['none'], bubble: ['default'], effect: ['splash'], sound: ['pop'],
        bg: ['default'], title: ['default'], frame: ['default']
      },
      equip: { outfit: 'none', bubble: 'default', effect: 'splash', sound: 'pop', bg: 'default', title: 'default', frame: 'default' },
      powerups: { freeze: 1, hint: 1, shield: 1, bomb: 0, magnet: 0, double: 0 },
      adventure: {},           // adv[grade] = { stars: { 'arabic-0': 3, ... } }
      streak: { count: 0, last: '' },
      daily: { date: '', done: false },
      endless: { best: 0 },
      smart: { level: 0, failStreak: 0, winStreak: 0 },
      stats: { rounds: 0, correct: 0, wrong: 0, pops: 0, golden: 0 },
      createdAt: 0
    };
  }

  function merge(base, saved) {
    if (!saved || typeof saved !== 'object') return base;
    Object.keys(saved).forEach(function (k) {
      var v = saved[k];
      if (v && typeof v === 'object' && !Array.isArray(v) && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) {
        base[k] = merge(base[k], v);
      } else if (v !== undefined) {
        base[k] = v;
      }
    });
    return base;
  }

  var S = defaults();
  try {
    var raw = localStorage.getItem(KEY);
    if (raw) S = merge(defaults(), JSON.parse(raw));
  } catch (e) { S = defaults(); }
  if (!S.createdAt) S.createdAt = Date.now();

  var saveTimer = null;
  function save() {
    if (saveTimer) return;
    saveTimer = setTimeout(function () {
      saveTimer = null;
      try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ }
    }, 60);
  }
  function saveNow() {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ }
  }
  function reset() {
    // reset in place: every module holds a reference to the same object
    Object.keys(S).forEach(function (k) { delete S[k]; });
    var d = defaults();
    Object.keys(d).forEach(function (k) { S[k] = d[k]; });
    S.createdAt = Date.now();
    try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
  }
  function todayKey(d) {
    d = d || new Date();
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' + m : m) + '-' + (day < 10 ? '0' + day : day);
  }

  window.BubbleState = {
    data: S,
    save: save,
    saveNow: saveNow,
    reset: reset,
    todayKey: todayKey,
    addCoins: function (n) { S.coins = Math.max(0, S.coins + (n | 0)); save(); },
    addStars: function (n) { S.stars = Math.max(0, S.stars + (n | 0)); save(); },
    addPower: function (id, n) { S.powerups[id] = Math.max(0, (S.powerups[id] || 0) + n); save(); },
    usePower: function (id) { if ((S.powerups[id] || 0) > 0) { S.powerups[id]--; save(); return true; } return false; },
    advFor: function (grade) {
      var g = String(grade);
      if (!S.adventure[g] || typeof S.adventure[g] !== 'object') S.adventure[g] = { stars: {} };
      if (!S.adventure[g].stars) S.adventure[g].stars = {};
      return S.adventure[g];
    },
    levelStars: function (grade, key) { return this.advFor(grade).stars[key] || 0; },
    setLevelStars: function (grade, key, n) {
      var st = this.advFor(grade).stars;
      if ((st[key] || 0) < n) st[key] = n;
      save();
    },
    /* smart difficulty: fails 2 in a row -> a bit slower; 3 easy wins in a row -> a bit faster */
    smartResult: function (win, stars) {
      var sm = S.smart;
      if (!win) { sm.failStreak++; sm.winStreak = 0; if (sm.failStreak >= 2) { sm.level = Math.max(-2, sm.level - 1); sm.failStreak = 0; } }
      else { sm.winStreak++; sm.failStreak = 0; if (sm.winStreak >= 3 && stars >= 3) { sm.level = Math.min(2, sm.level + 1); sm.winStreak = 0; } }
      save();
    },
    /* daily streak: returns { streak, isNewDay } */
    touchStreak: function () {
      var t = todayKey();
      var y = new Date(); y.setDate(y.getDate() - 1);
      var yk = todayKey(y);
      if (S.daily.date === t) return { streak: Math.max(1, S.streak.count), isNewDay: false };
      if (S.streak.last === yk) S.streak.count = Math.max(0, S.streak.count) + 1;
      else if (S.streak.last !== t) S.streak.count = 1;
      S.streak.last = t;
      S.daily.date = t;
      S.daily.done = false;
      save();
      return { streak: S.streak.count, isNewDay: true };
    }
  };
})();
