'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { io } = require('socket.io-client');
const { createServer } = require('../server/index');
const { Game, BUILDINGS } = require('../server/game-core');
const { EVENTS } = require('../server/lobby');

test('existing game simulation runs independently in Node', () => {
  const config = { mode: 'free', size: 'small', seed: 42, enemies: 1, startIndex: 0, difficulty: 'medium' };
  const first = new Game(config);
  const second = new Game(config);
  first.fx = false;
  second.fx = false;
  assert.equal(first.units.length, 10);
  assert.equal(first.buildings.length, 2);
  const initialMetal = second.players[0].res.metal;
  first.update(1 / 30);
  assert.equal(first.time, 1 / 30);
  assert.equal(second.time, 0);
  assert.equal(second.players[0].res.metal, initialMetal);
  assert.equal(first.buildingReqOk(first.players[0], 'comms').ok, false);
  assert.ok(BUILDINGS.radar.cost.metal > 0);
});

test('HTTP server serves the game, restricts files, and accepts independent Socket.IO clients', async t => {
  const app = createServer();
  const address = await app.listen(0, '127.0.0.1');
  t.after(() => app.close());
  const base = `http://127.0.0.1:${address.port}`;
  const page = await fetch(base);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /WARFORGE/);
  assert.equal((await fetch(base + '/js/game.js')).status, 200);
  assert.equal((await fetch(base + '/server/game-core.js')).status, 404);
  assert.equal((await fetch(base + '/.git/config')).status, 404);
  assert.equal((await fetch(base + '/', { method: 'POST' })).status, 405);
  assert.equal((await fetch(base + '/socket.io/?EIO=4&transport=polling', {
    headers: { Origin: 'https://example.invalid' }
  })).status, 403);

  const clients = [io(base, { forceNew: true }), io(base, { forceNew: true })];
  t.after(() => clients.forEach(client => client.disconnect()));
  await Promise.all(clients.map(client => new Promise((resolve, reject) => {
    client.once('connect', resolve);
    client.once('connect_error', reject);
  })));
  assert.notEqual(clients[0].id, clients[1].id);
  assert.equal(app.io.engine.clientsCount, 2);
});

test('lobby handles private rooms, readiness, limits and host transfer', async t => {
  const app = createServer();
  const address = await app.listen(0, '127.0.0.1');
  t.after(() => app.close());
  const clients = Array.from({ length: 3 }, () => io(`http://127.0.0.1:${address.port}`, { forceNew: true }));
  t.after(() => clients.forEach(client => client.disconnect()));
  await Promise.all(clients.map(client => new Promise((resolve, reject) => {
    client.once('connect', resolve);
    client.once('connect_error', reject);
  })));
  const send = (client, event, data = {}) => client.timeout(2000).emitWithAck(event, data);
  const [host, guest, outsider] = clients;
  assert.equal((await send(host, EVENTS.CREATE, { name: '', playerName: 'Host', private: true, maxPlayers: 2 })).ok, false);
  const created = await send(host, EVENTS.CREATE, { name: 'Privat', playerName: 'Host', private: true, maxPlayers: 2 });
  assert.equal(created.ok, true);
  assert.deepEqual((await send(outsider, EVENTS.LIST)).rooms, []);
  assert.equal((await send(guest, EVENTS.JOIN, { code: 'invalid', playerName: 'Gast' })).ok, false);
  assert.equal((await send(host, EVENTS.READY, { ready: true })).room.players[0].ready, true);
  const joined = await send(guest, EVENTS.JOIN, { code: created.room.code, playerName: 'Gast' });
  assert.equal(joined.ok, true);
  assert.equal(joined.room.players[0].ready, false);
  assert.equal((await send(outsider, EVENTS.JOIN, { code: created.room.code, playerName: 'Dritter' })).error, 'Raum ist voll');
  assert.equal((await send(guest, EVENTS.KICK, { playerId: host.id })).ok, false);
  assert.equal((await send(host, EVENTS.KICK, { playerId: outsider.id })).ok, false);
  const kicked = new Promise(resolve => guest.once(EVENTS.KICKED, resolve));
  assert.equal((await send(host, EVENTS.KICK, { playerId: guest.id })).ok, true);
  await kicked;
  assert.equal((await send(guest, EVENTS.READY, { ready: true })).ok, false);
  assert.equal((await send(guest, EVENTS.JOIN, { code: created.room.code, playerName: 'Gast' })).ok, true);
  const updated = new Promise(resolve => guest.once(EVENTS.ROOM_UPDATED, resolve));
  assert.equal((await send(host, EVENTS.LEAVE)).ok, true);
  const room = await updated;
  assert.equal(room.host, guest.id);
  assert.equal(room.players.length, 1);
  assert.equal((await send(guest, EVENTS.LEAVE)).ok, true);
  assert.equal((await send(outsider, EVENTS.JOIN, { code: created.room.code, playerName: 'Dritter' })).ok, false);
  const publicRoom = await send(outsider, EVENTS.CREATE, { name: 'Öffentlich', playerName: 'Dritter', private: false, maxPlayers: 4 });
  assert.equal((await send(guest, EVENTS.LIST)).rooms[0].code, publicRoom.room.code);
  const publicUpdate = new Promise(resolve => guest.once(EVENTS.UPDATED, resolve));
  outsider.disconnect();
  assert.deepEqual(await publicUpdate, []);
});

