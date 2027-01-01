'use strict';
/* Rendering: Gelände, Gebäude, Einheiten, Effekte, Nebel, Minimap */

const CHUNK = 16; // Kacheln pro Terrain-Chunk

function hexRGB(h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }
function shade(h, f) {
  const c = hexRGB(h);
  return 'rgb(' + clamp(Math.round(c[0] * f), 0, 255) + ',' + clamp(Math.round(c[1] * f), 0, 255) + ',' + clamp(Math.round(c[2] * f), 0, 255) + ')';
}
function rgba(h, a) { const c = hexRGB(h); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }

/* Farbpalette nach dem Referenz-Spritesheet: dunkler Stahl, gelbe/orange Akzente, Tarngrün */
const PAL = { steel: '#6d7782', steelDk: '#434b54', steelLt: '#9aa5b0', gold: '#e3a81f', orange: '#d9792a', camo: '#5f7040', camoDk: '#3f4d2b', camoLt: '#7d8f52', glass: '#7fd6f0' };

function lg(c, x0, y0, x1, y1, stops) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  for (let i = 0; i < stops.length; i += 2) g.addColorStop(stops[i], stops[i + 1]);
  return g;
}
function rrPath(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
  c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
  c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
}

/* Quader: Oberseite oben, Frontfläche unten, mit Verlauf, Lichtkante und Nieten */
function box(c, x, y, w, h, ht, top, front, edge) {
  const ty = y - ht;
  c.fillStyle = lg(c, 0, y + h - ht, 0, y + h, [0, shade(front, 1.12), 0.55, front, 1, shade(front, 0.62)]);
  c.fillRect(x, y + h - ht, w, ht);
  c.fillStyle = lg(c, x, 0, x + w, 0, [0, 'rgba(255,255,255,0.10)', 0.5, 'rgba(0,0,0,0)', 1, 'rgba(0,0,0,0.22)']);
  c.fillRect(x, y + h - ht, w, ht);
  c.fillStyle = lg(c, x, ty, x + w * 0.7, ty + h, [0, shade(top, 1.16), 0.6, top, 1, shade(top, 0.86)]);
  c.fillRect(x, ty, w, h);
  c.strokeStyle = edge || 'rgba(8,10,12,0.65)'; c.lineWidth = 1;
  c.strokeRect(x + 0.5, ty + 0.5, w - 1, h - 1);
  c.beginPath(); c.moveTo(x + 0.5, ty + h); c.lineTo(x + 0.5, y + h - 0.5); c.lineTo(x + w - 0.5, y + h - 0.5); c.lineTo(x + w - 0.5, ty + h); c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.32)'; c.fillRect(x + 1, ty + 1, w - 2, 1);
  c.fillRect(x + 1, ty + 1, 1, h - 2);
  c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(x + 1, ty + h, w - 2, 1);
  c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(x + 1, y + h - 2, w - 2, 1);
}
function cyl(c, cx, cy, r, ht, top, side) {
  c.fillStyle = lg(c, cx - r, 0, cx + r, 0, [0, shade(side, 0.6), 0.3, shade(side, 1.18), 0.65, side, 1, shade(side, 0.55)]);
  c.fillRect(cx - r, cy - ht, r * 2, ht);
  c.beginPath(); c.ellipse(cx, cy, r, r * 0.55, 0, 0, Math.PI); c.fill();
  const tg = c.createRadialGradient(cx - r * 0.3, cy - ht - r * 0.2, 1, cx, cy - ht, r);
  tg.addColorStop(0, shade(top, 1.25)); tg.addColorStop(1, shade(top, 0.82));
  c.fillStyle = tg; c.beginPath(); c.ellipse(cx, cy - ht, r, r * 0.55, 0, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(8,10,12,0.55)'; c.lineWidth = 1; c.stroke();
  c.beginPath(); c.moveTo(cx - r, cy - ht); c.lineTo(cx - r, cy); c.ellipse(cx, cy, r, r * 0.55, 0, Math.PI, 0, true); c.lineTo(cx + r, cy - ht); c.stroke();
}
function shadowRect(c, x, y, w, h, ht) {
  c.fillStyle = 'rgba(0,0,0,0.2)';
  c.beginPath(); c.moveTo(x, y + h); c.lineTo(x + w, y + h); c.lineTo(x + w + ht * 0.8, y + h + ht * 0.4); c.lineTo(x + ht * 0.8, y + h + ht * 0.4); c.closePath(); c.fill();
  c.fillRect(x + 3, y + 4, w, h);
  c.fillStyle = 'rgba(0,0,0,0.16)'; c.fillRect(x + 6, y + 8, w + 2, h + 2);
}
function windows(c, x, y, w, n, col) {
  const sw = w / n;
  for (let i = 0; i < n; i++) {
    const wx = x + i * sw + sw * 0.15, ww = sw * 0.7;
    c.fillStyle = lg(c, 0, y, 0, y + 5, [0, shade(col || PAL.glass, 1.3), 1, shade(col || PAL.glass, 0.6)]);
    c.fillRect(wx, y, ww, 5);
    c.fillStyle = 'rgba(255,255,255,0.45)'; c.fillRect(wx, y, ww * 0.5, 1);
    c.strokeStyle = 'rgba(0,0,0,0.55)'; c.lineWidth = 1; c.strokeRect(wx + 0.5, y + 0.5, ww - 1, 4);
  }
}
/* Bodenplatte (Beton) mit Fase und Eckbolzen */
function pad(c, x, y, w, h, col) {
  c.fillStyle = lg(c, x, y, x + w, y + h, [0, shade(col || '#5b6068', 1.15), 1, shade(col || '#5b6068', 0.78)]);
  c.fillRect(x + 1, y + 1, w - 2, h - 2);
  c.strokeStyle = 'rgba(0,0,0,0.55)'; c.lineWidth = 1; c.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
  c.strokeStyle = 'rgba(255,255,255,0.18)'; c.strokeRect(x + 3.5, y + 3.5, w - 7, h - 7);
  c.strokeStyle = 'rgba(0,0,0,0.2)';
  for (let i = 1; i < w / TS; i++) { c.beginPath(); c.moveTo(x + i * TS + 0.5, y + 3); c.lineTo(x + i * TS + 0.5, y + h - 3); c.stroke(); }
  for (let i = 1; i < h / TS; i++) { c.beginPath(); c.moveTo(x + 3, y + i * TS + 0.5); c.lineTo(x + w - 3, y + i * TS + 0.5); c.stroke(); }
  c.fillStyle = 'rgba(0,0,0,0.5)';
  for (const p of [[6, 6], [w - 6, 6], [6, h - 6], [w - 6, h - 6]]) { c.beginPath(); c.arc(x + p[0], y + p[1], 1.4, 0, TAU); c.fill(); }
}
/* Warnstreifen (gelb/schwarz) */
function hazard(c, x, y, w, h) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.fillStyle = PAL.gold; c.fillRect(x, y, w, h);
  c.fillStyle = '#1c1f23';
  for (let i = -h; i < w + h; i += 8) { c.beginPath(); c.moveTo(x + i, y + h); c.lineTo(x + i + 4, y + h); c.lineTo(x + i + 4 + h, y); c.lineTo(x + i + h, y); c.fill(); }
  c.restore();
}
/* Zierstreifen: Gold-Linie mit Lichtkante und Teamfarbe */
function trim(c, x, y, w, col) {
  c.fillStyle = col || PAL.gold; c.fillRect(x, y, w, 2);
  c.fillStyle = 'rgba(255,255,255,0.4)'; c.fillRect(x, y, w, 1);
  c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(x, y + 2, w, 1);
}
function vent(c, x, y, w, h) {
  c.fillStyle = '#15181b'; c.fillRect(x, y, w, h);
  c.fillStyle = '#3a4047';
  for (let i = 1; i < h; i += 2) c.fillRect(x + 1, y + i, w - 2, 1);
  c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}
function crate(c, x, y, s, col) {
  c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(x + 2, y + s * 0.5 + 2, s, s * 0.6);
  box(c, x, y, s, s * 0.6, s * 0.5, shade(col, 1.1), col);
  c.strokeStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.moveTo(x + s * 0.5, y - s * 0.5); c.lineTo(x + s * 0.5, y + s * 0.6); c.stroke();
}
function dish(c, cx, cy, rx, ry, col) {
  const g = c.createRadialGradient(cx - rx * 0.3, cy - ry * 0.3, 1, cx, cy, Math.max(rx, ry));
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.7, col || '#cfd6dc'); g.addColorStop(1, '#7d868f');
  c.fillStyle = g; c.beginPath(); c.ellipse(cx, cy, Math.max(rx, 1), ry, 0, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(0,0,0,0.55)'; c.lineWidth = 1; c.stroke();
}
function blink(c, x, y, on, col) {
  if (on) { const g = c.createRadialGradient(x, y, 0, x, y, 6); g.addColorStop(0, rgba(col, 0.9)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, 6, 0, TAU); c.fill(); }
  c.fillStyle = on ? col : shade(col, 0.35); c.beginPath(); c.arc(x, y, 1.8, 0, TAU); c.fill();
}
function hpBar(c, x, y, w, h, f) {
  c.fillStyle = 'rgba(6,8,10,0.85)'; c.fillRect(x - 1.5, y - 1.5, w + 3, h + 3);
  c.fillStyle = lg(c, 0, y, 0, y + h, f > 0.6 ? [0, '#7dff8c', 1, '#1f9a3a'] : f > 0.3 ? [0, '#ffe066', 1, '#b8860b'] : [0, '#ff7a5c', 1, '#a31f10']);
  c.fillRect(x, y, w * f, h);
  c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(x, y, w * f, 1);
  c.strokeStyle = 'rgba(227,168,31,0.55)'; c.lineWidth = 1; c.strokeRect(x - 1.5, y - 1.5, w + 3, h + 3);
}
function flag(c, x, y, ht, col, t) {
  c.strokeStyle = '#1c1f23'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - ht); c.stroke();
  const w = Math.sin(t * 4) * 2;
  c.fillStyle = col; c.beginPath(); c.moveTo(x, y - ht); c.quadraticCurveTo(x + 7, y - ht - 3 + w, x + 14, y - ht + 1 + w); c.lineTo(x + 14, y - ht + 8 + w);
  c.quadraticCurveTo(x + 7, y - ht + 4 + w, x, y - ht + 9); c.fill();
  c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 1; c.stroke();
}

