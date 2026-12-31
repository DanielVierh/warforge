'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const context = vm.createContext({ console });
for (const file of ['util', 'data', 'map', 'game', 'ai', 'ui']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', file + '.js'), 'utf8'), context);
}
const { Game, UI, TS, weaponOf } = vm.runInContext('({ Game, UI, TS, weaponOf })', context);

function createGame(protection, mode = 'free', enemies = 1) {
  const g = new Game({ mode, size: 'small', seed: 42, enemies, startIndex: 0, difficulty: 'medium', protection });
  g.fx = false;
  return g;
}

function saved(g) {
  return JSON.parse(JSON.stringify(g.serialize()));
}

test('setup offers exactly four protection periods in both modes and passes the selection to the game', () => {
  const screen = {}, canvas = {};
  const ui = Object.create(UI.prototype);
  ui.setup = { mode: 'free', size: 'small', difficulty: 'medium', resources: 3, protection: 0, enemies: 1, startIndex: 0, seed: 42 };
  ui.$ = id => id === 'scr-setup' ? screen : canvas;
  ui.drawStartPick = () => {};
  for (const mode of ['free', 'survival']) {
    ui.setup.mode = mode;
    ui.renderSetup();
    const options = [...screen.innerHTML.matchAll(/data-key="protection" data-arg="(\d+)">([^<]+)<\/button>/g)]
      .map(m => [Number(m[1]), m[2]]);
    assert.deepEqual(options, [[0, 'Sofort'], [600, '10 Minuten'], [1200, '20 Minuten'], [1800, '30 Minuten']]);
    for (const [seconds] of options) {
      ui.act('opt', String(seconds), { dataset: { key: 'protection' } });
      assert.equal(ui.makeCfg().protection, seconds);
    }
  }
});

test('protection expires at the exact selected time and immediately permits attacks for zero', () => {
  for (const seconds of [0, 600, 1200, 1800]) {
    const g = createGame(seconds);
    assert.equal(g.protectionRemaining(), seconds);
    assert.equal(g.canAttack(1, 0), seconds === 0);
    if (seconds > 0) {
      g.time = seconds - 0.01;
      assert.ok(g.protectionRemaining() > 0);
      assert.equal(g.canAttack(1, 0), false);
      g.time = seconds;
      assert.equal(g.protectionRemaining(), 0);
      assert.equal(g.canAttack(1, 0), true);
    }
  }
});

test('during protection no faction can target or damage enemies', () => {
  const g = createGame(600, 'free', 2);
  const player = g.units.find(u => u.owner === 0 && u.type === 'rifle');
  const hq = g.buildings.find(b => b.owner === 0 && b.type === 'hq');
  const attacker = g.spawnUnit('rifle', 1, player.x + TS, player.y);
  const other = g.spawnUnit('rifle', 2, player.x + TS / 2, player.y);
  const w = weaponOf(attacker.def);
  g.rebuildHash();
  for (const target of [player, hq]) {
    assert.equal(g.canTarget(attacker, target), false);
    const hp = target.hp;
    g.damage(target, 100, w.type, attacker);
    assert.equal(target.hp, hp);
  }
  assert.equal(g.canTarget(player, attacker), false);
  assert.equal(g.canTarget(attacker, other), false);
  const otherHp = other.hp, playerHp = player.hp;
  g.impact({ src: attacker, owner: 1, dmg: 40, wtype: w.type, splash: 3 * TS, kind: 'shell' }, player.x, player.y, player);
  assert.equal(player.hp, playerHp);
  assert.equal(other.hp, otherHp);
  const attackerHp = attacker.hp;
  g.damage(attacker, 10, weaponOf(player.def).type, player);
  assert.equal(attacker.hp, attackerHp);
  g.time = 600;
  assert.equal(g.canTarget(attacker, other), true);
  g.damage(player, 10, w.type, attacker);
  assert.ok(player.hp < playerHp);
});

test('automatic, explicit, existing unit and turret attacks respect protection', () => {
  const g = createGame(600);
  const player = g.units.find(u => u.owner === 0 && u.type === 'rifle');
  const attacker = g.spawnUnit('rifle', 1, player.x + TS, player.y);
  const turret = g.addBuilding('turret_mg', 1, Math.floor(player.x / TS) + 2, Math.floor(player.y / TS), true);
  g.rebuildHash();
  assert.equal(g.findTarget(attacker, 10 * TS), null);
  g.orderAttack([attacker], player);
  assert.equal(attacker.order, 'idle');
  attacker.thinkT = -1;
  g.updateUnit(attacker, 0.01);
  assert.equal(attacker.order, 'idle');
  attacker.order = 'attack';
  attacker.target = player;
  g.updateUnit(attacker, 0.01);
  assert.equal(attacker.order, 'idle');
  assert.equal(attacker.target, null);
  attacker.order = 'attackmove';
  attacker.target = player;
  attacker.thinkT = 100;
  g.updateUnit(attacker, 0.01);
  assert.equal(attacker.target, null);
  turret.target = player;
  turret.thinkT = 100;
  g.updateTurret(turret, g.players[1], 0.01);
  assert.equal(turret.target, null);
  assert.equal(g.projectiles.length, 0);
  g.time = 600;
  g.orderAttack([attacker], player);
  assert.equal(attacker.target, player);
  assert.equal(attacker.order, 'attack');
});

