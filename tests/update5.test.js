'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { performance } = require('node:perf_hooks');

const context = vm.createContext({
  console, performance, navigator: {},
  window: { addEventListener() {} }
});
for (const file of ['util', 'data', 'map', 'game', 'ai', 'ui', 'touch', 'main']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', file + '.js'), 'utf8'), context);
}
const { Game, UI, TouchController, App, TS } = vm.runInContext('({ Game, UI, TouchController, App, TS })', context);

class Element {
  constructor() {
    this.handlers = {};
    this.style = {};
    this.classes = new Set();
    this.classList = {
      contains: name => this.classes.has(name),
      add: name => this.classes.add(name),
      remove: name => this.classes.delete(name),
      toggle: (name, force) => {
        const enabled = force === undefined ? !this.classes.has(name) : force;
        if (enabled) this.classes.add(name); else this.classes.delete(name);
        return enabled;
      }
    };
  }
  addEventListener(name, fn) { this.handlers[name] = fn; }
  setAttribute(name, value) { this[name] = value; }
  removeAttribute(name) { delete this[name]; }
  setPointerCapture(id) { this.captured = id; }
  hasPointerCapture(id) { return this.captured === id; }
  getBoundingClientRect() { return { left: 0, top: 0, width: 200, height: 200 }; }
}

function harness() {
  const game = new Game({ mode: 'free', size: 'small', seed: 42, enemies: 1, startIndex: 0, difficulty: 'medium' });
  game.fx = false;
  game.visibleTo = () => true;
  const elements = {};
  const $ = id => elements[id] || (elements[id] = new Element());
  const renderer = {
    cam: { x: 0, y: 0, zoom: 1 }, vw: 10000, vh: 10000,
    toWorld(x, y) { return { x: x / this.cam.zoom + this.cam.x, y: y / this.cam.zoom + this.cam.y }; },
    toScreen(x, y) { return { x: (x - this.cam.x) * this.cam.zoom, y: (y - this.cam.y) * this.cam.zoom }; },
    clampCam() {},
    centerOn(x, y) { this.center = { x, y }; }
  };
  const app = {
    game, renderer, canvas: new Element(), paused: false, touchMode: true,
    settings: { touchSensitivity: 1, cameraSpeed: 1, zoomSpeed: 1, haptic: false },
    audio: { init() {}, play() {} }, setTouchMode(value) { this.touchMode = value; }
  };
  const ui = Object.create(UI.prototype);
  Object.assign(ui, { app, $, sel: [], selSet: new Set(), mouse: { x: 0, y: 0 }, drag: null, placing: null, cmd: null, lastClick: { t: 0, e: null } });
  ui.hint = () => {};
  ui.error = message => { ui.lastError = message; };
  app.ui = ui;
  const touch = new TouchController(app);
  app.touch = touch;
  return { app, game, ui, touch, renderer, $ };
}

function event(id, x, y) {
  return { pointerType: 'touch', pointerId: id, clientX: x, clientY: y, preventDefault() {} };
}

function tap(touch, x, y) {
  touch.down(event(1, x, y));
  touch.up(event(1, x, y));
}

test('selection information distinguishes allied and hostile units', () => {
  const { game, ui, renderer, $ } = harness();
  renderer.iconFor = () => '';
  const unit = game.spawnUnit('rifle', 1, 200, 200);
  ui.sel = [unit];
  game.hostile = () => false;
  ui.updateSelInfo();
  assert.match($('selinfo').innerHTML, /Verbündet/);
  ui.sigSel = '';
  game.hostile = () => true;
  ui.updateSelInfo();
  assert.match($('selinfo').innerHTML, /Feind/);
});

