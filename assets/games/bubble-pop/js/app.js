/* app.js — boot: load fonts, start the UI, wire the Android back button and the service worker. */
(function () {
  'use strict';

  function loadFonts() {
    if (!window.FontFace || !document.fonts) return Promise.resolve();
    var defs = [
      ['Cairo', 'assets/fonts/Cairo-Variable.ttf', { weight: '200 1000' }],
      ['Tajawal', 'assets/fonts/Tajawal-Regular.ttf', { weight: '400' }],
      ['Tajawal', 'assets/fonts/Tajawal-Bold.ttf', { weight: '700' }]
    ];
    return Promise.all(defs.map(function (d) {
      try {
        var f = new FontFace(d[0], 'url(' + d[1] + ')', d[2] || {});
        return f.load().then(function (ff) { document.fonts.add(ff); }).catch(function () { /* fall back to system font */ });
      } catch (e) { return Promise.resolve(); }
    }));
  }

  function initCapacitor() {
    try {
      var C = window.Capacitor;
      var CapApp = C && C.Plugins && C.Plugins.App;
      if (!CapApp || typeof CapApp.addListener !== 'function') return;
      var lastBack = 0;
      CapApp.addListener('backButton', function () {
        var handled = false;
        try { handled = window.BubbleUI.onBack(); } catch (e) { handled = false; }
        if (handled) return;
        // on the home screen: press twice quickly to exit (never closes by accident)
        var now = Date.now();
        if (now - lastBack < 2000) {
          try { CapApp.exitApp(); } catch (e) { /* ignore */ }
        } else {
          lastBack = now;
          try { window.BubbleUI._toast('اضغط رجوع مرة أخرى للخروج', 1800); } catch (e2) { /* ignore */ }
        }
      });
      // keep the screen awake while playing? not needed.
    } catch (e) { /* not inside Capacitor */ }
  }

  function initSW() {
    if (!('serviceWorker' in navigator)) return;
    if (!/^https?:$/.test(location.protocol)) return;
    try { if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) return; } catch (e) { /* ignore */ }
    function reg() { navigator.serviceWorker.register('sw.js').catch(function () { /* offline cache is a bonus, the game still works from files */ }); }
    if (document.readyState === 'complete') reg(); else window.addEventListener('load', reg);
  }

  function firstGesture() {
    try { if (window.BubbleAudio) window.BubbleAudio.unlock(); } catch (e) { /* ignore */ }
  }

  function ready() {
    loadFonts().then(function () {
      try { window.BubbleUI.boot(); } catch (e) { if (window.console) console.error(e); }
      initCapacitor();
      initSW();
      document.addEventListener('pointerdown', firstGesture, { passive: true });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
  else ready();
})();
