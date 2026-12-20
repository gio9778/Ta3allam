/* art.js — all canvas drawing: bubble families, skins, backgrounds (parallax), particles.
 * Style guide: art/STYLE.md. No emojis, no external images. */
(function () {
  'use strict';
  var TAU = Math.PI * 2;

  var FAMILY = {
    arabic:  { base: '#FFF6DF', mid: '#FFE2B8', dark: '#E08A78', rim: '#A82A3A', text: '#4A1B22', motif: 'paper' },
    french:  { base: '#FFEAF2', mid: '#FBC9DD', dark: '#E386AC', rim: '#A03263', text: '#5B1437', motif: 'ribbon' },
    islamic: { base: '#E3F8F1', mid: '#A9E4D3', dark: '#5FBCA6', rim: '#08594D', text: '#053E36', motif: 'crescent' },
    math:    { base: '#F4FCFC', mid: '#C9EEEE', dark: '#7CCDCC', rim: '#0A6E6B', text: '#0B4A48', motif: 'ring' },
    science: { base: '#EEF9E1', mid: '#C6E8A9', dark: '#8FC96A', rim: '#3A6E1E', text: '#284A14', motif: 'leaf' },
    social:  { base: '#FFF3DF', mid: '#FBD7A2', dark: '#E2A356', rim: '#8A4E0C', text: '#5A3208', motif: 'compass' }
  };
  var SKINS = {
    paper:   { base: '#FFFEF8', mid: '#F4ECDA', dark: '#D9CDB4', rim: '#6B5B3E', text: '#3A3122', motif: 'paper' },
    glass:   { base: '#F6FCFF', mid: '#CDEBFF', dark: '#9CCBF5', rim: '#2563EB', text: '#12326B', motif: 'glass' },
    candy:   { base: '#FFF3F7', mid: '#FFC6D9', dark: '#F28BAE', rim: '#B8305E', text: '#641334', motif: 'candy' },
    ocean:   { base: '#EAFBFF', mid: '#A6E3F6', dark: '#62C4E0', rim: '#0A6E6B', text: '#08403E', motif: 'ocean' },
    planet:  { base: '#FFF6E3', mid: '#FBCF8A', dark: '#E8A455', rim: '#8A4E0C', text: '#5A3208', motif: 'planet' },
    crystal: { base: '#F2FDFF', mid: '#C2F0F8', dark: '#86D8E6', rim: '#0A6E78', text: '#0B3F47', motif: 'crystal' }
  };
  var GOLD = { base: '#FFF9DE', mid: '#FCDB6A', dark: '#F2A81E', rim: '#8A4B00', text: '#4A2A00', motif: 'gold' };
  var FEVER_TINT = { base: '#FFF6D8', mid: '#FFD98A', dark: '#FFB74D', rim: '#B45309', text: '#4A2A00', motif: 'none' };

  function familyFor(b) {
    if (b.skin && SKINS[b.skin]) return SKINS[b.skin];
    return FAMILY[b.subject] || FAMILY.arabic;
  }

  /* ---------- text layout (cached) ---------- */
  var layoutCache = {};
  var layoutCount = 0;
  function layoutText(ctx, text, r) {
    var key = text + '|' + Math.round(r);
    var hit = layoutCache[key];
    if (hit) return hit;
    var maxW = r * 1.5, maxH = r * 1.45;
    var words = String(text).split(/\s+/).filter(Boolean);
    var best = null;
    var start = Math.max(11, Math.floor(r * 0.6));
    for (var fs = start; fs >= 10; fs--) {
      ctx.font = '700 ' + fs + 'px Tajawal, Cairo, sans-serif';
      var lines = [], cur = '';
      for (var i = 0; i < words.length; i++) {
        var test = cur ? cur + ' ' + words[i] : words[i];
        if (cur && ctx.measureText(test).width > maxW) { lines.push(cur); cur = words[i]; }
        else cur = test;
      }
      if (cur) lines.push(cur);
      var wide = false;
      for (var j = 0; j < lines.length; j++) if (ctx.measureText(lines[j]).width > maxW) { wide = true; break; }
      if (wide) continue;
      var lh = fs * 1.2;
      if (lines.length <= 3 && lines.length * lh <= maxH) { best = { lines: lines, fs: fs, lh: lh }; break; }
    }
    if (!best) best = { lines: [String(text)], fs: 10, lh: 12 };
    if (layoutCount > 600) { layoutCache = {}; layoutCount = 0; }
    layoutCache[key] = best; layoutCount++;
    return best;
  }

  /* ---------- small drawing helpers ---------- */
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }
  function starPath(ctx, cx, cy, ro, ri, n, rot) {
    ctx.beginPath();
    for (var i = 0; i < n * 2; i++) {
      var rr = i % 2 === 0 ? ro : ri;
      var a = (rot || 0) + i * Math.PI / n;
      var x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }
  function sparkPath(ctx, cx, cy, r) { // 4-point star like the Ta3allam logo
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.quadraticCurveTo(cx + r * 0.16, cy - r * 0.16, cx + r, cy);
    ctx.quadraticCurveTo(cx + r * 0.16, cy + r * 0.16, cx, cy + r);
    ctx.quadraticCurveTo(cx - r * 0.16, cy + r * 0.16, cx - r, cy);
    ctx.quadraticCurveTo(cx - r * 0.16, cy - r * 0.16, cx, cy - r);
    ctx.closePath();
  }

  /* ---------- bubble motifs (drawn in local coords, clipped to the bubble) ---------- */
  function drawMotif(ctx, motif, r, fam) {
    switch (motif) {
      case 'paper': {
        ctx.strokeStyle = 'rgba(120, 90, 60, 0.22)'; ctx.lineWidth = Math.max(1.2, r * 0.035);
        for (var i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(-r * 0.8, r * (0.42 + i * 0.17)); ctx.lineTo(r * 0.8, r * (0.42 + i * 0.17)); ctx.stroke(); }
        ctx.fillStyle = 'rgba(160, 130, 90, 0.28)';
        ctx.beginPath(); ctx.moveTo(-r * 0.9, r * 0.55); ctx.lineTo(-r * 0.5, r * 0.9); ctx.lineTo(-r * 0.9, r * 0.9); ctx.closePath(); ctx.fill();
        break;
      }
      case 'ribbon': {
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.beginPath(); ctx.moveTo(-r * 0.55, r * 0.55); ctx.lineTo(-r * 0.25, r * 0.95); ctx.lineTo(-r * 0.05, r * 0.7); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(r * 0.55, r * 0.55); ctx.lineTo(r * 0.25, r * 0.95); ctx.lineTo(r * 0.05, r * 0.7); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(160, 50, 99, 0.35)'; ctx.lineWidth = Math.max(1.6, r * 0.05);
        ctx.beginPath(); ctx.arc(r * 0.2, -r * 0.62, r * 0.42, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
        break;
      }
      case 'crescent': {
        ctx.fillStyle = 'rgba(252, 211, 77, 0.85)';
        ctx.beginPath(); ctx.arc(r * 0.5, -r * 0.5, r * 0.3, 0, TAU); ctx.fill();
        ctx.fillStyle = fam.mid;
        ctx.beginPath(); ctx.arc(r * 0.4, -r * 0.56, r * 0.27, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(252, 211, 77, 0.9)'; sparkPath(ctx, r * 0.62, -r * 0.22, r * 0.12); ctx.fill();
        break;
      }
      case 'ring': {
        ctx.strokeStyle = 'rgba(10, 110, 107, 0.4)'; ctx.lineWidth = Math.max(1.4, r * 0.045);
        for (var k = 0; k < 12; k++) {
          var a = k * TAU / 12;
          ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8); ctx.lineTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9); ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(10, 110, 107, 0.2)'; ctx.lineWidth = Math.max(1, r * 0.03);
        ctx.beginPath(); ctx.arc(0, 0, r * 0.74, 0, TAU); ctx.stroke();
        break;
      }
      case 'leaf': {
        ctx.strokeStyle = 'rgba(58, 110, 30, 0.42)'; ctx.lineWidth = Math.max(1.4, r * 0.045);
        ctx.beginPath(); ctx.moveTo(-r * 0.1, r * 0.92); ctx.quadraticCurveTo(r * 0.25, r * 0.5, r * 0.62, r * 0.05); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(r * 0.12, r * 0.62); ctx.lineTo(r * 0.36, r * 0.6); ctx.moveTo(r * 0.3, r * 0.4); ctx.lineTo(r * 0.55, r * 0.38); ctx.stroke();
        ctx.fillStyle = 'rgba(120, 190, 80, 0.35)';
        ctx.beginPath(); ctx.ellipse(-r * 0.55, -r * 0.55, r * 0.34, r * 0.18, -0.7, 0, TAU); ctx.fill();
        break;
      }
      case 'compass': {
        ctx.strokeStyle = 'rgba(138, 78, 12, 0.45)'; ctx.lineWidth = Math.max(1.6, r * 0.05);
        for (var q = 0; q < 4; q++) {
          var a2 = q * Math.PI / 2;
          ctx.beginPath(); ctx.moveTo(Math.cos(a2) * r * 0.78, Math.sin(a2) * r * 0.78); ctx.lineTo(Math.cos(a2) * r * 0.92, Math.sin(a2) * r * 0.92); ctx.stroke();
        }
        ctx.fillStyle = 'rgba(194, 112, 26, 0.75)';
        ctx.beginPath(); ctx.moveTo(0, -r * 0.78); ctx.lineTo(r * 0.1, -r * 0.5); ctx.lineTo(-r * 0.1, -r * 0.5); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.beginPath(); ctx.moveTo(0, -r * 0.42); ctx.lineTo(r * 0.08, -r * 0.22); ctx.lineTo(-r * 0.08, -r * 0.22); ctx.closePath(); ctx.fill();
        break;
      }
      case 'glass': {
        ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = Math.max(2, r * 0.07);
        ctx.beginPath(); ctx.arc(0, 0, r * 0.72, Math.PI * 0.62, Math.PI * 0.95); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, r * 0.55, Math.PI * 0.68, Math.PI * 0.9); ctx.stroke();
        break;
      }
      case 'candy': {
        ctx.fillStyle = 'rgba(255,255,255,0.38)';
        for (var s = -3; s <= 3; s++) {
          ctx.beginPath();
          ctx.moveTo(-r * 1.1, r * (s * 0.34)); ctx.lineTo(r * 1.1, r * (s * 0.34 - 0.7));
          ctx.lineTo(r * 1.1, r * (s * 0.34 - 0.42)); ctx.lineTo(-r * 1.1, r * (s * 0.34 + 0.28)); ctx.closePath(); ctx.fill();
        }
        break;
      }
      case 'ocean': {
        ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = Math.max(1.8, r * 0.055);
        for (var w = 0; w < 2; w++) {
          ctx.beginPath();
          var yy = r * (0.56 + w * 0.2);
          ctx.moveTo(-r * 0.85, yy);
          ctx.quadraticCurveTo(-r * 0.45, yy - r * 0.14, -r * 0.05, yy);
          ctx.quadraticCurveTo(r * 0.3, yy + r * 0.14, r * 0.85, yy);
          ctx.stroke();
        }
        break;
      }
      case 'planet': {
        ctx.strokeStyle = 'rgba(138, 78, 12, 0.55)'; ctx.lineWidth = Math.max(2, r * 0.07);
        ctx.beginPath(); ctx.ellipse(0, r * 0.06, r * 0.95, r * 0.26, -0.38, 0, TAU); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath(); ctx.arc(r * 0.42, -r * 0.4, r * 0.13, 0, TAU); ctx.fill();
        break;
      }
      case 'crystal': {
        ctx.fillStyle = 'rgba(255,255,255,0.42)';
        ctx.beginPath(); ctx.moveTo(-r * 0.9, r * 0.2); ctx.lineTo(-r * 0.35, r * 0.92); ctx.lineTo(-r * 0.95, r * 0.9); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(r * 0.9, -r * 0.2); ctx.lineTo(r * 0.4, -r * 0.92); ctx.lineTo(r * 0.95, -r * 0.9); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = Math.max(1.4, r * 0.035);
        ctx.beginPath(); ctx.moveTo(-r * 0.5, -r * 0.15); ctx.lineTo(-r * 0.1, -r * 0.5); ctx.lineTo(r * 0.25, -r * 0.3); ctx.stroke();
        break;
      }
      case 'gold': {
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        sparkPath(ctx, r * 0.5, -r * 0.42, r * 0.2); ctx.fill();
        sparkPath(ctx, -r * 0.55, r * 0.4, r * 0.14); ctx.fill();
        break;
      }
    }
  }

  /* ---------- draw one bubble ---------- */
  function drawBubble(ctx, b) {
    var r = b.r * (b.scale == null ? 1 : b.scale);
    if (r <= 0.5) return;
    var fam = b.fever ? FEVER_TINT : familyFor(b);
    if (b.gold && !b.fever) fam = GOLD;
    ctx.save();
    ctx.translate(b.x, b.y);
    if (b.rot) ctx.rotate(b.rot);
    if (b.alpha != null) ctx.globalAlpha = b.alpha;

    // soft shadow bottom-right
    ctx.fillStyle = 'rgba(10, 14, 23, 0.14)';
    ctx.beginPath(); ctx.arc(r * 0.07, r * 0.12, r * 0.98, 0, TAU); ctx.fill();

    // body
    var g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.08, 0, 0, r * 1.05);
    g.addColorStop(0, fam.base); g.addColorStop(0.55, fam.mid); g.addColorStop(1, fam.dark);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fillStyle = g; ctx.fill();

    // motif clipped inside
    ctx.save();
    ctx.beginPath(); ctx.arc(0, 0, r * 0.93, 0, TAU); ctx.clip();
    drawMotif(ctx, fam.motif, r, fam);
    ctx.restore();

    // thin rim
    ctx.lineWidth = Math.max(2.2, r * 0.068);
    ctx.strokeStyle = fam.rim;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();

    // inner light arc (top-left)
    ctx.lineWidth = Math.max(1.6, r * 0.045);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.86, Math.PI * 1.02, Math.PI * 1.42); ctx.stroke();
    // refraction arc (bottom-right)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.8, Math.PI * 0.12, Math.PI * 0.36); ctx.stroke();

    // specular highlight (top-left)
    ctx.save();
    ctx.rotate(-0.5);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath(); ctx.ellipse(-r * 0.5, -r * 0.6, r * 0.16, r * 0.075, 0, 0, TAU); ctx.fill();
    ctx.restore();

    // hint glow
    if (b.hint > 0) {
      var pulse = 0.55 + 0.45 * Math.sin(b.hint * 9);
      ctx.lineWidth = Math.max(3, r * 0.11);
      ctx.strokeStyle = 'rgba(251, 191, 36, ' + (0.45 + 0.5 * pulse) + ')';
      ctx.beginPath(); ctx.arc(0, 0, r + 5 + pulse * 4, 0, TAU); ctx.stroke();
    }
    // cracked (sticky bubble, first tap done)
    if (b.cracked) {
      ctx.strokeStyle = 'rgba(20, 33, 61, 0.45)'; ctx.lineWidth = Math.max(1.6, r * 0.05);
      ctx.beginPath(); ctx.moveTo(-r * 0.2, -r * 0.7); ctx.lineTo(r * 0.05, -r * 0.2); ctx.lineTo(-r * 0.15, r * 0.1); ctx.lineTo(r * 0.2, r * 0.55); ctx.stroke();
    }
    // sticky marker (needs 2 taps)
    if (b.sticky && !b.cracked) {
      ctx.fillStyle = 'rgba(20, 33, 61, 0.55)';
      ctx.beginPath(); ctx.arc(0, -r * 0.72, r * 0.09, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(r * 0.14, -r * 0.7, r * 0.06, 0, TAU); ctx.fill();
    }
    // chain marker
    if (b.chain) {
      ctx.strokeStyle = 'rgba(229, 72, 77, 0.8)'; ctx.lineWidth = Math.max(2, r * 0.06);
      ctx.beginPath(); ctx.arc(r * 0.72, r * 0.62, r * 0.11, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.arc(r * 0.86, r * 0.48, r * 0.11, 0, TAU); ctx.stroke();
    }
    // golden sparkle
    if (b.gold) {
      ctx.fillStyle = 'rgba(255, 247, 220, 0.95)';
      sparkPath(ctx, -r * 0.6, r * 0.42, r * 0.16); ctx.fill();
    }

    // text
    if (b.text !== false) {
      var L = layoutText(ctx, b.item, b.baseR || r);
      ctx.font = '700 ' + L.fs + 'px Tajawal, Cairo, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = 'rtl';
      var y0 = -(L.lines.length - 1) * L.lh / 2;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = Math.max(2, L.fs * 0.16);
      for (var i = 0; i < L.lines.length; i++) ctx.strokeText(L.lines[i], 0, y0 + i * L.lh);
      ctx.fillStyle = fam.text;
      for (var k = 0; k < L.lines.length; k++) ctx.fillText(L.lines[k], 0, y0 + k * L.lh);
    }
    ctx.restore();
  }

  /* ---------- particles ---------- */
  function drawParticles(ctx, parts) {
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (!p.alive) continue;
      var a = p.life / p.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, a * 1.15));
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot || 0);
      switch (p.kind) {
        case 'drop':
          ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(0, 0, p.size * (0.5 + a * 0.6), 0, TAU); ctx.fill(); break;
        case 'ink':
          ctx.fillStyle = p.color; ctx.globalAlpha *= 0.5; ctx.beginPath(); ctx.arc(0, 0, p.size * (1.5 - a * 0.7), 0, TAU); ctx.fill(); break;
        case 'confetti':
          ctx.fillStyle = p.color; ctx.fillRect(-p.size, -p.size * 0.45, p.size * 2, p.size * 0.9); break;
        case 'sparkle':
          ctx.fillStyle = p.color; sparkPath(ctx, 0, 0, p.size * (0.6 + a * 0.6)); ctx.fill(); break;
        case 'star':
          ctx.fillStyle = p.color; starPath(ctx, 0, 0, p.size * (0.6 + a * 0.6), p.size * 0.42 * (0.6 + a * 0.6), 5, -Math.PI / 2); ctx.fill(); break;
        case 'ring':
          ctx.strokeStyle = p.color; ctx.lineWidth = Math.max(1.5, p.size * 0.22); ctx.beginPath(); ctx.arc(0, 0, p.size * (1 + (1 - a) * 2.6), 0, TAU); ctx.stroke(); break;
        case 'shard':
          ctx.fillStyle = p.color; ctx.beginPath(); ctx.moveTo(0, -p.size); ctx.lineTo(p.size * 0.8, p.size * 0.7); ctx.lineTo(-p.size * 0.7, p.size * 0.5); ctx.closePath(); ctx.fill(); break;
        case 'text':
          ctx.font = '900 ' + p.size + 'px Cairo, Tajawal, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = 'rtl';
          ctx.strokeStyle = 'rgba(20, 33, 61, 0.9)'; ctx.lineWidth = 4; ctx.strokeText(p.text, 0, 0);
          ctx.fillStyle = p.color; ctx.fillText(p.text, 0, 0); break;
      }
      ctx.restore();
    }
  }

  /* ---------- backgrounds ---------- */
  var gradCache = {};
  var seedCache = {};
  function lin(ctx, key, x0, y0, x1, y1, stops) {
    var k = key + '|' + ctx.canvas.width + 'x' + ctx.canvas.height;
    if (gradCache[k]) return gradCache[k];
    var g = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(function (s) { g.addColorStop(s[0], s[1]); });
    gradCache[k] = g;
    return g;
  }
  function seeded(key, n) {
    if (seedCache[key]) return seedCache[key];
    var s = (window.BubbleRounds ? window.BubbleRounds.hashStr(key) : 12345) || 1;
    var out = [], x = s;
    for (var i = 0; i < n; i++) { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; out.push(x / 4294967296); }
    seedCache[key] = out;
    return out;
  }
  function cloud(ctx, x, y, s) {
    ctx.beginPath();
    ctx.ellipse(x, y, s * 1.6, s * 0.6, 0, 0, TAU);
    ctx.ellipse(x - s * 0.8, y + s * 0.1, s * 0.8, s * 0.5, 0, 0, TAU);
    ctx.ellipse(x + s * 0.7, y - s * 0.18, s * 0.9, s * 0.55, 0, 0, TAU);
    ctx.fill();
  }
  function hill(ctx, W, H, baseY, amp, color, phase) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, H);
    for (var x = 0; x <= W + 20; x += 20) ctx.lineTo(x, baseY + Math.sin(x / W * 5 + phase) * amp);
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  }
  function stars(ctx, W, H, count, t, h) {
    var s = seeded('stars-' + h, count * 2);
    for (var i = 0; i < count; i++) {
      var x = s[i * 2] * W, y = s[i * 2 + 1] * H * h;
      var tw = 0.45 + 0.5 * Math.abs(Math.sin(t * 1.4 + i * 1.7));
      ctx.fillStyle = 'rgba(255, 247, 220, ' + tw + ')';
      var r = 0.8 + s[(i * 7) % s.length] * 1.8;
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    }
  }

  /* background: id, time t in seconds, width W, height H, fever bool */
  function drawBackground(ctx, W, H, id, t, fever) {
    var i, x, y;
    switch (id) {
      case 'night': {
        ctx.fillStyle = lin(ctx, 'night', 0, 0, 0, H, [[0, '#0A0E17'], [0.55, '#14213D'], [1, '#1E3A6E']]); ctx.fillRect(0, 0, W, H);
        stars(ctx, W, H, 46, t, 0.7);
        // moon
        ctx.fillStyle = '#FFF3C4'; ctx.beginPath(); ctx.arc(W * 0.2, H * 0.14, W * 0.09, 0, TAU); ctx.fill();
        ctx.fillStyle = '#14213D'; ctx.beginPath(); ctx.arc(W * 0.24, H * 0.12, W * 0.075, 0, TAU); ctx.fill();
        hill(ctx, W, H, H * 0.86, H * 0.03, '#0E1B33', t * 0.05);
        hill(ctx, W, H, H * 0.93, H * 0.025, '#16294A', t * 0.08 + 2);
        break;
      }
      case 'space': {
        ctx.fillStyle = lin(ctx, 'space', 0, 0, 0, H, [[0, '#060A14'], [0.5, '#0F2A5C'], [1, '#143C7C']]); ctx.fillRect(0, 0, W, H);
        stars(ctx, W, H, 60, t, 0.95);
        var px = W * 0.78, py = H * 0.16 + Math.sin(t * 0.4) * 6;
        ctx.save(); ctx.translate(px, py); ctx.rotate(-0.35);
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.75)'; ctx.lineWidth = W * 0.018;
        ctx.beginPath(); ctx.ellipse(0, 0, W * 0.16, W * 0.05, 0, 0, TAU); ctx.stroke();
        ctx.restore();
        var gg = ctx.createRadialGradient(px - W * 0.03, py - W * 0.03, W * 0.01, px, py, W * 0.1);
        gg.addColorStop(0, '#FDE68A'); gg.addColorStop(0.6, '#F59E0B'); gg.addColorStop(1, '#B45309');
        ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(px, py, W * 0.1, 0, TAU); ctx.fill();
        ctx.fillStyle = '#3B82F6'; ctx.beginPath(); ctx.arc(W * 0.18, H * 0.3 + Math.sin(t * 0.5 + 1) * 5, W * 0.045, 0, TAU); ctx.fill();
        ctx.fillStyle = '#10B981'; ctx.beginPath(); ctx.arc(W * 0.86, H * 0.48 + Math.sin(t * 0.3 + 2) * 6, W * 0.03, 0, TAU); ctx.fill();
        break;
      }
      case 'classroom': {
        ctx.fillStyle = lin(ctx, 'class', 0, 0, 0, H, [[0, '#F6E9CC'], [1, '#EED9B0']]); ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#D9B98A'; ctx.fillRect(0, H * 0.74, W, H * 0.26);
        ctx.fillStyle = 'rgba(20,33,61,0.08)'; ctx.fillRect(0, H * 0.74, W, 4);
        // chalkboard
        var bx = W * 0.14, by = H * 0.1, bw = W * 0.72, bh = H * 0.24;
        ctx.fillStyle = '#B97B3C'; roundRect(ctx, bx - 8, by - 8, bw + 16, bh + 16, 10); ctx.fill();
        ctx.fillStyle = '#2F6B52'; roundRect(ctx, bx, by, bw, bh, 6); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(bx + bw * 0.12, by + bh * 0.35); ctx.lineTo(bx + bw * 0.45, by + bh * 0.35); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(bx + bw * 0.12, by + bh * 0.62); ctx.lineTo(bx + bw * 0.34, by + bh * 0.62); ctx.stroke();
        ctx.beginPath(); ctx.arc(bx + bw * 0.72, by + bh * 0.5, bh * 0.2, 0, TAU); ctx.stroke();
        // window (left)
        ctx.fillStyle = '#BFE0FF'; roundRect(ctx, W * 0.04, H * 0.42, W * 0.2, H * 0.16, 8); ctx.fill();
        ctx.strokeStyle = '#8A5A2B'; ctx.lineWidth = 4; roundRect(ctx, W * 0.04, H * 0.42, W * 0.2, H * 0.16, 8); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(W * 0.14, H * 0.42); ctx.lineTo(W * 0.14, H * 0.58); ctx.stroke();
        ctx.fillStyle = '#fff'; cloud(ctx, W * 0.13 + (t * 3 % 20) - 10, H * 0.48, W * 0.025);
        break;
      }
      case 'garden': {
        ctx.fillStyle = lin(ctx, 'garden', 0, 0, 0, H, [[0, '#9AD5FF'], [0.6, '#DDF3FF'], [1, '#F7F1E3']]); ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        cloud(ctx, (W * 0.2 + t * 6) % (W * 1.3), H * 0.12, W * 0.05);
        cloud(ctx, (W * 0.7 + t * 4) % (W * 1.3), H * 0.2, W * 0.04);
        hill(ctx, W, H, H * 0.76, H * 0.035, '#8FCF73', 0.6);
        hill(ctx, W, H, H * 0.86, H * 0.025, '#6DB857', 1.8);
        // trees
        [[0.12, 0.72, 0.9], [0.88, 0.7, 1.05], [0.5, 0.68, 0.7]].forEach(function (tr) {
          x = W * tr[0]; y = H * tr[1];
          ctx.fillStyle = '#8A5A2B'; ctx.fillRect(x - W * 0.014, y, W * 0.028, H * 0.16);
          ctx.fillStyle = '#4E9A3D'; ctx.beginPath(); ctx.arc(x, y - W * 0.02, W * 0.07 * tr[2], 0, TAU); ctx.arc(x - W * 0.05 * tr[2], y + W * 0.015, W * 0.05 * tr[2], 0, TAU); ctx.arc(x + W * 0.05 * tr[2], y + W * 0.015, W * 0.05 * tr[2], 0, TAU); ctx.fill();
          ctx.fillStyle = '#7CC55F'; ctx.beginPath(); ctx.arc(x - W * 0.02, y - W * 0.045, W * 0.035 * tr[2], 0, TAU); ctx.fill();
        });
        // flowers
        var fs = seeded('flowers', 24);
        for (i = 0; i < 12; i++) {
          x = fs[i * 2] * W; y = H * (0.86 + fs[i * 2 + 1] * 0.1);
          ctx.fillStyle = i % 3 === 0 ? '#FB923C' : i % 3 === 1 ? '#FBBF24' : '#F472B6';
          ctx.beginPath(); ctx.arc(x, y, 4, 0, TAU); ctx.fill();
          ctx.fillStyle = '#166534'; ctx.fillRect(x - 1, y, 2, 9);
        }
        break;
      }
      case 'desert': {
        ctx.fillStyle = lin(ctx, 'desert', 0, 0, 0, H, [[0, '#FFD08A'], [0.45, '#FFE9C4'], [1, '#FFF6E0']]); ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = 'rgba(255, 240, 190, 0.9)'; ctx.beginPath(); ctx.arc(W * 0.24, H * 0.16, W * 0.11, 0, TAU); ctx.fill();
        ctx.fillStyle = '#F59E0B'; ctx.beginPath(); ctx.arc(W * 0.24, H * 0.16, W * 0.075, 0, TAU); ctx.fill();
        hill(ctx, W, H, H * 0.72, H * 0.04, '#F2C57C', 0.3);
        hill(ctx, W, H, H * 0.82, H * 0.045, '#E3A857', 1.6);
        hill(ctx, W, H, H * 0.92, H * 0.035, '#D18F3F', 2.9);
        // palm
        x = W * 0.82; y = H * 0.76;
        ctx.strokeStyle = '#8A5A2B'; ctx.lineWidth = W * 0.016; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x, y + H * 0.14); ctx.quadraticCurveTo(x - W * 0.02, y + H * 0.06, x, y); ctx.stroke();
        ctx.strokeStyle = '#2F8F4E'; ctx.lineWidth = W * 0.014;
        for (i = 0; i < 5; i++) {
          var ang = -Math.PI * 0.95 + i * Math.PI * 0.225;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.cos(ang) * W * 0.07, y + Math.sin(ang) * W * 0.07 - 8, x + Math.cos(ang) * W * 0.12, y + Math.sin(ang) * W * 0.08); ctx.stroke();
        }
        break;
      }
      default: { // day beach
        ctx.fillStyle = lin(ctx, 'beach', 0, 0, 0, H, [[0, '#63B8F5'], [0.45, '#BFE6FF'], [0.72, '#FFF3D6'], [1, '#FFF3D6']]); ctx.fillRect(0, 0, W, H);
        // sun
        ctx.fillStyle = 'rgba(255, 232, 150, 0.55)'; ctx.beginPath(); ctx.arc(W * 0.82, H * 0.11, W * 0.15, 0, TAU); ctx.fill();
        ctx.fillStyle = '#FFD45E'; ctx.beginPath(); ctx.arc(W * 0.82, H * 0.11, W * 0.085, 0, TAU); ctx.fill();
        // clouds drifting
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        cloud(ctx, (W * 0.25 + t * 5) % (W * 1.3), H * 0.1, W * 0.055);
        cloud(ctx, (W * 0.7 + t * 3) % (W * 1.3) + W * 0.1, H * 0.2, W * 0.04);
        cloud(ctx, (W * 1.05 + t * 4) % (W * 1.4), H * 0.06, W * 0.035);
        // sea
        var seaY = H * 0.71;
        ctx.fillStyle = lin(ctx, 'sea', 0, seaY, 0, H, [[0, '#2F8FD8'], [1, '#1D63B8']]);
        ctx.fillRect(0, seaY, W, H - seaY);
        ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
        for (i = 0; i < 4; i++) {
          var wy = seaY + 10 + i * (H * 0.03);
          ctx.beginPath();
          for (x = -10; x <= W + 10; x += 14) {
            var yy = wy + Math.sin(x * 0.035 + t * (1.4 + i * 0.3) + i) * 4;
            if (x === -10) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
          }
          ctx.globalAlpha = 0.5 - i * 0.08; ctx.stroke();
        }
        ctx.globalAlpha = 1;
        // sand strip
        ctx.fillStyle = '#F6E3B4'; ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, H * 0.9);
        for (x = 0; x <= W; x += 20) ctx.lineTo(x, H * 0.9 + Math.sin(x / W * 4 + 1) * 6);
        ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
        break;
      }
    }
    // fever: warm light overlay + speed lines at the edges
    if (fever) {
      var fg = ctx.createRadialGradient(W / 2, H * 0.55, W * 0.2, W / 2, H * 0.55, W * 0.9);
      fg.addColorStop(0, 'rgba(255, 236, 170, 0.0)'); fg.addColorStop(0.7, 'rgba(251, 146, 60, 0.18)'); fg.addColorStop(1, 'rgba(229, 72, 77, 0.34)');
      ctx.fillStyle = fg; ctx.fillRect(0, 0, W, H);
    }
  }

  window.BubbleArt = {
    FAMILY: FAMILY, SKINS: SKINS, GOLD: GOLD,
    drawBubble: drawBubble, drawParticles: drawParticles, drawBackground: drawBackground,
    layoutText: layoutText, familyFor: familyFor, resetCache: function () { gradCache = {}; }
  };
})();