test('mobile command menu closes for valid construction but stays open on errors', () => {
  const { game, ui, $ } = harness();
  ui.updateSelInfo = () => {};
  ui.updateCmdCard = () => {};
  ui.setMobileMenu(true);
  assert.equal($('bottompanel').classList.contains('mobile-open'), true);
  assert.equal($('touch-actions')['aria-expanded'], 'true');
  game.players[0].res.metal = 0;
  ui.startPlacing('power');
  assert.equal(ui.lastError, 'Nicht genug Ressourcen');
  assert.equal($('bottompanel').classList.contains('mobile-open'), true);
  game.players[0].res.metal = 1000;
  ui.startPlacing('power');
  assert.equal(ui.placing.type, 'power');
  assert.equal($('bottompanel').classList.contains('mobile-open'), false);
  assert.equal($('mobile-command-backdrop').classList.contains('hidden'), true);
  assert.equal($('touch-actions')['aria-expanded'], 'false');
});

test('touching a barracks or factory opens production and preserves selection for rally points', () => {
  for (const [type, multiSelect] of [['barracks', false], ['factory', true]]) {
    const { game, ui, touch, $ } = harness();
    const building = game.addBuilding(type, 0, 30, 30, true);
    ui.updateSelInfo = () => {};
    ui.updateCmdCard = () => {};
    ui.msgs = [];
    touch.selectionMode = multiSelect;

    tap(touch, building.x, building.y);
    assert.equal(ui.sel[0], building);
    assert.equal(ui.tab, 'prod');
    assert.equal($('bottompanel').classList.contains('mobile-open'), true);

    ui.setMobileMenu(false);
    assert.equal(ui.sel[0], building);
    const x = building.x + 8 * TS, y = building.y + 8 * TS;
    assert.equal(ui.pickTouch(x, y), null);
    tap(touch, x, y);
    assert.equal(building.rally.x, x);
    assert.equal(building.rally.y, y);
    assert.equal(ui.sel[0], building);
    assert.equal($('bottompanel').classList.contains('mobile-open'), false);
  }
});

test('automatic production menu is limited to mobile player buildings and explicit selection', () => {
  const { app, game, ui, $ } = harness();
  const unfinished = game.addBuilding('barracks', 0, 30, 30, false);
  const enemy = game.addBuilding('factory', 1, 35, 35, true);
  ui.updateSelInfo = () => {};
  ui.updateCmdCard = () => {};

  ui.setSel([unfinished]);
  assert.equal(ui.tab, 'prod');
  assert.equal($('bottompanel').classList.contains('mobile-open'), true);
  ui.setMobileMenu(false);
  ui.setSel([unfinished], true);
  assert.equal($('bottompanel').classList.contains('mobile-open'), false);
  ui.setSel([enemy]);
  assert.equal($('bottompanel').classList.contains('mobile-open'), false);
  ui.setSel([game.buildings.find(b => b.owner === 0 && b.type === 'hq')]);
  assert.equal($('bottompanel').classList.contains('mobile-open'), false);
  app.touchMode = false;
  ui.setSel([unfinished]);
  assert.equal($('bottompanel').classList.contains('mobile-open'), false);
});

test('research refresh keeps its close control and scroll position', () => {
  const { ui, $ } = harness();
  const content = {
    scrollTop: 65, scrollLeft: 12,
    set innerHTML(value) { this.html = value; this.scrollTop = 0; this.scrollLeft = 0; },
    get innerHTML() { return this.html; }
  };
  let markup = '';
  const scr = {
    classList: $('screen').classList,
    set innerHTML(value) { markup = value; },
    querySelector(selector) { return selector === '.tech-panel' ? (markup ? {} : null) : content; }
  };
  const originalGet = ui.$;
  ui.$ = id => id === 'scr-tech' ? scr : originalGet(id);
  ui.renderTech();
  assert.match(markup, /data-act="techclose" aria-label="Forschung schließen"/);
  assert.match(content.innerHTML, /techgrid/);
  ui.renderTech();
  assert.equal(content.scrollTop, 65);
  assert.equal(content.scrollLeft, 12);
  ui.techOpen = true;
  scr.classList.add('show');
  ui.act('techclose');
  assert.equal(ui.techOpen, false);
  assert.equal(scr.classList.contains('show'), false);
});

