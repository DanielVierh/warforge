'use strict';
/* Benutzeroberfläche: Menüs, HUD, Eingabe */

const SAVE_PREFIX = 'warforge.save.';
const UI_PROD_BUILDINGS = ['hq', 'barracks', 'factory', 'ammo_factory', 'airfield'];
const BUILD_CATEGORIES = {
  Wirtschaft: ['power', 'mine', 'refinery'],
  Militär: ['barracks', 'factory', 'airfield', 'ammo_factory', 'military_hq'],
  Verteidigung: ['turret_mg', 'turret_cannon', 'artillery_post', 'flak', 'missile_defense'],
  Unterstützung: ['lab', 'radar', 'repair', 'workshop', 'hospital', 'comms']
};

class UI {
  constructor(app) {
    this.app = app;
    this.$ = id => document.getElementById(id);
    this.sel = []; this.selSet = new Set();
    this.groups = {}; this.lastGroupKey = 0; this.lastGroupT = 0;
    this.placing = null; this.cmd = null; this.drag = null;
    this.keys = {}; this.mouse = { x: 0, y: 0, in: false };
    this.pings = []; this.tab = 'build'; this.cardSig = '';
    this.hudT = 0; this.hist = []; this.histT = 0; this.msgs = [];
    this.lastClick = { t: 0, e: null };
    this.setup = { mode: 'free', size: 'medium', difficulty: 'medium', resources: 3, protection: 0, enemies: 1, startIndex: 0, seed: 1 };
    this.techOpen = false;
    this.buildScreens();
    this.bindMenu();
    this.bindInput();
  }

  /* ---------- Menüs ---------- */
  buildScreens() {
    const S = this.$('screens');
    const add = (id, cls, inner, plain) => {
      const d = document.createElement('div');
      d.className = 'screen ' + cls; d.id = 'scr-' + id;
      d.innerHTML = plain ? inner : '<div class="panel">' + inner + '</div>';
      S.appendChild(d);
    };
    add('main', 'bg', `<div class="menu">
      <div class="logo"><h1>WAR<span>FORGE</span></h1><p>Echtzeit-Strategie im Browser</p></div>
      <button class="btn" data-act="setup" data-arg="free">Freies Spiel</button>
      <button class="btn" data-act="setup" data-arg="survival">Überlebensmodus</button>
      <button class="btn" data-act="campaign">Kampagne</button>
      <button class="btn" data-act="multiplayer">Multiplayer</button>
      <button class="btn sec" data-act="saves" data-arg="load">Spiel laden</button>
      <button class="btn sec" data-act="settings">Einstellungen</button>
      <button class="btn sec" data-act="help">Steuerung &amp; Hilfe</button></div>`, true);
    add('setup', 'bg', '');
    add('multiplayer', 'bg', '');
    add('campaign', 'bg', '');
    add('briefing', 'bg', '');
    add('settings', 'dim', '');
    add('help', 'dim', `<h2>Steuerung &amp; Hilfe</h2><div class="help">
      <kbd>Linksklick</kbd><span>Einheit/Gebäude auswählen, Ziehen = Mehrfachauswahl, Doppelklick = alle gleichen Einheiten im Bild</span>
      <kbd>Rechtsklick</kbd><span>Gelände: bewegen · Gegner: angreifen · Vorkommen: Sammler baut ab · Schützenpanzer: einsteigen · Gebäude: Sammelpunkt</span>
      <kbd>W A S D</kbd><span>Kamera bewegen (auch Pfeiltasten und Bildschirmrand), <kbd>Mausrad</kbd> zoomt</span>
      <kbd>Strg + 1-9</kbd><span>Kontrollgruppe festlegen, <kbd>1-9</kbd> auswählen (doppelt = Kamera hinschwenken), <kbd>Umschalt</kbd> fügt hinzu</span>
      <kbd>B</kbd><span>Bau-Menü · Gebäude wählen und per Linksklick platzieren (grün = gültig, rot = ungültig)</span>
      <kbd>Q</kbd><span>Angriffsbewegung (Q drücken, dann linksklicken)</span>
      <kbd>X</kbd><span>Stopp</span><kbd>H</kbd><span>Position halten (kein Nachsetzen)</span>
      <kbd>E</kbd><span>Schützenpanzer entladen</span><kbd>R</kbd><span>Fahrzeuge zur Reparaturstation schicken</span>
      <kbd>Entf</kbd><span>Ausgewähltes Gebäude verkaufen (50 % Rückerstattung)</span>
      <kbd>T</kbd><span>Forschungsübersicht</span><kbd>Leertaste</kbd><span>Zum letzten Angriff springen</span>
      <kbd>Pos1</kbd><span>Zur Kommandozentrale springen</span><kbd>I</kbd><span>Untätige Sammler auswählen</span>
      <kbd>Strg + A</kbd><span>Alle Kampfeinheiten auswählen</span><kbd>Esc / P</kbd><span>Pause / Menü</span>
      <kbd>Umschalt + Klick</kbd><span>Produktion ×5 · Mehrfach-Platzierung beim Bauen</span>
      </div>
      <h3>Spielprinzip</h3>
      <div style="max-width:720px;line-height:1.55;color:#b9c6ac">Baue von der Kommandozentrale aus Kraftwerke, Minen auf Metallvorkommen und Raffinerien auf Ölvorkommen.
      Sammler fahren Rohstoffe zu Abgabestellen. Bilde in Kaserne und Panzerfabrik Einheiten aus, erforsche Verbesserungen im Forschungslabor
      und zerstöre die gegnerische Kommandozentrale. Energiemangel verlangsamt Produktion, Förderung und Türme.
      Im Spielkonfigurator bestimmst du die Schwierigkeit und die Rohstoffvorkommen; bei „Sehr viele“ sind die Quellen unerschöpflich.
      Auf „Leicht“ produziert die KI Kampfeinheiten mit 30 % geringerer Geschwindigkeit.
      Die Munitionsfabrik versorgt Artilleriestellungen; Lazarett und Panzerwerkstatt versorgen Einheiten in ihrer Nähe.
      Eine optionale Schutzzeit schützt deine Einheiten und Gebäude; du darfst selbst angreifen. Im Überlebensmodus beginnen die Wellen danach.
      Auf Touchscreens wählt Antippen aus oder erteilt Befehle, Ziehen verschiebt die Karte und zwei Finger zoomen.
      „Mehrfach“ aktiviert additive Auswahl und Auswahlrahmen. „Bauen &amp; Befehle“ öffnet Bau, Produktion und Befehle.
      Bei Auswahl einer Kaserne oder Panzerfabrik öffnet sich die Produktion automatisch.
      Nach dem Schließen setzt ein Tippen auf das Gelände den Sammelpunkt. Bauplätze werden angetippt und anschließend bestätigt.</div>
      <div class="btnrow"><button class="btn" data-act="close">Zurück</button></div>`);
    add('pause', 'dim', `<h2>Pause</h2><div class="menu">
      <button class="btn" data-act="resume">Weiter spielen</button>
      <button class="btn sec" data-act="saves" data-arg="save">Spiel speichern</button>
      <button class="btn sec" data-act="saves" data-arg="load">Spiel laden</button>
      <button class="btn sec" data-act="settings">Einstellungen</button>
      <button class="btn sec" data-act="help">Steuerung &amp; Hilfe</button>
      <button class="btn sec" data-act="restart">Spiel neu starten</button>
      <button class="btn sec" data-act="quit">Zum Hauptmenü</button></div>`);
    add('mp-menu', 'dim', `<h2>Menü</h2><p>Die Multiplayer-Partie läuft weiter.</p><div class="menu">
      <button class="btn" data-act="resume">Weiter spielen</button>
      <button class="btn sec" data-act="quit">Partie verlassen</button></div>`);
    add('saves', 'dim', '');
    add('tech', 'dim', '');
    add('result', 'dim', '');
  }

  show(id) {
    for (const s of document.querySelectorAll('.screen')) s.classList.remove('show');
    if (id) this.$('scr-' + id).classList.add('show');
    this.currentScreen = id;
  }
  overlay(id) { this.$('scr-' + id).classList.add('show'); }
  hideOverlay(id) { this.$('scr-' + id).classList.remove('show'); }

  bindMenu() {
    document.getElementById('screens').addEventListener('click', e => {
      const el = e.target.closest('[data-act]');
      if (!el || el.disabled) return;
      this.app.audio.init();
      this.app.audio.play('ui_click');
      this.act(el.dataset.act, el.dataset.arg, el);
    });
    document.getElementById('hud').addEventListener('click', e => {
      const b = e.target.closest('button');
      if (b) { this.app.audio.init(); }
    });
    this.$('btn-menu').onclick = () => this.app.togglePause();
    this.$('btn-tech').onclick = () => this.toggleTech();
    this.$('touch-actions').onclick = () => this.setMobileMenu(true);
    this.$('mobile-command-close').onclick = () => this.setMobileMenu(false);
    this.$('mobile-command-backdrop').onclick = () => this.setMobileMenu(false);
    this.$('btn-speed').onclick = () => {
      const a = this.app; a.speed = a.speed >= 3 ? 1 : a.speed + 1;
      this.$('btn-speed').textContent = a.speed + 'x';
    };
    for (const b of document.querySelectorAll('#cmdtabs button')) b.onclick = () => { this.tab = b.dataset.tab; this.cardSig = ''; };
    // Tooltips
    const tip = this.$('tooltip');
    document.body.addEventListener('mouseover', e => {
      if (this.app.touchMode) { tip.classList.add('hidden'); return; }
      const el = e.target.closest('[data-tip]');
      if (el && el.dataset.tip) { tip.innerHTML = el.dataset.tip; tip.classList.remove('hidden'); this.moveTip(e); }
      else tip.classList.add('hidden');
    });
    document.body.addEventListener('mousemove', e => { if (!tip.classList.contains('hidden')) this.moveTip(e); });
  }
  setMobileMenu(open) {
    const panel = this.$('bottompanel');
    panel.classList.toggle('mobile-open', open);
    this.$('mobile-command-backdrop').classList.toggle('hidden', !open);
    this.$('touch-actions').setAttribute('aria-expanded', String(open));
    if (open) {
      panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-modal', 'true');
      panel.setAttribute('aria-label', 'Bauen und Befehle');
      this.$('mobile-command-error').textContent = '';
      this.updateSelInfo();
      this.updateCmdCard();
    } else {
      panel.removeAttribute('role');
      panel.removeAttribute('aria-modal');
      panel.removeAttribute('aria-label');
    }
  }
  moveTip(e) {
    const tip = this.$('tooltip');
    let x = e.clientX + 14, y = e.clientY - tip.offsetHeight - 10;
    if (y < 4) y = e.clientY + 18;
    if (x + tip.offsetWidth > window.innerWidth - 4) x = window.innerWidth - tip.offsetWidth - 4;
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  }

