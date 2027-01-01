'use strict';

const MULTIPLAYER_EVENTS = Object.freeze({
  LIST: 'lobby:list',
  CREATE: 'lobby:create',
  JOIN: 'lobby:join',
  LEAVE: 'lobby:leave',
  READY: 'lobby:ready',
  UPDATED: 'lobby:updated',
  ROOM_UPDATED: 'room:updated',
  KICK: 'room:kickPlayer',
  KICKED: 'room:kicked',
  START: 'lobby:start',
  GAME_STARTED: 'game:start',
  GAME_STATE: 'game:stateDelta',
  GAME_COMMAND: 'game:command',
  RESYNC: 'game:resync',
  RECONNECT: 'reconnect:request'
});

if (typeof module !== 'undefined') module.exports = MULTIPLAYER_EVENTS;