test('touch selects units and issues existing movement and attack commands', () => {
  const { game, ui, touch } = harness();
  const unit = game.units.find(u => u.owner === 0 && u.type === 'rifle');
  tap(touch, unit.x + 15, unit.y);
  assert.equal(ui.sel[0], unit);
  tap(touch, unit.x + 7 * TS, unit.y + 3 * TS);
  assert.equal(unit.order, 'move');
  assert.equal(game.markers.at(-1).kind, 'move');
  const enemy = game.spawnUnit('rifle', 1, unit.x + 3 * TS, unit.y);
  tap(touch, enemy.x + 15, enemy.y);
  assert.equal(unit.order, 'attack');
  assert.equal(unit.target, enemy);
  assert.equal(game.markers.at(-1).kind, 'attack');
  ui.cmd = 'attackmove';
  tap(touch, unit.x + 5 * TS, unit.y + 3 * TS);
  assert.equal(unit.order, 'attackmove');
  assert.equal(ui.cmd, null);
  assert.equal(game.markers.at(-1).kind, 'attack');
  ui.cmd = 'move';
  tap(touch, unit.x + 4 * TS, unit.y + 3 * TS);
  assert.equal(unit.order, 'move');
  assert.equal(ui.cmd, null);
  assert.equal(game.markers.at(-1).kind, 'move');
});

test('multiple selection taps and drag rectangle do not pan or accidentally select all matching units', () => {
  const { game, ui, touch, renderer, $ } = harness();
  const rifles = game.units.filter(u => u.owner === 0 && u.type === 'rifle');
  touch.selectionMode = true;
  tap(touch, rifles[0].x, rifles[0].y);
  tap(touch, rifles[1].x, rifles[1].y);
  assert.equal(ui.ownUnits().length, 2);
  assert.ok(ui.sel.includes(rifles[0]) && ui.sel.includes(rifles[1]));
  tap(touch, rifles[0].x, rifles[0].y);
  assert.equal(ui.ownUnits().length, 1);
  ui.setSel([]);
  const x0 = Math.min(rifles[0].x, rifles[1].x) - 15, x1 = Math.max(rifles[0].x, rifles[1].x) + 15;
  const y = rifles[0].y;
  touch.down(event(1, x0, y - 15));
  touch.move(event(1, x1, y + 15));
  touch.up(event(1, x1, y + 15));
  assert.ok(ui.sel.includes(rifles[0]) && ui.sel.includes(rifles[1]));
  assert.equal(renderer.cam.x, 0);
  assert.equal(renderer.cam.y, 0);
  $('touch-clear').onclick();
  assert.equal(ui.sel.length, 0);
});

test('pan, pinch midpoint and cancelled gestures never produce accidental commands', () => {
  const { game, ui, touch, renderer } = harness();
  const unit = game.units.find(u => u.owner === 0 && u.type === 'rifle');
  ui.setSel([unit]);
  touch.down(event(1, 400, 400));
  touch.move(event(1, 450, 420));
  touch.up(event(1, 450, 420));
  assert.equal(renderer.cam.x, -50);
  assert.equal(renderer.cam.y, -20);
  assert.equal(unit.order, 'idle');
  const anchor = renderer.toWorld(150, 100);
  touch.down(event(1, 100, 100));
  touch.down(event(2, 200, 100));
  touch.move(event(1, 50, 100));
  const after = renderer.toWorld(125, 100);
  assert.ok(Math.abs(after.x - anchor.x) < 1e-8);
  assert.ok(Math.abs(after.y - anchor.y) < 1e-8);
  assert.equal(renderer.cam.zoom, 1.5);
  touch.up(event(1, 50, 100));
  touch.up(event(2, 200, 100));
  assert.equal(unit.order, 'idle');
  touch.down(event(3, 300, 300));
  touch.cancel(event(3, 300, 300));
  assert.equal(touch.points.size, 0);
  assert.equal(unit.order, 'idle');
});