  act(name, arg, el) {
    const app = this.app;
    switch (name) {
      case 'setup': this.openSetup(arg); break;
      case 'multiplayer':
        if (!this.multiplayer) this.multiplayer = new MultiplayerLobby(this);
        this.multiplayer.open();
        break;
      case 'campaign': this.openCampaign(); break;
      case 'settings': this.openSettings(); break;
      case 'help': this.prevScreen = this.currentScreen; this.overlay('help'); break;
      case 'close':
        for (const s of ['help', 'settings', 'saves']) this.hideOverlay(s);
        break;
      case 'back': this.show('main'); break;
      case 'resume': app.togglePause(false); break;
      case 'quit': app.quitToMenu(); break;
      case 'saves': this.openSaves(arg); break;
      case 'opt': {
        this.setup[el.dataset.key] = isNaN(+arg) ? arg : +arg;
        if (el.dataset.key === 'size') this.setup.startIndex = this.setup.startIndex;
        this.renderSetup();
        break;
      }
      case 'reroll': this.setup.seed = Math.floor(Math.random() * 1e6); this.renderSetup(); break;
      case 'startgame': app.startGame(this.makeCfg()); break;
      case 'mission': {
        const i = +arg;
        if (i > app.campaignProgress) return;
        this.openBriefing(i);
        break;
      }
      case 'startmission': app.startGame({ mode: 'campaign', mission: arg, size: MISSIONS.find(m => m.id === arg).size, seed: MISSIONS.find(m => m.id === arg).seed, startIndex: MISSIONS.find(m => m.id === arg).startIndex }); break;
      case 'toggle': {
        const k = arg; app.settings[k] = !app.settings[k]; app.saveSettings(); this.openSettings(); break;
      }
      case 'doSave': this.doSave(+arg); break;
      case 'doLoad': this.doLoad(+arg); break;
      case 'delSave': localStorage.removeItem(SAVE_PREFIX + arg); this.openSaves(this.savesMode); break;
      case 'restart': app.startGame(app.lastCfg); break;
      case 'next': {
        const i = MISSIONS.findIndex(m => m.id === app.lastCfg.mission) + 1;
        if (i < MISSIONS.length) this.openBriefing(i); else app.quitToMenu();
        break;
      }
      case 'techstart': {
        const r = app.game.startResearch(0, arg);
        if (app.game.remote) r.then(result => { if (result.ok) this.renderTech(); });
        else if (!r.ok) this.error(r.reason); else this.renderTech();
        break;
      }
      case 'techcancel': app.game.cancelResearch(0); this.renderTech(); break;
      case 'techclose': this.toggleTech(false); break;
    }
  }

  makeCfg() {
    const s = this.setup;
    return { mode: s.mode, size: s.size, difficulty: s.difficulty, resources: s.resources, protection: s.protection, enemies: s.mode === 'survival' ? 0 : s.enemies, startIndex: s.startIndex, seed: s.seed };
  }

  openSetup(mode) {
    this.setup.mode = mode; this.setup.seed = Math.floor(Math.random() * 1e6);
    this.renderSetup(); this.show('setup');
  }

  renderSetup() {
    const s = this.setup, scr = this.$('scr-setup');
    const opts = (key, list) => '<div class="opts">' + list.map(([v, t]) => `<button class="opt ${s[key] === v ? 'sel' : ''}" data-act="opt" data-key="${key}" data-arg="${v}">${t}</button>`).join('') + '</div>';
    scr.innerHTML = `<div class="panel"><h2>${s.mode === 'free' ? 'Freies Spiel' : 'Überlebensmodus'}</h2>
      <div class="mini"><div style="min-width:340px">
      <h3>Schwierigkeit${s.mode === 'survival' ? ' (Wellenstärke)' : ' der KI'}</h3>${opts('difficulty', Object.entries(DIFFICULTY).map(([key, d]) => [key, d.name]))}
      <h3>Kartengröße</h3>${opts('size', [['small', 'Klein 64²'], ['medium', 'Mittel 96²'], ['large', 'Groß 128²']])}
      <h3>Rohstoffvorkommen</h3>${opts('resources', Object.entries(RESOURCE_LEVELS).map(([key, r]) => [+key, r.name]))}
      <div class="dim" style="color:#8b9a7e;margin-top:5px">Beeinflusst Anzahl und Menge der Vorkommen. Sehr viele: unerschöpflich.</div>
      <h3>Schutzzeit zu Beginn</h3>${opts('protection', [[0, 'Sofort'], [600, '10 Minuten'], [1200, '20 Minuten'], [1800, '30 Minuten']])}
      <div class="dim" style="color:#8b9a7e;margin-top:5px">Deine Einheiten und Gebäude sind geschützt; eigene Angriffe bleiben möglich.${s.mode === 'survival' ? ' Wellen beginnen nach der Schutzzeit.' : ''}</div>
      ${s.mode === 'free' ? '<h3>Anzahl Gegner</h3>' + opts('enemies', [[1, '1 Gegner'], [2, '2 Gegner'], [3, '3 Gegner']]) : '<h3>Modus</h3><div class="dim" style="color:#8b9a7e;max-width:330px;line-height:1.5">Angriffswellen von den Kartenrändern, jede stärker als die letzte. Überlebe so lange wie möglich!</div>'}
      <h3>Karte</h3><button class="btn small sec" data-act="reroll">🎲 Neue Karte würfeln</button>
      </div><div><h3 style="margin-top:0">Startposition wählen</h3><canvas id="startpick" width="230" height="230"></canvas></div></div>
      <div class="btnrow"><button class="btn" data-act="startgame">Spiel starten</button><button class="btn sec" data-act="back">Zurück</button></div></div>`;
    this.drawStartPick();
    const cv = this.$('startpick');
    cv.onclick = e => {
      const r = cv.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width * 230, y = (e.clientY - r.top) / r.height * 230;
      let best = 0, bd = 1e9;
      START_FRACS.forEach((f, i) => { const d = dist(f[0] * 230, f[1] * 230, x, y); if (d < bd) { bd = d; best = i; } });
      this.setup.startIndex = best; this.app.audio.init(); this.app.audio.play('ui_click'); this.drawStartPick();
    };
  }