test('server starts an authoritative match, filters state and restores a disconnected player', async t => {
  const app = createServer();
  const address = await app.listen(0, '127.0.0.1');
  t.after(() => app.close());
  const base = `http://127.0.0.1:${address.port}`;
  const clients = [io(base, { forceNew: true }), io(base, { forceNew: true })];
  t.after(() => clients.forEach(client => client.disconnect()));
  const connected = client => new Promise((resolve, reject) => {
    client.once('connect', resolve);
    client.once('connect_error', reject);
  });
  await Promise.all(clients.map(connected));
  const [host, guest] = clients;
  const send = (client, event, data = {}) => client.timeout(5000).emitWithAck(event, data);
  const room = await send(host, EVENTS.CREATE, { name: 'Spiel', playerName: 'Host', private: true, maxPlayers: 2 });
  await send(guest, EVENTS.JOIN, { code: room.room.code, playerName: 'Gast' });
  assert.equal((await send(guest, EVENTS.START)).ok, false);
  assert.equal((await send(host, EVENTS.START)).ok, false);
  await send(host, EVENTS.READY, { ready: true });
  await send(guest, EVENTS.READY, { ready: true });
  const hostStart = new Promise(resolve => host.once(EVENTS.GAME_STARTED, resolve));
  const guestStart = new Promise(resolve => guest.once(EVENTS.GAME_STARTED, resolve));
  const nextState = new Promise(resolve => guest.once(EVENTS.GAME_STATE, resolve));
  assert.equal((await send(host, EVENTS.START)).ok, true);
  const [a, b, delta] = await Promise.all([hostStart, guestStart, nextState]);
  assert.equal(a.state.playerId, 0);
  assert.equal(b.state.playerId, 1);
  assert.equal(b.state.units.some(u => u.owner === 0), false);
  assert.equal(b.state.buildings.some(building => building.owner === 0), false);
  assert.equal(b.state.players[0].res, undefined);
  assert.equal(delta.baseSequence, 0);
  assert.equal(delta.sequence, 1);
  assert.ok(delta.changes.time > 0);
  const foreign = a.state.units.find(u => u.owner === 0);
  const own = b.state.units.find(u => u.owner === 1);
  assert.equal((await send(guest, EVENTS.GAME_COMMAND, { id: 0, command: { type: 'move', ids: [foreign.id], x: foreign.x, y: foreign.y, attackMove: false } })).ok, false);
  assert.equal((await send(guest, EVENTS.GAME_COMMAND, { id: 1, command: { type: 'move', ids: [own.id], x: own.x, y: own.y, attackMove: false } })).ok, true);
  assert.equal((await send(guest, EVENTS.GAME_COMMAND, { id: 1, command: { type: 'move', ids: [own.id], x: own.x, y: own.y, attackMove: false } })).ok, false);
  const offline = new Promise(resolve => host.once(EVENTS.ROOM_UPDATED, resolve));
  guest.disconnect();
  assert.equal((await offline).players.find(p => p.name === 'Gast').connected, false);
  const replacement = io(base, { forceNew: true });
  clients.push(replacement);
  await connected(replacement);
  assert.equal((await send(replacement, EVENTS.RECONNECT, { token: '0'.repeat(64) })).ok, false);
  const resumed = await send(replacement, EVENTS.RECONNECT, { token: b.token });
  assert.equal(resumed.ok, true);
  assert.notEqual(resumed.token, b.token);
  assert.equal(resumed.state.playerId, 1);
  assert.equal((await send(replacement, EVENTS.GAME_COMMAND, { id: 2, command: { type: 'stop', ids: [own.id] } })).ok, true);
});