test('AI has no attack targets during protection and can attack after expiry', () => {
  const g = createGame(600, 'free', 2), ai = g.players[1].ai;
  ai.hq = g.buildings.find(b => b.owner === 1 && b.type === 'hq');
  const playerHQ = g.buildings.find(b => b.owner === 0 && b.type === 'hq');
  const otherHQ = g.buildings.find(b => b.owner === 2 && b.type === 'hq');
  playerHQ.x = ai.hq.x + TS;
  playerHQ.y = ai.hq.y;
  otherHQ.x = ai.hq.x + 10 * TS;
  otherHQ.y = ai.hq.y;
  const soldier = g.units.find(u => u.owner === 1 && u.type === 'rifle');
  soldier.x = ai.hq.x; soldier.y = ai.hq.y;
  assert.equal(ai.nearestEnemyHQ(), playerHQ);
  assert.equal(ai.nearestEnemyHQ(true), null);
  assert.equal(ai.pickTarget(soldier), null);
  ai.launchAttack([soldier]);
  assert.equal(ai.waveN, 0);
  g.time = 600;
  assert.equal(ai.nearestEnemyHQ(true), playerHQ);
  assert.equal(ai.pickTarget(soldier).owner, 0);
  ai.launchAttack([soldier]);
  assert.equal(ai.waveN, 1);

  const onlyPlayer = createGame(600), soloAI = onlyPlayer.players[1].ai;
  soloAI.hq = onlyPlayer.buildings.find(b => b.owner === 1 && b.type === 'hq');
  soloAI.launchAttack([onlyPlayer.units.find(u => u.owner === 1 && u.type === 'rifle')]);
  assert.equal(soloAI.waveN, 0);
  assert.equal(soloAI.group, null);
});

test('survival first wave waits for protection plus the normal delay and survives saving', () => {
  for (const seconds of [0, 600, 1200, 1800]) {
    const g = createGame(seconds, 'survival');
    assert.equal(g.wave.next, seconds + 75);
    g.time = seconds / 2;
    g.updateSurvival(seconds / 2);
    const restored = Game.restore(saved(g));
    assert.equal(restored.protectionRemaining(), seconds / 2);
    assert.equal(restored.wave.next, seconds / 2 + 75);
    restored.updateSurvival(seconds / 2 + 74.5);
    assert.equal(restored.wave.n, 0);
    restored.updateSurvival(0.5);
    assert.equal(restored.wave.n, 1);
  }
});

test('remaining time, countdown and expiration notification survive save/load; old saves have no protection', () => {
  const g = createGame(600);
  g.time = 599.5;
  const restored = Game.restore(saved(g)), messages = [];
  restored.fx = false;
  restored.hooks.notify = text => messages.push(text);
  const player = restored.units.find(u => u.owner === 0 && u.type === 'rifle');
  const attacker = restored.units.find(u => u.owner === 1 && u.type === 'rifle');
  assert.equal(restored.protectionRemaining(), 0.5);
  assert.equal(restored.canTarget(attacker, player), false);
  const ui = Object.create(UI.prototype), base = {};
  ui.app = { game: restored };
  ui.$ = () => base;
  ui.updateBaseInfo();
  assert.match(base.innerHTML, /Schutzzeit.*0:01/);
  restored.update(0.5);
  assert.equal(restored.canTarget(attacker, player), true);
  assert.equal(messages.filter(m => m === 'Schutzzeit beendet!').length, 1);
  restored.update(0.1);
  assert.equal(messages.filter(m => m === 'Schutzzeit beendet!').length, 1);
  ui.updateBaseInfo();
  assert.doesNotMatch(base.innerHTML, /Schutzzeit/);
  const old = saved(restored);
  delete old.cfg.protection;
  old.time = 0;
  const oldGame = Game.restore(old);
  assert.equal(oldGame.protectionRemaining(), 0);
  assert.equal(oldGame.canAttack(1, 0), true);
});