  drawStartPick() {
    const s = this.setup, cv = this.$('startpick');
    if (!cv) return;
    const key = [s.size, s.seed, s.resources].join(':');
    if (this.previewKey !== key) {
      this.previewKey = key;
      const m = new GameMap(MAP_SIZES[s.size], s.seed, 4, s.resources);
      const pc = document.createElement('canvas'); pc.width = m.W; pc.height = m.H;
      const c = pc.getContext('2d'), img = c.createImageData(m.W, m.H);
      const cols = [[82, 122, 58], [136, 106, 70], [116, 108, 96], [206, 190, 138], [40, 72, 34], [104, 104, 100], [32, 86, 140]];
      for (let i = 0; i < m.W * m.H; i++) { const k = cols[m.tiles[i]]; img.data[i * 4] = k[0]; img.data[i * 4 + 1] = k[1]; img.data[i * 4 + 2] = k[2]; img.data[i * 4 + 3] = 255; }
      c.putImageData(img, 0, 0);
      for (const n of m.nodes) { c.fillStyle = n.type === 'metal' ? '#e0e8f0' : '#15151c'; c.fillRect(n.tx, n.ty, 3, 3); }
      this.previewCanvas = pc;
    }
    const c = cv.getContext('2d');
    c.imageSmoothingEnabled = false;
    c.drawImage(this.previewCanvas, 0, 0, 230, 230);
    const others = [0, 1, 2, 3].filter(i => i !== s.startIndex);
    const sp = START_FRACS[s.startIndex];
    others.sort((a, b) => dist(START_FRACS[b][0], START_FRACS[b][1], sp[0], sp[1]) - dist(START_FRACS[a][0], START_FRACS[a][1], sp[0], sp[1]));
    const nAI = s.mode === 'survival' ? 0 : s.enemies;
    START_FRACS.forEach((f, i) => {
      const x = f[0] * 230, y = f[1] * 230;
      const isMe = i === s.startIndex, isEn = others.slice(0, nAI).indexOf(i) >= 0;
      c.fillStyle = isMe ? '#3b82f6' : isEn ? PLAYER_COLORS[1 + others.indexOf(i)] : 'rgba(0,0,0,0.5)';
      c.strokeStyle = isMe ? '#fff' : 'rgba(255,255,255,.4)'; c.lineWidth = isMe ? 3 : 1.5;
      c.beginPath(); c.arc(x, y, isMe ? 11 : 9, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = '#fff'; c.font = 'bold 9px sans-serif'; c.textAlign = 'center';
      c.fillText(isMe ? 'DU' : isEn ? 'KI' : '', x, y + 3);
    });
  }

  openCampaign() {
    const app = this.app, scr = this.$('scr-campaign');
    scr.innerHTML = `<div class="panel"><h2>Kampagne</h2><div class="missions">` +
      MISSIONS.map((m, i) => `<div class="mission ${i > app.campaignProgress ? 'lock' : ''}" data-act="mission" data-arg="${i}">
        <div><b>${m.name}</b><small>${m.size === 'small' ? 'Kleine' : m.size === 'medium' ? 'Mittlere' : 'Große'} Karte · KI: ${DIFFICULTY[m.difficulty].name}</small></div>
        <span class="tag">${i > app.campaignProgress ? '🔒 gesperrt' : i < app.campaignProgress ? '✔ abgeschlossen' : '▶ verfügbar'}</span></div>`).join('') +
      `</div><div class="btnrow"><button class="btn sec" data-act="back">Zurück</button></div></div>`;
    this.show('campaign');
  }

  openBriefing(i) {
    const m = MISSIONS[i], scr = this.$('scr-briefing');
    scr.innerHTML = `<div class="panel briefing"><h2>${m.name}</h2><p>${m.briefing}</p><h3>Missionsziele</h3><ul>${m.objectives.map(o => '<li>' + o.label + '</li>').join('')}</ul>
      <div class="btnrow"><button class="btn" data-act="startmission" data-arg="${m.id}">Mission starten</button><button class="btn sec" data-act="campaign">Zurück</button></div></div>`;
    this.show('briefing');
  }

  openSettings() {
    const s = this.app.settings, scr = this.$('scr-settings');
    const tg = k => `<button class="toggle ${s[k] ? 'on' : ''}" data-act="toggle" data-arg="${k}"></button>`;
    scr.innerHTML = `<div class="panel"><h2>Einstellungen</h2>
      <div class="form-row"><label>Soundeffekte</label>${tg('sfx')}</div>
      <div class="form-row"><label>Effektlautstärke</label><input type="range" min="0" max="100" value="${Math.round(s.sfxVol * 100)}" id="rg-sfx"></div>
      <div class="form-row"><label>Hintergrundmusik</label>${tg('music')}</div>
      <div class="form-row"><label>Musiklautstärke</label><input type="range" min="0" max="100" value="${Math.round(s.musicVol * 100)}" id="rg-music"></div>
      <div class="form-row"><label>Scrollen am Bildschirmrand</label>${tg('edge')}</div>
      <div class="form-row"><label for="graphics">Grafikqualität</label><select id="graphics">
        ${[['auto', 'Automatisch'], ['low', 'Niedrig'], ['medium', 'Mittel'], ['high', 'Hoch']].map(([value, name]) => `<option value="${value}" ${s.graphics === value ? 'selected' : ''}>${name}</option>`).join('')}</select></div>
      <div class="form-row"><label for="rg-camera">Kamerageschwindigkeit</label><input type="range" min="50" max="200" value="${Math.round(s.cameraSpeed * 100)}" id="rg-camera"></div>
      <div class="form-row"><label for="rg-zoom">Zoomgeschwindigkeit</label><input type="range" min="50" max="200" value="${Math.round(s.zoomSpeed * 100)}" id="rg-zoom"></div>
      <div class="form-row"><label for="rg-touch">Berührungsempfindlichkeit</label><input type="range" min="50" max="200" value="${Math.round(s.touchSensitivity * 100)}" id="rg-touch"></div>
      <div class="form-row"><label>Haptisches Feedback</label>${tg('haptic')}</div>
      <div class="btnrow"><button class="btn" data-act="close">Fertig</button></div></div>`;
    this.$('rg-sfx').oninput = e => { s.sfxVol = e.target.value / 100; this.app.saveSettings(); };
    this.$('rg-music').oninput = e => { s.musicVol = e.target.value / 100; this.app.saveSettings(); };
    for (const [id, key] of [['rg-camera', 'cameraSpeed'], ['rg-zoom', 'zoomSpeed'], ['rg-touch', 'touchSensitivity']]) {
      this.$(id).oninput = e => { s[key] = e.target.value / 100; this.app.saveSettings(); };
    }
    this.$('graphics').onchange = e => { s.graphics = e.target.value; this.app.saveSettings(); this.app.applyGraphics(); };
    this.$('rg-sfx').onchange = () => this.app.audio.play('ui_ok');
    this.overlay('settings');
  }

  slotInfo(n) {
    try {
      const raw = localStorage.getItem(SAVE_PREFIX + n);
      if (!raw) return null;
      const d = JSON.parse(raw);
      return { when: d.savedAt, mode: d.data.cfg.mode, time: d.data.time, mission: d.data.cfg.mission };
    } catch (e) { return null; }
  }

  openSaves(mode) {
    this.savesMode = mode;
    const scr = this.$('scr-saves');
    const modes = { free: 'Freies Spiel', survival: 'Überleben', campaign: 'Kampagne' };
    let h = `<div class="panel" style="min-width:460px"><h2>${mode === 'save' ? 'Spiel speichern' : 'Spiel laden'}</h2>`;
    for (let n = 1; n <= 3; n++) {
      const i = this.slotInfo(n);
      h += `<div class="slot"><div><b>Speicherplatz ${n}</b><small>${i ? modes[i.mode] + ' · Spielzeit ' + fmtTime(i.time) + ' · ' + new Date(i.when).toLocaleString('de-DE') : 'leer'}</small></div><div>` +
        (mode === 'save' ? `<button class="btn small" data-act="doSave" data-arg="${n}">Speichern</button>` : `<button class="btn small" data-act="doLoad" data-arg="${n}" ${i ? '' : 'disabled'}>Laden</button>`) +
        (i ? ` <button class="btn small sec" data-act="delSave" data-arg="${n}">✕</button>` : '') + `</div></div>`;
    }
    h += `<div class="btnrow"><button class="btn sec" data-act="close">Zurück</button></div></div>`;
    scr.innerHTML = h;
    this.overlay('saves');
  }

  doSave(n) {
    const g = this.app.game;
    if (!g || g.over) return;
    try {
      const data = g.serialize();
      data.cam = this.app.renderer.cam; data.groups = this.groups;
      localStorage.setItem(SAVE_PREFIX + n, JSON.stringify({ savedAt: Date.now(), data }));
      this.addMessage('Spiel gespeichert (Platz ' + n + ')', 'good');
    } catch (e) {
      const message = 'Speichern fehlgeschlagen: ' + e.message;
      this.addMessage(message, 'danger');
      if (this.app.touchMode) alert(message);
    }
    this.openSaves('save');
  }

  doLoad(n) {
    try {
      const raw = JSON.parse(localStorage.getItem(SAVE_PREFIX + n));
      this.app.loadGame(raw.data);
    } catch (e) { alert('Laden fehlgeschlagen: ' + e.message); }
  }

  /* ---------- Technologie ---------- */
  toggleTech(force) {
    const open = force != null ? force : !this.techOpen;
    if (!this.app.game || this.app.game.over) return;
    this.techOpen = open;
    if (open) { this.setMobileMenu(false); this.renderTech(); this.overlay('tech'); this.app.paused = false; }
    else this.hideOverlay('tech');
    this.cancelModes();
  }

  renderTech() {
    const g = this.app.game, p = g.players[0], scr = this.$('scr-tech');
    if (!scr.querySelector('.tech-panel')) {
      scr.innerHTML = `<div class="panel tech-panel" style="max-width:98vw">
        <div class="tech-header"><h2>Forschung</h2><button class="tech-close" data-act="techclose" aria-label="Forschung schließen">✕</button></div>
        <div class="tech-content"></div>
        <div class="btnrow"><button class="btn" data-act="techclose">Schließen (T)</button></div></div>`;
    }
    const content = scr.querySelector('.tech-content'), scrollTop = content.scrollTop, scrollLeft = content.scrollLeft;
    let h = '';
    if (!p.counts.lab) h += `<div style="text-align:center;color:#ff8a73;margin-bottom:8px">Ein Forschungslabor wird benötigt, um Forschungen zu starten.</div>`;
    if (p.research) {
      const r = p.research, t = TECHS[r.id], tot = t.time * p.mods.prod;
      h += `<div class="row" style="cursor:default"><div class="nm"><span>Läuft: <b>${t.name}</b></span><span>${Math.floor(r.t / tot * 100)} %</span></div><div class="bar"><i style="width:${r.t / tot * 100}%"></i></div>
        <button class="btn small sec" style="margin-top:5px" data-act="techcancel">Abbrechen (Rückerstattung)</button></div>`;
    }
    h += `<div class="techgrid">`;
    for (const br of TECH_BRANCHES) {
      h += `<div class="techcol"><h4>${br}</h4>`;
      for (const id in TECHS) {
        const t = TECHS[id];
        if (t.branch !== br) continue;
        const done = p.techs[id], run = p.research && p.research.id === id;
        const av = g.researchAvail(p, id);
        const locked = !done && t.req && !p.techs[t.req];
        h += `<div class="tech ${done ? 'done' : ''} ${run ? 'run' : ''} ${locked ? 'locked' : ''}"><b>${t.name}</b><div class="d">${t.desc}</div>
          <div class="c">${costStr(t.cost)} · ${t.time}s</div>${t.req ? `<div class="d">Benötigt: ${TECHS[t.req].name}</div>` : ''}
          ${done ? '' : `<button data-act="techstart" data-arg="${id}" ${av.ok ? '' : 'disabled'} title="${av.ok ? '' : av.reason}">${run ? 'In Arbeit…' : av.ok ? 'Erforschen' : av.reason}</button>`}</div>`;
      }
      h += `</div>`;
    }
    h += `</div>`;
    content.innerHTML = h;
    content.scrollTop = scrollTop;
    content.scrollLeft = scrollLeft;
  }

  showResult(result) {
    const app = this.app, g = app.game, p = g.players[0];
    const win = result === 'victory';
    const e = g.players.filter(q => q.id !== 0);
    const cfg = app.lastCfg;
    let extra = '';
    if (cfg.mode === 'survival') extra = `<tr><td>Überstandene Wellen</td><td>${Math.max(0, g.wave.n - 1)}</td></tr>`;
    if (cfg.mode === 'multiplayer') extra = `<tr><td>Sieger</td><td id="mp-result-winner"></td></tr><tr><td>Verlierer</td><td id="mp-result-losers"></td></tr>`;
    const stats = `<table class="stats">
      <tr><td>Spielzeit</td><td>${fmtTime(g.time)}</td></tr>${extra}
      <tr><td>Zerstörte Einheiten</td><td>${p.stats.kills}</td></tr>
      <tr><td>Zerstörte Gebäude</td><td>${p.stats.bldKilled}</td></tr>
      <tr><td>Verlorene Einheiten &amp; Gebäude</td><td>${p.stats.lost}</td></tr>
      <tr><td>Gesammeltes Metall</td><td>${Math.floor(p.stats.metal)}</td></tr>
      <tr><td>Gefördertes Öl</td><td>${Math.floor(p.stats.oil)}</td></tr>
      <tr><td>Erwirtschaftetes Geld</td><td>${Math.floor(p.stats.money)}</td></tr></table>`;
    let title = result === 'draw' ? 'UNENTSCHIEDEN' : win ? 'SIEG' : 'NIEDERLAGE';
    if (cfg.mode === 'survival') title = 'ÜBERLEBT: ' + Math.max(0, g.wave.n - 1) + ' WELLEN';
    let btns = cfg.mode === 'multiplayer' ? '' : `<button class="btn" data-act="restart">Neu starten</button>`;
    if (cfg.mode === 'campaign' && win && MISSIONS.findIndex(m => m.id === cfg.mission) + 1 < MISSIONS.length) btns = `<button class="btn" data-act="next">Nächste Mission</button>` + btns;
    this.$('scr-result').innerHTML = `<div class="panel" style="min-width:440px"><div class="big-result ${win ? 'win' : result === 'draw' ? '' : 'lose'}" style="${cfg.mode === 'survival' ? 'font-size:30px;letter-spacing:3px' : ''}">${title}</div>${stats}
      <div class="btnrow">${btns}<button class="btn sec" data-act="quit">Hauptmenü</button></div></div>`;
    if (cfg.mode === 'multiplayer') {
      const winner = g.result && g.result.winningTeam;
      this.$('mp-result-winner').textContent = winner == null ? 'Unentschieden' : g.players.filter(q => q.team === winner).map(q => q.name).join(', ');
      this.$('mp-result-losers').textContent = winner == null ? '–' : g.players.filter(q => q.team !== winner).map(q => q.name).join(', ');
    }
    this.show(null); this.overlay('result');
    this.app.audio.play(win ? 'victory' : 'defeat');
  }

  /* ---------- Meldungen ---------- */
  addMessage(text, kind, x, y) {
    this.msgs.unshift({ text, kind: kind || 'info', t: performance.now(), x, y });
    if (this.msgs.length > 40) this.msgs.pop();
    this.msgDirty = true;
  }
  ping(x, y) { this.pings.push({ x, y, t: performance.now() / 1000 }); if (this.pings.length > 8) this.pings.shift(); }
  banner(title, sub) {
    const b = this.$('banner');
    b.classList.remove('hidden'); b.innerHTML = `<h1>${title}</h1><p>${sub || ''}</p>`;
    b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
    clearTimeout(this.bannerT); this.bannerT = setTimeout(() => b.classList.add('hidden'), 3300);
  }
  hint(text) {
    const h = this.$('hint');
    if (text) { h.textContent = text; h.classList.remove('hidden'); } else h.classList.add('hidden');
  }
  error(text) {
    this.addMessage(text, 'danger');
    if (this.app.touchMode) {
      this.hint(text);
      if (this.$('bottompanel').classList.contains('mobile-open')) this.$('mobile-command-error').textContent = text;
    }
    this.app.audio.play('ui_err');
  }

  /* ---------- Auswahl ---------- */
  setSel(list, keepTab) {
    list = list.filter(e => e && !e.dead && !e.inside);
    this.sel = list; this.selSet = new Set(list);
    const f = list[0];
    const mobileProduction = !keepTab && this.app.touchMode && list.length === 1 && f.kind === 'building' && f.owner === 0 && (f.type === 'barracks' || f.type === 'factory');
    if (!keepTab) {
      if (!f) this.tab = 'build';
      else if (mobileProduction || (f.kind === 'building' && f.owner === 0 && f.built && UI_PROD_BUILDINGS.indexOf(f.type) >= 0)) this.tab = 'prod';
      else this.tab = 'cmd';
    }
    this.cardSig = '';
    if (mobileProduction) this.setMobileMenu(true);
  }

  ownUnits() { return this.sel.filter(e => e.kind === 'unit' && e.owner === 0); }

  pick(wx, wy) {
    const g = this.app.game;
    const e = g.pickEntity(wx, wy);
    if (!e) return null;
    if (e.owner !== 0) {
      if (e.kind === 'unit' && !g.visibleTo(0, e)) return null;
      if (e.kind === 'building' && !e.seen) return null;
    }
    return e;
  }

  pickTouch(wx, wy) {
    const g = this.app.game, radius = 18 / this.app.renderer.cam.zoom;
    let best = null, nearest = Infinity;
    for (const u of g.units) {
      if (u.dead || u.inside || (u.owner !== 0 && !g.visibleTo(0, u))) continue;
      const d = dist(wx, wy, u.x, u.y - (u.cls === 'air' && !u.landed ? 9 : 0));
      if (d <= Math.max(radius, u.r + 5) && d < nearest) { best = u; nearest = d; }
    }
    return best || this.pick(wx, wy);
  }

  cancelModes() {
    this.placing = null; this.cmd = null; this.hint(null);
    this.app.canvas.style.cursor = 'default';
    if (this.app.touch) { this.app.touch.placementReady = false; this.app.touch.refresh(); }
  }

  startPlacing(type) {
    const g = this.app.game, p = g.players[0];
    const rq = g.buildingReqOk(p, type);
    if (!rq.ok) { this.error(rq.reason); return; }
    if (!g.canAfford(p, BUILDINGS[type].cost)) { this.error('Nicht genug Ressourcen'); return; }
    this.cmd = null;
    if (this.app.touch) this.app.touch.placementReady = false;
    this.placing = { type, tx: 0, ty: 0, ok: false, reason: '' };
    if (this.app.touchMode) this.setMobileMenu(false);
    this.updatePlacing();
    this.hint((this.app.touchMode ? 'Bauplatz antippen und bestätigen · Abbrechen zum Beenden' : 'Linksklick: platzieren (Umschalt = mehrere) · Rechtsklick / Esc: abbrechen') + (BUILDINGS[type].node ? ' · ' + (BUILDINGS[type].node === 'metal' ? 'auf Metallvorkommen' : 'auf Ölvorkommen') + ' bauen' : ''));
    if (this.app.touch) this.app.touch.refresh();
    this.app.audio.play('ui_click');
  }

  updatePlacing() {
    const pl = this.placing;
    if (!pl) return;
    const g = this.app.game, r = this.app.renderer, def = BUILDINGS[pl.type];
    const w = r.toWorld(this.mouse.x, this.mouse.y);
    const node = g.snapNode(pl.type, w.x, w.y);
    if (node) { pl.tx = node.tx; pl.ty = node.ty; }
    else { pl.tx = Math.round(w.x / TS - def.w / 2); pl.ty = Math.round(w.y / TS - def.h / 2); }
    const res = g.canPlace(g.players[0], pl.type, pl.tx, pl.ty);
    pl.ok = res.ok; pl.reason = res.reason || '';
  }

  /* ---------- Eingabe ---------- */
  bindInput() {
    const cv = this.app.canvas;
    cv.addEventListener('contextmenu', e => e.preventDefault());
    document.addEventListener('contextmenu', e => { if (e.target.closest('#hud, #screens')) e.preventDefault(); });
    cv.addEventListener('mousedown', e => this.onMouseDown(e));
    window.addEventListener('mouseup', e => this.onMouseUp(e));
    window.addEventListener('mousemove', e => this.onMouseMove(e));
    document.addEventListener('mouseleave', () => { this.mouse.in = false; });
    document.addEventListener('mouseenter', () => { this.mouse.in = true; });
    cv.addEventListener('wheel', e => this.onWheel(e), { passive: false });
    window.addEventListener('keydown', e => this.onKey(e, true));
    window.addEventListener('keyup', e => this.onKey(e, false));
    window.addEventListener('blur', () => { this.keys = {}; });
    // Minimap
    const mm = this.$('minimap');
    const mmMove = e => {
      const r = mm.getBoundingClientRect(), g = this.app.game;
      const wx = (e.clientX - r.left) / r.width * g.W * TS, wy = (e.clientY - r.top) / r.height * g.H * TS;
      return { x: clamp(wx, 0, g.W * TS), y: clamp(wy, 0, g.H * TS) };
    };
    mm.addEventListener('mousedown', e => {
      if (!this.app.game) return;
      const p = mmMove(e);
      if (e.button === 0) { this.mmDrag = true; this.app.renderer.centerOn(p.x, p.y); }
      else if (e.button === 2) {
        const own = this.ownUnits();
        if (own.length) { this.app.game.orderSmart(own, p.x, p.y, null); this.app.audio.play('ui_click'); }
      }
    });
    window.addEventListener('mousemove', e => { if (this.mmDrag) { const p = mmMove(e); this.app.renderer.centerOn(p.x, p.y); } });
    window.addEventListener('mouseup', () => { this.mmDrag = false; });
  }

  onMouseMove(e) {
    this.mouse.x = e.clientX; this.mouse.y = e.clientY; this.mouse.in = true;
    if (this.drag) { this.drag.cx = e.clientX; this.drag.cy = e.clientY; }
    if (this.placing) this.updatePlacing();
    const cv = this.app.canvas;
    if (this.app.game && !this.drag && !this.placing) {
      cv.style.cursor = this.cmd ? 'crosshair' : 'default';
      if (!this.cmd && this.ownUnits().length && e.target === cv) {
        const w = this.app.renderer.toWorld(e.clientX, e.clientY);
        const h = this.pick(w.x, w.y);
        if (h && this.app.game.hostile(0, h.owner)) cv.style.cursor = 'crosshair';
      }
    }
  }

  onMouseDown(e) {
    const app = this.app;
    if (!app.game || app.paused || app.game.over) return;
    app.audio.init();
    this.mouse.x = e.clientX; this.mouse.y = e.clientY;
    const w = app.renderer.toWorld(e.clientX, e.clientY);
    if (e.button === 0) {
      if (this.placing) { this.tryPlace(e.shiftKey); return; }
      if (this.cmd === 'attackmove' || this.cmd === 'move') {
        const own = this.ownUnits();
        const attack = this.cmd === 'attackmove';
        app.game.orderMove(own, w.x, w.y, attack); app.game.addMarker(w.x, w.y, attack ? 'attack' : 'move');
        this.cmd = null; this.hint(null); app.audio.play('ui_ok');
        return;
      }
      this.drag = { sx: e.clientX, sy: e.clientY, cx: e.clientX, cy: e.clientY, shift: e.shiftKey, ctrl: e.ctrlKey };
    } else if (e.button === 2) {
      if (this.placing || this.cmd) { this.cancelModes(); return; }
      this.rightClick(w.x, w.y);
    }
  }

  onMouseUp(e) {
    const d = this.drag;
    if (!d || e.button !== 0) return;
    this.drag = null;
    const app = this.app, r = app.renderer, g = app.game;
    if (!g) return;
    const dx = Math.abs(d.cx - d.sx), dy = Math.abs(d.cy - d.sy);
    if (dx > 6 || dy > 6) {
      const a = r.toWorld(Math.min(d.sx, d.cx), Math.min(d.sy, d.cy)), b = r.toWorld(Math.max(d.sx, d.cx), Math.max(d.sy, d.cy));
      let units = g.units.filter(u => u.owner === 0 && !u.dead && !u.inside && u.x >= a.x && u.x <= b.x && u.y >= a.y && u.y <= b.y);
      if (units.length) {
        if (d.shift) units = Array.from(new Set(this.sel.filter(x => x.kind === 'unit' && x.owner === 0).concat(units)));
        this.setSel(units);
      } else {
        const bl = g.buildings.find(bb => bb.owner === 0 && !bb.dead && bb.x >= a.x && bb.x <= b.x && bb.y >= a.y && bb.y <= b.y);
        if (bl) this.setSel([bl]); else if (!d.shift) this.setSel([]);
      }
      app.audio.play('ui_click');
    } else {
      const w = r.toWorld(d.sx, d.sy);
      const hit = this.pick(w.x, w.y);
      const now = performance.now();
      if (hit) {
        if (hit.kind === 'unit' && hit.owner === 0 && this.lastClick.e && this.lastClick.e.type === hit.type && now - this.lastClick.t < 380) {
          const vw = r.vw / r.cam.zoom, vh = r.vh / r.cam.zoom;
          this.setSel(g.units.filter(u => u.owner === 0 && u.type === hit.type && !u.dead && !u.inside && u.x > r.cam.x && u.x < r.cam.x + vw && u.y > r.cam.y && u.y < r.cam.y + vh));
        } else if (d.shift && hit.kind === 'unit' && hit.owner === 0) {
          const cur = this.sel.filter(x => x.kind === 'unit' && x.owner === 0);
          const i = cur.indexOf(hit);
          if (i >= 0) cur.splice(i, 1); else cur.push(hit);
          this.setSel(cur);
        } else this.setSel([hit]);
        this.lastClick = { t: now, e: hit };
        app.audio.play('ui_click');
      } else if (!d.shift) this.setSel([]);
    }
  }

  tryPlace(keep) {
    const g = this.app.game, pl = this.placing;
    this.updatePlacing();
    if (!pl.ok) { this.error(pl.reason || 'Ungültiger Bauplatz'); return; }
    const res = g.startBuild(0, pl.type, pl.tx, pl.ty);
    if (g.remote) {
      res.then(result => {
        if (!result.ok || this.placing !== pl) return;
        if (keep && g.canAfford(g.players[0], BUILDINGS[pl.type].cost)) this.updatePlacing();
        else this.cancelModes();
        this.cardSig = '';
      });
      return;
    }
    if (!res.ok) { this.error(res.reason); return; }
    if (keep && g.canAfford(g.players[0], BUILDINGS[pl.type].cost)) { this.updatePlacing(); }
    else { this.cancelModes(); }
    this.cardSig = '';
  }

  rightClick(wx, wy, touchHit) {
    const g = this.app.game;
    const own = this.sel.filter(e => e.owner === 0 && !e.dead);
    if (!own.length) return;
    const hit = touchHit === undefined ? this.pick(wx, wy) : touchHit;
    if (own[0].kind === 'building') {
      const b = own[0];
      if (b.built && ['hq', 'barracks', 'factory'].includes(b.type)) {
        if (g.remote) { g.setRally(b, wx, wy); return; }
        let nodeId = -1;
        for (const n of g.map.nodes) if (n.amount > 0 && wx >= n.tx * TS && wx < (n.tx + 3) * TS && wy >= n.ty * TS && wy < (n.ty + 3) * TS) nodeId = n.id;
        b.rally = { x: wx, y: wy, node: nodeId };
        g.addMarker(wx, wy, 'move'); this.app.audio.play('ui_ok');
        this.addMessage('Sammelpunkt gesetzt', 'info');
      }
      return;
    }
    const r = g.orderSmart(own.filter(e => e.kind === 'unit'), wx, wy, hit);
    this.app.audio.play(r === 'attack' ? 'ui_ok' : 'ui_click');
  }

  onWheel(e) {
    if (!this.app.game) return;
    e.preventDefault();
    const r = this.app.renderer, c = r.cam;
    const before = r.toWorld(e.clientX, e.clientY);
    c.zoom = clamp(c.zoom * Math.pow(1.0014, -e.deltaY * this.app.settings.zoomSpeed), 0.45, 1.8);
    const after = r.toWorld(e.clientX, e.clientY);
    c.x += before.x - after.x; c.y += before.y - after.y;
    r.clampCam();
    if (this.placing) this.updatePlacing();
  }

  onKey(e, down) {
    const app = this.app;
    const k = e.key.toLowerCase();
    if (down && e.target && (e.target.tagName === 'INPUT')) return;
    this.keys[k] = down;
    if (!down) return;
    if (!app.game || !app.running) return;
    const g = app.game;
    if (k === 'escape') {
      if (this.techOpen) { this.toggleTech(false); return; }
      for (const s of ['help', 'settings', 'saves']) if (this.$('scr-' + s).classList.contains('show')) { this.hideOverlay(s); return; }
      if (app.touchMode && this.$('bottompanel').classList.contains('mobile-open')) { this.setMobileMenu(false); return; }
      if (this.placing || this.cmd) { this.cancelModes(); return; }
      if (this.sel.length) { this.setSel([]); return; }
      app.togglePause(); return;
    }
    if (app.paused || g.over) return;
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'tab'].indexOf(k) >= 0) e.preventDefault();
    if (e.ctrlKey && k === 'a') { e.preventDefault(); this.setSel(g.units.filter(u => u.owner === 0 && !u.dead && !u.inside && weaponOf(u.def))); return; }
    if (/^[1-9]$/.test(k)) { this.groupKey(+k, e); return; }
    switch (k) {
      case 'p': app.togglePause(); break;
      case 't': this.toggleTech(); break;
      case 'b': this.tab = 'build'; this.cardSig = ''; break;
      case 'q': if (this.ownUnits().some(u => weaponOf(u.def))) { this.cmd = 'attackmove'; this.placing = null; this.hint('Angriffsbewegung: Ziel anklicken · Rechtsklick / Esc: abbrechen'); } break;
      case 'x': this.cmdStop(); break;
      case 'h': this.cmdHold(); break;
      case 'e': this.cmdUnload(); break;
      case 'r': this.cmdRepair(); break;
      case 'delete': this.cmdSell(); break;
      case 'home': { const hq = g.buildings.find(b => b.owner === 0 && b.type === 'hq' && !b.dead); if (hq) app.renderer.centerOn(hq.x, hq.y); break; }
      case ' ': if (g.alertPos) app.renderer.centerOn(g.alertPos.x, g.alertPos.y); break;
      case 'i': this.setSel(g.units.filter(u => u.owner === 0 && u.type === 'worker' && u.order === 'idle' && !u.dead)); break;
    }
  }

  groupKey(n, e) {
    const g = this.app.game, r = this.app.renderer;
    if (e.ctrlKey) {
      e.preventDefault();
      this.groups[n] = this.sel.filter(x => x.owner === 0).map(x => x.id);
      this.addMessage('Gruppe ' + n + ' gespeichert (' + this.groups[n].length + ')', 'info');
      return;
    }
    const ids = this.groups[n];
    if (!ids) return;
    const list = ids.map(id => g.byId.get(id)).filter(x => x && !x.dead && !x.inside);
    if (e.shiftKey) { this.setSel(Array.from(new Set(this.sel.concat(list)))); }
    else this.setSel(list);
    const now = performance.now();
    if (this.lastGroupKey === n && now - this.lastGroupT < 400 && list.length) {
      const cx = list.reduce((a, u) => a + u.x, 0) / list.length, cy = list.reduce((a, u) => a + u.y, 0) / list.length;
      r.centerOn(cx, cy);
    }
    this.lastGroupKey = n; this.lastGroupT = now;
  }

  cmdStop() { if (this.app.game.remote) this.app.game.stopUnits(this.ownUnits(), false); else for (const u of this.ownUnits()) this.app.game.stopUnit(u); this.app.audio.play('ui_ok'); }
  cmdHold() { if (this.app.game.remote) this.app.game.stopUnits(this.ownUnits(), true); else for (const u of this.ownUnits()) { this.app.game.stopUnit(u); u.hold = true; } this.app.audio.play('ui_ok'); }
  cmdUnload() { for (const u of this.ownUnits()) if (u.cargo && u.cargo.length) this.app.game.orderUnload(u); }
  cmdRepair() {
    const g = this.app.game;
    if (!g.players[0].counts.repair && !g.players[0].counts.workshop) { this.error('Reparaturstation oder Panzerwerkstatt benötigt'); return; }
    g.orderRepair(this.ownUnits()); this.app.audio.play('ui_ok');
  }
  cmdReturnAir() {
    const g = this.app.game;
    if (g.remote) { g.returnAircraft(this.ownUnits().filter(u => u.cls === 'air' && !u.landed)); return; }
    let failed = false;
    for (const u of this.ownUnits().filter(u => u.cls === 'air' && !u.landed)) {
      if (u.order !== 'return_air' && !g.returnAir(u)) failed = true;
    }
    if (failed) this.error('Kein freier Stellplatz auf einem Flugplatz verfügbar');
    else this.app.audio.play('ui_ok');
  }
  cmdRetreat() {
    const g = this.app.game, hq = g.buildings.find(b => b.owner === 0 && b.type === 'hq' && !b.dead);
    if (!hq) { this.error('Kommandozentrale benötigt'); return; }
    g.orderMove(this.ownUnits(), hq.x, hq.y + hq.h * TS / 2 + 30);
    g.addMarker(hq.x, hq.y, 'move');
    this.app.audio.play('ui_ok');
  }
  cmdSell() {
    const b = this.sel[0];
    if (b && b.kind === 'building' && b.owner === 0 && b.type !== 'hq') { this.app.game.sellBuilding(b); this.setSel([]); }
  }
  cmdHarvest(type) {
    const g = this.app.game, ws = this.ownUnits().filter(u => u.type === 'worker');
    for (const w of ws) { const n = g.nearestNode(type, w.x, w.y); if (n) g.orderHarvest([w], n); }
    this.app.audio.play('ui_ok');
  }

  /* ---------- Update ---------- */
  update(dt) {
    const app = this.app, g = app.game, r = app.renderer;
    if (!g) return;
    let mx = 0, my = 0;
    const k = this.keys;
    if (k['a'] || k['arrowleft']) mx -= 1; if (k['d'] || k['arrowright']) mx += 1;
    if (k['w'] || k['arrowup']) my -= 1; if (k['s'] || k['arrowdown']) my += 1;
    if (app.settings.edge && !app.touchMode && this.mouse.in && !this.drag && !this.mmDrag && !app.paused) {
      const m = 6;
      if (this.mouse.x <= m) mx -= 1; if (this.mouse.x >= r.vw - m) mx += 1;
      if (this.mouse.y <= m) my -= 1; if (this.mouse.y >= r.vh - m) my += 1;
    }
    if ((mx || my) && !this.techOpen && !app.paused) {
      const sp = 900 * app.settings.cameraSpeed * (k['shift'] ? 1.8 : 1) / r.cam.zoom * dt;
      const l = Math.hypot(mx, my);
      r.cam.x += mx / l * sp; r.cam.y += my / l * sp;
      r.clampCam();
      if (this.placing) this.updatePlacing();
    }
    r.clampCam();
    // Entfernte/verschwundene Auswahl bereinigen
    if (this.sel.some(e => e.dead || e.inside)) this.setSel(this.sel, true);
  }

  drawOpts() {
    const d = this.drag;
    return {
      selection: this.sel, selSet: this.selSet,
      dragRect: d && (Math.abs(d.cx - d.sx) > 6 || Math.abs(d.cy - d.sy) > 6) ? { x: Math.min(d.sx, d.cx), y: Math.min(d.sy, d.cy), w: Math.abs(d.cx - d.sx), h: Math.abs(d.cy - d.sy) } : null,
      placement: this.placing, showQueue: true
    };
  }

  /* ---------- HUD ---------- */
  tickHUD(dt) {
    this.hudT -= dt;
    if (this.hudT > 0) return;
    this.hudT = 0.15;
    const g = this.app.game, p = g.players[0];
    const $ = this.$;
    $('v-metal').textContent = Math.floor(p.res.metal);
    $('v-oil').textContent = Math.floor(p.res.oil);
    $('v-money').textContent = Math.floor(p.res.money);
    $('v-power').textContent = p.powerProd + '/' + p.powerCons;
    $('res-power').classList.toggle('warn', p.powerCons > p.powerProd);
    $('b-power').style.width = Math.min(100, p.powerProd ? p.powerCons / p.powerProd * 100 : 100) + '%';
    $('b-power').style.background = p.powerCons > p.powerProd ? '#e0432c' : '#ffd24a';
    $('v-pop').textContent = p.pop + '/' + g.popCap(p);
    $('v-time').textContent = fmtTime(g.time);
    $('touch-protection').textContent = g.protectionRemaining() > 0 ? 'Schutz ' + fmtTime(Math.ceil(g.protectionRemaining())) : '';
    if (this.app.touch) this.app.touch.refresh();
    // Einkommen pro Sekunde
    this.histT -= 0.15;
    if (this.histT <= 0) {
      this.histT = 1;
      this.hist.push({ t: g.time, m: p.stats.metal, o: p.stats.oil, d: p.stats.money });
      if (this.hist.length > 12) this.hist.shift();
      if (this.hist.length > 2) {
        const a = this.hist[0], b = this.hist[this.hist.length - 1], dtm = Math.max(1, b.t - a.t);
        $('d-metal').textContent = '+' + ((b.m - a.m) / dtm).toFixed(1);
        $('d-oil').textContent = '+' + ((b.o - a.o) / dtm).toFixed(1);
        $('d-money').textContent = '+' + ((b.d - a.d) / dtm).toFixed(1);
      }
    }
    const cfg = this.app.lastCfg;
    $('modeinfo').textContent = cfg.mode === 'multiplayer' ? 'MULTIPLAYER · ' + g.players.filter(q => g.hostile(0, q.id)).length + ' Gegner' : cfg.mode === 'survival' ? 'ÜBERLEBEN · Welle ' + g.wave.n : cfg.mode === 'campaign' ? g.mission.name.split(':')[0] : DIFFICULTY[cfg.difficulty].name + ' · ' + (g.players.length - 1) + ' Gegner';
    this.updateObjectives();
    this.updateRightPanel();
    this.updateBaseInfo();
    this.updateSelInfo();
    this.updateCmdCard();
    if (this.techOpen) this.renderTechIfChanged();
  }

  renderTechIfChanged() {
    const p = this.app.game.players[0];
    const sig = JSON.stringify([p.research && Math.floor(p.research.t), p.techs, Math.floor(p.res.metal / 50), Math.floor(p.res.money / 50), p.counts.lab]);
    if (sig !== this.techSig) { this.techSig = sig; this.renderTech(); }
  }

  updateObjectives() {
    const g = this.app.game, el = this.$('objectives'), cfg = this.app.lastCfg;
    if (cfg.mode === 'campaign' && g.objectives) {
      el.classList.remove('hidden');
      el.innerHTML = '<h5>Missionsziele</h5>' + g.objectives.map(o => {
        let pr = '';
        if (!o.done && o.n > 1) pr = ' (' + Math.min(o.progress, o.n) + '/' + o.n + ')';
        if (o.t === 'survive' && !o.done) pr = ' (' + fmtTime(Math.max(0, o.sec - g.time)) + ')';
        return `<div class="ob ${o.done ? 'done' : ''}">${o.done ? '✔' : '▫'} ${o.label}${pr}</div>`;
      }).join('');
    } else if (cfg.mode === 'survival') {
      el.classList.remove('hidden');
      el.innerHTML = `<h5>Überlebensmodus</h5><div class="ob">Nächste Welle in <b>${fmtTime(Math.max(0, g.wave.next))}</b></div><div class="ob">Feinde auf der Karte: <b>${g.wave.alive}</b></div><div class="ob">Überstanden: <b>${Math.max(0, g.wave.n - (g.wave.alive ? 1 : 0))}</b></div>`;
    } else el.classList.add('hidden');
  }

  updateRightPanel() {
    const g = this.app.game, p = g.players[0];
    // Bauprojekte
    const proj = g.buildings.filter(b => b.owner === 0 && !b.built && !b.dead);
    const sigP = proj.map(b => b.id + ':' + Math.floor(b.progress * 50)).join(',');
    if (sigP !== this.sigP) {
      this.sigP = sigP;
      const el = this.$('projects');
      el.innerHTML = proj.length ? '' : '<div class="empty">Keine Bauprojekte</div>';
      for (const b of proj) {
        const d = document.createElement('div'); d.className = 'row';
        d.innerHTML = `<div class="nm"><span>${b.def.name}</span><span>${Math.floor(b.progress * 100)} %</span></div><div class="bar"><i style="width:${b.progress * 100}%"></i></div><button class="xbtn" title="Abbrechen (70 % Rückerstattung)">✕</button>`;
        d.onclick = () => { this.setSel([b]); this.app.renderer.centerOn(b.x, b.y); };
        d.querySelector('.xbtn').onclick = ev => { ev.stopPropagation(); g.sellBuilding(b); };
        el.appendChild(d);
      }
    }
    // Produktionswarteschlangen
    const prods = g.buildings.filter(b => b.owner === 0 && b.built && !b.dead && b.queue.length);
    const sigQ = prods.map(b => b.id + ':' + b.queue.map(q => q.type).join('.') + ':' + Math.floor(b.queue[0].t / (productDef(b.queue[0].type).time * p.mods.prod) * 40)).join('|') +
      (p.research ? 'R' + p.research.id + Math.floor(p.research.t) : '');
    if (sigQ !== this.sigQ) {
      this.sigQ = sigQ;
      const el = this.$('queues');
      el.innerHTML = '';
      if (!prods.length && !p.research) el.innerHTML = '<div class="empty">Keine aktive Produktion</div>';
      for (const b of prods) {
        const tot = productDef(b.queue[0].type).time * p.mods.prod;
        const d = document.createElement('div'); d.className = 'row';
        d.innerHTML = `<div class="nm"><span>${b.def.name}</span><span>${b.queue.length}×</span></div><div class="bar"><i style="width:${clamp(b.queue[0].t / tot, 0, 1) * 100}%"></i></div><div class="qitems"></div>`;
        const qi = d.querySelector('.qitems');
        b.queue.forEach((q, i) => {
          const im = document.createElement('img'); im.src = this.app.renderer.iconFor(AMMO_PRODUCTS[q.type] ? 'a' : 'u', q.type); im.title = productDef(q.type).name + ' – Klicken zum Abbrechen';
          im.onclick = ev => { ev.stopPropagation(); g.cancelQueue(b, i); this.sigQ = ''; this.cardSig = ''; };
          qi.appendChild(im);
        });
        d.onclick = () => { this.setSel([b]); this.app.renderer.centerOn(b.x, b.y); };
        el.appendChild(d);
      }
      if (p.research) {
        const t = TECHS[p.research.id], tot = t.time * p.mods.prod;
        const d = document.createElement('div'); d.className = 'row';
        d.innerHTML = `<div class="nm"><span>🔬 ${t.name}</span><span>${Math.floor(p.research.t / tot * 100)} %</span></div><div class="bar"><i style="width:${p.research.t / tot * 100}%"></i></div>`;
        d.onclick = () => this.toggleTech(true);
        el.appendChild(d);
      }
    }
    // Meldungen
    const now = performance.now();
    const vis = this.msgs.filter(m => now - m.t < 22000).slice(0, 7);
    const sigM = vis.map(m => m.t).join(',');
    if (sigM !== this.sigM) {
      this.sigM = sigM;
      const el = this.$('messages'); el.innerHTML = '';
      for (const m of vis) {
        const d = document.createElement('div'); d.className = m.kind; d.textContent = m.text;
        if (m.x != null) { d.style.cursor = 'pointer'; d.onclick = () => this.app.renderer.centerOn(m.x, m.y); }
        el.appendChild(d);
      }
    }
  }

  updateBaseInfo() {
    const g = this.app.game, p = g.players[0];
    const own = g.units.filter(u => u.owner === 0 && !u.dead);
    const inf = own.filter(u => u.cls === 'inf').length, veh = own.filter(u => u.cls === 'veh' && u.type !== 'worker').length;
    const air = own.filter(u => u.cls === 'air').length;
    const wk = own.filter(u => u.type === 'worker'), idle = wk.filter(u => u.order === 'idle').length;
    const b = g.buildings.filter(x => x.owner === 0 && !x.dead);
    const row = (a, v) => `<div class="bi"><span>${a}</span><b>${v}</b></div>`;
    const html = row('Gebäude', b.filter(x => x.built).length + (b.some(x => !x.built) ? ' (+' + b.filter(x => !x.built).length + ')' : '')) +
      row('Infanterie', inf) + row('Fahrzeuge', veh) + row('Luftfahrzeuge', air) + row('Sammler', wk.length + (idle ? ' (' + idle + ' untätig)' : '')) +
      row('Energie', p.powerCons > p.powerProd ? '<span style="color:#e0432c">Mangel</span>' : 'ausreichend') +
      row('Radar', p.radar ? '<span style="color:#46d65a">aktiv</span>' : 'inaktiv') +
      (g.protectionRemaining() > 0 ? row('Schutzzeit', fmtTime(Math.ceil(g.protectionRemaining()))) : '') +
      ((p.counts.ammo_factory || p.counts.artillery_post || p.ammo) ? row('Munition', p.ammo) : '') +
      row('Forschungen', Object.keys(p.techs).length + '/' + Object.keys(TECHS).length) +
      row('Feindl. Einheiten', g.units.filter(u => g.hostile(0, u.owner) && !u.dead && g.visibleTo(0, u)).length + ' sichtbar');
    if (html !== this.sigBase) { this.sigBase = html; this.$('baseinfo').innerHTML = html; }
  }

  unitStats(e) {
    const g = this.app.game, p = g.players[e.owner], d = e.def;
    const w = weaponOf(d);
    const arm = Math.round(g.armorOf(e) * 100);
    let s = [];
    if (e.kind === 'unit') {
      if (w) {
        const rd = RANKS[e.rank || 0].dmg;
        s.push(['Schaden', Math.round(w.dmg * (1 + p.mods.dmg + rd)) + ' (' + DMG_NAMES[w.type] + ')']);
        s.push(['Reichweite', w.range + ' Felder']);
        s.push(['Feuerrate', (1 / w.cd).toFixed(1) + '/s']);
      } else if (d.heal) s.push(['Heilung', d.heal + ' LP/s']);
      else if (d.carry) s.push(['Kapazität', Math.round(d.carry * p.mods.eco)]);
      s.push(['Panzerung', arm + ' %']); s.push(['Tempo', d.speed]); s.push(['Sicht', d.sight + ' Felder']);
      if (canRank(e.type)) s.push(['Rang', RANKS[e.rank].name + ' (' + e.kills + ' Abschüsse)']);
      if (e.cargo) s.push(['Fracht', e.cargo.length + '/' + d.cap]);
      if (e.cls === 'air') {
        s.push(['Treibstoff', Math.ceil(e.fuel / d.fuel * 100) + ' %']);
        if (d.ammo) s.push(['Munition', Math.floor(e.ammo) + '/' + d.ammo]);
        s.push(['Status', e.landed ? 'Am Flugplatz' : e.order === 'return_air' ? 'Rückflug' : 'In der Luft']);
      }
    } else {
      if (w) { s.push(['Schaden', Math.round(w.dmg * (1 + p.mods.dmg)) + ' (' + DMG_NAMES[w.type] + ')']); s.push(['Reichweite', w.range + ' Felder']); }
      s.push(['Panzerung', arm + ' %']);
      s.push(['Energie', (d.power > 0 ? '+' : '') + d.power]);
      if (e.node) s.push(['Vorkommen', e.node.unlimited ? 'Unerschöpflich' : Math.floor(e.node.amount) + ' / ' + e.node.max]);
      if (e.def.node && !e.node) s.push(['Vorkommen', 'keines!']);
      if (w && w.ammo) s.push(['Munition', p.ammo]);
      if (d.slots) {
        const aircraft = g.units.filter(u => !u.dead && u.airfield === e.id);
        s.push(['Stellplätze', (d.slots - aircraft.length) + '/' + d.slots + ' frei']);
        if (e.owner === 0) {
          s.push(['Ölvorrat', Math.floor(p.res.oil)]);
          if (p.res.oil <= 0 && aircraft.some(u => u.landed && u.fuel < u.def.fuel)) s.push(['Betankung', 'Kein Öl']);
          for (let i = 0; i < d.slots; i++) {
            const u = aircraft.find(a => a.airSlot === i);
            s.push(['Platz ' + (i + 1), u ? u.def.name + ' · ' + (u.landed ? 'Tank ' + Math.ceil(u.fuel / u.def.fuel * 100) + ' %, LP ' + Math.ceil(u.hp / u.maxHp * 100) + ' %' : 'im Rückflug') : 'frei']);
          }
        }
      }
      if (d.healCapacity) s.push(['Behandlung', d.healCapacity + ' gleichzeitig']);
    }
    return s;
  }

  updateSelInfo() {
    const el = this.$('selinfo'), r = this.app.renderer, g = this.app.game;
    const sel = this.sel;
    let sig;
    if (!sel.length) sig = 'none:' + this.app.touchMode;
    else if (sel.length === 1) { const e = sel[0]; sig = e.id + ':' + Math.floor(e.hp) + ':' + (e.cargo ? e.cargo.length : '') + ':' + (e.node ? Math.floor(e.node.amount / 10) : '') + ':' + (e.def.w_ && e.def.w_.ammo ? this.app.game.players[e.owner].ammo : '') + ':' + (e.cls === 'air' ? Math.floor(e.fuel) + ':' + Math.floor(e.ammo) + ':' + e.landed + ':' + e.order : '') + ':' + (e.def.slots ? Math.floor(this.app.game.players[e.owner].res.oil) + ':' + this.app.game.units.filter(u => !u.dead && u.airfield === e.id).map(u => [u.id, u.airSlot, u.landed, Math.floor(u.fuel), Math.floor(u.hp)].join(',')).join(';') : '') + e.built; }
    else sig = sel.map(e => e.id + ':' + Math.floor(e.hp / e.maxHp * 10)).join(',');
    if (sig === this.sigSel) return;
    this.sigSel = sig;
    if (!sel.length) { el.innerHTML = this.app.touchMode ? '<div class="sub">Nichts ausgewählt.<br><br>Antippen wählt aus. „Mehrfach“ aktiviert die Gruppenauswahl.</div>' : '<div class="sub">Nichts ausgewählt.<br><br>Linksklick wählt aus, Ziehen markiert mehrere Einheiten. Wähle Gebäude im Reiter „Bauen“.</div>'; return; }
    if (sel.length === 1) {
      const e = sel[0];
      const f = clamp(e.hp / e.maxHp, 0, 1);
      const col = f > 0.6 ? '#46d65a' : f > 0.3 ? '#e8c32a' : '#e0432c';
      const own = e.owner === 0 ? '' : g.hostile(0, e.owner) ? ' <span style="color:#ff7a66">(Feind)</span>' : ' <span style="color:#80c8ff">(Verbündet)</span>';
      el.innerHTML = `<div class="head"><img src="${r.iconFor(e.kind === 'building' ? 'b' : 'u', e.type)}"><div><h3>${e.def.name}${own}</h3><div class="sub">${e.kind === 'building' ? (e.built ? 'Gebäude' : 'Im Bau ' + Math.floor(e.progress * 100) + ' %') : (e.cls === 'inf' ? 'Infanterie' : e.cls === 'air' ? 'Luftfahrzeug' : 'Fahrzeug')}</div></div></div>
        <div class="hp"><i style="width:${f * 100}%;background:${col}"></i></div><div class="sub" style="text-align:right;margin-top:-2px">${Math.ceil(e.hp)} / ${Math.ceil(e.maxHp)} LP</div>
        <div class="stats">${this.unitStats(e).map(s => `<span>${s[0]}: <b>${s[1]}</b></span>`).join('')}</div>`;
    } else {
      const groups = {};
      for (const e of sel) groups[e.type] = (groups[e.type] || 0) + 1;
      el.innerHTML = `<div class="sub" style="margin-bottom:4px">${sel.length} Einheiten ausgewählt (Klick auf Typ = nur diesen Typ)</div><div class="multi">` +
        Object.keys(groups).map(t => `<div data-type="${t}" title="${UNITS[t].name}"><img src="${r.iconFor('u', t)}"><span>${groups[t]}</span></div>`).join('') + '</div>';
      for (const d of el.querySelectorAll('.multi div')) d.onclick = () => this.setSel(this.sel.filter(e => e.type === d.dataset.type));
    }
  }

  tipFor(kind, type) {
    const g = this.app.game, p = g.players[0];
    if (kind === 'b') {
      const d = BUILDINGS[type], rq = g.buildingReqOk(p, type);
      const w = d.w_;
      return `<b>${d.name}</b><br><span class="dim">${d.desc}</span><br><span class="cost">${costStr(d.cost)}</span> · ${d.time}s Bauzeit<br>Energie: ${d.power > 0 ? '+' : ''}${d.power} · LP: ${d.hp}` +
        (w ? `<br>Schaden ${w.dmg} · Reichweite ${w.range}` : '') + (rq.ok ? '' : `<br><span class="req">${rq.reason}</span>`);
    }
    if (AMMO_PRODUCTS[type]) {
      const d = AMMO_PRODUCTS[type];
      return `<b>${d.name}</b><br><span class="dim">${d.desc}</span><br><span class="cost">${costStr(d.cost)}</span> · ${d.time}s`;
    }
    const d = UNITS[type], rq = g.unitReqOk(p, type), w = weaponOf(d);
    return `<b>${d.name}</b><br><span class="dim">${d.desc}</span><br><span class="cost">${costStr(d.cost)}</span> · ${d.time}s · Einheitenplätze: ${d.pop}<br>LP: ${d.hp} · Panzerung: ${Math.round(d.armor * 100)} %` +
      (w ? `<br>Schaden ${w.dmg} (${DMG_NAMES[w.type]}) · Reichweite ${w.range}` : '') + (rq.ok ? '' : `<br><span class="req">${rq.reason}</span>`);
  }

  updateCmdCard() {
    const g = this.app.game, p = g.players[0], r = this.app.renderer;
    const card = this.$('cmdcard');
    for (const b of document.querySelectorAll('#cmdtabs button')) b.classList.toggle('act', b.dataset.tab === this.tab);
    const aff = c => (p.res.metal >= c.metal && p.res.oil >= c.oil && p.res.money >= c.money) ? 1 : 0;
    const sel0 = this.sel[0];
    let sig = this.tab + '|' + (sel0 ? sel0.id : '') + '|' + this.sel.length + '|' + this.app.touchMode;
    if (this.tab === 'build') {
      sig += BUILD_ORDER.map(t => (g.buildingReqOk(p, t).ok ? 1 : 0) + '' + aff(BUILDINGS[t].cost)).join('') + (this.placing ? this.placing.type : '');
    } else if (this.tab === 'prod') {
      if (sel0 && sel0.kind === 'building' && sel0.owner === 0) sig += (PROD_LISTS[sel0.type] || []).map(t => (g.unitReqOk(p, t).ok ? 1 : 0) + '' + aff(productDef(t).cost)).join('') + sel0.queue.map(q => q.type).join(',') + sel0.built +
        (this.app.touchMode && sel0.queue.length ? ':' + Math.floor(sel0.queue[0].t / (productDef(sel0.queue[0].type).time * p.mods.prod) * 100) : '');
      else sig += g.buildings.filter(b => b.owner === 0 && b.built && !b.dead && UI_PROD_BUILDINGS.indexOf(b.type) >= 0).map(b => b.id).join(',');
    } else {
      sig += this.sel.map(e => e.id + (e.cargo ? e.cargo.length : '') + (e.order || '')).join(',').slice(0, 200) + p.counts.repair + p.counts.workshop + (this.cmd || '');
    }
    if (sig === this.cardSig) return;
    this.cardSig = sig;
    card.innerHTML = '';
    const mk = (cls, icon, name, cost, extra) => {
      const b = document.createElement('button'); b.className = 'cbtn ' + cls;
      b.innerHTML = (icon ? `<img src="${icon}">` : '') + `<span class="cn">${name}</span>` + (cost ? `<span class="cc">${cost}</span>` : '');
      if (extra && extra.hk) b.innerHTML += `<span class="hk">${extra.hk}</span>`;
      if (extra && extra.qn) b.innerHTML += `<span class="qn">${extra.qn}</span>`;
      card.appendChild(b); return b;
    };
    if (this.tab === 'build') {
      const groups = this.app.touchMode ? Object.entries(BUILD_CATEGORIES).map(([name, types]) => [name, BUILD_ORDER.filter(t => types.includes(t))]) : [['', BUILD_ORDER]];
      if (this.app.touchMode) {
        const categorized = Object.values(BUILD_CATEGORIES).flat();
        const remaining = BUILD_ORDER.filter(t => !categorized.includes(t));
        if (remaining.length) groups.push(['Sonstige', remaining]);
      }
      for (const [name, types] of groups) {
        if (name) { const heading = document.createElement('div'); heading.className = 'mobile-category'; heading.textContent = name; card.appendChild(heading); }
        for (const t of types) {
          const d = BUILDINGS[t], rq = g.buildingReqOk(p, t), ok = aff(d.cost);
          const b = mk('build-item ' + (rq.ok ? '' : 'locked ') + (ok ? '' : 'poor ') + (this.placing && this.placing.type === t ? 'act' : ''), r.iconFor('b', t), d.name, costStr(d.cost));
          if (this.app.touchMode && !rq.ok) { const reason = document.createElement('span'); reason.className = 'cc'; reason.textContent = rq.reason; b.appendChild(reason); }
          b.dataset.tip = this.tipFor('b', t);
          b.onclick = () => { if (!rq.ok) this.error(rq.reason); else this.startPlacing(t); };
        }
      }
    } else if (this.tab === 'prod') {
      if (sel0 && sel0.kind === 'building' && sel0.owner === 0 && PROD_LISTS[sel0.type] && sel0.built) {
        if (this.app.touchMode && sel0.queue.length) {
          const queue = document.createElement('div'); queue.className = 'mobile-queue';
          const first = sel0.queue[0], progress = Math.floor(clamp(first.t / (productDef(first.type).time * p.mods.prod), 0, 1) * 100);
          const label = document.createElement('span'); label.textContent = 'Warteschlange (' + progress + ' %):'; queue.appendChild(label);
          sel0.queue.forEach(q => {
            const cancel = document.createElement('button'); cancel.textContent = productDef(q.type).name + ' ✕';
            cancel.setAttribute('aria-label', productDef(q.type).name + ' abbrechen');
            cancel.onclick = () => {
              const index = sel0.queue.indexOf(q);
              if (index < 0) this.error('Auftrag ist bereits abgeschlossen');
              else g.cancelQueue(sel0, index);
              this.cardSig = ''; this.updateCmdCard();
            };
            queue.appendChild(cancel);
          });
          card.appendChild(queue);
        }
        for (const t of PROD_LISTS[sel0.type]) {
          const d = productDef(t), rq = g.unitReqOk(p, t), ok = aff(d.cost);
          const qn = sel0.queue.filter(q => q.type === t).length;
          const b = mk((rq.ok ? '' : 'locked ') + (ok ? '' : 'poor'), r.iconFor(AMMO_PRODUCTS[t] ? 'a' : 'u', t), d.name, costStr(d.cost), { qn: qn || '' });
          b.dataset.tip = this.tipFor('u', t) + '<br><span class="dim">Umschalt+Klick: ×5 · Rechtsklick: entfernen</span>';
          b.onclick = e => {
            const res = g.queueUnit(sel0, t, e.shiftKey ? 5 : 1);
            if (g.remote) {
              res.then(result => { if (result.ok) this.app.audio.play('ui_ok'); });
              this.cardSig = '';
              return;
            }
            if (!res.ok) this.error(res.reason); else this.app.audio.play('ui_ok');
            this.cardSig = '';
          };
          b.oncontextmenu = e => {
            e.preventDefault();
            for (let i = sel0.queue.length - 1; i >= 0; i--) if (sel0.queue[i].type === t) { g.cancelQueue(sel0, i); break; }
            this.cardSig = '';
          };
        }
        const info = document.createElement('div'); info.className = 'empty'; info.style.padding = '6px';
        info.textContent = sel0.type === 'airfield' ? 'Hubschrauber starten auf freien Stellplätzen. Betankung verbraucht Öl; bei voller Belegung wartet die Produktion.' : sel0.type === 'ammo_factory' ? 'Munition wird dem gemeinsamen Vorrat hinzugefügt.' : this.app.touchMode ? 'Gelände antippen setzt den Sammelpunkt.' : 'Rechtsklick ins Gelände setzt den Sammelpunkt.';
        card.appendChild(info);
      } else if (this.app.touchMode && sel0 && sel0.kind === 'building' && sel0.owner === 0 && !sel0.built && (sel0.type === 'barracks' || sel0.type === 'factory')) {
        const info = document.createElement('div'); info.className = 'empty';
        info.textContent = 'Das Gebäude wird noch gebaut. Produktion und Sammelpunkt sind nach der Fertigstellung verfügbar.';
        card.appendChild(info);
      } else {
        const list = g.buildings.filter(b => b.owner === 0 && b.built && !b.dead && UI_PROD_BUILDINGS.indexOf(b.type) >= 0);
        const t = document.createElement('div'); t.className = 'empty'; t.style.width = '100%'; t.textContent = 'Wähle ein Produktionsgebäude aus:'; card.appendChild(t);
        for (const bb of list) { const b = mk('wide', r.iconFor('b', bb.type), bb.def.name, ''); b.onclick = () => { this.setSel([bb]); this.app.renderer.centerOn(bb.x, bb.y); }; }
      }
    } else {
      const own = this.ownUnits();
      if (sel0 && sel0.kind === 'building' && sel0.owner === 0) {
        if (sel0.type !== 'hq') { const b = mk('wide danger', null, 'Verkaufen', '', { hk: 'Entf' }); b.onclick = () => this.cmdSell(); b.dataset.tip = 'Verkauft das Gebäude für ' + (sel0.built ? '50 %' : '70 %') + ' der Kosten.'; }
        const t = document.createElement('div'); t.className = 'empty'; t.style.padding = '6px';
        t.textContent = sel0.def.desc; card.appendChild(t);
      } else if (own.length) {
        let b = mk('wide', null, 'Stopp', '', { hk: 'X' }); b.onclick = () => this.cmdStop();
        if (this.app.touchMode) {
          b = mk('wide ' + (this.cmd === 'move' ? 'act' : ''), null, 'Bewegen', '');
          b.onclick = () => { this.cancelModes(); this.cmd = 'move'; this.app.touch.refresh(); this.setMobileMenu(false); this.hint('Bewegungsziel antippen · Abbrechen zum Beenden'); };
        }
        if (own.some(u => weaponOf(u.def))) {
          b = mk('wide ' + (this.cmd === 'attackmove' ? 'act' : ''), null, 'Angriffsbewegung', '', { hk: 'Q' });
          b.onclick = () => { this.cancelModes(); this.cmd = 'attackmove'; if (this.app.touchMode) { this.app.touch.refresh(); this.setMobileMenu(false); } this.hint(this.app.touchMode ? 'Angriffsbewegung: Ziel antippen · Abbrechen zum Beenden' : 'Angriffsbewegung: Ziel anklicken · Rechtsklick / Esc: abbrechen'); };
          b.dataset.tip = 'Einheiten bewegen sich zum Ziel und greifen unterwegs alles an.';
          b = mk('wide', null, 'Position halten', '', { hk: 'H' }); b.onclick = () => this.cmdHold();
          b.dataset.tip = 'Einheiten bleiben stehen und feuern nur innerhalb ihrer Reichweite.';
        }
        if (own.some(u => u.cargo)) { b = mk('wide', null, 'Entladen', '', { hk: 'E' }); b.onclick = () => this.cmdUnload(); }
        if (own.some(u => u.cls === 'air')) { b = mk('wide', null, 'Zum Flugplatz', ''); b.onclick = () => this.cmdReturnAir(); }
        if (this.app.touchMode) { b = mk('wide', null, 'Rückzug', ''); b.onclick = () => this.cmdRetreat(); }
        if (own.some(u => u.cls === 'veh')) { b = mk('wide ' + (p.counts.repair || p.counts.workshop ? '' : 'locked'), null, 'Reparieren', '', { hk: 'R' }); b.onclick = () => this.cmdRepair(); b.dataset.tip = 'Fahrzeuge fahren zur nächsten Reparaturstation oder Panzerwerkstatt.'; }
        if (own.some(u => u.type === 'worker')) {
          b = mk('wide', null, 'Metall sammeln', ''); b.onclick = () => this.cmdHarvest('metal');
          b = mk('wide', null, 'Öl sammeln', ''); b.onclick = () => this.cmdHarvest('oil');
        }
      } else {
        const t = document.createElement('div'); t.className = 'empty'; t.style.padding = '6px'; t.textContent = this.sel.length ? 'Keine Befehle für feindliche Ziele.' : 'Wähle Einheiten oder Gebäude aus, um Befehle zu erteilen.';
        card.appendChild(t);
      }
    }
  }

  resetForGame() {
    this.setMobileMenu(false);
    this.sel = []; this.selSet = new Set(); this.groups = {}; this.cancelModes();
    this.sigSel = this.sigP = this.sigQ = this.sigM = this.sigBase = ''; this.cardSig = '';
    this.msgs = []; this.pings = []; this.hist = []; this.tab = 'build'; this.techOpen = false;
    this.$('messages').innerHTML = '';
    this.$('btn-speed').textContent = '1x';
  }
}
