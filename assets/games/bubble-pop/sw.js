/* sw.js — offline cache for the PWA (fallback when the APK is not used). */
'use strict';
var CACHE = 'ta3allam-bubble-pop-v1.0.0';
var CORE = [
  './', 'index.html', 'css/style.css', 'manifest.webmanifest',
  'data/catalog.js', 'data/bubble-rounds.js',
  'js/mathgen.js', 'js/state.js', 'js/shop.js', 'js/audio.js', 'js/rounds.js', 'js/art.js', 'js/engine.js', 'js/ui.js', 'js/app.js',
  'assets/logo.svg', 'assets/logo.png',
  'assets/fonts/Cairo-Variable.ttf', 'assets/fonts/Tajawal-Regular.ttf', 'assets/fonts/Tajawal-Bold.ttf',
  'assets/icons/icon-192.png', 'assets/icons/icon-512.png',
  'assets/mascots/welcome.webp', 'assets/mascots/proud.webp', 'assets/mascots/party.webp', 'assets/mascots/jump.webp',
  'assets/mascots/think.webp', 'assets/mascots/sad.webp', 'assets/mascots/read.webp', 'assets/mascots/wave.webp', 'assets/mascots/surprised.webp',
  'assets/art/coin.svg', 'assets/art/heart.svg', 'assets/art/heart-empty.svg', 'assets/art/star.svg', 'assets/art/star-empty.svg', 'assets/art/lock.svg',
  'assets/art/bag.svg', 'assets/art/pause.svg', 'assets/art/sound-on.svg', 'assets/art/sound-off.svg', 'assets/art/music-on.svg', 'assets/art/music-off.svg',
  'assets/art/freeze.svg', 'assets/art/bomb.svg', 'assets/art/magnet.svg', 'assets/art/shield.svg', 'assets/art/double.svg', 'assets/art/hint.svg',
  'assets/art/trophy.svg', 'assets/art/flame.svg', 'assets/art/home.svg', 'assets/art/back.svg', 'assets/art/gear.svg', 'assets/art/play.svg',
  'assets/art/check.svg', 'assets/art/crown.svg', 'assets/art/gift.svg', 'assets/art/map.svg', 'assets/art/book.svg', 'assets/art/bubbles.svg',
  'assets/art/clock.svg', 'assets/art/user.svg', 'assets/art/edit.svg', 'assets/art/close.svg', 'assets/art/reset.svg', 'assets/art/bolt.svg', 'assets/art/target.svg',
  'assets/art/sub-arabic.svg', 'assets/art/sub-math.svg', 'assets/art/sub-science.svg', 'assets/art/sub-social.svg', 'assets/art/sub-islamic.svg', 'assets/art/sub-french.svg',
  'assets/art/outfits/hat.svg', 'assets/art/outfits/glasses.svg', 'assets/art/outfits/cape.svg', 'assets/art/outfits/headphones.svg', 'assets/art/outfits/crown.svg', 'assets/art/outfits/scarf.svg'
];
self.addEventListener('install', function (ev) {
  ev.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (ev) {
  ev.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (ev) {
  var req = ev.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  ev.respondWith(caches.match(req, { ignoreSearch: true }).then(function (hit) {
    if (hit) return hit;
    return fetch(req).then(function (res) {
      if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
      return res;
    }).catch(function () { return caches.match('index.html'); });
  }));
});
