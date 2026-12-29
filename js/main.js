'use strict';
/* Anwendungs-Rahmen: Spielschleife, Einstellungen, Spielstart, Speichern/Laden */

const STEP = 1 / 30;

class App {
  constructor() {
    this.canvas = document.getElementById('game');
    this.settings = this.loadSettings();
    this.audio = new AudioEngine();
    this.audio.setSettings(this.settings);
    this.game = null; this.running = false; this.paused = false; this.speed = 1; this.acc = 0;
    this.last = performance.now(); this.frame = 0; this.engT = 0; this.engLevel = 0;
    this.lastCfg = { mode: 'free', difficulty: 'medium' };
    this.campaignProgress = 0;
    try { this.campaignProgress = clamp(parseInt(localStorage.getItem('warforge.campaign') || '0', 10) || 0, 0, MISSIONS.length - 1); } catch (e) { /* ignorieren */ }
    this.renderer = new Renderer(this.canvas, null);
    this.ui = new UI(this);
    this.ui.show('main');
    window.addEventListener('resize', () => { this.renderer.resize(); if (this.game) this.renderer.clampCam(); });
    window.addEventListener('keydown', () => this.audio.init(), { once: true });
    requestAnimationFrame(t => this.loop(t));
  }

  loadSettings() {
    const def = { sfx: true, music: true, sfxVol: 0.7, musicVol: 0.5, edge: true };
    try { return Object.assign(def, JSON.parse(localStorage.getItem('warforge.settings') || '{}')); } catch (e) { return def; }
  }
  saveSettings() {
    try { localStorage.setItem('warforge.settings', JSON.stringify(this.settings)); } catch (e) { /* ignorieren */ }
    this.audio.setSettings(this.settings);
  }

  attach(g) {
    this.game = g;
    this.renderer.setGame(g);
    const ui = this.ui;
    g.hooks.notify = (t, k, x, y) => ui.addMessage(t, k, x, y);
    g.hooks.sfx = (n, x, y, v) => this.audio.play(n, x, y, v);
    g.hooks.banner = (t, s) => ui.banner(t, s);
    g.hooks.ping = (x, y) => ui.ping(x, y);
    g.hooks.end = r => this.onEnd(r);
    ui.resetForGame();
    document.getElementById('hud').classList.remove('hidden');
    ui.show(null);
    this.running = true; this.paused = false; this.speed = 1; this.acc = 0; this.ended = false;
    this.renderer.cam.zoom = 1.15;
    const hq = g.buildings.find(b => b.owner === 0 && b.type === 'hq');
    if (hq) this.renderer.centerOn(hq.x, hq.y + 40);
    this.audio.init();
  }

  startGame(cfg) {
    this.lastCfg = cfg;
    const g = new Game(cfg);
    this.attach(g);
    this.ui.addMessage('Willkommen, Kommandant! Baue Kraftwerk und Minen, dann Kaserne.', 'info');
    if (g.protectionRemaining() > 0) this.ui.addMessage('Schutzzeit: ' + fmtTime(g.protectionRemaining()), 'info');
    if (cfg.mode === 'survival') this.ui.addMessage('Erste Welle in ' + Math.round(g.wave.next) + ' Sekunden.', 'danger');
    if (cfg.mode === 'campaign') this.ui.banner(g.mission.name, 'Missionsziele oben links');
  }

  loadGame(data) {
    const g = Game.restore(data);
    this.lastCfg = data.cfg;
    this.attach(g);
    if (data.cam) { this.renderer.cam.x = data.cam.x; this.renderer.cam.y = data.cam.y; this.renderer.cam.zoom = data.cam.zoom; this.renderer.clampCam(); }
    this.ui.groups = data.groups || {};
    this.ui.addMessage('Spielstand geladen', 'good');
  }

  togglePause(force) {
    if (!this.game || this.game.over) return;
    this.paused = force != null ? force : !this.paused;
    if (this.paused) { this.ui.cancelModes(); this.ui.overlay('pause'); }
    else for (const s of ['pause', 'help', 'settings', 'saves']) this.ui.hideOverlay(s);
  }

  quitToMenu() {
    this.running = false; this.game = null; this.paused = false;
    document.getElementById('hud').classList.add('hidden');
    this.audio.intensity = 0;
    this.ui.show('main');
  }

  onEnd(result) {
    const g = this.game;
    this.ended = true;
    const cfg = this.lastCfg;
    if (cfg.mode === 'campaign' && result === 'victory') {
      const i = MISSIONS.findIndex(m => m.id === cfg.mission) + 1;
      if (i > this.campaignProgress && i < MISSIONS.length) {
        this.campaignProgress = i;
        try { localStorage.setItem('warforge.campaign', String(i)); } catch (e) { /* ignorieren */ }
      }
    }
    setTimeout(() => { if (this.game === g) this.ui.showResult(result); }, 1800);
  }

  loop(ts) {
    requestAnimationFrame(t => this.loop(t));
    const dt = Math.min(0.1, (ts - this.last) / 1000);
    this.last = ts;
    const g = this.game;
    if (!g) return;
    if (this.running && !this.paused) {
      this.acc += dt * this.speed;
      let n = 0;
      while (this.acc >= STEP && n < 8) { g.update(STEP); this.acc -= STEP; n++; }
      if (n >= 8) this.acc = 0;
    }
    const ui = this.ui, r = this.renderer;
    ui.update(dt);
    r.clampCam();
    // Audio-Hörposition, Musikintensität und Motorgeräusch
    const cam = r.cam;
    this.audio.listener = { x: cam.x + r.vw / cam.zoom / 2, y: cam.y + r.vh / cam.zoom / 2, range: Math.max(1000, r.vw / cam.zoom * 0.95) };
    this.audio.intensity += (g.combatLevel - this.audio.intensity) * Math.min(1, dt * 0.6);
    this.engT -= dt;
    if (this.engT <= 0) {
      this.engT = 0.3;
      let cnt = 0;
      const vx0 = cam.x, vy0 = cam.y, vx1 = cam.x + r.vw / cam.zoom, vy1 = cam.y + r.vh / cam.zoom;
      for (const u of g.units) if (u.moving && u.cls === 'veh' && u.x > vx0 && u.x < vx1 && u.y > vy0 && u.y < vy1) cnt++;
      this.engLevel = Math.min(1, cnt / 8);
    }
    this.audio.setEngine(this.paused ? 0 : this.engLevel);
    r.draw(ui.drawOpts());
    this.frame++;
    if (this.frame % 2 === 0) r.drawMinimap(document.getElementById('minimap'), ui.pings, performance.now() / 1000);
    ui.tickHUD(dt);
  }
}

window.addEventListener('DOMContentLoaded', () => { window.app = new App(); });
