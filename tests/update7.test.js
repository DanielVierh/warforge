'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const context = vm.createContext({ console, performance, navigator: {}, window: { addEventListener() {} } });
for (const file of ['util', 'data', 'map', 'game', 'ai']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', file + '.js'), 'utf8'), context);
}
const { Game, TECHS, RANKS, POP_CAP, TS } = vm.runInContext('({ Game, TECHS, RANKS, POP_CAP, TS })', context);

function newGame() {
  const g = new Game({ mode: 'free', size: 'small', seed: 42, enemies: 1, startIndex: 0, difficulty: 'medium' });
  g.fx = false;
  return g;
}

test('Logistik-Forschungen erhöhen das Einheitenlimit um je 50', () => {
  const g = newGame(), p = g.players[0];
  assert.equal(g.popCap(p), POP_CAP);
  p.techs.prod1 = true; p.techs.logistics1 = true;
  g.recalcMods(p);
  assert.equal(g.popCap(p), POP_CAP + 50);
  p.techs.logistics2 = true;
  g.recalcMods(p);
  assert.equal(g.popCap(p), POP_CAP + 100);
  assert.equal(TECHS.logistics2.req, 'logistics1');
});

test('Panzer und Infanterie werden durch Abschüsse befördert, Sammler nicht', () => {
  const g = newGame();
  const tank = g.spawnUnit('medium', 0, 10 * TS, 10 * TS);
  const rifle = g.spawnUnit('rifle', 0, 11 * TS, 10 * TS);
  const worker = g.spawnUnit('worker', 0, 12 * TS, 10 * TS);
  for (const u of [tank, rifle, worker]) {
    for (let i = 0; i < RANKS[1].kills; i++) g.awardKill(u);
  }
  assert.equal(tank.rank, 1);
  assert.equal(rifle.rank, 1);
  assert.equal(worker.rank, 0);
  assert.ok(tank.maxHp > tank.def.hp);
  assert.ok(g.armorOf(tank) > tank.def.armor);
});

test('Beförderung bleibt beim Speichern und Laden erhalten', () => {
  const g = newGame();
  const tank = g.spawnUnit('heavy', 0, 10 * TS, 10 * TS);
  for (let i = 0; i < RANKS[2].kills; i++) g.awardKill(tank);
  const restored = Game.restore(JSON.parse(JSON.stringify(g.serialize())));
  const t = restored.byId.get(tank.id);
  assert.equal(t.rank, 2);
  assert.equal(t.kills, RANKS[2].kills);
  assert.equal(t.maxHp, tank.maxHp);
});