const BLD_DRAW = {
  hq(c, x, y, w, h, o) {
    pad(c, x + 1, y + 6, w - 2, h - 8, '#4b5159');
    shadowRect(c, x + 4, y + 10, w - 8, h - 14, 26);
    box(c, x + 4, y + 14, w - 8, h - 18, 16, '#7d8892', '#454e57');
    // Dachpaneele und Lüfter
    c.strokeStyle = 'rgba(0,0,0,0.22)'; c.lineWidth = 1;
    for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(x + 4 + i * (w - 8) / 6 + 0.5, y - 1); c.lineTo(x + 4 + i * (w - 8) / 6 + 0.5, y + h - 21); c.stroke(); }
    vent(c, x + w * 0.62, y + h * 0.6, 18, 8); vent(c, x + w * 0.8, y + h * 0.6, 18, 8);
    trim(c, x + 4, y + h - 21, w - 8, PAL.gold);
    windows(c, x + 10, y + h - 17, w * 0.48, 6);
    c.fillStyle = '#16191c'; c.fillRect(x + w * 0.66, y + h - 17, 20, 13); hazard(c, x + w * 0.66, y + h - 17, 20, 2);
    c.fillStyle = lg(c, 0, y + h - 7, 0, y + h - 4, [0, shade(o.team, 1.2), 1, shade(o.team, 0.7)]); c.fillRect(x + 4, y + h - 7, w - 8, 3);
    // Hubschrauberlandeplatz
    const hx = x + w * 0.74, hy = y + h * 0.35 - 14;
    c.fillStyle = '#2f353b'; c.beginPath(); c.arc(hx, hy, 15, 0, TAU); c.fill();
    c.strokeStyle = PAL.gold; c.lineWidth = 2; c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.8)'; c.font = 'bold 15px sans-serif'; c.textAlign = 'center'; c.fillText('H', hx, hy + 5);
    // Kommandoturm
    const tx = x + w * 0.2, ty = y + h * 0.3, tw = w * 0.38, th = h * 0.34;
    box(c, tx, ty, tw, th, 34, '#8a959f', '#4a535c');
    windows(c, tx + 3, ty + th - 30, tw - 6, 5);
    windows(c, tx + 3, ty + th - 20, tw - 6, 5, '#58b8e0');
    trim(c, tx, ty + th - 35, tw, PAL.gold);
    c.fillStyle = o.team; c.fillRect(tx, ty - 35, tw, 3);
    // Antenne und Radarschüssel
    c.strokeStyle = '#20252a'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(tx + tw * 0.2, ty - 34); c.lineTo(tx + tw * 0.2, ty - 64); c.stroke();
    c.lineWidth = 1; c.beginPath(); c.moveTo(tx + tw * 0.2 - 4, ty - 52); c.lineTo(tx + tw * 0.2 + 4, ty - 52); c.moveTo(tx + tw * 0.2 - 3, ty - 58); c.lineTo(tx + tw * 0.2 + 3, ty - 58); c.stroke();
    blink(c, tx + tw * 0.2, ty - 64, Math.sin(o.t * 5) > 0, '#ff3b3b');
    c.strokeStyle = '#3a4047'; c.lineWidth = 2; c.beginPath(); c.moveTo(tx + tw * 0.7, ty - 34); c.lineTo(tx + tw * 0.7, ty - 41); c.stroke();
    dish(c, tx + tw * 0.7, ty - 44, Math.abs(Math.cos(o.t * 1.2)) * 10 + 2, 8);
    flag(c, x + w - 12, y + h - 10, 46, o.team, o.t);
  },
  power(c, x, y, w, h, o) {
    pad(c, x + 1, y + 4, w - 2, h - 6, '#4b5159');
    shadowRect(c, x + 2, y + 2, w - 4, h - 4, 20);
    box(c, x + 3, y + h * 0.55, w - 6, h * 0.4, 8, '#7a858f', '#454e57');
    trim(c, x + 3, y + h * 0.55 + h * 0.4 - 9, w - 6, PAL.gold);
    vent(c, x + w * 0.62, y + h * 0.72, 12, 5);
    for (let i = 0; i < 2; i++) {
      const cx = x + w * (0.28 + i * 0.44);
      cyl(c, cx, y + h * 0.62, w * 0.2, 26, '#8f9aa4', '#69747e');
      c.fillStyle = PAL.gold; c.fillRect(cx - w * 0.2, y + h * 0.62 - 20, w * 0.4, 2);
      c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(cx - w * 0.2, y + h * 0.62 - 22, w * 0.4, 1);
      c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(cx, y + h * 0.62 - 26, w * 0.13, w * 0.07, 0, 0, TAU); c.fill();
    }
    // Dampf
    for (let i = 0; i < 3; i++) {
      const ph = (o.t * 0.7 + i / 3) % 1;
      c.fillStyle = 'rgba(235,238,240,' + (0.5 * (1 - ph)) + ')';
      c.beginPath(); c.arc(x + w * 0.28 + (i % 2) * w * 0.44 + Math.sin(ph * 5 + i) * 3, y + h * 0.62 - 28 - ph * 26, 5 + ph * 8, 0, TAU); c.fill();
    }
    // Blitz-Emblem auf Warnschild
    c.fillStyle = '#1c1f23'; c.fillRect(x + w * 0.4, y + h * 0.77, w * 0.2, h * 0.19);
    c.fillStyle = '#ffd24a'; c.beginPath(); c.moveTo(x + w * 0.5, y + h * 0.78); c.lineTo(x + w * 0.45, y + h * 0.87); c.lineTo(x + w * 0.49, y + h * 0.87); c.lineTo(x + w * 0.47, y + h * 0.95); c.lineTo(x + w * 0.56, y + h * 0.84); c.lineTo(x + w * 0.51, y + h * 0.84); c.fill();
    c.fillStyle = o.team; c.fillRect(x + 3, y + h - 5, w - 6, 3);
  },
  mine(c, x, y, w, h, o) {
    pad(c, x + 1, y + 1, w - 2, h - 2, '#454a50');
    c.strokeStyle = PAL.gold; c.lineWidth = 2; c.setLineDash([8, 6]); c.strokeRect(x + 6, y + 6, w - 12, h - 12); c.setLineDash([]);
    shadowRect(c, x + 8, y + h * 0.3, w * 0.4, h * 0.5, 40);
    // Container-Schuppen
    box(c, x + w * 0.64, y + h * 0.22, w * 0.3, h * 0.14, 10, '#3e6fa0', '#2c4f75');
    c.fillStyle = 'rgba(255,255,255,0.18)'; for (let i = 1; i < 6; i++) c.fillRect(x + w * 0.64 + i * w * 0.05, y + h * 0.22 - 9, 1, 10 + h * 0.14);
    // Förderband
    c.fillStyle = '#17191c'; c.fillRect(x + w * 0.45, y + h * 0.55, w * 0.45, 10);
    c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(x + w * 0.45, y + h * 0.55, w * 0.45, 1);
    c.strokeStyle = '#6b737b'; c.lineWidth = 2;
    const off = o.active ? (o.t * 20) % 8 : 0;
    for (let i = -1; i < 7; i++) { const lx = x + w * 0.45 + i * 8 + off; if (lx > x + w * 0.45 && lx < x + w * 0.9) { c.beginPath(); c.moveTo(lx, y + h * 0.55 + 1); c.lineTo(lx, y + h * 0.55 + 9); c.stroke(); } }
    // Erzhaufen mit Facetten
    for (let i = 0; i < 6; i++) {
      const ox = x + w * 0.78 + (i % 3) * 6 - 6, oy = y + h * 0.4 + Math.floor(i / 3) * 6, r = 6 - (i % 2);
      c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(ox + 2, oy + 3, r, r * 0.6, 0, 0, TAU); c.fill();
      c.fillStyle = i % 2 ? '#8e99a5' : '#717c88'; c.beginPath(); c.moveTo(ox - r, oy + 1); c.lineTo(ox - r * 0.4, oy - r); c.lineTo(ox + r * 0.7, oy - r * 0.7); c.lineTo(ox + r, oy + 1); c.lineTo(ox, oy + r * 0.6); c.fill();
      c.fillStyle = '#c3ccd6'; c.beginPath(); c.moveTo(ox - r * 0.4, oy - r); c.lineTo(ox + r * 0.7, oy - r * 0.7); c.lineTo(ox, oy - r * 0.1); c.fill();
    }
    c.fillStyle = o.team; c.fillRect(x + w * 0.5, y + h - 12, 22, 5);
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(x + w * 0.5, y + h - 12, 22, 1);
    // Fördergerüst und Seilscheibe liegen vor den übrigen Anlagenteilen.
    const bx = x + w * 0.3, by = y + h * 0.8, wheelY = by - 66;
    c.fillStyle = '#171a1d'; c.beginPath(); c.ellipse(bx, by, 18, 7, 0, 0, TAU); c.fill();
    c.fillStyle = '#8d979f'; c.fillRect(bx - 7, by - 8, 14, 8);
    c.strokeStyle = '#1b2024'; c.lineWidth = 7; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(bx - 20, by + 2); c.lineTo(bx - 9, wheelY - 2); c.lineTo(bx + 9, wheelY - 2); c.lineTo(bx + 20, by + 2); c.stroke();
    c.strokeStyle = '#d6a52d'; c.lineWidth = 4; c.stroke();
    c.strokeStyle = '#22282c'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(bx - 16, by - 17); c.lineTo(bx + 13, by - 39); c.moveTo(bx + 16, by - 17); c.lineTo(bx - 13, by - 39);
    c.moveTo(bx - 13, by - 39); c.lineTo(bx + 10, by - 58); c.moveTo(bx + 13, by - 39); c.lineTo(bx - 10, by - 58); c.stroke();
    c.strokeStyle = '#f1c44e'; c.lineWidth = 1.5; c.stroke();
    c.strokeStyle = '#c9d0d4'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(bx + 7, wheelY + 1); c.lineTo(bx + 7, by - 7); c.stroke();
    c.fillStyle = '#23282c'; c.beginPath(); c.arc(bx, wheelY, 12, 0, TAU); c.fill();
    c.save(); c.translate(bx, wheelY); c.rotate(o.active ? o.t * 3 : 0);
    c.strokeStyle = '#f3c64b'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 9, 0, TAU);
    c.moveTo(-9, 0); c.lineTo(9, 0); c.moveTo(0, -9); c.lineTo(0, 9); c.stroke();
    c.fillStyle = '#e5e9e9'; c.beginPath(); c.arc(0, 0, 2.5, 0, TAU); c.fill(); c.restore();
  },
  refinery(c, x, y, w, h, o) {
    pad(c, x + 1, y + 1, w - 2, h - 2, '#464b50');
    shadowRect(c, x, y, w, h, 24);
    cyl(c, x + w * 0.27, y + h * 0.72, w * 0.19, 26, '#d4d6d0', '#9aa0a2');
    cyl(c, x + w * 0.7, y + h * 0.7, w * 0.17, 22, '#d9d3c0', '#a39d8a');
    c.fillStyle = o.team; c.fillRect(x + w * 0.27 - w * 0.19, y + h * 0.72 - 10, w * 0.38, 3);
    trim(c, x + w * 0.7 - w * 0.17, y + h * 0.7 - 5, w * 0.34, PAL.orange);
    // Rohre mit Flanschen
    c.lineJoin = 'round';
    c.strokeStyle = '#2a2e33'; c.lineWidth = 6;
    c.beginPath(); c.moveTo(x + w * 0.27, y + h * 0.5); c.lineTo(x + w * 0.27, y + h * 0.3); c.lineTo(x + w * 0.7, y + h * 0.3); c.lineTo(x + w * 0.7, y + h * 0.45); c.stroke();
    c.strokeStyle = '#8a5a2a'; c.lineWidth = 4; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1; c.stroke();
    c.fillStyle = PAL.gold;
    for (const p of [[0.27, 0.4], [0.45, 0.3], [0.6, 0.3], [0.7, 0.38]]) c.fillRect(x + w * p[0] - 4, y + h * p[1] - 2, 8, 4);
    // Fackel
    const fx = x + w * 0.86, fy = y + h * 0.5;
    c.strokeStyle = '#2b3036'; c.lineWidth = 3; c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx, fy - 46); c.stroke();
    const fl = 8 + Math.sin(o.t * 14) * 3 + (o.active ? 4 : 0);
    const gr = c.createRadialGradient(fx, fy - 52, 1, fx, fy - 52, fl);
    gr.addColorStop(0, '#fff6c0'); gr.addColorStop(0.5, '#ff9a1a'); gr.addColorStop(1, 'rgba(255,60,0,0)');
    c.fillStyle = gr; c.beginPath(); c.arc(fx, fy - 52, fl, 0, TAU); c.fill();
    // Ölpumpe
    c.save(); c.translate(x + w * 0.5, y + h * 0.9);
    c.fillStyle = lg(c, 0, -6, 0, 0, [0, '#f0be3a', 1, '#9a6e10']); c.fillRect(-14, -6, 28, 6);
    c.rotate(o.active ? Math.sin(o.t * 2.5) * 0.25 : 0);
    c.fillStyle = '#2b3036'; c.fillRect(-18, -14, 34, 4); c.fillStyle = PAL.gold; c.fillRect(-18, -14, 34, 1); c.restore();
  },
  barracks(c, x, y, w, h, o) {
    shadowRect(c, x + 2, y + 6, w - 4, h - 8, 18);
    box(c, x + 2, y + 10, w - 4, h - 14, 14, '#69794a', '#3f4a2e');
    // Dach mit Tarnflecken und Rippen
    c.save(); c.beginPath(); c.rect(x + 2, y - 4, w - 4, h - 14); c.clip();
    c.fillStyle = 'rgba(40,52,28,0.45)';
    for (let i = 0; i < 7; i++) { c.beginPath(); c.ellipse(x + 10 + i * 13, y + 6 + (i % 3) * 8, 9, 5, 0.4, 0, TAU); c.fill(); }
    c.fillStyle = 'rgba(160,180,110,0.25)';
    for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(x + 18 + i * 17, y + 14 + (i % 2) * 8, 6, 3, -0.3, 0, TAU); c.fill(); }
    c.fillStyle = 'rgba(0,0,0,0.2)';
    for (let i = 0; i < 6; i++) c.fillRect(x + 4, y - 4 + i * 8, w - 8, 2);
    c.restore();
    trim(c, x + 2, y + h - 15, w - 4, PAL.gold);
    // Tür und Fenster
    c.fillStyle = '#1b2016'; c.fillRect(x + w * 0.4, y + h - 18, w * 0.2, 14);
    hazard(c, x + w * 0.4, y + h - 18, w * 0.2, 2);
    windows(c, x + 8, y + h - 13, w * 0.3, 3, '#cfe6a0'); windows(c, x + w * 0.64, y + h - 13, w * 0.3, 3, '#cfe6a0');
    c.fillStyle = o.team; c.fillRect(x + 2, y + h - 5, w - 4, 3);
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(x + 2, y + h - 5, w - 4, 1);
    // Sandsäcke
    for (let i = 0; i < 4; i++) {
      const sx = x + w * 0.4 + i * 8;
      c.fillStyle = lg(c, 0, y + h - 2, 0, y + h + 4, [0, '#d2c294', 1, '#8f8058']); c.beginPath(); c.ellipse(sx, y + h + 1, 5, 3, 0, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 1; c.stroke();
    }
    flag(c, x + w - 8, y + h - 8, 30, o.team, o.t);
  },
  factory(c, x, y, w, h, o) {
    pad(c, x + 1, y + h * 0.3, w - 2, h * 0.7, '#4b5057');
    shadowRect(c, x + 2, y + 6, w - 4, h - 8, 24);
    box(c, x + 2, y + 12, w - 4, h - 16, 22, '#7e8994', '#444c55');
    // Sägezahndach
    for (let i = 0; i < 7; i++) {
      const sx = x + 6 + i * ((w - 12) / 7);
      c.fillStyle = lg(c, sx, 0, sx + 12, 0, [0, '#a0abb6', 1, '#5f6a75']); c.fillRect(sx, y - 8, (w - 12) / 7 - 2, h - 20);
      c.fillStyle = PAL.glass; c.fillRect(sx + (w - 12) / 7 - 5, y - 8, 2, h - 20);
    }
    vent(c, x + w * 0.5, y - 6, 16, 8);
    trim(c, x + 2, y + h - 11, w - 4, PAL.gold);
    // Hallentor mit Rippen
    c.fillStyle = '#16191c'; c.fillRect(x + w * 0.25, y + h - 26, w * 0.5, 22);
    c.fillStyle = lg(c, 0, y + h - 26, 0, y + h - 4, [0, '#59616a', 1, '#2d3238']);
    for (let i = 0; i < 5; i++) c.fillRect(x + w * 0.25 + 1, y + h - 25 + i * 4.4, w * 0.5 - 2, 3);
    hazard(c, x + w * 0.25, y + h - 29, w * 0.5, 3);
    c.fillStyle = lg(c, 0, y + h - 5, 0, y + h - 2, [0, shade(o.team, 1.2), 1, shade(o.team, 0.7)]); c.fillRect(x + 2, y + h - 5, w - 4, 3);
    // Schornstein mit Rauch
    cyl(c, x + w * 0.85, y + h * 0.35, 6, 34, '#7a6a60', '#54463e');
    c.fillStyle = PAL.orange; c.fillRect(x + w * 0.85 - 6, y + h * 0.35 - 36, 12, 2);
    for (let i = 0; i < 3; i++) {
      const ph = (o.t * 0.5 + i / 3) % 1;
      c.fillStyle = 'rgba(70,72,76,' + (0.5 * (1 - ph)) + ')';
      c.beginPath(); c.arc(x + w * 0.85 + ph * 14, y + h * 0.35 - 40 - ph * 30, 5 + ph * 8, 0, TAU); c.fill();
    }
    // Kran
    c.strokeStyle = '#2b3036'; c.lineWidth = 4.5;
    c.beginPath(); c.moveTo(x + w * 0.12, y + h - 12); c.lineTo(x + w * 0.12, y - 24); c.lineTo(x + w * 0.4, y - 24); c.stroke();
    c.strokeStyle = PAL.gold; c.lineWidth = 2.5; c.stroke();
    c.strokeStyle = '#d0d5da'; c.lineWidth = 1; c.beginPath(); c.moveTo(x + w * 0.36, y - 24); c.lineTo(x + w * 0.36, y - 8 + Math.sin(o.t) * 3); c.stroke();
    c.fillStyle = '#2b3036'; c.fillRect(x + w * 0.36 - 2, y - 9 + Math.sin(o.t) * 3, 4, 4);
  },
  lab(c, x, y, w, h, o) {
    pad(c, x + 2, y + 8, w - 4, h - 10, '#4b5159');
    shadowRect(c, x + 4, y + 6, w - 8, h - 10, 20);
    box(c, x + 4, y + 14, w - 8, h - 18, 14, '#bcc6d0', '#7f8a96');
    trim(c, x + 4, y + h - 15, w - 8, PAL.gold);
    windows(c, x + 10, y + h - 13, w - 20, 5, '#58d6f2');
    c.fillStyle = o.team; c.fillRect(x + 4, y + h - 8, w - 8, 3);
    const cx = x + w / 2, cy = y + h * 0.32;
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(cx + 6, cy + 18, 24, 11, 0, 0, TAU); c.fill();
    c.fillStyle = '#4f5964'; c.beginPath(); c.ellipse(cx, cy + 6, 26, 9, 0, 0, TAU); c.fill();
    const gr = c.createRadialGradient(cx - 8, cy - 14, 2, cx, cy - 4, 26);
    gr.addColorStop(0, '#e4fdff'); gr.addColorStop(0.5, '#4fc0e6'); gr.addColorStop(1, '#1d566f');
    c.fillStyle = gr; c.beginPath(); c.arc(cx, cy - 4, 24, Math.PI, TAU); c.lineTo(cx + 24, cy + 6); c.lineTo(cx - 24, cy + 6); c.fill();
    c.strokeStyle = 'rgba(10,30,40,0.55)'; c.lineWidth = 1; c.stroke();
    c.beginPath(); c.moveTo(cx, cy - 28); c.lineTo(cx, cy + 6); c.moveTo(cx - 17, cy - 21); c.quadraticCurveTo(cx - 10, cy - 4, cx - 12, cy + 6); c.moveTo(cx + 17, cy - 21); c.quadraticCurveTo(cx + 10, cy - 4, cx + 12, cy + 6); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.4)'; c.beginPath(); c.ellipse(cx - 9, cy - 16, 6, 3, -0.6, 0, TAU); c.fill();
    const pulse = 0.5 + 0.5 * Math.sin(o.t * 3);
    c.fillStyle = 'rgba(160,255,255,' + (0.25 + pulse * 0.35) + ')'; c.beginPath(); c.arc(cx, cy - 6, 8 + pulse * 3, 0, TAU); c.fill();
    c.strokeStyle = '#2b3036'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + w - 14, y + h * 0.5); c.lineTo(x + w - 14, y + h * 0.1); c.stroke();
    blink(c, x + w - 14, y + h * 0.1, Math.sin(o.t * 4) > 0, '#38ff9a');
  },
  turret_mg(c, x, y, w, h, o) {
    const cx = x + w / 2, cy = y + h / 2;
    c.fillStyle = 'rgba(0,0,0,0.28)'; c.beginPath(); c.ellipse(cx + 3, cy + 4, 15, 12, 0, 0, TAU); c.fill();
    // Sandsack-Ring
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU, sx = cx + Math.cos(a) * 12, sy = cy + Math.sin(a) * 12;
      c.fillStyle = lg(c, sx, sy - 3, sx, sy + 3, [0, '#d8c898', 1, '#8d7e56']);
      c.beginPath(); c.ellipse(sx, sy, 4.4, 3, a + Math.PI / 2, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 1; c.stroke();
    }
    c.fillStyle = '#3b434b'; c.beginPath(); c.arc(cx, cy, 8.5, 0, TAU); c.fill();
    c.save(); c.translate(cx, cy); c.rotate(o.ang);
    c.fillStyle = '#20252a'; c.fillRect(2, -2, 16 - o.recoil * 3, 4);
    c.fillStyle = '#4a545e'; c.fillRect(2, -2, 16 - o.recoil * 3, 1);
    c.fillStyle = '#12151a'; c.fillRect(15 - o.recoil * 3, -3, 4, 6);
    c.fillStyle = lg(c, -6, -6, 6, 6, [0, '#7a8a54', 1, '#445030']); c.beginPath(); c.arc(0, 0, 7, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.55)'; c.lineWidth = 1; c.stroke();
    c.fillStyle = o.team; c.fillRect(-5, -2, 4, 4);
    c.restore();
  },
  turret_cannon(c, x, y, w, h, o) {
    const cx = x + w / 2, cy = y + h / 2;
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(cx + 4, cy + 6, 28, 23, 0, 0, TAU); c.fill();
    const oct = (r, ry) => { c.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.39; c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * ry); } c.closePath(); };
    oct(29, 27); c.fillStyle = '#2b3036'; c.fill();
    oct(27, 25); c.fillStyle = lg(c, cx - 26, cy - 26, cx + 26, cy + 26, [0, '#a4aeb8', 1, '#586470']); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.6)'; c.lineWidth = 1.5; c.stroke();
    oct(22, 20); c.strokeStyle = PAL.gold; c.lineWidth = 1.5; c.stroke();
    c.fillStyle = 'rgba(0,0,0,0.5)';
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.39; c.beginPath(); c.arc(cx + Math.cos(a) * 24, cy + Math.sin(a) * 22, 1.3, 0, TAU); c.fill(); }
    c.save(); c.translate(cx, cy); c.rotate(o.ang);
    c.fillStyle = '#20252a'; c.fillRect(6, -4, 30 - o.recoil * 7, 8);
    c.fillStyle = '#4a545e'; c.fillRect(6, -4, 30 - o.recoil * 7, 2);
    c.fillStyle = '#12151a'; c.fillRect(31 - o.recoil * 7, -6, 7, 12);
    c.fillStyle = '#4a545e'; c.fillRect(31 - o.recoil * 7, -6, 7, 1.5);
    c.fillStyle = lg(c, -12, -12, 12, 12, [0, '#82925a', 0.6, '#5c6a40', 1, '#3b4630']); c.beginPath(); c.arc(0, 0, 13.5, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.6)'; c.lineWidth = 1.5; c.stroke();
    c.fillStyle = '#2c3320'; c.beginPath(); c.arc(-3, -4, 3.2, 0, TAU); c.fill();
    c.fillStyle = o.team; c.fillRect(-9, -3, 6, 6);
    c.restore();
  },
  radar(c, x, y, w, h, o) {
    pad(c, x + 3, y + 14, w - 6, h - 16, '#4b5159');
    shadowRect(c, x + 4, y + 8, w - 8, h - 12, 18);
    box(c, x + 6, y + 18, w - 12, h - 22, 12, '#a1abb5', '#5e6873');
    trim(c, x + 6, y + h - 17, w - 12, PAL.gold);
    c.fillStyle = o.team; c.fillRect(x + 6, y + h - 7, w - 12, 3);
    const cx = x + w / 2, cy = y + h * 0.3;
    c.strokeStyle = '#2b3036'; c.lineWidth = 4; c.beginPath(); c.moveTo(cx, cy + 8); c.lineTo(cx, cy - 10); c.stroke();
    const ang = o.t * (o.active === false ? 0 : 1.4);
    c.save(); c.translate(cx, cy - 12); c.scale(Math.abs(Math.cos(ang)) * 0.8 + 0.2, 1);
    dish(c, 0, 0, 18, 13, '#e4e8ec');
    c.strokeStyle = '#6b737b'; c.lineWidth = 1; c.beginPath(); c.ellipse(0, 0, 11, 8, 0, 0, TAU); c.stroke();
    c.strokeStyle = '#2b3036'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -13); c.stroke();
    c.fillStyle = '#d33'; c.beginPath(); c.arc(0, -13, 2, 0, TAU); c.fill();
    c.restore();
  },
  repair(c, x, y, w, h, o) {
    pad(c, x + 1, y + 1, w - 2, h - 2, '#52575d');
    c.strokeStyle = PAL.gold; c.lineWidth = 3; c.setLineDash([10, 8]); c.strokeRect(x + 7, y + 7, w - 14, h - 14); c.setLineDash([]);
    c.strokeStyle = 'rgba(255,255,255,0.4)'; c.lineWidth = 2; c.strokeRect(x + w * 0.25, y + h * 0.3, w * 0.5, h * 0.45);
    // Portalkran
    for (const sx of [x + 8, x + w - 8]) { c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(sx - 1, y + 8, 8, h - 14); }
    c.strokeStyle = '#2b3036'; c.lineWidth = 6;
    c.beginPath(); c.moveTo(x + 8, y + h - 8); c.lineTo(x + 8, y + 6); c.lineTo(x + w - 8, y + 6); c.lineTo(x + w - 8, y + h - 8); c.stroke();
    c.strokeStyle = PAL.gold; c.lineWidth = 3.5; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.4)'; c.lineWidth = 1; c.stroke();
    const ax = x + w / 2 + Math.sin(o.t * 1.6) * (o.active ? w * 0.22 : 0);
    c.fillStyle = '#2b3036'; c.fillRect(ax - 4, y + 3, 8, 6);
    c.strokeStyle = '#d0d5da'; c.lineWidth = 2; c.beginPath(); c.moveTo(ax, y + 9); c.lineTo(ax, y + 22); c.stroke();
    c.fillStyle = o.active ? '#7dffb0' : '#8b939b'; c.beginPath(); c.arc(ax, y + 24, 4, 0, TAU); c.fill();
    c.fillStyle = o.team; c.fillRect(x + 2, y + h - 6, w - 4, 3);
    c.strokeStyle = '#f2f2f2'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + w * 0.5 - 8, y + h * 0.58); c.lineTo(x + w * 0.5 + 8, y + h * 0.58); c.moveTo(x + w * 0.5, y + h * 0.58 - 8); c.lineTo(x + w * 0.5, y + h * 0.58 + 8); c.stroke();
  },
  airfield(c, x, y, w, h, o) {
    c.fillStyle = lg(c, x, y, x + w, y + h, [0, '#5d6665', 1, '#3f4746']); c.fillRect(x + 2, y + 2, w - 4, h - 4);
    c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = 1; c.strokeRect(x + 2.5, y + 2.5, w - 5, h - 5);
    c.strokeStyle = '#ecdc84'; c.lineWidth = 2; c.setLineDash([8, 6]); c.strokeRect(x + 6, y + 6, w - 12, h - 12); c.setLineDash([]);
    for (let i = 0; i < 4; i++) {
      const px = x + w * (0.25 + (i % 2) * 0.5), py = y + h * (0.38 + Math.floor(i / 2) * 0.4);
      c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.arc(px, py, w * 0.13, 0, TAU); c.fill();
      c.strokeStyle = '#e8e8dc'; c.lineWidth = 2; c.beginPath(); c.arc(px, py, w * 0.13, 0, TAU); c.stroke();
      c.fillStyle = '#f2f2ea'; c.font = 'bold 16px sans-serif'; c.textAlign = 'center'; c.fillText('H', px, py + 5);
    }
    shadowRect(c, x + 5, y + 6, w - 10, h * 0.16, 15);
    box(c, x + 5, y + 6, w - 10, h * 0.16, 15, '#8d9a94', '#4d5852');
    hazard(c, x + 5, y + 6 + h * 0.16 - 3, w - 10, 3);
    windows(c, x + 10, y + 6 + h * 0.16 - 12, w - 20, 6);
    c.fillStyle = o.team; c.fillRect(x + 5, y + h - 6, w - 10, 3);
  },
  flak(c, x, y, w, h, o) {
    BLD_DRAW.turret_cannon(c, x, y, w, h, o);
    c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(o.ang);
    c.fillStyle = '#15191c'; c.fillRect(4, -9, 29, 4); c.fillRect(4, 5, 29, 4);
    c.fillStyle = '#58626c'; c.fillRect(4, -9, 29, 1); c.fillRect(4, 5, 29, 1);
    c.fillStyle = PAL.gold; c.fillRect(28, -9, 5, 4); c.fillRect(28, 5, 5, 4);
    c.fillStyle = '#dde2e6'; c.fillRect(-6, -2, 8, 4); c.restore();
  },
  missile_defense(c, x, y, w, h, o) {
    pad(c, x + 2, y + 2, w - 4, h - 4, '#4b5159');
    c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(o.ang);
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(-14, -16, 32, 38);
    c.fillStyle = lg(c, 0, -18, 0, 18, [0, '#62734f', 1, '#3b4630']); c.fillRect(-16, -18, 30, 36);
    c.strokeStyle = 'rgba(0,0,0,0.6)'; c.lineWidth = 1; c.strokeRect(-15.5, -17.5, 29, 35);
    for (let i = 0; i < 3; i++) {
      const my = -14 + i * 10;
      c.fillStyle = '#2b3036'; c.fillRect(-6, my - 1, 28, 8);
      c.fillStyle = lg(c, 0, my, 0, my + 6, [0, '#f0f2f4', 1, '#a9b1b8']); c.fillRect(-5, my, 24, 6);
      c.fillStyle = '#d9582f'; c.beginPath(); c.moveTo(19, my); c.lineTo(24, my + 3); c.lineTo(19, my + 6); c.fill();
      c.fillStyle = PAL.gold; c.fillRect(8, my, 2, 6);
    }
    c.fillStyle = o.team; c.fillRect(-14, -4, 5, 8); c.restore();
  },
  military_hq(c, x, y, w, h, o) {
    BLD_DRAW.hq(c, x, y, w, h, o);
    c.fillStyle = '#f0d26c'; c.font = 'bold 22px sans-serif'; c.textAlign = 'center'; c.fillText('★', x + w * 0.73, y + h * 0.7);
  },
  workshop(c, x, y, w, h, o) {
    BLD_DRAW.repair(c, x, y, w, h, o);
    c.fillStyle = '#d9a21b'; c.font = 'bold 19px sans-serif'; c.textAlign = 'center'; c.fillText('W', x + w * 0.5, y + h * 0.85);
  },
  comms(c, x, y, w, h, o) {
    BLD_DRAW.radar(c, x, y, w, h, o);
    c.strokeStyle = '#d9a21b'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + w * 0.25, y + h * 0.45); c.lineTo(x + w * 0.25, y - 25); c.stroke();
    c.strokeStyle = '#bceaff'; c.lineWidth = 2; c.beginPath(); c.arc(x + w * 0.25, y - 22, 8, Math.PI, 0); c.stroke();
  },
  artillery_post(c, x, y, w, h, o) {
    c.fillStyle = '#776d50'; c.fillRect(x + 3, y + 3, w - 6, h - 6);
    BLD_DRAW.turret_cannon(c, x, y, w, h, o);
    c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(o.ang);
    c.fillStyle = '#343a35'; c.fillRect(8, -5, w * 0.48, 10); c.fillStyle = '#555f51'; c.fillRect(w * 0.42, -7, 9, 14); c.restore();
  },
  hospital(c, x, y, w, h, o) {
    BLD_DRAW.barracks(c, x, y, w, h, o);
    c.fillStyle = '#eee'; c.fillRect(x + w * 0.38, y + h * 0.18 - 14, w * 0.24, h * 0.35);
    c.fillStyle = '#c33'; c.fillRect(x + w * 0.47, y + h * 0.2 - 14, w * 0.06, h * 0.3); c.fillRect(x + w * 0.4, y + h * 0.3 - 14, w * 0.2, h * 0.1);
  },
  ammo_factory(c, x, y, w, h, o) {
    BLD_DRAW.factory(c, x, y, w, h, o);
    c.fillStyle = '#e5c25b'; c.font = 'bold 18px sans-serif'; c.textAlign = 'center'; c.fillText('AMMO', x + w / 2, y + h * 0.5);
  }
};

