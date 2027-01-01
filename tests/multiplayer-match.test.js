'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { MultiplayerGame } = require('../server/match');
const { TS, BUILDINGS } = require('../server/game-core');

const players = [{ name: 'Blau', team: 0 }, { name: 'Rot', team: 1 }];

test('authoritative match validates ownership, coordinates and construction costs', () => {
  const game = new MultiplayerGame(players, 42);
  const own = game.units.find(u => u.owner === 0);
  const enemy = game.units.find(u => u.owner === 1);
  const move = { type: 'move', ids: [own.id], x: own.x + TS, y: own.y, attackMove: false };
  assert.equal(game.command(0, { ...move, ids: [enemy.id] }).ok, false);
  assert.equal(game.command(0, { ...move, ids: [own.id, own.id] }).ok, false);
  assert.equal(game.command(0, { ...move, x: Infinity }).ok, false);
  assert.equal(game.command(0, { ...move, x: -1 }).ok, false);
  assert.equal(game.command(0, { type: 'attack', ids: [own.id], targetId: enemy.id }).ok, false);
  assert.equal(game.command(0, move).ok, true);
  assert.equal(own.order, 'move');
  game.update(1 / 30);
  assert.ok(game.time > 0);
  let site;
  const fog = game.fogByTeam.get(0);
  for (let y = 0; y < game.H && !site; y++) for (let x = 0; x < game.W; x++) {
    if (game.canPlace(game.players[0], 'power', x, y).ok &&
        fog[y * game.W + x] === 2 && fog[y * game.W + x + 1] === 2 &&
        fog[(y + 1) * game.W + x] === 2 && fog[(y + 1) * game.W + x + 1] === 2) { site = { x, y }; break; }
  }
  assert.ok(site);
  const metal = game.players[0].res.metal;
  assert.equal(game.command(0, { type: 'build', building: 'power', tx: site.x, ty: site.y }).ok, true);
  assert.equal(game.players[0].res.metal, metal - BUILDINGS.power.cost.metal);
  assert.equal(game.command(1, { type: 'sell', buildingId: game.buildings.find(b => b.type === 'power').id }).ok, false);
  assert.equal(game.command(0, { type: 'build', building: 'constructor', tx: site.x, ty: site.y }).ok, false);
});

test('snapshots hide enemy units and keep only last observed building information', () => {
  const game = new MultiplayerGame(players, 42);
  const scout = game.units.find(u => u.owner === 0 && u.type === 'rifle');
  const enemy = game.units.find(u => u.owner === 1 && u.type === 'rifle');
  const hq = game.buildings.find(b => b.owner === 1 && b.type === 'hq');
  const initial = game.snapshot(0, true);
  assert.equal(initial.units.some(u => u.owner === 1), false);
  assert.equal(initial.buildings.some(b => b.owner === 1), false);
  assert.equal(initial.players[1].res, undefined);
  assert.equal(initial.map.seed, undefined);
  assert.ok(initial.map.tiles.some(tile => tile === -1));
  const original = { x: scout.x, y: scout.y };
  scout.x = hq.x; scout.y = hq.y;
  game.updateFog();
  const visible = game.snapshot(0);
  assert.equal(visible.units.some(u => u.id === enemy.id), true);
  const lastHp = visible.buildings.find(b => b.id === hq.id).hp;
  scout.x = original.x; scout.y = original.y;
  game.updateFog();
  hq.hp -= 100;
  const hidden = game.snapshot(0);
  assert.equal(hidden.units.some(u => u.id === enemy.id), false);
  assert.equal(hidden.buildings.find(b => b.id === hq.id).hp, lastHp);
  assert.equal(game.command(0, { type: 'attack', ids: [scout.id], targetId: enemy.id }).ok, false);
});

test('team vision and victory are evaluated independently of player zero', () => {
  const game = new MultiplayerGame([players[0], { name: 'Grün', team: 0 }, players[1]], 43);
  const ally = game.units.find(u => u.owner === 1);
  const enemy = game.units.find(u => u.owner === 2);
  assert.equal(game.hostile(0, 1), false);
  assert.equal(game.canAttack(0, 1), false);
  assert.equal(game.visibleTo(0, ally), true);
  assert.equal(game.visibleTo(0, enemy), false);
  const original = { x: ally.x, y: ally.y };
  ally.x = enemy.x; ally.y = enemy.y;
  game.updateFog();
  assert.equal(game.visibleTo(0, enemy), true);
  ally.x = original.x; ally.y = original.y;
  game.updateFog();
  assert.equal(game.visibleTo(0, enemy), false);
  game.eliminate(game.players[0]);
  game.checkEnd();
  assert.equal(game.over, false);
  game.eliminate(game.players[1]);
  game.checkEnd();
  assert.equal(game.over, true);
  assert.equal(game.result.winningTeam, 1);
});