test('six clients can start balanced teams and team chat stays private', async t => {
  const app = createServer();
  const address = await app.listen(0, '127.0.0.1');
  t.after(() => app.close());
  const base = `http://127.0.0.1:${address.port}`;
  const clients = Array.from({ length: 7 }, () => io(base, { forceNew: true }));
  t.after(() => clients.forEach(client => client.disconnect()));
  await Promise.all(clients.map(client => new Promise((resolve, reject) => {
    client.once('connect', resolve);
    client.once('connect_error', reject);
  })));
  const send = (client, event, data = {}) => client.timeout(10000).emitWithAck(event, data);
  const inbox = clients.map(() => []);
  clients.forEach((client, i) => client.on(EVENTS.CHAT_MESSAGE, message => inbox[i].push(message)));
  const created = await send(clients[0], EVENTS.CREATE, {
    name: '3v3', playerName: 'Spieler 0', private: true, maxPlayers: 6, mode: 'teams'
  });
  assert.equal(created.ok, true);
  for (let i = 1; i < 6; i++) {
    assert.equal((await send(clients[i], EVENTS.JOIN, { code: created.room.code, playerName: 'Spieler ' + i })).ok, true);
  }
  assert.equal((await send(clients[1], EVENTS.TEAM, { playerId: clients[0].id, team: 1 })).ok, false);
  assert.equal((await send(clients[0], EVENTS.TEAM, { team: 1 })).ok, true);
  for (const client of clients.slice(0, 6)) await send(client, EVENTS.READY, { ready: true });
  assert.equal((await send(clients[0], EVENTS.START)).ok, false);
  const restored = await send(clients[0], EVENTS.TEAM, { team: 0 });
  assert.equal(restored.room.players.every(p => !p.ready), true);
  for (const client of clients.slice(0, 6)) await send(client, EVENTS.READY, { ready: true });
  const receivedRoomChat = new Promise(resolve => clients[1].once(EVENTS.CHAT_MESSAGE, resolve));
  assert.equal((await send(clients[0], EVENTS.CHAT_SEND, { scope: 'room', text: '<img src=x>' })).ok, true);
  assert.equal((await receivedRoomChat).text, '<img src=x>');
  await new Promise(resolve => setTimeout(resolve, 50));
  assert.equal(inbox[6].length, 0);
  inbox.forEach(messages => { messages.length = 0; });
  const starts = clients.slice(0, 6).map(client => new Promise(resolve => client.once(EVENTS.GAME_STARTED, resolve)));
  assert.equal((await send(clients[0], EVENTS.START)).ok, true);
  const initial = await Promise.all(starts);
  assert.equal(initial[0].state.map.width, 128);
  assert.deepEqual(initial[0].state.players.map(p => p.team), [0, 1, 0, 1, 0, 1]);
  initial.forEach((start, i) => {
    const hq = start.state.buildings.find(b => b.owner === i && b.type === 'hq');
    assert.ok(i % 2 === 0 ? hq.ty < 64 : hq.ty > 64);
  });
  assert.equal(initial[0].state.players[0].color, initial[0].state.players[2].color);
  assert.notEqual(initial[0].state.players[0].color, initial[0].state.players[1].color);
  const own = initial[0].state.units.find(u => u.owner === 0 && u.type === 'rifle');
  const ally = initial[0].state.units.find(u => u.owner === 2 && u.type === 'rifle');
  assert.equal((await send(clients[0], EVENTS.GAME_COMMAND, { id: 0, command: { type: 'attack', ids: [own.id], targetId: ally.id } })).ok, false);
  const teammateChat = new Promise(resolve => clients[2].once(EVENTS.CHAT_MESSAGE, resolve));
  assert.equal((await send(clients[0], EVENTS.CHAT_SEND, { scope: 'team', text: 'Nur Team Blau' })).ok, true);
  assert.equal((await teammateChat).text, 'Nur Team Blau');
  await new Promise(resolve => setTimeout(resolve, 50));
  assert.equal(inbox[1].length, 0);
  assert.equal(inbox[3].length, 0);
  assert.equal(inbox[5].length, 0);
  assert.equal(inbox[6].length, 0);
  const everyoneChat = new Promise(resolve => clients[1].once(EVENTS.CHAT_MESSAGE, resolve));
  assert.equal((await send(clients[0], EVENTS.CHAT_SEND, { scope: 'game', text: 'An alle' })).ok, true);
  assert.equal((await everyoneChat).text, 'An alle');
  const ended = new Promise(resolve => {
    const listener = delta => {
      if (delta.changes.over) { clients[1].off(EVENTS.GAME_STATE, listener); resolve(delta); }
    };
    clients[1].on(EVENTS.GAME_STATE, listener);
  });
  for (const index of [0, 2, 4]) assert.equal((await send(clients[index], EVENTS.LEAVE)).ok, true);
  assert.equal((await ended).changes.result.winningTeam, 1);
});

test('lobby chat rejects invalid input and rate-limits messages', async t => {
  const app = createServer();
  const address = await app.listen(0, '127.0.0.1');
  t.after(() => app.close());
  const base = `http://127.0.0.1:${address.port}`;
  const clients = [io(base, { forceNew: true }), io(base, { forceNew: true })];
  t.after(() => clients.forEach(client => client.disconnect()));
  await Promise.all(clients.map(client => new Promise((resolve, reject) => {
    client.once('connect', resolve);
    client.once('connect_error', reject);
  })));
  const send = (client, data) => client.timeout(2000).emitWithAck(EVENTS.CHAT_SEND, data);
  assert.equal((await send(clients[0], { scope: 'lobby', playerName: 'A', text: 'x'.repeat(301) })).ok, false);
  assert.equal((await send(clients[0], { scope: 'lobby', playerName: 'A', text: 'a\u0000b' })).ok, false);
  for (let i = 0; i < 5; i++) {
    assert.equal((await send(clients[1], { scope: 'lobby', playerName: 'B', text: 'Hallo ' + i })).ok, true);
  }
  assert.equal((await send(clients[1], { scope: 'lobby', playerName: 'B', text: 'Zu viel' })).ok, false);
});