/* Einheiten-Sprites (zeigen nach rechts, Rotation erfolgt außen) */
function track(c, x, y, len, wd, anim, moving) {
  rrPath(c, x - len / 2, y - wd / 2, len, wd, wd * 0.45);
  c.fillStyle = lg(c, 0, y - wd / 2, 0, y + wd / 2, [0, '#3a3f44', 0.5, '#1a1d20', 1, '#0d0f11']); c.fill();
  c.strokeStyle = '#050607'; c.lineWidth = 1; c.stroke();
  const off = moving ? (anim * 4) % 4 : 0;
  c.strokeStyle = 'rgba(120,128,136,0.55)'; c.lineWidth = 1; c.beginPath();
  for (let i = -len / 2 + 3 + off; i < len / 2 - 2; i += 4) { c.moveTo(x + i, y - wd / 2 + 1); c.lineTo(x + i, y + wd / 2 - 1); }
  c.stroke();
  const n = Math.max(3, Math.floor(len / 9)), r = wd * 0.3;
  for (let i = 0; i < n; i++) {
    const wx = x - len / 2 + len * (i + 0.5) / n;
    c.fillStyle = '#5a636b'; c.beginPath(); c.arc(wx, y, r, 0, TAU); c.fill();
    c.fillStyle = '#9aa4ad'; c.beginPath(); c.arc(wx - 0.4, y - 0.4, r * 0.45, 0, TAU); c.fill();
  }
}
function wheel(c, x, y, r) {
  c.fillStyle = '#101214'; c.beginPath(); c.ellipse(x, y, r, r * 0.6, 0, 0, TAU); c.fill();
  c.fillStyle = '#6b737b'; c.beginPath(); c.ellipse(x, y, r * 0.45, r * 0.3, 0, 0, TAU); c.fill();
}
const CAMO_BLOBS = [[-11, -4, 6, 3.2, 0.3], [3, 5, 7, 3, -0.4], [-3, -6, 5, 2.4, 0.1], [11, -1, 5, 3, 0.6], [-15, 3, 5, 2.8, -0.2], [7, -5, 4, 2, 0.2], [-6, 2, 3, 2, 0.5], [13, 5, 3, 1.8, 0]];
/* Tarnflecken; der Aufrufer muss den Clip-Bereich gesetzt haben */
function camoBlobs(c, base, sc) {
  const s = sc || 1;
  c.globalAlpha = 0.75; c.fillStyle = shade(base, 0.6);
  for (let i = 0; i < 5; i++) { const b = CAMO_BLOBS[i]; c.beginPath(); c.ellipse(b[0] * s, b[1] * s, b[2] * s, b[3] * s, b[4], 0, TAU); c.fill(); }
  c.fillStyle = shade(base, 1.3);
  for (let i = 5; i < 8; i++) { const b = CAMO_BLOBS[i]; c.beginPath(); c.ellipse(b[0] * s, b[1] * s, b[2] * s, b[3] * s, b[4], 0, TAU); c.fill(); }
  c.globalAlpha = 1;
}
/* Wanne füllen: Verlauf, Tarnmuster, Kontur */
function hullFill(c, pathFn, base, ext, sc) {
  pathFn(); c.fillStyle = lg(c, 0, -ext, 0, ext, [0, shade(base, 1.22), 0.5, base, 1, shade(base, 0.7)]); c.fill();
  c.save(); pathFn(); c.clip(); camoBlobs(c, base, sc); c.restore();
  pathFn(); c.strokeStyle = 'rgba(8,12,6,0.85)'; c.lineWidth = 1.2; c.stroke();
}
function hatch(c, x, y, r, col) {
  c.fillStyle = shade(col, 0.55); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  c.fillStyle = shade(col, 1.05); c.beginPath(); c.arc(x - r * 0.15, y - r * 0.15, r * 0.7, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(0,0,0,0.6)'; c.lineWidth = 0.8; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
}
function barrel(c, x, len, th, recoil, brake) {
  const l = len - recoil;
  c.fillStyle = lg(c, 0, -th / 2, 0, th / 2, [0, '#5b646d', 0.4, '#2b3036', 1, '#101316']); c.fillRect(x, -th / 2, l, th);
  c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(x, -th / 2, l, 0.8);
  if (brake) { c.fillStyle = '#15181b'; c.fillRect(x + l - 4, -th / 2 - 1.2, 5, th + 2.4); c.fillStyle = '#3a4147'; c.fillRect(x + l - 4, -th / 2 - 1.2, 5, 0.8); }
}

const SKIN = '#d9ad84';
function soldier(c, o, k) {
  const sw = o.moving ? Math.sin(o.anim * 6) * 3 : 0;
  c.fillStyle = '#15150f'; c.beginPath(); c.ellipse(-1 + sw, -3.4, 3.2, 1.9, 0, 0, TAU); c.ellipse(-1 - sw, 3.4, 3.2, 1.9, 0, 0, TAU); c.fill();
  if (k.pack) { c.fillStyle = shade(k.pack, 1); rrPath(c, -8.5, -3.8, 5.5, 7.6, 1.6); c.fill(); c.strokeStyle = 'rgba(0,0,0,0.55)'; c.lineWidth = 0.8; c.stroke(); }
  const tg = c.createRadialGradient(-1, -2.5, 1, 0, 0, 7.5); tg.addColorStop(0, shade(k.body, 1.35)); tg.addColorStop(1, shade(k.body, 0.65));
  c.fillStyle = tg; c.beginPath(); c.ellipse(0, 0, 4.7, 6.8, 0, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(0,0,0,0.65)'; c.lineWidth = 0.9; c.stroke();
  c.save(); c.beginPath(); c.ellipse(0, 0, 4.7, 6.8, 0, 0, TAU); c.clip();
  if (k.camo !== false) {
    c.globalAlpha = 0.65; c.fillStyle = shade(k.body, 0.5);
    c.beginPath(); c.ellipse(-2, -3, 2.6, 1.7, 0.4, 0, TAU); c.ellipse(2, 3.5, 2.4, 1.5, -0.3, 0, TAU); c.ellipse(1, -5, 1.8, 1.2, 0, 0, TAU); c.fill();
    c.fillStyle = shade(k.body, 1.35); c.beginPath(); c.ellipse(-1, 3, 1.8, 1.1, 0.2, 0, TAU); c.fill(); c.globalAlpha = 1;
  }
  c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(1.6, -6.8, 1.1, 13.6); c.fillRect(-0.8, -6.8, 1, 13.6);
  c.restore();
  c.fillStyle = o.team; c.fillRect(-3.4, -6.6, 2.6, 2.1); c.fillRect(-3.4, 4.5, 2.6, 2.1);
  const hands = k.weapon(c, o) || [[5, 3.4], [9, 2]];
  c.strokeStyle = shade(k.body, 0.85); c.lineWidth = 2.1; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, -4.8); c.lineTo(hands[1][0], hands[1][1]); c.moveTo(0, 4.8); c.lineTo(hands[0][0], hands[0][1]); c.stroke(); c.lineCap = 'butt';
  c.fillStyle = SKIN; c.beginPath(); c.arc(hands[0][0], hands[0][1], 1.5, 0, TAU); c.arc(hands[1][0], hands[1][1], 1.5, 0, TAU); c.fill();
  if (k.ghillie) {
    c.fillStyle = k.ghillie; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(-4 + (i % 4) * 2.6, -5 + i * 1.3, 1.7, 0, TAU); c.fill(); }
  }
  const hg = c.createRadialGradient(0, -1.3, 0.5, 1, 0, 4.4); hg.addColorStop(0, shade(k.helmet, 1.4)); hg.addColorStop(1, shade(k.helmet, 0.65));
  c.fillStyle = hg; c.beginPath(); c.arc(1, 0, 4, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(0,0,0,0.7)'; c.lineWidth = 0.9; c.stroke();
  c.strokeStyle = o.team; c.lineWidth = 1.3; c.beginPath(); c.arc(1, 0, 3.8, -0.9, 0.9); c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.ellipse(0.2, -1.6, 1.4, 0.8, 0, 0, TAU); c.fill();
  if (k.cross) { c.fillStyle = '#d63a3a'; c.fillRect(0.2, -0.5, 3.4, 1); c.fillRect(1.4, -1.7, 1, 3.4); }
}
const UNIT_DRAW = {
  helicopter(c, o) {
    const medic = o.type === 'medic_heli', heavy = o.type === 'heavy_heli';
    const body = medic ? '#cbd3ca' : heavy ? '#505d3d' : '#687b4b';
    c.fillStyle = '#303630'; c.fillRect(-28, -2, 22, 4);
    c.fillStyle = body; c.fillRect(-31, -8, 5, 16);
    c.fillStyle = body; c.beginPath(); c.ellipse(0, 0, heavy ? 19 : 16, heavy ? 8 : 7, 0, 0, TAU); c.fill();
    c.strokeStyle = '#202721'; c.lineWidth = 1.5; c.stroke();
    c.fillStyle = '#6ab5d0'; c.beginPath(); c.ellipse(10, 0, 5, 5, 0, 0, TAU); c.fill();
    c.fillStyle = o.team; c.fillRect(-8, -5, 5, 10);
    c.strokeStyle = '#202721'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(-12, -9); c.lineTo(13, -9); c.moveTo(-12, 9); c.lineTo(13, 9); c.stroke();
    if (medic) {
      c.fillStyle = '#df3939'; c.fillRect(-4, -1.5, 7, 3); c.fillRect(-2, -3.5, 3, 7);
    } else {
      c.fillStyle = '#303630'; c.fillRect(-4, -12, 10, 3); c.fillRect(-4, 9, 10, 3);
    }
    c.save(); c.rotate((o.anim || 0) * 2);
    c.strokeStyle = 'rgba(25,30,27,0.65)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(-23, 0); c.lineTo(23, 0); c.moveTo(0, -23); c.lineTo(0, 23); c.stroke();
    c.restore();
    c.fillStyle = '#d9dfd7'; c.beginPath(); c.arc(0, 0, 2, 0, TAU); c.fill();
  },
  rifle(c, o) {
    soldier(c, o, { body: '#5b6b3d', helmet: '#4a5a32', pack: '#3c4a2a', weapon(c, o) {
      const r = o.recoil * 2;
      c.strokeStyle = '#17171a'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-1, 3.8); c.lineTo(13 - r, 1.6); c.stroke();
      c.strokeStyle = '#5d646b'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(4, 2.9); c.lineTo(12.5 - r, 1.2); c.stroke();
      c.fillStyle = '#2a2a22'; c.fillRect(5, 3.2, 1.6, 2.6);
      return [[4.5, 3.3], [8.5, 2.3]];
    } });
  },
  mg(c, o) {
    soldier(c, o, { body: '#4d5b36', helmet: '#3f4b2b', pack: '#6a6a3c', weapon(c, o) {
      const r = o.recoil * 2;
      c.fillStyle = '#c8b02a'; c.fillRect(-4, 4.6, 4, 2.4);
      c.strokeStyle = '#121214'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 3.4); c.lineTo(15 - r, 1.6); c.stroke();
      c.strokeStyle = '#5d646b'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(4, 2.7); c.lineTo(14 - r, 1.1); c.stroke();
      c.lineWidth = 1; c.strokeStyle = '#121214'; c.beginPath(); c.moveTo(11, 1.7); c.lineTo(13.5, -3); c.moveTo(11, 1.7); c.lineTo(13.5, 6); c.stroke();
      c.strokeStyle = '#d8b83a'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, 5); c.quadraticCurveTo(2, 7, 5, 4); c.stroke();
      return [[5, 3.4], [9, 2.2]];
    } });
  },
  at(c, o) {
    soldier(c, o, { body: '#5e5a3a', helmet: '#4b4a30', pack: '#3d4a2c', weapon(c, o) {
      c.fillStyle = lg(c, 0, -1.5, 0, 2.5, [0, '#58683c', 1, '#2d3820']); c.fillRect(-12 + o.recoil * 2, -1.8, 21, 4.2);
      c.fillStyle = '#1b1b1d'; c.beginPath(); c.moveTo(8, -3.2); c.lineTo(13.5, -4.8); c.lineTo(13.5, 6.4); c.lineTo(8, 4.8); c.fill();
      c.fillStyle = PAL.gold; c.fillRect(-1, -1.8, 1.2, 4.2);
      c.fillStyle = '#d9582f'; c.beginPath(); c.arc(13, 0.8, 1.4, 0, TAU); c.fill();
      return [[3.5, 3.8], [6.5, 2.4]];
    } });
  },
  sniper(c, o) {
    soldier(c, o, { body: '#3d5232', helmet: '#34452b', pack: '#34452b', ghillie: '#506f3c', weapon(c, o) {
      c.strokeStyle = '#141416'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 3.2); c.lineTo(21 - o.recoil * 3, 1.6); c.stroke();
      c.strokeStyle = '#59616a'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(5, 2.6); c.lineTo(20, 1.3); c.stroke();
      c.fillStyle = '#17181b'; c.fillRect(6.5, -0.6, 6, 3.2); c.fillStyle = '#6ab7d8'; c.fillRect(6.5, -0.6, 1.2, 3.2); c.fillRect(11.3, -0.6, 1.2, 3.2);
      return [[4.5, 3], [9, 2.2]];
    } });
  },
  medic(c, o) {
    soldier(c, o, { body: '#dfe2dc', helmet: '#f1f2ee', pack: '#c8cbc2', camo: false, cross: true, weapon(c, o) {
      c.fillStyle = '#efefe8'; rrPath(c, -9, -4, 6, 8, 1.4); c.fill(); c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = 0.8; c.stroke();
      c.fillStyle = '#d63a3a'; c.fillRect(-7.2, -0.7, 3, 1.4); c.fillRect(-6.4, -1.8, 1.4, 3.6);
      return [[4, 3.4], [4, -3.4]];
    } });
  },
  worker(c, o) {
    wheel(c, -8, -9.5, 3.8); wheel(c, -8, 9.5, 3.8); wheel(c, 7, -9.5, 3.8); wheel(c, 7, 9.5, 3.8);
    c.fillStyle = lg(c, 0, -7, 0, 7, [0, '#f0c640', 0.5, '#d1a21c', 1, '#8a6a10']); rrPath(c, -14, -7.5, 20, 15, 1.5); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.7)'; c.lineWidth = 1; c.stroke();
    c.fillStyle = '#1c1f23'; c.fillRect(-12, -5, 15, 10); c.fillStyle = '#34393f'; c.fillRect(-12, -5, 15, 1.5);
    c.fillStyle = o.team; c.fillRect(-10, -1.5, 14, 3);
    c.fillStyle = lg(c, 6, 0, 14, 0, [0, '#e6e8e4', 1, '#a8aea8']); rrPath(c, 6, -6.5, 8.5, 13, 2); c.fill(); c.strokeStyle = 'rgba(0,0,0,0.6)'; c.stroke();
    c.fillStyle = lg(c, 0, -5, 0, 5, [0, '#aee6f8', 1, '#3f8fb0']); c.fillRect(10, -5, 3.2, 10);
    c.fillStyle = '#ff9a1a'; c.beginPath(); c.arc(8, 0, 1.5, 0, TAU); c.fill();
    // Greifarm
    const swing = o.gather ? Math.sin(o.anim * 6) * 0.3 : 0;
    c.save(); c.translate(-14, 0); c.rotate(swing);
    c.strokeStyle = '#1c1f23'; c.lineWidth = 3.5; c.beginPath(); c.moveTo(0, 0); c.lineTo(-8, 0); c.stroke();
    c.strokeStyle = '#7a828a'; c.lineWidth = 1.5; c.stroke();
    c.fillStyle = '#2b3036'; c.beginPath(); c.moveTo(-8, -4.5); c.lineTo(-13.5, 0); c.lineTo(-8, 4.5); c.fill();
    c.restore();
    if (o.carry > 0) {
      const cr = 3 + o.carry / 18, m = o.carryType === 'oil';
      c.fillStyle = m ? '#15151a' : '#9aa5b0'; c.beginPath(); c.arc(-5, 0, cr, 0, TAU); c.fill();
      c.fillStyle = m ? '#6c5ea0' : '#dfe6ee'; c.beginPath(); c.arc(-5.8, -0.8, cr * 0.35, 0, TAU); c.fill();
    }
  },
  jeep(c, o) {
    wheel(c, -8.5, -9.5, 3.8); wheel(c, -8.5, 9.5, 3.8); wheel(c, 8.5, -9.5, 3.8); wheel(c, 8.5, 9.5, 3.8);
    hullFill(c, () => { c.beginPath(); c.moveTo(-13, -7); c.lineTo(11, -6.5); c.lineTo(15, -3); c.lineTo(15, 3); c.lineTo(11, 6.5); c.lineTo(-13, 7); c.closePath(); }, '#66773f', 8, 0.8);
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(-12, -5, 11, 10);
    c.fillStyle = '#3d4a2b'; c.fillRect(-12, -5, 11, 1.2); c.fillRect(-12, 3.8, 11, 1.2);
    c.fillStyle = lg(c, 0, -5, 0, 5, [0, '#b5eafa', 1, '#3f8fb0']); c.fillRect(2.5, -5.5, 3, 11);
    c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(2.5, -5.5, 1, 4);
    c.strokeStyle = '#1c1f23'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-4, -5); c.lineTo(-4, 5); c.stroke();
    c.fillStyle = o.team; c.fillRect(-11, -1.5, 6, 3);
    c.fillStyle = '#1c1f23'; c.beginPath(); c.arc(-14, 0, 2.6, 0, TAU); c.fill();
    c.strokeStyle = '#121214'; c.lineWidth = 2; c.beginPath(); c.moveTo(-7, 0); c.lineTo(12 - o.recoil * 2, 0); c.stroke();
    c.fillStyle = '#2b3036'; c.beginPath(); c.arc(-7, 0, 3, 0, TAU); c.fill(); c.fillStyle = '#6b737b'; c.beginPath(); c.arc(-7, 0, 1.3, 0, TAU); c.fill();
  },
  apc(c, o) {
    track(c, 0, -11, 32, 6.5, o.anim, o.moving); track(c, 0, 11, 32, 6.5, o.anim, o.moving);
    hullFill(c, () => { c.beginPath(); c.moveTo(-15, -8); c.lineTo(10, -8); c.lineTo(17, -4); c.lineTo(17, 4); c.lineTo(10, 8); c.lineTo(-15, 8); c.closePath(); }, '#66773f', 9, 1);
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(-13, -6, 14, 12);
    c.strokeStyle = 'rgba(255,255,255,0.2)'; c.lineWidth = 0.8; c.strokeRect(-12.5, -5.5, 13, 11);
    hatch(c, -6, -2.5, 2.2, '#58663a'); hatch(c, -6, 2.5, 2.2, '#58663a');
    c.fillStyle = o.team; c.fillRect(-14, -1.5, 3, 3);
    c.fillStyle = lg(c, 0, -5, 0, 5, [0, '#4a525a', 1, '#1c1f23']); c.beginPath(); c.arc(5, 0, 4.8, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.7)'; c.lineWidth = 1; c.stroke();
    c.fillStyle = '#7a828a'; c.beginPath(); c.arc(4.4, -1, 1.6, 0, TAU); c.fill();
    c.save(); c.translate(5, 0); barrel(c, 0, 12 - o.recoil * 2, 2.6, 0, false); c.restore();
    if (o.cargo) { c.fillStyle = '#f0f0f0'; for (let i = 0; i < o.cargo; i++) { c.beginPath(); c.arc(-11 + i * 2.6, 0, 1.2, 0, TAU); c.fill(); } }
  },
  medium(c, o) {
    track(c, 0, -10.5, 35, 7.5, o.anim, o.moving); track(c, 0, 10.5, 35, 7.5, o.anim, o.moving);
    hullFill(c, () => { c.beginPath(); c.moveTo(-17, -8); c.lineTo(13, -8); c.lineTo(19, -4); c.lineTo(19, 4); c.lineTo(13, 8); c.lineTo(-17, 8); c.closePath(); }, '#66773f', 9, 1.05);
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(-16, -3, 8, 6);
    c.fillStyle = '#1c1f23'; c.fillRect(-17, -5, 1.5, 3); c.fillRect(-17, 2, 1.5, 3);
    c.save(); c.rotate(o.tdiff);
    barrel(c, 6, 17, 4.2, o.recoil * 5, true);
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(0.5, 1, 11, 8.5, 0, 0, TAU); c.fill();
    c.fillStyle = lg(c, -10, -8, 10, 8, [0, '#8a9c58', 0.55, '#5f7040', 1, '#3e4b2a']);
    c.beginPath(); c.moveTo(-11, -6); c.lineTo(5, -8.5); c.lineTo(11, -4); c.lineTo(11, 4); c.lineTo(5, 8.5); c.lineTo(-11, 6); c.closePath(); c.fill();
    c.save(); c.clip(); camoBlobs(c, '#66773f', 0.8); c.restore();
    c.strokeStyle = 'rgba(8,12,6,0.85)'; c.lineWidth = 1.2; c.stroke();
    c.fillStyle = o.team; c.fillRect(-9.5, -1.5, 5, 3);
    hatch(c, -3, -3.2, 2.6, '#58663a');
    c.strokeStyle = '#1c1f23'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-6, 4.5); c.lineTo(-12, 7); c.stroke();
    c.fillStyle = '#2b3036'; c.fillRect(7, -8, 2, 3); c.fillRect(7, 5, 2, 3);
    c.restore();
  },
  heavy(c, o) {
    track(c, 0, -13.5, 43, 9.5, o.anim, o.moving); track(c, 0, 13.5, 43, 9.5, o.anim, o.moving);
    hullFill(c, () => { c.beginPath(); c.moveTo(-21, -10); c.lineTo(17, -10); c.lineTo(24, -5); c.lineTo(24, 5); c.lineTo(17, 10); c.lineTo(-21, 10); c.closePath(); }, '#586a3a', 11, 1.25);
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(-20, -3, 9, 6);
    c.fillStyle = '#1c1f23'; c.fillRect(-21, -7, 1.6, 4); c.fillRect(-21, 3, 1.6, 4);
    c.fillStyle = PAL.gold; c.fillRect(20, -1, 3, 2);
    c.save(); c.rotate(o.tdiff);
    for (const by of [-3.3, 3.3]) { c.save(); c.translate(0, by); barrel(c, 8, 22, 3.2, o.recoil * 6, true); c.restore(); }
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(0.5, 1, 15, 10, 0, 0, TAU); c.fill();
    c.fillStyle = lg(c, -14, -9, 12, 9, [0, '#7c9054', 0.55, '#4f5e33', 1, '#334022']);
    c.beginPath(); c.moveTo(-15, -9); c.lineTo(8, -9.5); c.lineTo(15, -4); c.lineTo(15, 4); c.lineTo(8, 9.5); c.lineTo(-15, 9); c.closePath(); c.fill();
    c.save(); c.clip(); camoBlobs(c, '#586a3a', 1); c.restore();
    c.strokeStyle = 'rgba(8,12,6,0.9)'; c.lineWidth = 1.4; c.stroke();
    c.fillStyle = o.team; c.fillRect(-12, -2, 8, 4);
    hatch(c, -4, -5, 3, '#4a5830'); hatch(c, -4, 5, 2.4, '#4a5830');
    c.fillStyle = '#2b3036'; c.fillRect(8, -9.5, 2.5, 3.5); c.fillRect(8, 6, 2.5, 3.5);
    c.restore();
  },
  artillery(c, o) {
    track(c, 0, -10.5, 37, 7.5, o.anim, o.moving); track(c, 0, 10.5, 37, 7.5, o.anim, o.moving);
    hullFill(c, () => { c.beginPath(); c.rect(-18, -8, 34, 16); }, '#7a7a4c', 9, 1.1);
    c.fillStyle = '#34342a'; c.fillRect(-20, -8, 3, 16); c.fillStyle = PAL.gold; c.fillRect(-20, -8, 3, 1.5);
    c.save(); c.rotate(o.tdiff);
    barrel(c, -2, 31, 5, o.recoil * 9, false);
    c.fillStyle = '#15181b'; c.fillRect(26 - o.recoil * 9, -4, 6, 8); c.fillStyle = '#3a4147'; c.fillRect(26 - o.recoil * 9, -4, 6, 1);
    c.fillStyle = '#4a4a34'; c.fillRect(8 - o.recoil * 3, -3.5, 6, 7);
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(-2.5, 1, 9.5, 8.5, 0, 0, TAU); c.fill();
    c.fillStyle = lg(c, -10, -8, 8, 8, [0, '#8a8a58', 1, '#4f4f36']); c.beginPath(); c.ellipse(-3, 0, 9, 8, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(8,12,6,0.85)'; c.lineWidth = 1.2; c.stroke();
    hatch(c, -6, -3, 2.3, '#6b6b44');
    c.fillStyle = o.team; c.fillRect(-9, -1.5, 5, 3);
    c.restore();
  }
};