test('enemy attack orders are dropped when the target leaves each player’s sight', () => {
  const game = new MultiplayerGame(players, 42);
  for (const owner of [0, 1]) {
    const attacker = game.units.find(u => u.owner === owner && u.type === 'rifle');
    const target = game.units.find(u => u.owner !== owner && u.type === 'rifle');
    attacker.order = 'attack';
    attacker.target = target;
    game.updateUnit(attacker, 0.01);
    assert.equal(attacker.target, null);
    assert.equal(attacker.order, 'idle');
  }
});

test('radar reports contacts without exposing enemy identities outside normal sight', () => {
  const game = new MultiplayerGame(players, 42);
  const hq = game.buildings.find(b => b.owner === 0 && b.type === 'hq');
  const radar = game.addBuilding('radar', 0, hq.tx + 5, hq.ty, true);
  game.refreshCounts();
  const enemy = game.units.find(u => u.owner === 1 && u.type === 'rifle');
  enemy.x = radar.x + 50 * TS;
  enemy.y = radar.y;
  game.updateFog();
  const state = game.snapshot(0);
  assert.equal(state.units.some(u => u.id === enemy.id), false);
  const contact = state.radarContacts.find(c => c.x === enemy.x && c.y === enemy.y);
  assert.ok(contact);
  assert.deepEqual(Object.keys(contact).sort(), ['x', 'y']);
  game.players[0].radar = false;
  assert.equal(game.snapshot(0).radarContacts.some(c => c.x === enemy.x && c.y === enemy.y), false);
});

test('six-player team maps have distinct bases and resources without friendly fire', () => {
  const teams = Array.from({ length: 6 }, (_, i) => ({ name: 'Spieler ' + i, team: i % 2 }));
  const game = new MultiplayerGame(teams, 42);
  assert.equal(game.W, 128);
  assert.equal(game.players.length, 6);
  const hqs = game.buildings.filter(b => b.type === 'hq');
  assert.equal(hqs.length, 6);
  for (const [i, hq] of hqs.entries()) {
    for (const other of hqs.slice(i + 1)) assert.ok(Math.hypot(hq.x - other.x, hq.y - other.y) > 30 * TS);
    for (const type of ['metal', 'oil']) {
      assert.ok(game.map.nodes.some(n => n.type === type && Math.hypot(n.x - hq.x, n.y - hq.y) < 20 * TS));
    }
  }
  const own = game.units.find(u => u.owner === 0 && u.type === 'rifle');
  const ally = game.units.find(u => u.owner === 2 && u.type === 'rifle');
  const hp = ally.hp;
  assert.equal(game.command(0, { type: 'attack', ids: [own.id], targetId: ally.id }).ok, false);
  game.damage(ally, 100, 'bullet', own);
  assert.equal(ally.hp, hp);
  game.eliminate(game.players[0]);
  game.eliminate(game.players[2]);
  game.checkEnd();
  assert.equal(game.over, false);
  game.eliminate(game.players[4]);
  game.checkEnd();
  assert.equal(game.result.winningTeam, 1);
});

test('combat visuals only reveal events and projectiles in visible areas', () => {
  const game = new MultiplayerGame(players, 42);
  const own = game.units.find(u => u.owner === 0 && u.type === 'rifle');
  const enemy = game.units.find(u => u.owner === 1 && u.type === 'rifle');
  game.fireWeapon(own, enemy, own.def.w);
  const visible = game.snapshot(0);
  const hidden = game.snapshot(1);
  assert.ok(visible.effects.some(e => e.kind === 'muzzle'));
  assert.ok(visible.projectiles.length > 0);
  assert.equal(hidden.effects.some(e => e.x === visible.effects[0].x && e.y === visible.effects[0].y), false);
  assert.equal(hidden.projectiles.length, 0);
  assert.equal(visible.projectiles[0].target, undefined);
  assert.equal(visible.projectiles[0].owner, undefined);
  game.recordEffect({ kind: 'impact', x: enemy.x, y: enemy.y, big: true });
  game.recordEffect({ kind: 'impact', x: own.x, y: own.y, big: true });
  const ids = game.snapshot(0).effects.map(e => e.id);
  assert.deepEqual(ids, [1, 2]);
});
