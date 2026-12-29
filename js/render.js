'use strict';
/* Rendering: Gelände, Gebäude, Einheiten, Effekte, Nebel, Minimap */

const CHUNK = 16; // Kacheln pro Terrain-Chunk

function hexRGB(h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }
function shade(h, f) {
  const c = hexRGB(h);
  return 'rgb(' + clamp(Math.round(c[0] * f), 0, 255) + ',' + clamp(Math.round(c[1] * f), 0, 255) + ',' + clamp(Math.round(c[2] * f), 0, 255) + ')';
}
function rgba(h, a) { const c = hexRGB(h); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }

function box(c, x, y, w, h, ht, top, front, edge) {
  c.fillStyle = front; c.fillRect(x, y + h - ht, w, ht);
  c.fillStyle = 'rgba(0,0,0,0.16)'; c.fillRect(x, y + h - ht * 0.3, w, ht * 0.3);
  c.fillStyle = top; c.fillRect(x, y - ht, w, h);
  c.strokeStyle = edge || 'rgba(0,0,0,0.4)'; c.lineWidth = 1;
  c.strokeRect(x + 0.5, y - ht + 0.5, w - 1, h - 1);
  c.beginPath(); c.moveTo(x + 0.5, y - ht + h); c.lineTo(x + 0.5, y + h - 0.5); c.lineTo(x + w - 0.5, y + h - 0.5); c.lineTo(x + w - 0.5, y - ht + h); c.stroke();
}
function cyl(c, cx, cy, r, ht, top, side) {
  c.fillStyle = side; c.fillRect(cx - r, cy - ht, r * 2, ht);
  c.beginPath(); c.ellipse(cx, cy, r, r * 0.55, 0, 0, TAU); c.fill();
  c.fillStyle = top; c.beginPath(); c.ellipse(cx, cy - ht, r, r * 0.55, 0, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 1; c.stroke();
}
function shadowRect(c, x, y, w, h, ht) {
  c.fillStyle = 'rgba(0,0,0,0.28)';
  c.beginPath(); c.moveTo(x, y + h); c.lineTo(x + w, y + h); c.lineTo(x + w + ht * 0.7, y + h + ht * 0.35); c.lineTo(x + ht * 0.7, y + h + ht * 0.35); c.closePath(); c.fill();
  c.fillRect(x + 2, y + 3, w, h);
}
function windows(c, x, y, w, n, col) {
  c.fillStyle = col || '#8fd8ff';
  const sw = w / n;
  for (let i = 0; i < n; i++) c.fillRect(x + i * sw + sw * 0.2, y, sw * 0.6, 4);
}

const BLD_DRAW = {
  hq(c, x, y, w, h, o) {
    shadowRect(c, x + 4, y + 10, w - 8, h - 14, 26);
    box(c, x + 4, y + 14, w - 8, h - 18, 16, '#9aa095', '#6d7268');
    c.fillStyle = o.team; c.fillRect(x + 4, y + h - 8, w - 8, 3);
    windows(c, x + 10, y + h - 14, w - 20, 7);
    // Hubschrauberlandeplatz
    c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 2;
    c.beginPath(); c.arc(x + w * 0.74, y + h * 0.35 - 16, 14, 0, TAU); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.7)'; c.font = 'bold 14px sans-serif'; c.textAlign = 'center'; c.fillText('H', x + w * 0.74, y + h * 0.35 - 11);
    // Kommandoturm
    const tx = x + w * 0.2, ty = y + h * 0.3, tw = w * 0.38, th = h * 0.34;
    box(c, tx, ty, tw, th, 34, '#b6bcae', '#7c8277');
    windows(c, tx + 3, ty + th - 28, tw - 6, 5);
    windows(c, tx + 3, ty + th - 18, tw - 6, 5, '#6fc2ee');
    c.fillStyle = o.team; c.fillRect(tx, ty - 34, tw, 4);
    // Antenne und Radarschüssel
    c.strokeStyle = '#333'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(tx + tw * 0.2, ty - 34); c.lineTo(tx + tw * 0.2, ty - 62); c.stroke();
    c.fillStyle = Math.sin(o.t * 5) > 0 ? '#ff3b3b' : '#661111'; c.beginPath(); c.arc(tx + tw * 0.2, ty - 62, 2.5, 0, TAU); c.fill();
    const dw = Math.abs(Math.cos(o.t * 1.2)) * 10 + 2;
    c.fillStyle = '#ddd'; c.beginPath(); c.ellipse(tx + tw * 0.7, ty - 40, dw, 8, 0, 0, TAU); c.fill(); c.strokeStyle = '#555'; c.lineWidth = 1; c.stroke();
    // Flagge
    c.strokeStyle = '#222'; c.beginPath(); c.moveTo(x + w - 14, y + h - 10); c.lineTo(x + w - 14, y + h - 58); c.stroke();
    c.fillStyle = o.team; c.beginPath(); c.moveTo(x + w - 14, y + h - 58);
    c.lineTo(x + w - 2, y + h - 54 + Math.sin(o.t * 4) * 2); c.lineTo(x + w - 14, y + h - 46); c.fill();
  },
  power(c, x, y, w, h, o) {
    shadowRect(c, x, y, w, h, 20);
    box(c, x + 2, y + h * 0.55, w - 4, h * 0.4, 8, '#7d8379', '#5a5f57');
    for (let i = 0; i < 2; i++) {
      const cx = x + w * (0.28 + i * 0.44);
      cyl(c, cx, y + h * 0.62, w * 0.2, 26, '#9ea49a', '#7c8278');
      c.fillStyle = 'rgba(255,255,255,0.4)'; c.fillRect(cx - w * 0.2, y + h * 0.62 - 20, w * 0.4, 2);
    }
    // Dampf
    for (let i = 0; i < 3; i++) {
      const ph = (o.t * 0.7 + i / 3) % 1;
      c.fillStyle = 'rgba(235,235,235,' + (0.5 * (1 - ph)) + ')';
      c.beginPath(); c.arc(x + w * 0.28 + (i % 2) * w * 0.44 + Math.sin(ph * 5 + i) * 3, y + h * 0.62 - 28 - ph * 26, 5 + ph * 8, 0, TAU); c.fill();
    }
    c.fillStyle = '#ffd24a'; c.beginPath(); c.moveTo(x + w * 0.45, y + h * 0.78); c.lineTo(x + w * 0.52, y + h * 0.78); c.lineTo(x + w * 0.48, y + h * 0.88); c.lineTo(x + w * 0.56, y + h * 0.88); c.lineTo(x + w * 0.44, y + h * 0.99); c.lineTo(x + w * 0.47, y + h * 0.9); c.lineTo(x + w * 0.4, y + h * 0.9); c.fill();
    c.fillStyle = o.team; c.fillRect(x + 2, y + h - 5, w - 4, 3);
  },
  mine(c, x, y, w, h, o) {
    c.fillStyle = '#3d3a36'; c.fillRect(x + 2, y + 2, w - 4, h - 4);
    c.strokeStyle = '#ffcc33'; c.lineWidth = 2; c.setLineDash([8, 6]); c.strokeRect(x + 3, y + 3, w - 6, h - 6); c.setLineDash([]);
    shadowRect(c, x + 8, y + h * 0.3, w * 0.4, h * 0.5, 40);
    // Förderturm
    const bx = x + w * 0.28, by = y + h * 0.78;
    c.strokeStyle = '#5b4f3e'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(bx - 12, by); c.lineTo(bx - 4, by - 48); c.moveTo(bx + 12, by); c.lineTo(bx + 4, by - 48);
    c.moveTo(bx - 10, by - 12); c.lineTo(bx + 10, by - 26); c.moveTo(bx + 10, by - 12); c.lineTo(bx - 10, by - 26); c.stroke();
    c.fillStyle = '#c9a227'; c.fillRect(bx - 8, by - 54, 16, 8);
    c.save(); c.translate(bx, by - 50); c.rotate(o.active ? o.t * 3 : 0);
    c.strokeStyle = '#222'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 7, 0, TAU); c.moveTo(-7, 0); c.lineTo(7, 0); c.moveTo(0, -7); c.lineTo(0, 7); c.stroke(); c.restore();
    // Förderband
    c.fillStyle = '#2b2b2b'; c.fillRect(x + w * 0.45, y + h * 0.55, w * 0.45, 10);
    c.strokeStyle = '#777'; c.lineWidth = 2;
    const off = o.active ? (o.t * 20) % 8 : 0;
    for (let i = -1; i < 7; i++) { const lx = x + w * 0.45 + i * 8 + off; if (lx > x + w * 0.45 && lx < x + w * 0.9) { c.beginPath(); c.moveTo(lx, y + h * 0.55); c.lineTo(lx, y + h * 0.55 + 10); c.stroke(); } }
    // Erzhaufen
    for (let i = 0; i < 6; i++) {
      c.fillStyle = i % 2 ? '#9aa3ad' : '#7d8791';
      c.beginPath(); c.arc(x + w * 0.78 + (i % 3) * 6 - 6, y + h * 0.4 + Math.floor(i / 3) * 6, 6 - (i % 2), 0, TAU); c.fill();
    }
    c.fillStyle = o.team; c.fillRect(x + w * 0.5, y + h - 12, 22, 5);
  },
  refinery(c, x, y, w, h, o) {
    shadowRect(c, x, y, w, h, 24);
    c.fillStyle = '#4a4a46'; c.fillRect(x + 2, y + 2, w - 4, h - 4);
    cyl(c, x + w * 0.27, y + h * 0.72, w * 0.19, 26, '#c9c9c0', '#9d9d94');
    cyl(c, x + w * 0.7, y + h * 0.7, w * 0.17, 22, '#d8d2c0', '#a8a28f');
    c.fillStyle = o.team; c.fillRect(x + w * 0.27 - w * 0.19, y + h * 0.72 - 10, w * 0.38, 3);
    // Rohre
    c.strokeStyle = '#6b4b2a'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(x + w * 0.27, y + h * 0.5); c.lineTo(x + w * 0.27, y + h * 0.3); c.lineTo(x + w * 0.7, y + h * 0.3); c.lineTo(x + w * 0.7, y + h * 0.45); c.stroke();
    // Fackel
    const fx = x + w * 0.86, fy = y + h * 0.5;
    c.strokeStyle = '#555'; c.lineWidth = 3; c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx, fy - 46); c.stroke();
    const fl = 8 + Math.sin(o.t * 14) * 3 + (o.active ? 4 : 0);
    const gr = c.createRadialGradient(fx, fy - 52, 1, fx, fy - 52, fl);
    gr.addColorStop(0, '#fff6c0'); gr.addColorStop(0.5, '#ff9a1a'); gr.addColorStop(1, 'rgba(255,60,0,0)');
    c.fillStyle = gr; c.beginPath(); c.arc(fx, fy - 52, fl, 0, TAU); c.fill();
    // Ölpumpe
    c.save(); c.translate(x + w * 0.5, y + h * 0.9);
    c.fillStyle = '#d9a21b'; c.fillRect(-14, -6, 28, 6);
    c.rotate(o.active ? Math.sin(o.t * 2.5) * 0.25 : 0);
    c.fillStyle = '#a07812'; c.fillRect(-18, -14, 34, 4); c.restore();
  },
  barracks(c, x, y, w, h, o) {
    shadowRect(c, x + 2, y + 6, w - 4, h - 8, 18);
    box(c, x + 2, y + 10, w - 4, h - 14, 14, '#6f7d4f', '#55603c');
    // Satteldach-Streifen
    c.fillStyle = 'rgba(0,0,0,0.18)';
    for (let i = 0; i < 6; i++) c.fillRect(x + 4, y - 4 + i * 8, w - 8, 3);
    c.fillStyle = '#4c5638'; c.fillRect(x + 2, y - 4, w - 4, 4);
    // Tür und Fenster
    c.fillStyle = '#2d3324'; c.fillRect(x + w * 0.4, y + h - 18, w * 0.2, 14);
    windows(c, x + 8, y + h - 14, w * 0.3, 3, '#cfe6a0'); windows(c, x + w * 0.64, y + h - 14, w * 0.3, 3, '#cfe6a0');
    c.fillStyle = o.team; c.fillRect(x + 2, y + h - 5, w - 4, 3);
    // Sandsäcke
    c.fillStyle = '#b5a57a';
    for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(x + w * 0.4 + i * 8, y + h + 1, 5, 3, 0, 0, TAU); c.fill(); }
    c.strokeStyle = '#222'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + w - 8, y + h - 8); c.lineTo(x + w - 8, y - 22); c.stroke();
    c.fillStyle = o.team; c.beginPath(); c.moveTo(x + w - 8, y - 22); c.lineTo(x + w + 4, y - 18 + Math.sin(o.t * 4) * 1.5); c.lineTo(x + w - 8, y - 12); c.fill();
  },
  factory(c, x, y, w, h, o) {
    shadowRect(c, x + 2, y + 6, w - 4, h - 8, 24);
    box(c, x + 2, y + 12, w - 4, h - 16, 22, '#7c8087', '#5a5e65');
    // Wellblechdach
    c.fillStyle = 'rgba(255,255,255,0.12)';
    for (let i = 0; i < 14; i++) c.fillRect(x + 4 + i * 8.5, y - 10, 3, h - 18);
    // Hallentor
    c.fillStyle = '#23262b'; c.fillRect(x + w * 0.25, y + h - 26, w * 0.5, 22);
    c.fillStyle = '#3b4048';
    for (let i = 0; i < 5; i++) c.fillRect(x + w * 0.25, y + h - 26 + i * 4.4, w * 0.5, 2);
    c.fillStyle = '#ffcc33'; c.fillRect(x + w * 0.25, y + h - 28, w * 0.5, 2);
    c.fillStyle = o.team; c.fillRect(x + 2, y + h - 5, w - 4, 3);
    // Schornstein mit Rauch
    cyl(c, x + w * 0.85, y + h * 0.35, 6, 34, '#6b5b52', '#52443d');
    for (let i = 0; i < 3; i++) {
      const ph = (o.t * 0.5 + i / 3) % 1;
      c.fillStyle = 'rgba(70,70,70,' + (0.5 * (1 - ph)) + ')';
      c.beginPath(); c.arc(x + w * 0.85 + ph * 14, y + h * 0.35 - 38 - ph * 30, 5 + ph * 8, 0, TAU); c.fill();
    }
    // Kran
    c.strokeStyle = '#d9a21b'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(x + w * 0.12, y + h - 12); c.lineTo(x + w * 0.12, y - 24); c.lineTo(x + w * 0.4, y - 24); c.stroke();
    c.lineWidth = 1; c.beginPath(); c.moveTo(x + w * 0.36, y - 24); c.lineTo(x + w * 0.36, y - 8 + Math.sin(o.t) * 3); c.stroke();
  },
  lab(c, x, y, w, h, o) {
    shadowRect(c, x + 4, y + 6, w - 8, h - 10, 20);
    box(c, x + 4, y + 14, w - 8, h - 18, 14, '#c4cad2', '#8d949e');
    windows(c, x + 10, y + h - 14, w - 20, 5, '#69e3ff');
    c.fillStyle = o.team; c.fillRect(x + 4, y + h - 8, w - 8, 3);
    const cx = x + w / 2, cy = y + h * 0.32;
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(cx + 6, cy + 18, 24, 11, 0, 0, TAU); c.fill();
    const gr = c.createRadialGradient(cx - 8, cy - 14, 2, cx, cy - 4, 26);
    gr.addColorStop(0, '#d6fbff'); gr.addColorStop(0.5, '#5cc8e8'); gr.addColorStop(1, '#25607a');
    c.fillStyle = gr; c.beginPath(); c.arc(cx, cy - 4, 24, Math.PI, TAU); c.lineTo(cx + 24, cy + 6); c.lineTo(cx - 24, cy + 6); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 1; c.stroke();
    const pulse = 0.5 + 0.5 * Math.sin(o.t * 3);
    c.fillStyle = 'rgba(160,255,255,' + (0.25 + pulse * 0.35) + ')'; c.beginPath(); c.arc(cx, cy - 6, 8 + pulse * 3, 0, TAU); c.fill();
    c.strokeStyle = '#333'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + w - 14, y + h * 0.5); c.lineTo(x + w - 14, y + h * 0.1); c.stroke();
    c.fillStyle = Math.sin(o.t * 4) > 0 ? '#38ff9a' : '#0c5a35'; c.beginPath(); c.arc(x + w - 14, y + h * 0.1, 2.5, 0, TAU); c.fill();
  },
  turret_mg(c, x, y, w, h, o) {
    const cx = x + w / 2, cy = y + h / 2;
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(cx + 3, cy + 4, 14, 11, 0, 0, TAU); c.fill();
    c.fillStyle = '#b5a57a'; c.beginPath(); c.arc(cx, cy, 14, 0, TAU); c.fill();
    c.strokeStyle = '#8a7c58'; c.lineWidth = 2; c.stroke();
    c.save(); c.translate(cx, cy); c.rotate(o.ang);
    c.fillStyle = '#444'; c.fillRect(2, -2, 16 - o.recoil * 3, 4);
    c.fillStyle = '#5d6b3d'; c.beginPath(); c.arc(0, 0, 7, 0, TAU); c.fill();
    c.fillStyle = o.team; c.fillRect(-4, -2, 4, 4);
    c.restore();
  },
  turret_cannon(c, x, y, w, h, o) {
    const cx = x + w / 2, cy = y + h / 2;
    c.fillStyle = 'rgba(0,0,0,0.28)'; c.beginPath(); c.ellipse(cx + 4, cy + 6, 27, 22, 0, 0, TAU); c.fill();
    c.fillStyle = '#8b9096'; c.beginPath();
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.39; c.lineTo(cx + Math.cos(a) * 28, cy + Math.sin(a) * 26); }
    c.fill(); c.strokeStyle = '#5d6168'; c.lineWidth = 3; c.stroke();
    c.save(); c.translate(cx, cy); c.rotate(o.ang);
    c.fillStyle = '#3b3f45'; c.fillRect(6, -4, 30 - o.recoil * 7, 8); c.fillRect(32 - o.recoil * 7, -5, 5, 10);
    c.fillStyle = '#6e7a52'; c.beginPath(); c.arc(0, 0, 13, 0, TAU); c.fill(); c.strokeStyle = '#3b4430'; c.lineWidth = 2; c.stroke();
    c.fillStyle = o.team; c.fillRect(-8, -3, 6, 6);
    c.restore();
  },
  radar(c, x, y, w, h, o) {
    shadowRect(c, x + 4, y + 8, w - 8, h - 12, 18);
    box(c, x + 6, y + 18, w - 12, h - 22, 12, '#9ea4ad', '#6e747d');
    c.fillStyle = o.team; c.fillRect(x + 6, y + h - 7, w - 12, 3);
    const cx = x + w / 2, cy = y + h * 0.3;
    c.strokeStyle = '#555'; c.lineWidth = 3; c.beginPath(); c.moveTo(cx, cy + 8); c.lineTo(cx, cy - 10); c.stroke();
    const ang = o.t * (o.active === false ? 0 : 1.4);
    c.save(); c.translate(cx, cy - 12); c.scale(Math.abs(Math.cos(ang)) * 0.8 + 0.2, 1);
    c.fillStyle = '#e4e7ea'; c.beginPath(); c.ellipse(0, 0, 18, 13, 0, 0, TAU); c.fill();
    c.strokeStyle = '#7b8088'; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#c33'; c.beginPath(); c.arc(0, 0, 2.5, 0, TAU); c.fill();
    c.restore();
  },
  repair(c, x, y, w, h, o) {
    c.fillStyle = '#5a5d62'; c.fillRect(x + 2, y + 2, w - 4, h - 4);
    c.strokeStyle = '#ffcc33'; c.lineWidth = 3; c.setLineDash([10, 8]); c.strokeRect(x + 6, y + 6, w - 12, h - 12); c.setLineDash([]);
    c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 2; c.strokeRect(x + w * 0.25, y + h * 0.3, w * 0.5, h * 0.45);
    // Portalkran
    c.strokeStyle = '#d9a21b'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(x + 8, y + h - 8); c.lineTo(x + 8, y + 6); c.lineTo(x + w - 8, y + 6); c.lineTo(x + w - 8, y + h - 8); c.stroke();
    const ax = x + w / 2 + Math.sin(o.t * 1.6) * (o.active ? w * 0.22 : 0);
    c.strokeStyle = '#444'; c.lineWidth = 3; c.beginPath(); c.moveTo(ax, y + 6); c.lineTo(ax, y + 22); c.stroke();
    c.fillStyle = o.active ? '#7dffb0' : '#888'; c.beginPath(); c.arc(ax, y + 24, 4, 0, TAU); c.fill();
    c.fillStyle = o.team; c.fillRect(x + 2, y + h - 6, w - 4, 3);
    c.strokeStyle = '#eee'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + w * 0.5 - 8, y + h * 0.58); c.lineTo(x + w * 0.5 + 8, y + h * 0.58); c.moveTo(x + w * 0.5, y + h * 0.58 - 8); c.lineTo(x + w * 0.5, y + h * 0.58 + 8); c.stroke();
  },
  airfield(c, x, y, w, h, o) {
    c.fillStyle = '#535c5b'; c.fillRect(x + 2, y + 2, w - 4, h - 4);
    c.strokeStyle = '#e8d879'; c.lineWidth = 2; c.setLineDash([8, 6]); c.strokeRect(x + 5, y + 5, w - 10, h - 10); c.setLineDash([]);
    for (let i = 0; i < 4; i++) {
      const px = x + w * (0.25 + (i % 2) * 0.5), py = y + h * (0.38 + Math.floor(i / 2) * 0.4);
      c.strokeStyle = '#deded0'; c.beginPath(); c.arc(px, py, w * 0.13, 0, TAU); c.stroke();
      c.fillStyle = '#eee'; c.font = 'bold 16px sans-serif'; c.textAlign = 'center'; c.fillText('H', px, py + 5);
    }
    box(c, x + 5, y + 6, w - 10, h * 0.16, 15, '#8a9690', '#606b64');
    c.fillStyle = o.team; c.fillRect(x + 5, y + h - 6, w - 10, 3);
  },
  flak(c, x, y, w, h, o) {
    BLD_DRAW.turret_cannon(c, x, y, w, h, o);
    c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(o.ang);
    c.fillStyle = '#202923'; c.fillRect(4, -9, 29, 4); c.fillRect(4, 5, 29, 4);
    c.fillStyle = '#ddd'; c.fillRect(-6, -2, 8, 4); c.restore();
  },
  missile_defense(c, x, y, w, h, o) {
    c.fillStyle = '#515b50'; c.fillRect(x + 4, y + 4, w - 8, h - 8);
    c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(o.ang);
    c.fillStyle = '#46543e'; c.fillRect(-16, -18, 30, 36);
    c.fillStyle = '#c9d1c7';
    for (let i = 0; i < 3; i++) { c.fillRect(-5, -14 + i * 10, 24, 6); c.fillStyle = '#da7659'; c.fillRect(16, -14 + i * 10, 4, 6); c.fillStyle = '#c9d1c7'; }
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
  c.fillStyle = '#222'; c.fillRect(x - len / 2, y - wd / 2, len, wd);
  c.strokeStyle = '#555'; c.lineWidth = 1;
  const off = moving ? (anim * 4) % 4 : 0;
  for (let i = -len / 2 + off; i < len / 2; i += 4) { c.beginPath(); c.moveTo(x + i, y - wd / 2); c.lineTo(x + i, y + wd / 2); c.stroke(); }
}
function wheel(c, x, y, r) { c.fillStyle = '#1b1b1b'; c.beginPath(); c.ellipse(x, y, r, r * 0.6, 0, 0, TAU); c.fill(); }