class Renderer {
  constructor(canvas, game) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d');
    this.cam = { x: 0, y: 0, zoom: 1 };
    this.chunks = new Map();
    this.iconCache = {};
    this.quality = 'high';
    this.setGame(game);
    this.dpr = 1;
    this.resize();
  }

  setGame(g) {
    this.g = g;
    this.chunks.clear();
    this.iconCache = {};
    if (!g) return;
    this.fogCanvas = document.createElement('canvas');
    this.fogCanvas.width = g.W; this.fogCanvas.height = g.H;
    this.fogCtx = this.fogCanvas.getContext('2d');
    this.fogImg = this.fogCtx.createImageData(g.W, g.H);
    this.buildMiniBase();
    this.nodeSeen = {};
  }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, this.quality === 'low' ? 1 : this.quality === 'medium' ? 1.5 : 2);
    this.vw = window.innerWidth; this.vh = window.innerHeight;
    this.canvas.width = Math.floor(this.vw * this.dpr); this.canvas.height = Math.floor(this.vh * this.dpr);
    this.canvas.style.width = this.vw + 'px'; this.canvas.style.height = this.vh + 'px';
    const cs = getComputedStyle(document.documentElement);
    const px = n => parseFloat(cs.getPropertyValue(n)) || 0;
    this.view = { x0: px('--lw'), y0: px('--th'), x1: this.vw - px('--rw'), y1: this.vh - px('--bh') };
    if (!document.getElementById('hud').classList.contains('hidden')) {
      const top = document.getElementById('topbar').getBoundingClientRect();
      const bottom = document.getElementById('bottompanel').getBoundingClientRect();
      const touchbar = document.getElementById('touchbar').getBoundingClientRect();
      this.view.y0 = top.bottom;
      this.view.y1 = touchbar.height ? touchbar.top : bottom.top;
    }
  }

  clampCam() {
    const g = this.g, c = this.cam;
    const pad = 160;
    const vw = this.vw / c.zoom, vh = this.vh / c.zoom;
    const mw = g.W * TS, mh = g.H * TS;
    c.x = vw > mw + pad * 2 ? (mw - vw) / 2 : clamp(c.x, -pad, mw - vw + pad);
    c.y = vh > mh + pad * 2 ? (mh - vh) / 2 : clamp(c.y, -pad, mh - vh + pad);
  }
  centerOn(x, y) {
    const v = this.view;
    this.cam.x = x - (v.x0 + v.x1) / 2 / this.cam.zoom; this.cam.y = y - (v.y0 + v.y1) / 2 / this.cam.zoom;
    this.clampCam();
  }
  toWorld(sx, sy) { return { x: sx / this.cam.zoom + this.cam.x, y: sy / this.cam.zoom + this.cam.y }; }
  toScreen(wx, wy) { return { x: (wx - this.cam.x) * this.cam.zoom, y: (wy - this.cam.y) * this.cam.zoom }; }

  /* ---------- Gelände ---------- */
  getChunk(cx, cy) {
    const key = cx + ',' + cy;
    let ch = this.chunks.get(key);
    if (!ch) { ch = this.renderChunk(cx, cy); this.chunks.set(key, ch); }
    return ch;
  }

  groundColor(t, tx, ty) {
    const n = hash2(Math.floor(tx * 8), Math.floor(ty * 8), 5), m = vnoise(tx / 5, ty / 5, 3), m2 = vnoise(tx * 1.7, ty * 1.7, 9);
    switch (t) {
      case T.GRASS: return 'rgb(' + Math.round(68 + m * 24 + m2 * 10 + n * 5) + ',' + Math.round(108 + m * 30 + m2 * 12 + n * 6) + ',' + Math.round(50 + m * 12 + m2 * 4) + ')';
      case T.FOREST: return 'rgb(' + Math.round(50 + m * 14 + m2 * 5) + ',' + Math.round(82 + m * 20 + m2 * 7) + ',' + Math.round(40 + m * 8) + ')';
      case T.DIRT: return 'rgb(' + Math.round(126 + m * 26 + m2 * 12 + n * 5) + ',' + Math.round(98 + m * 20 + m2 * 9 + n * 4) + ',' + Math.round(64 + m * 12 + m2 * 5) + ')';
      case T.ROAD: return 'rgb(' + Math.round(106 + n * 8 + m2 * 6) + ',' + Math.round(101 + n * 8 + m2 * 6) + ',' + Math.round(90 + n * 6 + m2 * 5) + ')';
      case T.SAND: return 'rgb(' + Math.round(202 + n * 8 + m2 * 8) + ',' + Math.round(186 + n * 7 + m2 * 8) + ',' + Math.round(130 + n * 7 + m2 * 6) + ')';
      case T.ROCK: return 'rgb(' + Math.round(86 + n * 8 + m2 * 8) + ',' + Math.round(86 + n * 8 + m2 * 8) + ',' + Math.round(82 + n * 8 + m2 * 8) + ')';
      default: return 'rgb(' + Math.round(26 + m * 16) + ',' + Math.round(84 + m * 30) + ',' + Math.round(128 + m * 34) + ')';
    }
  }

  renderChunk(cx, cy) {
    const g = this.g, map = g.map, seed = map.seed;
    const cv = document.createElement('canvas');
    cv.width = CHUNK * TS; cv.height = CHUNK * TS;
    const c = cv.getContext('2d');
    const x0 = cx * CHUNK, y0 = cy * CHUNK;
    const tileAt = (x, y) => (x < 0 || y < 0 || x >= map.W || y >= map.H) ? T.ROCK : map.tiles[y * map.W + x];
    for (let ty = y0; ty < y0 + CHUNK; ty++) for (let tx = x0; tx < x0 + CHUNK; tx++) {
      if (tx >= map.W || ty >= map.H) continue;
      const t = tileAt(tx, ty);
      const px = (tx - x0) * TS, py = (ty - y0) * TS;
      for (let sj = 0; sj < 8; sj++) for (let si = 0; si < 8; si++) {
        c.fillStyle = this.groundColor(t, tx + si / 8, ty + sj / 8);
        c.fillRect(px + si * 4, py + sj * 4, 4, 4);
      }
      const n = hash2(tx, ty, seed);
      if (t === T.GRASS || t === T.FOREST) {
        for (let i = 0; i < 8; i++) {
          const gx = px + hash2(tx * 7 + i, ty, seed) * TS, gy = py + hash2(tx, ty * 7 + i, seed) * TS + 3;
          c.strokeStyle = i % 2 ? 'rgba(26,62,20,0.5)' : 'rgba(160,210,96,0.32)'; c.lineWidth = 1;
          c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx + (i % 3) - 1, gy - 3 - (i % 2) * 2); c.stroke();
        }
        if (t === T.GRASS) {
          if (n > 0.6) {
            const bx = px + n * 500 % 24 + 4, by = py + n * 900 % 22 + 6;
            c.fillStyle = 'rgba(30,70,22,0.45)'; c.beginPath(); c.ellipse(bx, by + 1, 5, 2.4, 0, 0, TAU); c.fill();
            c.strokeStyle = 'rgba(70,130,44,0.9)'; c.lineWidth = 1.2;
            for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(bx + k, by); c.lineTo(bx + k * 1.6, by - 5 + Math.abs(k)); c.stroke(); }
          }
          if (n > 0.9) { c.fillStyle = n > 0.95 ? '#f2e66b' : '#f4f4f4'; c.fillRect(px + n * 300 % 28 + 2, py + n * 700 % 26 + 2, 2, 2); }
          else if (n < 0.06) { c.fillStyle = 'rgba(120,118,108,0.85)'; c.beginPath(); c.ellipse(px + n * 400 % 26 + 3, py + n * 800 % 24 + 4, 2.2, 1.5, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(px + n * 400 % 26 + 2, py + n * 800 % 24 + 3, 1.5, 1); }
        }
      } else if (t === T.DIRT) {
        c.fillStyle = 'rgba(60,40,20,0.25)';
        for (let i = 0; i < 5; i++) c.fillRect(px + hash2(tx * 3 + i, ty, seed) * TS, py + hash2(tx, ty * 3 + i, seed) * TS, 2, 2);
        for (let i = 0; i < 3; i++) {
          const sx = px + hash2(tx * 5 + i, ty, seed + 1) * (TS - 4) + 2, sy = py + hash2(tx, ty * 5 + i, seed + 1) * (TS - 4) + 2;
          c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(sx + 0.8, sy + 1, 2.4, 1.6, 0, 0, TAU); c.fill();
          c.fillStyle = 'rgba(190,165,130,0.8)'; c.beginPath(); c.ellipse(sx, sy, 2.2, 1.5, 0, 0, TAU); c.fill();
        }
        if (n > 0.7) { c.strokeStyle = 'rgba(50,32,16,0.3)'; c.lineWidth = 1; c.beginPath(); const cx0 = px + n * 400 % 20 + 4, cy0 = py + n * 600 % 20 + 4; c.moveTo(cx0, cy0); c.lineTo(cx0 + 5, cy0 + 3); c.lineTo(cx0 + 4, cy0 + 8); c.stroke(); }
      } else if (t === T.ROAD) {
        const rd = (dx, dy) => tileAt(tx + dx, ty + dy) === T.ROAD;
        const nU = rd(0, -1), nD = rd(0, 1), nL = rd(-1, 0), nR = rd(1, 0);
        c.fillStyle = 'rgba(0,0,0,0.12)';
        for (let i = 0; i < 6; i++) c.fillRect(px + hash2(tx * 3 + i, ty, seed) * TS, py + hash2(tx, ty * 3 + i, seed) * TS, 2, 2);
        c.fillStyle = 'rgba(255,255,255,0.08)';
        for (let i = 0; i < 4; i++) c.fillRect(px + hash2(tx * 5 + i, ty, seed + 1) * TS, py + hash2(tx, ty * 5 + i, seed + 1) * TS, 3, 1);
        // Randstein und Schotter an Seiten ohne Straße
        const edge = (ex, ey, ew, eh) => { c.fillStyle = 'rgba(40,36,30,0.38)'; c.fillRect(ex, ey, ew, eh); };
        const open = (dx, dy) => { const q = tileAt(tx + dx, ty + dy); return q !== T.ROAD && q !== T.WATER; };
        if (open(0, -1)) { edge(px, py, TS, 3); c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(px, py + 3, TS, 1); }
        if (open(0, 1)) { edge(px, py + TS - 3, TS, 3); c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(px, py + TS - 4, TS, 1); }
        if (open(-1, 0)) { edge(px, py, 3, TS); c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(px + 3, py, 1, TS); }
        if (open(1, 0)) { edge(px + TS - 3, py, 3, TS); c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(px + TS - 4, py, 1, TS); }
        // gestrichelte Mittellinie auf geraden Abschnitten
        c.fillStyle = 'rgba(232,206,96,0.75)';
        if (nL && nR && !nU && !nD) c.fillRect(px + 9, py + TS / 2 - 1, 14, 2);
        else if (nU && nD && !nL && !nR) c.fillRect(px + TS / 2 - 1, py + 9, 2, 14);
      } else if (t === T.SAND) {
        c.strokeStyle = 'rgba(150,120,70,0.35)'; c.lineWidth = 1;
        for (let i = 0; i < 3; i++) {
          const sx = px + hash2(tx * 3 + i, ty, seed) * (TS - 12), sy = py + hash2(tx, ty * 3 + i, seed) * (TS - 4) + 2;
          c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(sx + 6, sy - 2.5, sx + 12, sy); c.stroke();
        }
        c.fillStyle = 'rgba(255,245,210,0.25)';
        for (let i = 0; i < 3; i++) c.fillRect(px + hash2(tx * 9 + i, ty, seed) * TS, py + hash2(tx, ty * 9 + i, seed) * TS, 1.5, 1.5);
      } else if (t === T.ROCK) {
        c.fillStyle = 'rgba(0,0,0,0.18)';
        for (let i = 0; i < 6; i++) c.fillRect(px + hash2(tx * 3 + i, ty, seed) * TS, py + hash2(tx, ty * 3 + i, seed) * TS, 3, 2);
        c.fillStyle = 'rgba(255,255,255,0.1)';
        for (let i = 0; i < 4; i++) c.fillRect(px + hash2(tx * 5 + i, ty, seed + 1) * TS, py + hash2(tx, ty * 5 + i, seed + 1) * TS, 3, 1);
      }
      // weiche Übergänge zum Nachbarn
      if (t !== T.WATER) {
        const dirs = [[0, -1, 0, 0, TS, 8, 0, 1], [0, 1, 0, TS - 8, TS, 8, 0, -1], [-1, 0, 0, 0, 8, TS, 1, 0], [1, 0, TS - 8, 0, 8, TS, -1, 0]];
        for (const d of dirs) {
          const nt = tileAt(tx + d[0], ty + d[1]);
          if (nt === T.WATER && t !== T.ROAD) {
            // feuchter Uferstreifen
            const wx = d[0] !== 0 ? (d[0] > 0 ? px + TS : px) : 0, wy = d[1] !== 0 ? (d[1] > 0 ? py + TS : py) : 0;
            const wg = d[0] !== 0 ? c.createLinearGradient(wx, 0, wx - d[0] * 7, 0) : c.createLinearGradient(0, wy, 0, wy - d[1] * 7);
            wg.addColorStop(0, 'rgba(40,30,18,0.5)'); wg.addColorStop(1, 'rgba(40,30,18,0)');
            c.fillStyle = wg; c.fillRect(px + (d[0] > 0 ? TS - 7 : 0), py + (d[1] > 0 ? TS - 7 : 0), d[0] !== 0 ? 7 : TS, d[1] !== 0 ? 7 : TS);
            continue;
          }
          if (nt === t || nt === T.WATER || nt === T.ROCK || (t === T.FOREST && nt === T.GRASS) || (t === T.GRASS && nt === T.FOREST) || (t === T.ROAD)) continue;
          if (nt === T.ROAD && t === T.DIRT) continue;
          const col = this.groundColor(nt === T.FOREST ? T.GRASS : nt, tx + d[0], ty + d[1]);
          const rgb = col.slice(4, -1);
          // unregelmäßiger Übergang aus kleinen Streifen statt eines geraden Verlaufs
          for (let s = 0; s < TS; s += 4) {
            const depth = 5 + hash2(tx * 4 + s, ty * 4 + d[0] * 3 + d[1] * 7, seed + 21) * 9;
            for (let k = 0; k < depth; k += 2) {
              c.fillStyle = 'rgba(' + rgb + ',' + (0.5 * Math.pow(1 - k / depth, 1.3)) + ')';
              const ex = d[0] !== 0 ? (d[0] > 0 ? px + TS - k - 2 : px + k) : px + s, ey = d[1] !== 0 ? (d[1] > 0 ? py + TS - k - 2 : py + k) : py + s;
              if (d[0] !== 0) c.fillRect(ex, py + s, 2, 4); else c.fillRect(px + s, ey, 4, 2);
            }
          }
        }
      } else {
        // Wasser: Tiefe, Flachwasser entlang des Ufers und Schaumkante
        const deep = vnoise(tx / 3, ty / 3, seed + 11);
        c.fillStyle = 'rgba(8,36,84,' + (deep * 0.4) + ')'; c.fillRect(px, py, TS, TS);
        for (let i = 0; i < 2; i++) {
          const sx = px + hash2(tx * 3 + i, ty, seed + 4) * (TS - 10), sy = py + hash2(tx, ty * 3 + i, seed + 4) * (TS - 4) + 2;
          c.strokeStyle = 'rgba(190,225,245,0.18)'; c.lineWidth = 1; c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(sx + 5, sy - 2, sx + 10, sy); c.stroke();
        }
        const sides = [[0, -1], [0, 1], [-1, 0], [1, 0]];
        for (const d of sides) {
          if (tileAt(tx + d[0], ty + d[1]) === T.WATER) continue;
          const ex = d[0] < 0 ? px : px + TS, ey = d[1] < 0 ? py : py + TS;
          const sg = d[0] !== 0 ? c.createLinearGradient(ex, 0, ex - d[0] * 13, 0) : c.createLinearGradient(0, ey, 0, ey - d[1] * 13);
          sg.addColorStop(0, 'rgba(150,222,218,0.7)'); sg.addColorStop(1, 'rgba(150,222,218,0)');
          c.fillStyle = sg;
          if (d[0] !== 0) c.fillRect(d[0] < 0 ? px : px + TS - 13, py, 13, TS); else c.fillRect(px, d[1] < 0 ? py : py + TS - 13, TS, 13);
          c.strokeStyle = 'rgba(240,250,255,0.6)'; c.lineWidth = 1.6;
          c.beginPath();
          if (d[0] !== 0) { const fx = d[0] < 0 ? px + 1 : px + TS - 1; c.moveTo(fx, py); c.lineTo(fx, py + TS); }
          else { const fy = d[1] < 0 ? py + 1 : py + TS - 1; c.moveTo(px, fy); c.lineTo(px + TS, fy); }
          c.stroke();
        }
      }
      // Brücke auf Straße über Wasser
      if (t === T.ROAD) {
        let wn = 0;
        for (const d of [[0, -1], [0, 1], [-1, 0], [1, 0]]) if (tileAt(tx + d[0], ty + d[1]) === T.WATER) wn++;
        if (wn) { c.strokeStyle = 'rgba(70,50,30,0.5)'; c.lineWidth = 1; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(px, py + i * 8 + 4); c.lineTo(px + TS, py + i * 8 + 4); c.stroke(); } }
      }
    }
    // Felsen und Bäume (inkl. Rand der Nachbar-Chunks für saubere Übergänge)
    for (let ty = y0 - 1; ty < y0 + CHUNK + 1; ty++) for (let tx = x0 - 1; tx < x0 + CHUNK + 1; tx++) {
      if (tx < 0 || ty < 0 || tx >= map.W || ty >= map.H) continue;
      const t = tileAt(tx, ty);
      const px = (tx - x0) * TS, py = (ty - y0) * TS;
      if (t === T.FOREST) {
        for (let i = 0; i < 3; i++) {
          const ox = hash2(tx * 11 + i, ty, seed) * TS, oy = hash2(tx, ty * 11 + i, seed) * TS;
          const r = 9 + hash2(tx + i, ty * 3, seed) * 6;
          const x = px + ox, y = py + oy;
          const conifer = hash2(tx * 3 + i, ty * 5, seed + 9) > 0.55;
          c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(x + 6, y + 5, r, r * 0.6, 0, 0, TAU); c.fill();
          if (conifer) {
            c.fillStyle = '#3b2a1a'; c.fillRect(x - 1.5, y - 4, 3, 7);
            for (let k = 0; k < 3; k++) {
              const by = y - 2 - k * r * 0.5, bw = r * (1.05 - k * 0.27), bh = r * 0.95;
              c.fillStyle = lg(c, x - bw, 0, x + bw, 0, [0, '#3f7a35', 0.55, '#245a22', 1, '#143c18']);
              c.beginPath(); c.moveTo(x, by - bh); c.lineTo(x + bw, by); c.lineTo(x - bw, by); c.closePath(); c.fill();
              c.strokeStyle = 'rgba(0,20,0,0.45)'; c.lineWidth = 1; c.stroke();
            }
          } else {
            c.fillStyle = '#3b2a1a'; c.fillRect(x - 1.5, y - 2, 3, 6);
            const cg = c.createRadialGradient(x - r * 0.35, y - 6 - r * 0.45, 1, x, y - 6, r * 1.1);
            cg.addColorStop(0, '#79b84a'); cg.addColorStop(0.45, '#3f7a2c'); cg.addColorStop(1, '#1c3e17');
            c.fillStyle = cg; c.beginPath(); c.arc(x, y - 6, r, 0, TAU); c.fill();
            c.strokeStyle = 'rgba(10,30,8,0.5)'; c.lineWidth = 1; c.stroke();
            for (let k = 0; k < 5; k++) {
              const a = hash2(tx + k * 3, ty + i, seed) * TAU, d = hash2(tx + k, ty * 2 + i, seed + 3) * r * 0.7;
              c.fillStyle = k % 2 ? 'rgba(20,50,16,0.5)' : 'rgba(150,215,90,0.4)';
              c.beginPath(); c.arc(x + Math.cos(a) * d, y - 6 + Math.sin(a) * d, 2.2, 0, TAU); c.fill();
            }
          }
        }
      } else if (t === T.ROCK) {
        for (let i = 0; i < 2; i++) {
          const ox = 4 + hash2(tx * 13 + i, ty, seed) * (TS - 8), oy = 4 + hash2(tx, ty * 13 + i, seed) * (TS - 8);
          const r = 8 + hash2(tx + i * 5, ty, seed + 2) * 7;
          const x = px + ox, y = py + oy;
          c.fillStyle = 'rgba(0,0,0,0.32)'; c.beginPath(); c.ellipse(x + 5, y + 5, r, r * 0.65, 0, 0, TAU); c.fill();
          const pts = [];
          for (let k = 0; k < 7; k++) { const a = k / 7 * TAU, rr = r * (0.8 + hash2(tx + k, ty + i, seed) * 0.3); pts.push([x + Math.cos(a) * rr, y - 4 + Math.sin(a) * rr * 0.8]); }
          const poly = (p, col) => { c.fillStyle = col; c.beginPath(); p.forEach((q, j) => j ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.fill(); };
          poly(pts, '#6a6a66');
          poly([pts[4], pts[5], pts[6], pts[0], [x, y - 4]], '#4c4c49');
          poly([pts[0], pts[1], pts[2], [x, y - 4]], '#7e7e79');
          poly([pts[2], pts[3], pts[4], [x, y - 4]], '#5c5c58');
          poly([pts[5], pts[6], pts[0], pts[1], [x - r * 0.1, y - 5]].map(q => q), '#9a9a93');
          c.fillStyle = 'rgba(255,255,255,0.22)'; c.beginPath(); c.arc(x - r * 0.25, y - 4 - r * 0.35, r * 0.28, 0, TAU); c.fill();
          if (hash2(tx + i, ty, seed + 7) > 0.5) { c.fillStyle = 'rgba(80,120,50,0.55)'; c.beginPath(); c.ellipse(x + r * 0.2, y - 4 + r * 0.3, r * 0.35, r * 0.2, 0.3, 0, TAU); c.fill(); }
          c.strokeStyle = 'rgba(0,0,0,0.45)'; c.lineWidth = 1; c.beginPath(); pts.forEach((q, j) => j ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.stroke();
        }
      }
    }
    return cv;
  }

  /* ---------- Hauptzeichnen ---------- */
  draw(o) {
    const g = this.g, c = this.ctx, cam = this.cam, dpr = this.dpr;
    const now = performance.now() / 1000;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#05080a'; c.fillRect(0, 0, this.canvas.width, this.canvas.height);
    const z = cam.zoom * dpr;
    c.setTransform(z, 0, 0, z, -cam.x * z, -cam.y * z);
    const vx0 = cam.x, vy0 = cam.y, vx1 = cam.x + this.vw / cam.zoom, vy1 = cam.y + this.vh / cam.zoom;
    c.imageSmoothingEnabled = false;
    // Terrain
    const cs = CHUNK * TS;
    for (let cy = Math.max(0, Math.floor(vy0 / cs)); cy <= Math.min(Math.floor((g.H * TS - 1) / cs), Math.floor(vy1 / cs)); cy++) {
      for (let cx = Math.max(0, Math.floor(vx0 / cs)); cx <= Math.min(Math.floor((g.W * TS - 1) / cs), Math.floor(vx1 / cs)); cx++) {
        c.drawImage(this.getChunk(cx, cy), 0, 0, cs, cs, cx * cs, cy * cs, cs + 1, cs + 1);
      }
    }
    // Wasserglanz
    const tx0 = Math.max(0, Math.floor(vx0 / TS)), tx1 = Math.min(g.W - 1, Math.floor(vx1 / TS));
    const ty0 = Math.max(0, Math.floor(vy0 / TS)), ty1 = Math.min(g.H - 1, Math.floor(vy1 / TS));
    c.lineWidth = 1.5;
    if (this.quality !== 'low') for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
      if (g.map.tiles[ty * g.W + tx] !== T.WATER) continue;
      const h = hash2(tx, ty, 77);
      const a = Math.sin(now * 1.3 + h * 20);
      if (a < 0.3) continue;
      c.strokeStyle = 'rgba(200,230,255,' + (a * 0.25) + ')';
      const x = tx * TS + 6 + h * 12 + Math.sin(now + h * 9) * 3, y = ty * TS + 8 + (h * 37 % 1) * 16;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 5, y - 3, x + 10, y); c.stroke();
    }
    // Vorkommen
    for (const n of g.map.nodes) {
      if (n.building) continue;
      if (n.x < vx0 - 80 || n.x > vx1 + 80 || n.y < vy0 - 80 || n.y > vy1 + 80) continue;
      const tv = g.vis[Math.floor(n.y / TS) * g.W + Math.floor(n.x / TS)];
      if (tv === 0) continue;
      if (!n.unlimited && n.amount <= 0) { this.drawDepleted(c, n, now); continue; }
      this.drawNode(c, n, now);
    }
    // Decals
    for (const d of g.decals) {
      if (d.x < vx0 - 60 || d.x > vx1 + 60 || d.y < vy0 - 60 || d.y > vy1 + 60) continue;
      const age = g.time - d.t;
      const al = clamp(1 - (age - 60) / 60, 0, 1);
      if (al <= 0) continue;
      c.save(); c.globalAlpha = al * 0.8; c.translate(d.x, d.y); c.rotate(d.a);
      if (d.k === 'wreck') {
        c.fillStyle = 'rgba(14,11,8,0.85)'; c.beginPath(); c.ellipse(0, 0, 22, 16, 0, 0, TAU); c.fill();
        c.fillStyle = lg(c, 0, -8, 0, 8, [0, '#3b3b36', 1, '#1a1a18']); c.fillRect(-14, -8, 28, 16);
        c.fillStyle = '#0f0f11'; c.fillRect(-14, -10, 28, 3); c.fillRect(-14, 7, 28, 3);
        c.fillStyle = '#25251f'; c.beginPath(); c.ellipse(-1, 0, 8, 6.5, 0.3, 0, TAU); c.fill();
        c.fillStyle = '#0c0c0e'; c.fillRect(4, -2, 12, 4);
        c.strokeStyle = '#0a0a0a'; c.lineWidth = 1.5; c.strokeRect(-14, -8, 28, 16);
      } else if (d.k === 'body') {
        c.fillStyle = 'rgba(70,20,16,0.55)'; c.beginPath(); c.ellipse(0, 0, 7, 5, 0, 0, TAU); c.fill();
      } else {
        c.rotate(-d.a);
        c.fillStyle = 'rgba(15,12,10,0.7)'; c.beginPath(); c.ellipse(0, 0, d.v * 0.55, d.v * 0.45, 0, 0, TAU); c.fill();
        c.fillStyle = '#3a3835';
        for (let i = 0; i < 8; i++) { c.fillRect((hash2(i, 1, Math.floor(d.x)) - 0.5) * d.v * 0.8, (hash2(i, 2, Math.floor(d.y)) - 0.5) * d.v * 0.7, 6 + i % 4 * 2, 4 + i % 3 * 2); }
      }
      c.restore();
    }
    // Sichtbarkeit
    const vis = g.vis, W = g.W;
    const seeTile = (x, y) => vis[clamp(Math.floor(y / TS), 0, g.H - 1) * W + clamp(Math.floor(x / TS), 0, W - 1)];
    // Gebäude
    const blds = g.buildings.filter(b => !b.dead && b.x > vx0 - 150 && b.x < vx1 + 150 && b.y > vy0 - 150 && b.y < vy1 + 150 && (b.owner === 0 || b.seen));
    blds.sort((a, b) => (a.ty + a.h) - (b.ty + b.h));
    for (const b of blds) this.drawBuildingEntity(c, b, now, o);
    for (const b of blds) {
      if (b.node && !b.node.unlimited && b.node.amount <= 0 && seeTile(b.x, b.y) !== 0) this.drawDepletedBuilding(c, b);
    }
    // Einheiten
    const units = [];
    for (const u of g.units) {
      if (u.dead || u.inside) continue;
      if (u.x < vx0 - 50 || u.x > vx1 + 50 || u.y < vy0 - 50 || u.y > vy1 + 50) continue;
      if (u.owner !== 0 && seeTile(u.x, u.y) !== 2) continue;
      units.push(u);
    }
    units.sort((a, b) => (a.cls === 'air' ? 1 : 0) - (b.cls === 'air' ? 1 : 0) || a.y - b.y);
    const sel = o.selSet;
    for (const u of units) this.drawUnitEntity(c, u, now, sel && sel.has(u));
    // Projektile
    for (const pr of g.projectiles) this.drawProjectile(c, pr);
    // Partikel
    this.drawParticles(c, g, vx0, vy0, vx1, vy1);
    // Befehls-Markierungen
    for (const m of g.markers) {
      const f = m.t / 0.7;
      c.strokeStyle = m.kind === 'attack' ? 'rgba(255,70,70,' + (1 - f) + ')' : m.kind === 'harvest' ? 'rgba(255,220,80,' + (1 - f) + ')' : 'rgba(90,255,130,' + (1 - f) + ')';
      c.lineWidth = 2; c.beginPath(); c.ellipse(m.x, m.y, 20 * (1 - f * 0.7), 10 * (1 - f * 0.7), 0, 0, TAU); c.stroke();
    }
    // Sammelpunkte
    if (o.selection && o.selection.length === 1 && o.selection[0].kind === 'building' && o.selection[0].rally && o.selection[0].owner === 0) {
      const r = o.selection[0].rally;
      c.strokeStyle = 'rgba(255,255,255,0.35)'; c.setLineDash([5, 5]); c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(o.selection[0].x, o.selection[0].y); c.lineTo(r.x, r.y); c.stroke(); c.setLineDash([]);
      c.strokeStyle = '#222'; c.lineWidth = 2; c.beginPath(); c.moveTo(r.x, r.y); c.lineTo(r.x, r.y - 24); c.stroke();
      c.fillStyle = g.players[0].color; c.beginPath(); c.moveTo(r.x, r.y - 24); c.lineTo(r.x + 14, r.y - 19 + Math.sin(now * 5) * 1.5); c.lineTo(r.x, r.y - 14); c.fill();
    }
    // Nebel
    this.drawFog(c);
    // Gebäudevorschau
    if (o.placement) this.drawPlacement(c, o.placement, now);
    // Auswahlrahmen/Reichweite
    if (o.selection && o.selection.length === 1) {
      const e = o.selection[0];
      const w = weaponOf(e.def);
      if (w && e.owner === 0 && !e.dead) {
        c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 1.5; c.setLineDash([6, 6]);
        c.beginPath(); c.arc(e.x, e.y, w.range * TS, 0, TAU); c.stroke(); c.setLineDash([]);
      }
    }
    // Hover-Info Vorkommen
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (o.dragRect) {
      const r = o.dragRect;
      c.strokeStyle = 'rgba(100,255,130,0.9)'; c.lineWidth = 1; c.fillStyle = 'rgba(100,255,130,0.12)';
      c.fillRect(r.x, r.y, r.w, r.h); c.strokeRect(r.x + 0.5, r.y + 0.5, r.w, r.h);
    }
  }

  drawFog(c) {
    const g = this.g;
    if (g.fogDirty) {
      const d = this.fogImg.data, v = g.vis;
      for (let i = 0; i < v.length; i++) {
        const a = v[i] === 0 ? 250 : v[i] === 1 ? 120 : 0;
        const k = i * 4;
        d[k] = 4; d[k + 1] = 8; d[k + 2] = 12; d[k + 3] = a;
      }
      this.fogCtx.putImageData(this.fogImg, 0, 0);
      g.fogDirty = false;
    }
    c.imageSmoothingEnabled = true;
    c.drawImage(this.fogCanvas, 0, 0, g.W * TS, g.H * TS);
    c.imageSmoothingEnabled = false;
  }

  drawNode(c, n, now) {
    const f = n.amount / n.max;
    const cx = n.x, cy = n.y;
    if (n.type === 'metal') {
      c.fillStyle = 'rgba(40,36,30,0.6)'; c.beginPath(); c.ellipse(cx, cy + 2, 52, 40, 0, 0, TAU); c.fill();
      const cnt = 5 + Math.round(f * 7);
      for (let i = 0; i < cnt; i++) {
        const a = hash2(n.id, i, 1) * TAU, r = hash2(n.id, i, 2) * 34;
        const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.75;
        const s = 7 + hash2(n.id, i, 3) * 8 * (0.5 + f * 0.5);
        c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(x + 3, y + 3, s, s * 0.6, 0, 0, TAU); c.fill();
        c.fillStyle = lg(c, x - s, y - s, x + s, y + s, [0, '#9aa8b6', 1, '#566370']);
        c.beginPath(); c.moveTo(x - s, y); c.lineTo(x - s * 0.3, y - s * 1.2); c.lineTo(x + s * 0.7, y - s * 0.9); c.lineTo(x + s, y + s * 0.2); c.lineTo(x, y + s * 0.5); c.closePath(); c.fill();
        c.strokeStyle = 'rgba(10,16,22,0.55)'; c.lineWidth = 1; c.stroke();
        c.fillStyle = '#d4dde7'; c.beginPath(); c.moveTo(x - s * 0.3, y - s * 1.2); c.lineTo(x + s * 0.7, y - s * 0.9); c.lineTo(x, y - s * 0.2); c.closePath(); c.fill();
        c.fillStyle = 'rgba(40,52,64,0.45)'; c.beginPath(); c.moveTo(x + s * 0.7, y - s * 0.9); c.lineTo(x + s, y + s * 0.2); c.lineTo(x, y + s * 0.5); c.lineTo(x, y - s * 0.2); c.closePath(); c.fill();
        const tw = Math.sin(now * 3 + i * 2 + n.id);
        if (tw > 0.93) { c.fillStyle = 'rgba(255,255,255,0.9)'; c.fillRect(x - 1, y - s - 1, 2, 2); }
      }
    } else {
      c.fillStyle = 'rgba(15,12,10,0.8)'; c.beginPath(); c.ellipse(cx, cy, 50, 38, 0.1, 0, TAU); c.fill();
      const gr = c.createRadialGradient(cx - 10, cy - 8, 2, cx, cy, 44);
      gr.addColorStop(0, 'rgba(80,66,110,0.95)'); gr.addColorStop(0.6, 'rgba(10,10,14,0.95)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = gr; c.beginPath(); c.ellipse(cx, cy, 44 * (0.6 + f * 0.4), 32 * (0.6 + f * 0.4), 0.1, 0, TAU); c.fill();
      const hue = (now * 20 + n.id * 40) % 360;
      c.strokeStyle = 'hsla(' + hue + ',70%,65%,' + (0.18 + 0.1 * Math.sin(now * 2 + n.id)) + ')'; c.lineWidth = 2;
      c.beginPath(); c.ellipse(cx - 8, cy - 6, 18, 10, 0.2, 0.1, 2.4); c.stroke();
      c.strokeStyle = 'rgba(190,175,240,' + (0.25 + 0.15 * Math.sin(now * 2 + n.id)) + ')'; c.lineWidth = 2;
      c.beginPath(); c.ellipse(cx - 8, cy - 6, 14, 8, 0.2, 0.2, 2.2); c.stroke();
      for (let i = 0; i < 3; i++) {
        const ph = (now * 0.4 + i / 3 + n.id * 0.17) % 1, bx = cx + Math.sin(i * 2.4 + n.id) * 16, by = cy + Math.cos(i * 1.7 + n.id) * 10;
        c.fillStyle = 'rgba(210,200,255,' + (0.5 * (1 - ph)) + ')'; c.beginPath(); c.arc(bx, by - ph * 8, 1.5 + ph, 0, TAU); c.fill();
      }
    }
  }
  drawDepleted(c, n, now) {
    const pulse = 0.6 + 0.4 * Math.sin(now * 2.4 + n.id);
    c.fillStyle = 'rgba(38,30,24,0.7)'; c.beginPath(); c.ellipse(n.x, n.y + 2, 48, 36, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(14,12,10,0.9)'; c.lineWidth = 2; c.beginPath(); c.ellipse(n.x, n.y + 2, 48, 36, 0, 0, TAU); c.stroke();
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(n.x, n.y + 2, 30, 20, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(240,110,70,' + (0.55 + pulse * 0.35) + ')';
    c.lineWidth = 4;
    c.beginPath(); c.moveTo(n.x - 18, n.y - 14); c.lineTo(n.x + 18, n.y + 18); c.stroke();
    c.beginPath(); c.moveTo(n.x + 18, n.y - 14); c.lineTo(n.x - 18, n.y + 18); c.stroke();
    c.fillStyle = 'rgba(255,230,200,0.92)';
    c.font = 'bold 10px sans-serif';
    c.textAlign = 'center';
    c.fillText('ERSCHÖPFT', n.x, n.y - 24);
  }

  drawDepletedBuilding(c, b) {
    const y = b.ty * TS - b.def.height - 10;
    c.save();
    c.fillStyle = '#391a15'; c.fillRect(b.x - 42, y - 14, 84, 18);
    c.strokeStyle = '#ff6f52'; c.lineWidth = 2; c.strokeRect(b.x - 42, y - 14, 84, 18);
    c.fillStyle = '#fff0d4'; c.font = 'bold 10px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('ERSCHÖPFT', b.x, y - 5);
    c.restore();
  }

  drawBuildingEntity(c, b, now, o) {
    const g = this.g;
    const x = b.tx * TS, y = b.ty * TS, w = b.w * TS, h = b.h * TS;
    const team = g.players[b.owner].color;
    const opt = { team, t: now + b.anim * 0.3, ang: b.ang, active: b.type === 'radar' ? this.g.players[b.owner].eff >= 0.5 : b.active, recoil: b.recoil };
    if (!b.built) {
      c.fillStyle = '#4b4a46'; c.fillRect(x, y, w, h);
      c.strokeStyle = '#e8c32a'; c.lineWidth = 3; c.setLineDash([10, 8]); c.strokeRect(x + 2, y + 2, w - 4, h - 4); c.setLineDash([]);
      c.save();
      const ph = (h + b.def.height + 10) * b.progress;
      c.beginPath(); c.rect(x - 20, y + h + 10 - ph, w + 40, ph); c.clip();
      c.globalAlpha = 0.9; BLD_DRAW[b.type](c, x, y, w, h, opt);
      c.restore();
      c.strokeStyle = 'rgba(230,200,60,0.8)'; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y - b.def.height); c.moveTo(x + w, y + h); c.lineTo(x + w, y - b.def.height);
      for (let i = 0; i < 4; i++) { c.moveTo(x, y + h - i * (h / 3)); c.lineTo(x + w, y + h - i * (h / 3) - 10); }
      c.stroke();
    } else {
      BLD_DRAW[b.type](c, x, y, w, h, opt);
      if (b.hp < b.maxHp * 0.5) {
        c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(x + 4, y + h * 0.3, w * 0.4, h * 0.3);
        const fl = 6 + Math.sin(now * 12 + b.id) * 2;
        const gr = c.createRadialGradient(x + w * 0.6, y + h * 0.3, 1, x + w * 0.6, y + h * 0.3, fl + 6);
        gr.addColorStop(0, 'rgba(255,230,120,0.9)'); gr.addColorStop(0.5, 'rgba(255,120,20,0.6)'); gr.addColorStop(1, 'rgba(255,60,0,0)');
        c.fillStyle = gr; c.beginPath(); c.arc(x + w * 0.6, y + h * 0.3, fl + 6, 0, TAU); c.fill();
      }
    }
    if (b.flash > 0) { c.fillStyle = 'rgba(255,255,255,' + b.flash * 2 + ')'; c.fillRect(x, y - b.def.height, w, h + b.def.height); }
    const selected = o.selSet && o.selSet.has(b);
    if (selected) {
      c.strokeStyle = !g.hostile(0, b.owner) ? '#58ff7a' : '#ff5a5a'; c.lineWidth = 2;
      const l = 10, rx = x - 2, ry = y - b.def.height - 2, rw = w + 4, rh = h + b.def.height + 4;
      c.beginPath();
      c.moveTo(rx, ry + l); c.lineTo(rx, ry); c.lineTo(rx + l, ry);
      c.moveTo(rx + rw - l, ry); c.lineTo(rx + rw, ry); c.lineTo(rx + rw, ry + l);
      c.moveTo(rx + rw, ry + rh - l); c.lineTo(rx + rw, ry + rh); c.lineTo(rx + rw - l, ry + rh);
      c.moveTo(rx + l, ry + rh); c.lineTo(rx, ry + rh); c.lineTo(rx, ry + rh - l);
      c.stroke();
    }
    if (selected || b.hp < b.maxHp || !b.built) {
      const bw = Math.max(30, w * 0.7), bx = b.x - bw / 2, by = y - b.def.height - 10;
      hpBar(c, bx, by, bw, 4, clamp(b.hp / b.maxHp, 0, 1));
      if (!b.built) { c.fillStyle = '#4aa8ff'; c.fillRect(bx, by + 6, bw * b.progress, 2); }
    }
    if (b.built && b.queue.length && b.owner === 0 && o.showQueue) {
      const bw = Math.max(30, w * 0.7), bx = b.x - bw / 2, by = y - b.def.height - 4;
      const q = b.queue[0], tot = productDef(q.type).time * this.g.players[0].mods.prod;
      c.fillStyle = '#4aa8ff'; c.fillRect(bx, by + 1, bw * clamp(q.t / tot, 0, 1), 2);
    }
    if (b.built && (b.def.node) && !b.node) {
      c.fillStyle = '#ff5a5a'; c.font = 'bold 12px sans-serif'; c.textAlign = 'center'; c.fillText('!', b.x, b.y);
    }
    if (b.built && this.g.players[b.owner].eff < 0.99 && b.def.power < 0 && b.owner === 0 && Math.sin(now * 4) > 0) {
      c.fillStyle = '#ffd24a'; c.font = 'bold 14px sans-serif'; c.textAlign = 'center'; c.fillText('⚡', b.x, y - b.def.height - 14);
    }
  }

  drawUnitEntity(c, u, now, selected) {
    const team = this.g.players[u.owner].color;
    const def = u.def;
    // Schatten
    c.fillStyle = 'rgba(0,0,0,0.25)';
    c.beginPath(); c.ellipse(u.x + 3, u.y + 4, def.r + (u.cls === 'veh' ? 6 : 1), def.r * 0.7 + (u.cls === 'veh' ? 3 : 0), 0, 0, TAU); c.fill();
    if (selected) {
      c.strokeStyle = !this.g.hostile(0, u.owner) ? '#58ff7a' : '#ff5a5a'; c.lineWidth = 1.8;
      c.beginPath(); c.ellipse(u.x, u.y + 2, def.r + 5, (def.r + 5) * 0.75, 0, 0, TAU); c.stroke();
    }
    c.save();
    c.translate(u.x, u.y - (u.cls === 'air' && !u.landed ? 9 : 0)); c.rotate(u.angle);
    if (u.cls === 'air' && !u.landed) c.scale(1.08, 1.08);
    const o = { team, type: u.type, anim: u.anim, moving: u.moving, recoil: u.recoil, tdiff: def.turret ? angDiff(u.angle, u.tAngle) : 0 };
    if (u.type === 'worker') { o.gather = u.order === 'harvest' && u.h && u.h.phase === 'gather'; o.carry = u.h ? u.h.carry : 0; o.carryType = u.h ? u.h.type : ''; }
    if (u.cargo) o.cargo = u.cargo.length;
    if (u.cls === 'veh') { /* Fahrzeug-Sprites zeigen nach rechts */ }
    UNIT_DRAW[def.body](c, o);
    if (u.flash > 0) { c.globalAlpha = u.flash * 3; c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, def.r + 2, 0, TAU); c.fill(); c.globalAlpha = 1; }
    c.restore();
    if (selected || u.hp < u.maxHp) {
      const bw = def.r * 2 + 8, bx = u.x - bw / 2, by = u.y - def.r - 12;
      hpBar(c, bx, by, bw, 3, clamp(u.hp / u.maxHp, 0, 1));
      if (u.cls === 'air' && selected) {
        c.fillStyle = '#101820'; c.fillRect(bx, by - 6, bw, 3);
        c.fillStyle = '#66c5ff'; c.fillRect(bx, by - 6, bw * clamp(u.fuel / def.fuel, 0, 1), 3);
      }
    }
    if (u.rank) {
      c.strokeStyle = '#ffd24a'; c.lineWidth = 1.6; c.lineCap = 'round';
      const cy = u.y - def.r - (selected || u.hp < u.maxHp ? 17 : 9);
      for (let i = 0; i < u.rank; i++) {
        const x = u.x + (i - (u.rank - 1) / 2) * 6;
        c.beginPath(); c.moveTo(x - 2.5, cy + 2); c.lineTo(x, cy - 1); c.lineTo(x + 2.5, cy + 2); c.stroke();
      }
    }
    if (u.cargo && u.cargo.length && selected) {
      c.fillStyle = '#fff'; c.font = '10px sans-serif'; c.textAlign = 'center'; c.fillText(u.cargo.length + '/' + def.cap, u.x, u.y + def.r + 14);
    }
  }

  drawProjectile(c, pr) {
    if (pr.kind === 'bullet') {
      c.strokeStyle = 'rgba(255,230,140,0.95)'; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(pr.x, pr.y); c.lineTo(pr.x - Math.cos(pr.ang) * 9, pr.y - Math.sin(pr.ang) * 9); c.stroke();
    } else if (pr.kind === 'rocket') {
      c.save(); c.translate(pr.x, pr.y); c.rotate(pr.ang);
      c.fillStyle = '#ddd'; c.fillRect(-5, -1.5, 8, 3); c.fillStyle = '#d33'; c.fillRect(3, -1.5, 3, 3);
      c.fillStyle = '#ffb84a'; c.beginPath(); c.arc(-6, 0, 2.5, 0, TAU); c.fill();
      c.restore();
    } else if (pr.kind === 'shell') {
      c.fillStyle = '#2a2a2a'; c.beginPath(); c.arc(pr.x, pr.y, 3, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,200,100,0.7)'; c.beginPath(); c.arc(pr.x - Math.cos(pr.ang) * 4, pr.y - Math.sin(pr.ang) * 4, 2.5, 0, TAU); c.fill();
    } else if (pr.kind === 'artillery') {
      const hgt = (pr.h || 0) * 70;
      c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(pr.x, pr.y, 5, 3, 0, 0, TAU); c.fill();
      c.fillStyle = '#222'; c.beginPath(); c.arc(pr.x, pr.y - hgt, 4, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,170,60,0.8)'; c.beginPath(); c.arc(pr.x, pr.y - hgt + 3, 2.5, 0, TAU); c.fill();
    }
  }

  drawParticles(c, g, vx0, vy0, vx1, vy1) {
    const stride = this.quality === 'low' ? 4 : this.quality === 'medium' ? 2 : 1;
    let i = 0;
    for (const p of g.particles) {
      if (i++ % stride !== 0 && p.k !== 'tracer' && p.k !== 'cross') continue;
      if (p.x < vx0 - 80 || p.x > vx1 + 80 || p.y < vy0 - 80 || p.y > vy1 + 80) continue;
      const f = clamp(p.life / p.max, 0, 1);
      switch (p.k) {
        case 'flash': {
          const gr = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * (1.2 - f * 0.4));
          gr.addColorStop(0, 'rgba(255,250,220,' + f + ')'); gr.addColorStop(0.5, 'rgba(255,190,80,' + f * 0.7 + ')'); gr.addColorStop(1, 'rgba(255,120,20,0)');
          c.fillStyle = gr; c.beginPath(); c.arc(p.x, p.y, p.size * 1.2, 0, TAU); c.fill(); break;
        }
        case 'ring':
          c.strokeStyle = 'rgba(255,200,120,' + f * 0.6 + ')'; c.lineWidth = 3 * f + 1;
          c.beginPath(); c.arc(p.x, p.y, p.size * (1 - f) + 4, 0, TAU); c.stroke(); break;
        case 'fire':
          c.fillStyle = 'rgba(' + (255) + ',' + Math.round(80 + 130 * f) + ',' + Math.round(20 * f) + ',' + f * 0.85 + ')';
          c.beginPath(); c.arc(p.x, p.y, Math.max(1, p.size * f), 0, TAU); c.fill(); break;
        case 'smoke':
          c.fillStyle = rgba(p.col.length === 4 ? '#333333' : p.col, 0.45 * f);
          c.beginPath(); c.arc(p.x, p.y, p.size, 0, TAU); c.fill(); break;
        case 'spark':
          c.fillStyle = p.col; c.globalAlpha = f; c.fillRect(p.x, p.y, p.size, p.size); c.globalAlpha = 1; break;
        case 'debris':
          c.fillStyle = p.col; c.globalAlpha = f; c.fillRect(p.x, p.y, p.size, p.size); c.globalAlpha = 1; break;
        case 'tracer':
          c.strokeStyle = 'rgba(255,255,255,' + f + ')'; c.lineWidth = 1.2;
          c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x + p.vx, p.y + p.vy); c.stroke(); break;
        case 'cross':
          c.strokeStyle = 'rgba(90,255,140,' + f + ')'; c.lineWidth = 2;
          c.beginPath(); c.moveTo(p.x - 3, p.y); c.lineTo(p.x + 3, p.y); c.moveTo(p.x, p.y - 3); c.lineTo(p.x, p.y + 3); c.stroke(); break;
      }
    }
  }

  drawPlacement(c, pl, now) {
    const def = BUILDINGS[pl.type];
    const x = pl.tx * TS, y = pl.ty * TS, w = def.w * TS, h = def.h * TS;
    // Bauradius
    c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = 1;
    for (const b of this.g.buildings) {
      if (b.owner !== 0 || b.dead || !b.built) continue;
      c.beginPath(); c.arc(b.x, b.y, (BUILD_RADIUS + (b.w + def.w) / 2) * TS, 0, TAU); c.stroke();
    }
    for (let ty = 0; ty < def.h; ty++) for (let tx = 0; tx < def.w; tx++) {
      const gx = pl.tx + tx, gy = pl.ty + ty;
      const okTile = this.g.map.buildableTile(gx, gy) && this.g.map.occ[gy * this.g.W + gx] === 0 && pl.ok !== false;
      c.fillStyle = pl.ok ? 'rgba(60,255,100,0.28)' : (okTile ? 'rgba(255,60,60,0.22)' : 'rgba(255,40,40,0.45)');
      c.fillRect(gx * TS, gy * TS, TS, TS);
    }
    c.globalAlpha = 0.55;
    BLD_DRAW[pl.type](c, x, y, w, h, { team: this.g.players[0].color, t: now, ang: -Math.PI / 2, active: false, recoil: 0 });
    c.globalAlpha = 1;
    c.strokeStyle = pl.ok ? '#3dff72' : '#ff4040'; c.lineWidth = 2; c.strokeRect(x, y, w, h);
    const wp = def.w_;
    if (wp) { c.strokeStyle = 'rgba(255,255,255,0.3)'; c.setLineDash([6, 6]); c.beginPath(); c.arc(x + w / 2, y + h / 2, wp.range * TS, 0, TAU); c.stroke(); c.setLineDash([]); }
  }

  /* ---------- Icons ---------- */
  iconFor(kind, type) {
    const key = kind + type;
    if (this.iconCache[key]) return this.iconCache[key];
    const team = this.g ? this.g.players[0].color : PLAYER_COLORS[0];
    const cv = document.createElement('canvas'); cv.width = 56; cv.height = 56;
    const c = cv.getContext('2d');
    c.fillStyle = 'rgba(0,0,0,0.0)';
    if (kind === 'b') {
      const d = BUILDINGS[type], w = d.w * TS, h = d.h * TS;
      const s = Math.min(50 / w, 50 / (h + d.height));
      c.translate(28, 28 + 2); c.scale(s, s); c.translate(-w / 2, -(h - d.height) / 2);
      BLD_DRAW[type](c, 0, 0, w, h, { team, t: 0.3, ang: -Math.PI / 2, active: true, recoil: 0 });
    } else if (kind === 'a') {
      c.fillStyle = '#d5b75d'; c.fillRect(18, 12, 20, 32);
      c.beginPath(); c.moveTo(18, 12); c.lineTo(28, 3); c.lineTo(38, 12); c.fill();
      c.fillStyle = '#754c35'; c.fillRect(18, 38, 20, 6);
    } else {
      const d = UNITS[type];
      c.translate(28, 28); c.scale(1.5 * (d.cls === 'inf' ? 1.3 : 1), 1.5 * (d.cls === 'inf' ? 1.3 : 1)); c.rotate(-Math.PI / 2 + 0.5);
      UNIT_DRAW[d.body](c, { team, type, anim: 0, moving: false, recoil: 0, tdiff: 0, cargo: 0 });
    }
    return (this.iconCache[key] = cv.toDataURL());
  }

  /* ---------- Minimap ---------- */
  buildMiniBase() {
    const g = this.g;
    const cv = document.createElement('canvas'); cv.width = g.W; cv.height = g.H;
    const c = cv.getContext('2d');
    const img = c.createImageData(g.W, g.H);
    const cols = { 0: [78, 124, 54], 1: [138, 108, 72], 2: [112, 106, 96], 3: [208, 192, 140], 4: [36, 72, 32], 5: [104, 104, 100], 6: [30, 90, 150] };
    for (let i = 0; i < g.W * g.H; i++) {
      const col = cols[g.map.tiles[i]];
      img.data[i * 4] = col[0]; img.data[i * 4 + 1] = col[1]; img.data[i * 4 + 2] = col[2]; img.data[i * 4 + 3] = 255;
    }
    c.putImageData(img, 0, 0);
    this.miniBase = cv;
  }

  drawMinimap(cv, pings, now) {
    const g = this.g, c = cv.getContext('2d');
    const S = cv.width, sx = S / (g.W * TS);
    c.imageSmoothingEnabled = false;
    c.drawImage(this.miniBase, 0, 0, S, S);
    for (const n of g.map.nodes) {
      if (g.vis[Math.floor(n.y / TS) * g.W + Math.floor(n.x / TS)] === 0) continue;
      const nx = n.x * sx - 2, ny = n.y * sx - 2;
      if (!n.unlimited && n.amount <= 0) continue;
      c.fillStyle = n.type === 'metal' ? '#d6e2ee' : '#16161c'; c.fillRect(nx, ny, 4, 4);
      if (n.type === 'oil') { c.strokeStyle = '#a78bfa'; c.lineWidth = 1; c.strokeRect(nx, ny, 4, 4); }
    }
    const radar = g.players[0].radar;
    const radars = radar ? g.buildings.filter(b => b.owner === 0 && (b.type === 'radar' || b.type === 'comms') && b.built && !b.dead) : [];
    const blip = (e, big) => { c.fillRect(e.x * sx - (big ? 2.5 : 1.2), e.y * sx - (big ? 2.5 : 1.2), big ? 5 : 2.4, big ? 5 : 2.4); };
    for (const b of g.buildings) {
      if (b.dead) continue;
      if (b.owner !== 0 && !b.seen) continue;
      c.fillStyle = g.players[b.owner].color; c.fillRect(b.tx * TS * sx, b.ty * TS * sx, Math.max(2, b.w * TS * sx), Math.max(2, b.h * TS * sx));
    }
    for (const u of g.units) {
      if (u.dead || u.inside) continue;
      if (u.owner !== 0) {
        const vis = g.vis[Math.floor(u.y / TS) * g.W + Math.floor(u.x / TS)] === 2;
        let seen = vis;
        if (!seen && radar) for (const r of radars) {
          const radarRange = (r.type === 'comms' ? 38 : 76) * TS;
          if (dist(r.x, r.y, u.x, u.y) < radarRange) { seen = true; break; }
        }
        if (!seen) continue;
      }
      c.fillStyle = g.players[u.owner].color; blip(u, u.cls === 'veh');
    }
    for (const n of g.map.nodes) {
      if (n.unlimited || n.amount > 0 || g.vis[Math.floor(n.y / TS) * g.W + Math.floor(n.x / TS)] === 0) continue;
      const nx = n.x * sx - 2, ny = n.y * sx - 2;
      c.fillStyle = '#3a312b'; c.fillRect(nx, ny, 4, 4);
      c.strokeStyle = '#ff6f52'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(nx, ny); c.lineTo(nx + 4, ny + 4); c.stroke();
      c.beginPath(); c.moveTo(nx + 4, ny); c.lineTo(nx, ny + 4); c.stroke();
    }
    c.drawImage(this.fogCanvas, 0, 0, S, S);
    if (g.remote) {
      c.fillStyle = '#ff5a5a';
      for (const contact of g.radarContacts) c.fillRect(contact.x * sx - 1.5, contact.y * sx - 1.5, 3, 3);
    }
    // Kamerarechteck (nur der sichtbare Spielbereich zwischen den Panels)
    const cam = this.cam, v = this.view;
    c.strokeStyle = '#fff'; c.lineWidth = 1;
    c.strokeRect((cam.x + v.x0 / cam.zoom) * sx, (cam.y + v.y0 / cam.zoom) * sx, (v.x1 - v.x0) / cam.zoom * sx, (v.y1 - v.y0) / cam.zoom * sx);
    for (const p of pings) {
      const f = (now - p.t) / 3;
      if (f > 1) continue;
      c.strokeStyle = 'rgba(255,60,60,' + (1 - f) + ')'; c.lineWidth = 2;
      c.beginPath(); c.arc(p.x * sx, p.y * sx, 4 + f * 16, 0, TAU); c.stroke();
    }
  }
}
