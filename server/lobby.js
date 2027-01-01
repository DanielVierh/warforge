'use strict';

const { randomBytes } = require('node:crypto');
const EVENTS = require('../js/multiplayer-events');
const { MultiplayerGame } = require('./match');

function installLobby(io) {
  const rooms = new Map();
  const members = new Map();
  const tokens = new Map();
  const maxRooms = 100;
  const maxPlayers = 4;
  let closing = false;

  function publicRoom(room) {
    return {
      code: room.code,
      name: room.name,
      private: room.private,
      maxPlayers: room.maxPlayers,
      status: room.status,
      host: room.host,
      players: [...room.players.values()].map(p => ({ id: p.id, name: p.name, ready: p.ready, connected: p.connected !== false }))
    };
  }

  function broadcast() {
    io.emit(EVENTS.UPDATED, [...rooms.values()].filter(r => !r.private && r.status === 'open').map(publicRoom));
  }

  function update(room) {
    io.to(room.code).emit(EVENTS.ROOM_UPDATED, publicRoom(room));
    broadcast();
  }

  function removeMember(room, id) {
    members.delete(id);
    room.players.delete(id);
    const session = room.sessions && room.sessions.get(id);
    if (session) {
      clearTimeout(session.timer);
      tokens.delete(session.token);
      room.sessions.delete(id);
      if (room.match && !room.match.over && room.match.players[session.slot].alive) room.match.eliminate(room.match.players[session.slot]);
    }
    if (!room.players.size) {
      clearInterval(room.timer);
      rooms.delete(room.code);
    }
    else {
      if (room.host === id) room.host = room.players.keys().next().value;
      if (room.status === 'open') for (const player of room.players.values()) player.ready = false;
      update(room);
      return;
    }
    broadcast();
  }

  function leave(socket) {
    const room = members.get(socket.id);
    if (!room) return false;
    socket.leave(room.code);
    removeMember(room, socket.id);
    return true;
  }

  function sendState(room, id, session) {
    const socket = io.sockets.sockets.get(id);
    if (!socket) return;
    const state = room.match.snapshot(session.slot, true);
    const changes = {};
    for (const key of Object.keys(state)) {
      if (JSON.stringify(state[key]) !== JSON.stringify(session.state[key])) changes[key] = state[key];
    }
    const baseSequence = session.sequence++;
    session.state = state;
    socket.emit(EVENTS.GAME_STATE, { sequence: session.sequence, baseSequence, changes });
  }

  function stopRoom(room) {
    clearInterval(room.timer);
    if (room.sessions) for (const session of room.sessions.values()) {
      clearTimeout(session.timer);
      tokens.delete(session.token);
    }
  }

  function issueCode() {
    let code;
    do { code = randomBytes(8).toString('hex').toUpperCase(); } while (rooms.has(code));
    return code;
  }

  function validName(name) {
    return typeof name === 'string' && name.trim().length > 0 && name.length <= 32 && !/[\u0000-\u001f\u007f]/.test(name);
  }

  io.on('connection', socket => {
    let requests = 0, resetAt = Date.now() + 10000;
    const handle = (event, fn) => socket.on(event, (payload, reply) => {
      if (typeof reply !== 'function') return;
      const now = Date.now();
      if (now >= resetAt) { requests = 0; resetAt = now + 10000; }
      if (++requests > 100) { reply({ ok: false, error: 'Zu viele Anfragen' }); return; }
      reply(fn(payload));
    });

    handle(EVENTS.LIST, () => ({ ok: true, rooms: [...rooms.values()].filter(r => !r.private && r.status === 'open').map(publicRoom) }));
    handle(EVENTS.CREATE, data => {
      if (members.has(socket.id)) return { ok: false, error: 'Bereits in einem Raum' };
      if (!data || !validName(data.name) || !validName(data.playerName) ||
          typeof data.private !== 'boolean' || !Number.isInteger(data.maxPlayers) ||
          data.maxPlayers < 2 || data.maxPlayers > maxPlayers) return { ok: false, error: 'Ungültige Raumeinstellungen' };
      if (rooms.size >= maxRooms) return { ok: false, error: 'Raumlimit erreicht' };
      const room = {
        code: issueCode(), name: data.name.trim(), private: data.private,
        maxPlayers: data.maxPlayers, host: socket.id, status: 'open', players: new Map()
      };
      room.players.set(socket.id, { id: socket.id, name: data.playerName.trim(), ready: false });
      rooms.set(room.code, room);
      members.set(socket.id, room);
      socket.join(room.code);
      update(room);
      return { ok: true, room: publicRoom(room) };
    });
    handle(EVENTS.JOIN, data => {
      if (members.has(socket.id)) return { ok: false, error: 'Bereits in einem Raum' };
      if (!data || typeof data.code !== 'string' || !/^[0-9A-F]{16}$/.test(data.code) || !validName(data.playerName)) {
        return { ok: false, error: 'Ungültiger Raumcode oder Spielername' };
      }
      const room = rooms.get(data.code);
      if (!room) return { ok: false, error: 'Raum nicht gefunden' };
      if (room.status !== 'open') return { ok: false, error: 'Raum ist nicht offen' };
      if (room.players.size >= room.maxPlayers) return { ok: false, error: 'Raum ist voll' };
      for (const player of room.players.values()) player.ready = false;
      room.players.set(socket.id, { id: socket.id, name: data.playerName.trim(), ready: false });
      members.set(socket.id, room);
      socket.join(room.code);
      update(room);
      return { ok: true, room: publicRoom(room) };
    });
    handle(EVENTS.READY, data => {
      const room = members.get(socket.id);
      if (!room) return { ok: false, error: 'Kein Raum beigetreten' };
      if (room.status !== 'open') return { ok: false, error: 'Spiel läuft bereits' };
      if (!data || typeof data.ready !== 'boolean') return { ok: false, error: 'Ungültiger Bereitschaftsstatus' };
      room.players.get(socket.id).ready = data.ready;
      update(room);
      return { ok: true, room: publicRoom(room) };
    });
    handle(EVENTS.KICK, data => {
      const room = members.get(socket.id);
      if (!room || room.host !== socket.id) return { ok: false, error: 'Nur der Host kann Spieler entfernen' };
      if (room.status !== 'open') return { ok: false, error: 'Spiel läuft bereits' };
      if (!data || typeof data.playerId !== 'string' || data.playerId === socket.id || !room.players.has(data.playerId)) {
        return { ok: false, error: 'Ungültiger Spieler' };
      }
      const target = io.sockets.sockets.get(data.playerId);
      if (!target) return { ok: false, error: 'Spieler nicht verbunden' };
      target.emit(EVENTS.KICKED);
      leave(target);
      return { ok: true };
    });
    handle(EVENTS.START, () => {
      const room = members.get(socket.id);
      if (!room || room.host !== socket.id) return { ok: false, error: 'Nur der Host kann starten' };
      if (room.status !== 'open' || room.players.size < 2 || [...room.players.values()].some(p => !p.ready)) {
        return { ok: false, error: 'Mindestens zwei bereite Spieler erforderlich' };
      }
      const players = [...room.players.values()];
      const match = new MultiplayerGame(players.map((p, team) => ({ name: p.name, team })), randomBytes(4).readUInt32LE());
      room.match = match;
      room.status = 'running';
      room.sessions = new Map();
      players.forEach((player, slot) => {
        const token = randomBytes(32).toString('hex');
        const state = match.snapshot(slot, true);
        const session = { slot, token, state, sequence: 0, lastCommand: -1, timer: null, expiresAt: null };
        room.sessions.set(player.id, session);
        tokens.set(token, { room, session, id: player.id });
        io.to(player.id).emit(EVENTS.GAME_STARTED, { token, sequence: 0, state });
      });
      let ticks = 0;
      room.timer = setInterval(() => {
        match.update(1 / 30);
        if (++ticks % 6 === 0 || match.over) {
          for (const [id, session] of room.sessions) sendState(room, id, session);
        }
        if (match.over) {
          clearInterval(room.timer);
          room.status = 'finished';
          update(room);
        }
      }, 1000 / 30);
      update(room);
      return { ok: true };
    });
    handle(EVENTS.GAME_COMMAND, data => {
      const room = members.get(socket.id), session = room && room.sessions && room.sessions.get(socket.id);
      if (!session || room.status !== 'running' || !data || !Number.isSafeInteger(data.id) || data.id <= session.lastCommand) {
        return { ok: false, error: 'Ungültiger Befehl' };
      }
      session.lastCommand = data.id;
      const result = room.match.command(session.slot, data.command);
      return result.ok ? result : { ok: false, error: result.reason };
    });
    handle(EVENTS.RESYNC, () => {
      const room = members.get(socket.id), session = room && room.sessions && room.sessions.get(socket.id);
      if (!session) return { ok: false, error: 'Keine laufende Partie' };
      session.state = room.match.snapshot(session.slot, true);
      session.sequence++;
      return { ok: true, sequence: session.sequence, state: session.state };
    });
    handle(EVENTS.RECONNECT, data => {
      if (members.has(socket.id) || !data || typeof data.token !== 'string' || !/^[0-9a-f]{64}$/.test(data.token)) {
        return { ok: false, error: 'Wiederverbindung fehlgeschlagen' };
      }
      const saved = tokens.get(data.token);
      if (!saved) return { ok: false, error: 'Wiederverbindung fehlgeschlagen' };
      const { room, session, id } = saved, player = room.players.get(id);
      if (!player || player.connected !== false) return { ok: false, error: 'Wiederverbindung fehlgeschlagen' };
      if (Date.now() >= session.expiresAt) {
        removeMember(room, id);
        return { ok: false, error: 'Wiederverbindung fehlgeschlagen' };
      }
      clearTimeout(session.timer);
      tokens.delete(session.token);
      room.sessions.delete(id);
      room.players.delete(id);
      player.id = socket.id;
      player.connected = true;
      if (room.host === id) room.host = socket.id;
      room.players.set(socket.id, player);
      room.sessions.set(socket.id, session);
      members.set(socket.id, room);
      socket.join(room.code);
      session.token = randomBytes(32).toString('hex');
      session.expiresAt = null;
      session.state = room.match.snapshot(session.slot, true);
      session.sequence++;
      tokens.set(session.token, { room, session, id: socket.id });
      update(room);
      return { ok: true, token: session.token, sequence: session.sequence, state: session.state };
    });
    handle(EVENTS.LEAVE, () => leave(socket) ? { ok: true } : { ok: false, error: 'Kein Raum beigetreten' });
    socket.on('disconnect', () => {
      if (closing) return;
      const room = members.get(socket.id);
      if (!room || !room.sessions || !room.sessions.has(socket.id)) { leave(socket); return; }
      const session = room.sessions.get(socket.id);
      members.delete(socket.id);
      room.players.get(socket.id).connected = false;
      session.expiresAt = Date.now() + 60000;
      session.timer = setTimeout(() => removeMember(room, socket.id), 60000);
      update(room);
    });
  });
  return { close: () => { closing = true; for (const room of rooms.values()) stopRoom(room); } };
}

module.exports = { installLobby, EVENTS };