test('touch construction requires confirmation and rejects invalid positions', () => {
  const { game, ui, touch, $ } = harness();
  ui.startPlacing('power');
  assert.equal($('touchbar').classList.contains('mode-active'), true);
  const count = () => game.buildings.filter(b => b.owner === 0 && b.type === 'power').length;
  $('touch-confirm').onclick();
  assert.equal(count(), 0);
  tap(touch, 0, 0);
  $('touch-confirm').onclick();
  assert.equal(count(), 0);
  assert.ok(ui.lastError);
  let site;
  for (let y = 2; y < game.H - 3 && !site; y++) for (let x = 2; x < game.W - 3; x++) {
    if (game.canPlace(game.players[0], 'power', x, y).ok) { site = { x: (x + 1) * TS, y: (y + 1) * TS }; break; }
  }
  assert.ok(site);
  tap(touch, site.x, site.y);
  assert.equal(count(), 0);
  $('touch-confirm').onclick();
  assert.equal(count(), 1);
  assert.equal(ui.placing, null);
  assert.equal($('touchbar').classList.contains('mode-active'), false);
});

test('touch minimap navigation and graphics adaptation preserve the simulation', () => {
  const { app, game, renderer, $ } = harness();
  const minimap = $('minimap');
  minimap.handlers.pointerdown(event(1, 100, 50));
  assert.equal(renderer.center.x, game.W * TS / 2);
  assert.equal(renderer.center.y, game.H * TS / 4);
  app.settings.graphics = 'auto';
  app.autoQuality = 'high';
  app.qualityTime = 0; app.qualityFrames = 0; app.qualityGood = 0;
  app.applyGraphics = () => {};
  for (let i = 0; i < 160; i++) App.prototype.sampleQuality.call(app, 1 / 30);
  assert.equal(app.autoQuality, 'medium');
  for (let i = 0; i < 1000; i++) App.prototype.sampleQuality.call(app, 1 / 60);
  assert.equal(app.autoQuality, 'high');
  const time = game.time;
  app.settings.graphics = 'high';
  for (let i = 0; i < 200; i++) App.prototype.sampleQuality.call(app, 1 / 30);
  assert.equal(app.autoQuality, 'high');
  assert.equal(game.time, time);
});

test('touch-issued orders and existing production and research survive a save round-trip', () => {
  const { game, touch } = harness();
  const unit = game.units.find(u => u.owner === 0 && u.type === 'rifle');
  const hq = game.buildings.find(b => b.owner === 0 && b.type === 'hq');
  tap(touch, unit.x, unit.y);
  tap(touch, unit.x + 7 * TS, unit.y + 3 * TS);
  const goal = { ...unit.goal };
  game.addBuilding('lab', 0, 25, 25, true);
  game.refreshCounts();
  assert.equal(game.queueUnit(hq, 'worker', 1).ok, true);
  assert.equal(game.startResearch(0, 'weapons1').ok, true);
  hq.queue[0].t = 2;
  game.players[0].research.t = 3;
  const restored = Game.restore(JSON.parse(JSON.stringify(game.serialize())));
  const loadedUnit = restored.units.find(u => u.id === unit.id);
  assert.equal(loadedUnit.order, 'move');
  assert.equal(loadedUnit.goal.x, goal.x);
  assert.equal(loadedUnit.goal.y, goal.y);
  assert.equal(restored.buildings.find(b => b.id === hq.id).queue[0].t, 2);
  assert.equal(restored.players[0].research.id, 'weapons1');
  assert.equal(restored.players[0].research.t, 3);
  assert.equal(restored.players[0].res.metal, game.players[0].res.metal);
});
