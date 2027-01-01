'use strict';
/* Anwendungs-Rahmen: Spielschleife, Einstellungen, Spielstart, Speichern/Laden */

const STEP = 1 / 30;

class App {
  constructor() {
    this.canvas = document.getElementById('game');
    this.settings = this.loadSettings();
    this.audio = new AudioEngine();
    this.audio.setSettings(this.settings);
    this.touchMode = window.matchMedia('(pointer: coarse)').matches;
    document.documentElement.classList.toggle('touch-ui', this.touchMode);
    this.game = null; this.running = false; this.paused = false; this.speed = 1; this.acc = 0;
    this.last = performance.now(); this.frame = 0; this.engT = 0; this.engLevel = 0;
    this.lastCfg = { mode: 'free', difficulty: 'medium' };
    this.campaignProgress = 0;
    try { this.campaignProgress = clamp(parseInt(localStorage.getItem('warforge.campaign') || '0', 10) || 0, 0, MISSIONS.length - 1); } catch (e) { /* ignorieren */ }
    this.renderer = new Renderer(this.canvas, null);
    this.autoQuality = this.touchMode ? 'medium' : 'high';
    this.qualityTime = 0; this.qualityFrames = 0; this.qualityGood = 0;
    this.applyGraphics();
    this.ui = new UI(this);
    this.touch = new TouchController(this);
    this.canvas.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse') this.setTouchMode(false);
    });
    this.ui.show('main');
    window.addEventListener('resize', () => this.resizeViewport());
    window.addEventListener('keydown', () => this.audio.init(), { once: true });
    requestAnimationFrame(t => this.loop(t));
  }

  loadSettings() {
    const def = { sfx: true, music: true, sfxVol: 0.7, musicVol: 0.5, edge: true, graphics: 'auto', cameraSpeed: 1, zoomSpeed: 1, touchSensitivity: 1, haptic: false };
    try { return Object.assign(def, JSON.parse(localStorage.getItem('warforge.settings') || '{}')); } catch (e) { return def; }
  }
  saveSettings() {
    try { localStorage.setItem('warforge.settings', JSON.stringify(this.settings)); } catch (e) { /* ignorieren */ }
    this.audio.setSettings(this.settings);
  }

  resizeViewport() {
    const r = this.renderer, v = r.view;
    const center = r.g && v ? r.toWorld((v.x0 + v.x1) / 2, (v.y0 + v.y1) / 2) : null;
    r.resize();
    if (center) r.centerOn(center.x, center.y);
  }

  applyGraphics() {
    const quality = this.settings.graphics === 'auto' ? this.autoQuality : this.settings.graphics;
    if (this.renderer.quality === quality) return;
    this.renderer.quality = quality;
    this.resizeViewport();
  }

  sampleQuality(dt) {
    if (this.settings.graphics !== 'auto' || dt <= 0 || dt > 0.25) return;
    this.qualityTime += dt; this.qualityFrames++;
    if (this.qualityTime < 5) return;
    const fps = this.qualityFrames / this.qualityTime;
    const levels = ['low', 'medium', 'high'], current = levels.indexOf(this.autoQuality);
    if (fps < 45 && current > 0) { this.autoQuality = levels[current - 1]; this.qualityGood = 0; }
    else if (fps >= 58 && current < 2) {
      if (++this.qualityGood >= 3) { this.autoQuality = levels[current + 1]; this.qualityGood = 0; }
    } else this.qualityGood = 0;
    this.qualityTime = 0; this.qualityFrames = 0;
    this.applyGraphics();
  }

  setTouchMode(enabled) {
    if (this.touchMode === enabled) return;
    this.ui.setMobileMenu(false);
    this.ui.$('tooltip').classList.add('hidden');
    this.touchMode = enabled;
    document.documentElement.classList.toggle('touch-ui', enabled);
    this.resizeViewport();
    this.ui.cardSig = '';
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
    if (g.remote) g.reportError = reason => ui.error(reason);
    ui.resetForGame();
    this.touch.reset();
    document.getElementById('hud').classList.remove('hidden');
    ui.show(null);
    this.resizeViewport();
    this.running = true; this.paused = false; this.speed = 1; this.acc = 0; this.ended = false;
    this.ui.$('btn-speed').disabled = !!g.remote;
    this.ui.$('btn-mp-chat').classList.toggle('hidden', !g.remote);
    this.ui.$('touch-chat').classList.toggle('hidden', !g.remote);
    this.ui.$('mp-chat').classList.add('hidden');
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
    if (this.game.remote) {
      if (this.paused) { this.ui.setMobileMenu(false); this.ui.cancelModes(); this.ui.overlay('mp-menu'); }
      else this.ui.hideOverlay('mp-menu');
      return;
    }
    if (this.paused) { this.ui.setMobileMenu(false); this.ui.cancelModes(); this.ui.overlay('pause'); }
    else for (const s of ['pause', 'help', 'settings', 'saves']) this.ui.hideOverlay(s);
  }

  quitToMenu() {
    if (this.game && this.game.remote && this.ui.multiplayer) this.ui.multiplayer.exitGame();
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
    if (document.hidden) { this.audio.setEngine(0); return; }
    const g = this.game;
    if (!g) return;
    if (this.running && !this.paused) this.sampleQuality(dt);
    if (g.remote) g.animate(dt);
    else if (this.running && !this.paused) {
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
    if (this.frame % 2 === 0 && (!this.touchMode || !ui.$('leftpanel').classList.contains('mobile-closed'))) r.drawMinimap(document.getElementById('minimap'), ui.pings, performance.now() / 1000);
    ui.tickHUD(dt);
  }
}

window.addEventListener('DOMContentLoaded', () => { window.app = new App(); });