const UNIT_DRAW = {
  rifle(c, o) {
    const sw = o.moving ? Math.sin(o.anim * 6) * 3 : 0;
    c.fillStyle = '#2b2b24'; c.beginPath(); c.ellipse(-1 + sw, -3, 3, 2, 0, 0, TAU); c.ellipse(-1 - sw, 3, 3, 2, 0, 0, TAU); c.fill();
    c.fillStyle = '#5b6b3d'; c.beginPath(); c.ellipse(0, 0, 4.5, 6.5, 0, 0, TAU); c.fill();
    c.fillStyle = o.team; c.fillRect(-3, -6, 3, 12);
    c.strokeStyle = '#25251f'; c.lineWidth = 2; c.beginPath(); c.moveTo(1, 3.5); c.lineTo(13 - o.recoil * 2, 1.5); c.stroke();
    c.fillStyle = '#d2a679'; c.beginPath(); c.arc(4, 3.2, 1.6, 0, TAU); c.arc(8, 2, 1.6, 0, TAU); c.fill();
    c.fillStyle = '#46552f'; c.beginPath(); c.arc(1, 0, 3.6, 0, TAU); c.fill();
    c.strokeStyle = o.team; c.lineWidth = 1; c.beginPath(); c.arc(1, 0, 3.6, -0.6, 0.6); c.stroke();
  },
  mg(c, o) {
    const sw = o.moving ? Math.sin(o.anim * 5) * 2.5 : 0;
    c.fillStyle = '#2b2b24'; c.beginPath(); c.ellipse(-1 + sw, -3.5, 3, 2, 0, 0, TAU); c.ellipse(-1 - sw, 3.5, 3, 2, 0, 0, TAU); c.fill();
    c.fillStyle = '#4a5733'; c.beginPath(); c.ellipse(0, 0, 5.5, 7.5, 0, 0, TAU); c.fill();
    c.fillStyle = o.team; c.fillRect(-4, -7, 3, 14);
    c.fillStyle = '#c8b02a'; c.fillRect(-2, 1, 4, 3);
    c.strokeStyle = '#1e1e1a'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 3), c.lineTo(15 - o.recoil * 2, 1.5); c.stroke();
    c.lineWidth = 1; c.beginPath(); c.moveTo(11, 1.5); c.lineTo(13, -3); c.moveTo(11, 1.5); c.lineTo(13, 6); c.stroke();
    c.fillStyle = '#d2a679'; c.beginPath(); c.arc(5, 3.4, 1.7, 0, TAU); c.fill();
    c.fillStyle = '#3f4b2b'; c.beginPath(); c.arc(1, 0, 4, 0, TAU); c.fill();
  },
  at(c, o) {
    const sw = o.moving ? Math.sin(o.anim * 5.5) * 3 : 0;
    c.fillStyle = '#2b2b24'; c.beginPath(); c.ellipse(-1 + sw, -3, 3, 2, 0, 0, TAU); c.ellipse(-1 - sw, 3, 3, 2, 0, 0, TAU); c.fill();
    c.fillStyle = '#5e5a3a'; c.beginPath(); c.ellipse(0, 0, 4.8, 6.8, 0, 0, TAU); c.fill();
    c.fillStyle = o.team; c.fillRect(-3, -6, 3, 12);
    c.fillStyle = '#3d4a2c'; c.fillRect(-12 + o.recoil * 2, -1.5, 20, 4);
    c.fillStyle = '#222'; c.beginPath(); c.moveTo(8, -3); c.lineTo(13, -4.5); c.lineTo(13, 6); c.lineTo(8, 4.5); c.fill();
    c.fillStyle = '#d2a679'; c.beginPath(); c.arc(4, 3.5, 1.6, 0, TAU); c.fill();
    c.fillStyle = '#46552f'; c.beginPath(); c.arc(1, 0, 3.6, 0, TAU); c.fill();
  },
  sniper(c, o) {
    const sw = o.moving ? Math.sin(o.anim * 5) * 2.5 : 0;
    c.fillStyle = '#2b2b24'; c.beginPath(); c.ellipse(-1 + sw, -3, 3, 2, 0, 0, TAU); c.ellipse(-1 - sw, 3, 3, 2, 0, 0, TAU); c.fill();
    c.fillStyle = '#3d5232'; c.beginPath(); c.ellipse(0, 0, 5, 7, 0, 0, TAU); c.fill();
    c.fillStyle = '#4e6a3c'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(-3 + (i % 3) * 3, -4 + i * 2, 1.6, 0, TAU); c.fill(); }
    c.fillStyle = o.team; c.fillRect(-3, -6, 2, 12);
    c.strokeStyle = '#1b1b18'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 3), c.lineTo(21 - o.recoil * 3, 1.5); c.stroke();
    c.fillStyle = '#222'; c.fillRect(7, -1, 6, 3);
    c.fillStyle = '#d2a679'; c.beginPath(); c.arc(5, 3, 1.6, 0, TAU); c.fill();
    c.fillStyle = '#34452b'; c.beginPath(); c.arc(1, 0, 3.8, 0, TAU); c.fill();
  },
  medic(c, o) {
    const sw = o.moving ? Math.sin(o.anim * 6) * 3 : 0;
    c.fillStyle = '#2b2b24'; c.beginPath(); c.ellipse(-1 + sw, -3, 3, 2, 0, 0, TAU); c.ellipse(-1 - sw, 3, 3, 2, 0, 0, TAU); c.fill();
    c.fillStyle = '#e8e8e8'; c.beginPath(); c.ellipse(0, 0, 4.8, 6.8, 0, 0, TAU); c.fill();
    c.fillStyle = '#c93030'; c.fillRect(-3.6, -1, 4.5, 2); c.fillRect(-2.4, -2.5, 2, 5);
    c.fillStyle = '#d9d9c8'; c.fillRect(-7, -4, 4, 8);
    c.fillStyle = o.team; c.fillRect(-1, -6, 2, 12);
    c.fillStyle = '#d2a679'; c.beginPath(); c.arc(4, 3, 1.6, 0, TAU); c.arc(4, -3, 1.6, 0, TAU); c.fill();
    c.fillStyle = '#f0f0f0'; c.beginPath(); c.arc(1, 0, 3.5, 0, TAU); c.fill();
    c.fillStyle = '#c93030'; c.fillRect(1.5, -0.6, 2, 1.2);
  },
  worker(c, o) {
    wheel(c, -8, -9, 3.5); wheel(c, -8, 9, 3.5); wheel(c, 7, -9, 3.5); wheel(c, 7, 9, 3.5);
    c.fillStyle = '#c9a227'; c.fillRect(-14, -7, 20, 14);
    c.fillStyle = '#8a6f12'; c.fillRect(-14, -7, 20, 2);
    c.fillStyle = o.team; c.fillRect(-10, -1.5, 14, 3);
    c.fillStyle = '#d8d8d0'; c.fillRect(6, -6, 8, 12);
    c.fillStyle = '#7ccfee'; c.fillRect(10, -5, 3, 10);
    // Greifarm
    const swing = o.gather ? Math.sin(o.anim * 6) * 0.3 : 0;
    c.save(); c.translate(-14, 0); c.rotate(swing);
    c.strokeStyle = '#555'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, 0); c.lineTo(-8, 0); c.stroke();
    c.fillStyle = '#444'; c.beginPath(); c.moveTo(-8, -4); c.lineTo(-13, 0); c.lineTo(-8, 4); c.fill();
    c.restore();
    if (o.carry > 0) { c.fillStyle = o.carryType === 'oil' ? '#222' : '#9aa3ad'; c.beginPath(); c.arc(-5, 0, 3 + o.carry / 18, 0, TAU); c.fill(); }
  },
  jeep(c, o) {
    wheel(c, -8, -9, 3.5); wheel(c, -8, 9, 3.5); wheel(c, 8, -9, 3.5); wheel(c, 8, 9, 3.5);
    c.fillStyle = '#6a7a46'; c.beginPath(); c.moveTo(-13, -7); c.lineTo(13, -6); c.lineTo(15, -3); c.lineTo(15, 3); c.lineTo(13, 6); c.lineTo(-13, 7); c.closePath(); c.fill();
    c.strokeStyle = '#3d4a2b'; c.lineWidth = 1; c.stroke();
    c.fillStyle = '#7ccfee'; c.fillRect(2, -5, 3, 10);
    c.fillStyle = '#4d5a33'; c.fillRect(-12, -5, 12, 10);
    c.fillStyle = o.team; c.fillRect(-10, -1.5, 8, 3);
    c.strokeStyle = '#222'; c.lineWidth = 2; c.beginPath(); c.moveTo(-6, 0); c.lineTo(12 - o.recoil * 2, 0); c.stroke();
    c.fillStyle = '#333'; c.beginPath(); c.arc(-6, 0, 3, 0, TAU); c.fill();
  },
  apc(c, o) {
    track(c, 0, -11, 32, 6, o.anim, o.moving); track(c, 0, 11, 32, 6, o.anim, o.moving);
    c.fillStyle = '#6a7a46'; c.beginPath(); c.moveTo(-15, -8); c.lineTo(10, -8); c.lineTo(17, -4); c.lineTo(17, 4); c.lineTo(10, 8); c.lineTo(-15, 8); c.closePath(); c.fill();
    c.strokeStyle = '#3d4a2b'; c.lineWidth = 1; c.stroke();
    c.fillStyle = '#58663a'; c.fillRect(-13, -6, 14, 12);
    c.fillStyle = o.team; c.fillRect(-12, -2, 9, 4);
    c.fillStyle = '#333'; c.beginPath(); c.arc(5, 0, 4.5, 0, TAU); c.fill();
    c.strokeStyle = '#1b1b1b'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(5, 0); c.lineTo(17 - o.recoil * 2, 0); c.stroke();
    if (o.cargo) { c.fillStyle = '#e6e6e6'; for (let i = 0; i < o.cargo; i++) { c.beginPath(); c.arc(-10 + i * 2.6, 0, 1.2, 0, TAU); c.fill(); } }
  },
  medium(c, o) {
    track(c, 0, -10, 34, 7, o.anim, o.moving); track(c, 0, 10, 34, 7, o.anim, o.moving);
    c.fillStyle = '#6a7a46'; c.beginPath(); c.moveTo(-16, -8); c.lineTo(14, -8); c.lineTo(18, -4); c.lineTo(18, 4); c.lineTo(14, 8); c.lineTo(-16, 8); c.closePath(); c.fill();
    c.strokeStyle = '#3d4a2b'; c.lineWidth = 1; c.stroke();
    c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(-15, -2, 8, 4);
    c.save(); c.rotate(o.tdiff);
    c.fillStyle = '#323a22'; c.fillRect(6, -2.2, 17 - o.recoil * 5, 4.4);
    c.fillStyle = '#222'; c.fillRect(21 - o.recoil * 5, -3, 4, 6);
    c.fillStyle = '#5c6b3c'; c.beginPath(); c.ellipse(-1, 0, 11, 8.5, 0, 0, TAU); c.fill();
    c.strokeStyle = '#3d4a2b'; c.stroke();
    c.fillStyle = o.team; c.fillRect(-8, -1.5, 6, 3);
    c.fillStyle = '#2b3220'; c.beginPath(); c.arc(-3, -3, 2.5, 0, TAU); c.fill();
    c.restore();
  },
  heavy(c, o) {
    track(c, 0, -13, 42, 9, o.anim, o.moving); track(c, 0, 13, 42, 9, o.anim, o.moving);
    c.fillStyle = '#5a6a3c'; c.beginPath(); c.moveTo(-20, -10); c.lineTo(17, -10); c.lineTo(23, -5); c.lineTo(23, 5); c.lineTo(17, 10); c.lineTo(-20, 10); c.closePath(); c.fill();
    c.strokeStyle = '#2f3a20'; c.lineWidth = 1.5; c.stroke();
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(-19, -3, 9, 6);
    c.save(); c.rotate(o.tdiff);
    c.fillStyle = '#2a301c'; c.fillRect(8, -5, 22 - o.recoil * 6, 3.2); c.fillRect(8, 1.8, 22 - o.recoil * 6, 3.2);
    c.fillStyle = '#1b1b1b'; c.fillRect(27 - o.recoil * 6, -6, 5, 5); c.fillRect(27 - o.recoil * 6, 1, 5, 5);
    c.fillStyle = '#4f5e33'; c.beginPath(); c.moveTo(-14, -9); c.lineTo(10, -8); c.lineTo(14, 0); c.lineTo(10, 8); c.lineTo(-14, 9); c.closePath(); c.fill();
    c.strokeStyle = '#2f3a20'; c.stroke();
    c.fillStyle = o.team; c.fillRect(-11, -2, 8, 4);
    c.fillStyle = '#2b3220'; c.beginPath(); c.arc(-4, -5, 3, 0, TAU); c.fill();
    c.restore();
  },
  artillery(c, o) {
    track(c, 0, -10, 36, 7, o.anim, o.moving); track(c, 0, 10, 36, 7, o.anim, o.moving);
    c.fillStyle = '#7a7a52'; c.fillRect(-17, -8, 32, 16);
    c.strokeStyle = '#464630'; c.lineWidth = 1; c.strokeRect(-17, -8, 32, 16);
    c.fillStyle = '#3d3d28'; c.fillRect(-19, -8, 3, 16);
    c.save(); c.rotate(o.tdiff);
    c.fillStyle = '#2b2b22'; c.fillRect(-2, -2.5, 30 - o.recoil * 9, 5);
    c.fillStyle = '#18181a'; c.fillRect(26 - o.recoil * 9, -3.5, 5, 7);
    c.fillStyle = '#5f5f40'; c.beginPath(); c.ellipse(-3, 0, 9, 8, 0, 0, TAU); c.fill(); c.stroke();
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
    const n = hash2(Math.floor(tx * 4), Math.floor(ty * 4), 5), m = vnoise(tx / 5, ty / 5, 3);
    switch (t) {
      case T.GRASS: return 'rgb(' + Math.round(70 + m * 24 + n * 8) + ',' + Math.round(110 + m * 30 + n * 10) + ',' + Math.round(52 + m * 12) + ')';
      case T.FOREST: return 'rgb(' + Math.round(52 + m * 14) + ',' + Math.round(84 + m * 20) + ',' + Math.round(42 + m * 8) + ')';
      case T.DIRT: return 'rgb(' + Math.round(128 + m * 26 + n * 8) + ',' + Math.round(100 + m * 20 + n * 6) + ',' + Math.round(66 + m * 12) + ')';
      case T.ROAD: return 'rgb(' + Math.round(110 + n * 10) + ',' + Math.round(104 + n * 10) + ',' + Math.round(92 + n * 8) + ')';
      case T.SAND: return 'rgb(' + Math.round(204 + n * 12) + ',' + Math.round(188 + n * 10) + ',' + Math.round(132 + n * 10) + ')';
      case T.ROCK: return 'rgb(' + Math.round(88 + n * 12) + ',' + Math.round(88 + n * 12) + ',' + Math.round(84 + n * 12) + ')';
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
      for (let sj = 0; sj < 4; sj++) for (let si = 0; si < 4; si++) {
        c.fillStyle = this.groundColor(t, tx + si / 4, ty + sj / 4);
        c.fillRect(px + si * 8, py + sj * 8, 8, 8);
      }
      const n = hash2(tx, ty, seed);
      if (t === T.GRASS || t === T.FOREST) {
        c.strokeStyle = 'rgba(30,70,20,0.35)'; c.lineWidth = 1;
        for (let i = 0; i < 4; i++) {
          const gx = px + hash2(tx * 7 + i, ty, seed) * TS, gy = py + hash2(tx, ty * 7 + i, seed) * TS;
          c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx + 1, gy - 4); c.stroke();
        }
        if (n > 0.9 && t === T.GRASS) { c.fillStyle = n > 0.95 ? '#f2e66b' : '#f4f4f4'; c.fillRect(px + n * 300 % 28 + 2, py + n * 700 % 26 + 2, 2, 2); }
      } else if (t === T.DIRT || t === T.ROAD) {
        c.fillStyle = 'rgba(60,40,20,0.25)';
        for (let i = 0; i < 5; i++) c.fillRect(px + hash2(tx * 3 + i, ty, seed) * TS, py + hash2(tx, ty * 3 + i, seed) * TS, 2, 2);
        c.fillStyle = 'rgba(255,255,255,0.08)';
        for (let i = 0; i < 3; i++) c.fillRect(px + hash2(tx * 5 + i, ty, seed + 1) * TS, py + hash2(tx, ty * 5 + i, seed + 1) * TS, 3, 2);
      } else if (t === T.SAND) {
        c.fillStyle = 'rgba(150,120,70,0.25)';
        for (let i = 0; i < 4; i++) c.fillRect(px + hash2(tx * 3 + i, ty, seed) * TS, py + hash2(tx, ty * 3 + i, seed) * TS, 2, 1);
      }
      // weiche Übergänge zum Nachbarn
      if (t !== T.WATER) {
        const dirs = [[0, -1, 0, 0, TS, 8, 0, 1], [0, 1, 0, TS - 8, TS, 8, 0, -1], [-1, 0, 0, 0, 8, TS, 1, 0], [1, 0, TS - 8, 0, 8, TS, -1, 0]];
        for (const d of dirs) {
          const nt = tileAt(tx + d[0], ty + d[1]);
          if (nt === t || nt === T.WATER || nt === T.ROCK || (t === T.FOREST && nt === T.GRASS) || (t === T.GRASS && nt === T.FOREST) || (t === T.ROAD)) continue;
          if (nt === T.ROAD && t === T.DIRT) continue;
          const col = this.groundColor(nt === T.FOREST ? T.GRASS : nt, tx + d[0], ty + d[1]);
          const gx = px + d[2] + (d[0] > 0 ? 8 : 0) - (d[0] > 0 ? 0 : 0), gy = py + d[3];
          let gr;
          if (d[0] !== 0) { gr = c.createLinearGradient(d[0] > 0 ? px + TS : px, 0, d[0] > 0 ? px + TS - 9 : px + 9, 0); }
          else { gr = c.createLinearGradient(0, d[1] > 0 ? py + TS : py, 0, d[1] > 0 ? py + TS - 9 : py + 9); }
          gr.addColorStop(0, col.replace('rgb', 'rgba').replace(')', ',0.85)')); gr.addColorStop(1, col.replace('rgb', 'rgba').replace(')', ',0)'));
          c.fillStyle = gr; c.fillRect(px + (d[0] > 0 ? TS - 9 : 0), py + (d[1] > 0 ? TS - 9 : 0), d[0] !== 0 ? 9 : TS, d[1] !== 0 ? 9 : TS);
        }
      } else {
        // Wasser: Tiefe und Schaumkante
        const deep = vnoise(tx / 3, ty / 3, seed + 11);
        c.fillStyle = 'rgba(10,40,90,' + (deep * 0.35) + ')'; c.fillRect(px, py, TS, TS);
        c.strokeStyle = 'rgba(230,245,255,0.55)'; c.lineWidth = 2;
        if (tileAt(tx, ty - 1) !== T.WATER) { c.beginPath(); c.moveTo(px, py + 1); c.lineTo(px + TS, py + 1); c.stroke(); }
        if (tileAt(tx, ty + 1) !== T.WATER) { c.beginPath(); c.moveTo(px, py + TS - 1); c.lineTo(px + TS, py + TS - 1); c.stroke(); }
        if (tileAt(tx - 1, ty) !== T.WATER) { c.beginPath(); c.moveTo(px + 1, py); c.lineTo(px + 1, py + TS); c.stroke(); }
        if (tileAt(tx + 1, ty) !== T.WATER) { c.beginPath(); c.moveTo(px + TS - 1, py); c.lineTo(px + TS - 1, py + TS); c.stroke(); }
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
          c.fillStyle = 'rgba(0,0,0,0.28)'; c.beginPath(); c.ellipse(x + 5, y + 5, r, r * 0.7, 0, 0, TAU); c.fill();
          c.fillStyle = '#2d4f1f'; c.beginPath(); c.arc(x, y - 6, r, 0, TAU); c.fill();
          c.fillStyle = '#3d6b2a'; c.beginPath(); c.arc(x - 2, y - 8, r * 0.7, 0, TAU); c.fill();
          c.fillStyle = 'rgba(160,220,100,0.35)'; c.beginPath(); c.arc(x - 4, y - 11, r * 0.35, 0, TAU); c.fill();
        }
      } else if (t === T.ROCK) {
        for (let i = 0; i < 2; i++) {
          const ox = 4 + hash2(tx * 13 + i, ty, seed) * (TS - 8), oy = 4 + hash2(tx, ty * 13 + i, seed) * (TS - 8);
          const r = 8 + hash2(tx + i * 5, ty, seed + 2) * 7;
          const x = px + ox, y = py + oy;
          c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(x + 4, y + 5, r, r * 0.7, 0, 0, TAU); c.fill();
          c.fillStyle = '#6f6f6b'; c.beginPath();
          for (let k = 0; k < 7; k++) { const a = k / 7 * TAU, rr = r * (0.8 + hash2(tx + k, ty + i, seed) * 0.3); c.lineTo(x + Math.cos(a) * rr, y - 4 + Math.sin(a) * rr * 0.8); }
          c.fill();
          c.fillStyle = '#8d8d88'; c.beginPath(); c.arc(x - r * 0.2, y - 4 - r * 0.25, r * 0.5, 0, TAU); c.fill();
          c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 1; c.stroke();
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
      if (n.building || n.amount <= 0) { if (!n.building && n.amount <= 0) this.drawDepleted(c, n); continue; }
      if (n.x < vx0 - 80 || n.x > vx1 + 80 || n.y < vy0 - 80 || n.y > vy1 + 80) continue;
      const tv = g.vis[Math.floor(n.y / TS) * g.W + Math.floor(n.x / TS)];
      if (tv === 0) continue;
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
        c.fillStyle = 'rgba(20,16,12,0.85)'; c.beginPath(); c.ellipse(0, 0, 20, 14, 0, 0, TAU); c.fill();
        c.fillStyle = '#2b2b27'; c.fillRect(-14, -8, 28, 16); c.fillStyle = '#17171a'; c.fillRect(-4, -6, 14, 12);
        c.strokeStyle = '#111'; c.lineWidth = 2; c.strokeRect(-14, -8, 28, 16);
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
    // Einheiten
    const units = [];
    for (const u of g.units) {
      if (u.dead || u.inside) continue;
      if (u.x < vx0 - 50 || u.x > vx1 + 50 || u.y < vy0 - 50 || u.y > vy1 + 50) continue;
      if (u.owner !== 0 && seeTile(u.x, u.y) !== 2) continue;
      units.push(u);
    }
    units.sort((a, b) => a.y - b.y);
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
      c.fillStyle = PLAYER_COLORS[0]; c.beginPath(); c.moveTo(r.x, r.y - 24); c.lineTo(r.x + 14, r.y - 19 + Math.sin(now * 5) * 1.5); c.lineTo(r.x, r.y - 14); c.fill();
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
        c.fillStyle = '#7e8a96'; c.beginPath(); c.moveTo(x - s, y); c.lineTo(x - s * 0.3, y - s * 1.2); c.lineTo(x + s * 0.7, y - s * 0.9); c.lineTo(x + s, y + s * 0.2); c.lineTo(x, y + s * 0.5); c.closePath(); c.fill();
        c.fillStyle = '#b8c4d0'; c.beginPath(); c.moveTo(x - s * 0.3, y - s * 1.2); c.lineTo(x + s * 0.7, y - s * 0.9); c.lineTo(x, y - s * 0.2); c.closePath(); c.fill();
        const tw = Math.sin(now * 3 + i * 2 + n.id);
        if (tw > 0.93) { c.fillStyle = 'rgba(255,255,255,0.9)'; c.fillRect(x - 1, y - s - 1, 2, 2); }
      }
    } else {
      c.fillStyle = 'rgba(15,12,10,0.8)'; c.beginPath(); c.ellipse(cx, cy, 50, 38, 0.1, 0, TAU); c.fill();
      const gr = c.createRadialGradient(cx - 10, cy - 8, 2, cx, cy, 44);
      gr.addColorStop(0, 'rgba(70,60,90,0.9)'); gr.addColorStop(0.6, 'rgba(10,10,14,0.95)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = gr; c.beginPath(); c.ellipse(cx, cy, 44 * (0.6 + f * 0.4), 32 * (0.6 + f * 0.4), 0.1, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(160,140,220,' + (0.25 + 0.15 * Math.sin(now * 2 + n.id)) + ')'; c.lineWidth = 2;
      c.beginPath(); c.ellipse(cx - 8, cy - 6, 14, 8, 0.2, 0.2, 2.2); c.stroke();
    }
  }
  drawDepleted(c, n) {
    c.fillStyle = 'rgba(30,24,18,0.5)'; c.beginPath(); c.ellipse(n.x, n.y, 44, 34, 0, 0, TAU); c.fill();
  }

  drawBuildingEntity(c, b, now, o) {
    const g = this.g;
    const x = b.tx * TS, y = b.ty * TS, w = b.w * TS, h = b.h * TS;
    const team = PLAYER_COLORS[b.owner];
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
      c.strokeStyle = b.owner === 0 ? '#58ff7a' : '#ff5a5a'; c.lineWidth = 2;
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
      c.fillStyle = 'rgba(0,0,0,0.65)'; c.fillRect(bx - 1, by - 1, bw + 2, 6);
      const f = clamp(b.hp / b.maxHp, 0, 1);
      c.fillStyle = f > 0.6 ? '#46d65a' : f > 0.3 ? '#e8c32a' : '#e0432c'; c.fillRect(bx, by, bw * f, 4);
      if (!b.built) { c.fillStyle = '#4aa8ff'; c.fillRect(bx, by + 5, bw * b.progress, 2); }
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
    const team = PLAYER_COLORS[u.owner];
    const def = u.def;
    // Schatten
    c.fillStyle = 'rgba(0,0,0,0.25)';
    c.beginPath(); c.ellipse(u.x + 3, u.y + 4, def.r + (u.cls === 'veh' ? 6 : 1), def.r * 0.7 + (u.cls === 'veh' ? 3 : 0), 0, 0, TAU); c.fill();
    if (selected) {
      c.strokeStyle = u.owner === 0 ? '#58ff7a' : '#ff5a5a'; c.lineWidth = 1.8;
      c.beginPath(); c.ellipse(u.x, u.y + 2, def.r + 5, (def.r + 5) * 0.75, 0, 0, TAU); c.stroke();
    }
    c.save();
    c.translate(u.x, u.y); c.rotate(u.angle);
    const o = { team, anim: u.anim, moving: u.moving, recoil: u.recoil, tdiff: def.turret ? angDiff(u.angle, u.tAngle) : 0 };
    if (u.type === 'worker') { o.gather = u.order === 'harvest' && u.h && u.h.phase === 'gather'; o.carry = u.h ? u.h.carry : 0; o.carryType = u.h ? u.h.type : ''; }
    if (u.cargo) o.cargo = u.cargo.length;
    if (u.cls === 'veh') { /* Fahrzeug-Sprites zeigen nach rechts */ }
    UNIT_DRAW[def.body](c, o);
    if (u.flash > 0) { c.globalAlpha = u.flash * 3; c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, def.r + 2, 0, TAU); c.fill(); c.globalAlpha = 1; }
    c.restore();
    if (selected || u.hp < u.maxHp) {
      const bw = def.r * 2 + 8, bx = u.x - bw / 2, by = u.y - def.r - 12;
      c.fillStyle = 'rgba(0,0,0,0.65)'; c.fillRect(bx - 1, by - 1, bw + 2, 5);
      const f = clamp(u.hp / u.maxHp, 0, 1);
      c.fillStyle = f > 0.6 ? '#46d65a' : f > 0.3 ? '#e8c32a' : '#e0432c'; c.fillRect(bx, by, bw * f, 3);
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
    BLD_DRAW[pl.type](c, x, y, w, h, { team: PLAYER_COLORS[0], t: now, ang: -Math.PI / 2, active: false, recoil: 0 });
    c.globalAlpha = 1;
    c.strokeStyle = pl.ok ? '#3dff72' : '#ff4040'; c.lineWidth = 2; c.strokeRect(x, y, w, h);
    const wp = def.w_;
    if (wp) { c.strokeStyle = 'rgba(255,255,255,0.3)'; c.setLineDash([6, 6]); c.beginPath(); c.arc(x + w / 2, y + h / 2, wp.range * TS, 0, TAU); c.stroke(); c.setLineDash([]); }
  }

  /* ---------- Icons ---------- */
  iconFor(kind, type) {
    const key = kind + type;
    if (this.iconCache[key]) return this.iconCache[key];
    const cv = document.createElement('canvas'); cv.width = 56; cv.height = 56;
    const c = cv.getContext('2d');
    c.fillStyle = 'rgba(0,0,0,0.0)';
    if (kind === 'b') {
      const d = BUILDINGS[type], w = d.w * TS, h = d.h * TS;
      const s = Math.min(50 / w, 50 / (h + d.height));
      c.translate(28, 28 + 2); c.scale(s, s); c.translate(-w / 2, -(h - d.height) / 2);
      BLD_DRAW[type](c, 0, 0, w, h, { team: PLAYER_COLORS[0], t: 0.3, ang: -Math.PI / 2, active: true, recoil: 0 });
    } else if (kind === 'a') {
      c.fillStyle = '#d5b75d'; c.fillRect(18, 12, 20, 32);
      c.beginPath(); c.moveTo(18, 12); c.lineTo(28, 3); c.lineTo(38, 12); c.fill();
      c.fillStyle = '#754c35'; c.fillRect(18, 38, 20, 6);
    } else {
      const d = UNITS[type];
      c.translate(28, 28); c.scale(1.5 * (d.cls === 'inf' ? 1.3 : 1), 1.5 * (d.cls === 'inf' ? 1.3 : 1)); c.rotate(-Math.PI / 2 + 0.5);
      UNIT_DRAW[d.body](c, { team: PLAYER_COLORS[0], anim: 0, moving: false, recoil: 0, tdiff: 0, cargo: 0 });
    }
    return (this.iconCache[key] = cv.toDataURL());
  }

  /* ---------- Minimap ---------- */
  buildMiniBase() {
    const g = this.g;
    const cv = document.createElement('canvas'); cv.width = g.W; cv.height = g.H;
    const c = cv.getContext('2d');
    const img = c.createImageData(g.W, g.H);
    const cols = { 0: [82, 122, 58], 1: [136, 106, 70], 2: [116, 108, 96], 3: [206, 190, 138], 4: [40, 72, 34], 5: [104, 104, 100], 6: [32, 86, 140] };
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
      if (n.amount <= 0 || g.vis[Math.floor(n.y / TS) * g.W + Math.floor(n.x / TS)] === 0) continue;
      c.fillStyle = n.type === 'metal' ? '#d6e2ee' : '#16161c'; c.fillRect(n.x * sx - 2, n.y * sx - 2, 4, 4);
      if (n.type === 'oil') { c.strokeStyle = '#a78bfa'; c.lineWidth = 1; c.strokeRect(n.x * sx - 2, n.y * sx - 2, 4, 4); }
    }
    const radar = g.players[0].radar;
    const radars = radar ? g.buildings.filter(b => b.owner === 0 && b.type === 'radar' && b.built && !b.dead) : [];
    const blip = (e, big) => { c.fillRect(e.x * sx - (big ? 2.5 : 1.2), e.y * sx - (big ? 2.5 : 1.2), big ? 5 : 2.4, big ? 5 : 2.4); };
    for (const b of g.buildings) {
      if (b.dead) continue;
      if (b.owner !== 0 && !b.seen) continue;
      c.fillStyle = PLAYER_COLORS[b.owner]; c.fillRect(b.tx * TS * sx, b.ty * TS * sx, Math.max(2, b.w * TS * sx), Math.max(2, b.h * TS * sx));
    }
    for (const u of g.units) {
      if (u.dead || u.inside) continue;
      if (u.owner !== 0) {
        const vis = g.vis[Math.floor(u.y / TS) * g.W + Math.floor(u.x / TS)] === 2;
        let seen = vis;
        if (!seen && radar) for (const r of radars) if (dist(r.x, r.y, u.x, u.y) < 38 * TS) { seen = true; break; }
        if (!seen) continue;
      }
      c.fillStyle = PLAYER_COLORS[u.owner]; blip(u, u.cls === 'veh');
    }
    c.drawImage(this.fogCanvas, 0, 0, S, S);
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
