'use strict';

class MultiplayerLobby {
  constructor(ui) {
    this.ui = ui;
    this.screen = ui.$('scr-multiplayer');
    this.screen.innerHTML = `<div class="panel lobby-panel">
      <h2>Multiplayer-Lobby</h2>
      <p class="lobby-notice">Jeder gegen jeden oder Teams · zwei bis sechs Spieler</p>
      <p id="lobby-status" role="status" aria-live="polite"></p>
      <div id="lobby-list-view">
        <label for="lobby-player">Spielername</label>
        <input id="lobby-player" maxlength="32" value="Spieler" autocomplete="nickname">
        <h3>Öffentliche Räume</h3>
        <div id="lobby-rooms"></div>
        <h3>Raum erstellen</h3>
        <div class="lobby-fields">
          <label for="lobby-room-name">Raumname</label>
          <input id="lobby-room-name" maxlength="32" value="WARFORGE">
          <label for="lobby-capacity">Spielerzahl</label>
          <select id="lobby-capacity"><option value="2">2</option><option value="3">3</option><option value="4">4</option><option value="5">5</option><option value="6">6</option></select>
          <label for="lobby-mode">Modus</label>
          <select id="lobby-mode"><option value="ffa">Jeder gegen jeden</option><option value="teams">Teams</option></select>
          <label><input id="lobby-private" type="checkbox"> Privater Raum</label>
          <button id="lobby-create" class="btn small lobby-action">Raum erstellen</button>
        </div>
        <h3>Mit Raumcode beitreten</h3>
        <div class="lobby-fields">
          <label for="lobby-code">Raumcode</label>
          <input id="lobby-code" maxlength="16" autocomplete="off" spellcheck="false">
          <button id="lobby-join" class="btn small lobby-action">Beitreten</button>
        </div>
      </div>
      <div id="lobby-room-view" class="hidden">
        <h3 id="lobby-room-title"></h3>
        <p>Raumcode: <strong id="lobby-room-code"></strong></p>
        <div id="lobby-players"></div>
        <p id="lobby-team-status" class="lobby-notice"></p>
        <div class="btnrow">
          <button id="lobby-ready" class="btn small lobby-action"></button>
          <button id="lobby-start" class="btn small lobby-action hidden">Spiel starten</button>
          <button id="lobby-leave" class="btn small sec lobby-action">Raum verlassen</button>
        </div>
      </div>
      <h3>Chat</h3>
      <div id="lobby-chat-messages" class="lobby-chat-messages" aria-live="polite"></div>
      <form id="lobby-chat-form" class="lobby-chat-form">
        <input id="lobby-chat-input" maxlength="300" aria-label="Chatnachricht" autocomplete="off">
        <button type="submit" class="btn small lobby-action">Senden</button>
      </form>
      <div class="btnrow">
        <button id="lobby-reconnect" class="btn small lobby-action hidden">Erneut verbinden</button>
        <button id="lobby-back" class="btn small sec">Zurück</button>
      </div>
    </div>`;
    this.$ = id => this.screen.querySelector('#' + id);
    this.rooms = [];
    this.room = null;
    this.socket = null;
    this.busy = false;
    this.active = false;
    this.connecting = false;
    this.generation = 0;
    this.game = null;
    this.token = null;
    this.nextCommandId = 0;
    this.$('lobby-back').onclick = () => this.close();
    this.$('lobby-reconnect').onclick = () => this.connect();
    this.$('lobby-create').onclick = () => this.create();
    this.$('lobby-join').onclick = () => this.join(this.$('lobby-code').value.trim().toUpperCase());
    this.$('lobby-ready').onclick = () => this.toggleReady();
    this.$('lobby-start').onclick = () => this.request(MULTIPLAYER_EVENTS.START, {});
    this.$('lobby-leave').onclick = () => this.leave();
    this.$('lobby-chat-form').onsubmit = e => { e.preventDefault(); this.sendChat(this.room ? 'room' : 'lobby', this.$('lobby-chat-input')); };
    const gameChat = ui.$('mp-chat');
    ui.$('btn-mp-chat').onclick = () => gameChat.classList.toggle('hidden');
    ui.$('touch-chat').onclick = () => gameChat.classList.toggle('hidden');
    ui.$('mp-chat-close').onclick = () => gameChat.classList.add('hidden');
    ui.$('mp-chat-form').onsubmit = e => {
      e.preventDefault();
      this.sendChat(ui.$('mp-chat-scope').value, ui.$('mp-chat-input'));
    };
  }

  async open() {
    this.active = true;
    const generation = ++this.generation;
    this.ui.show('multiplayer');
    if (location.protocol !== 'http:' && location.protocol !== 'https:') {
      this.status('Bitte das Spiel über den WARFORGE-Server öffnen (npm start).');
      this.render();
      return;
    }
    this.connecting = true;
    this.status('Verbindung wird hergestellt …');
    this.render();
    try {
      if (!window.io) await this.loadSocket();
    } catch (error) {
      if (this.active && this.generation === generation) {
        this.connecting = false;
        this.status('Socket.IO konnte nicht geladen werden. Ist der WARFORGE-Server erreichbar?');
        this.render();
      }
      return;
    }
    if (this.active && this.generation === generation) this.connect();
  }

  loadSocket() {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = '/socket.io/socket.io.js';
      script.onload = resolve;
      script.onerror = () => { script.remove(); reject(new Error('Socket.IO konnte nicht geladen werden')); };
      document.head.appendChild(script);
    });
  }

  connect() {
    if (!window.io) { this.open(); return; }
    if (this.socket) this.socket.disconnect();
    this.busy = false;
    this.connecting = true;
    this.room = null;
    this.rooms = [];
    const socket = window.io({ autoConnect: false, reconnection: true, timeout: 5000 });
    this.socket = socket;
    socket.on('connect', () => {
      if (this.socket !== socket) return;
      this.connecting = false;
      if (this.game && this.token) { this.resumeGame(); return; }
      this.status('Verbunden');
      this.render();
      this.request(MULTIPLAYER_EVENTS.LIST, {}).then(result => {
        if (result) { this.rooms = result.rooms; this.render(); }
      });
    });
    socket.on('connect_error', () => {
      if (this.socket !== socket) return;
      this.connecting = false;
      if (this.game) {
        this.ui.error('Verbindung getrennt. Wiederverbindung wird versucht.');
        return;
      }
      this.status('Verbindung zum Server fehlgeschlagen.');
      this.render();
    });
    socket.on('disconnect', () => {
      if (this.socket !== socket) return;
      this.connecting = false;
      if (this.game) {
        this.ui.error('Verbindung getrennt. Wiederverbindung wird versucht.');
        return;
      }
      this.room = null;
      this.rooms = [];
      this.status('Verbindung getrennt. Bitte erneut verbinden.');
      this.render();
    });
    socket.on(MULTIPLAYER_EVENTS.UPDATED, rooms => {
      if (this.socket !== socket) return;
      this.rooms = rooms;
      this.render();
    });
    socket.on(MULTIPLAYER_EVENTS.ROOM_UPDATED, room => {
      if (this.socket === socket && room.players.some(player => player.id === socket.id)) { this.room = room; this.render(); }
    });
    socket.on(MULTIPLAYER_EVENTS.KICKED, () => {
      if (this.socket !== socket) return;
      this.room = null;
      this.status('Du wurdest vom Host aus dem Raum entfernt.');
      this.render();
    });
    socket.on(MULTIPLAYER_EVENTS.GAME_STARTED, data => {
      if (this.socket === socket) this.beginGame(data);
    });
    socket.on(MULTIPLAYER_EVENTS.GAME_STATE, data => {
      if (this.socket === socket) this.receiveDelta(data);
    });
    socket.on(MULTIPLAYER_EVENTS.CHAT_MESSAGE, message => {
      if (this.socket === socket) this.appendChat(message);
    });
    this.status('Verbindung wird hergestellt …');
    this.render();
    socket.connect();
  }

  close() {
    this.active = false;
    this.generation++;
    this.connecting = false;
    const socket = this.socket;
    this.socket = null;
    if (socket) socket.disconnect();
    this.room = null;
    this.rooms = [];
    this.busy = false;
    this.ui.show('main');
  }

  exitGame() {
    this.active = false;
    this.game = null;
    this.token = null;
    this.state = null;
    this.ui.$('mp-chat').classList.add('hidden');
    this.generation++;
    const socket = this.socket;
    this.socket = null;
    if (!socket) return;
    if (!socket.connected) { socket.disconnect(); return; }
    socket.timeout(3000).emit(MULTIPLAYER_EVENTS.LEAVE, {}, (error, result) => {
      if (error || !result || !result.ok) console.error('Partie konnte nicht ordnungsgemäß verlassen werden:', error || result);
      socket.disconnect();
    });
  }

  beginGame(data) {
    this.token = data.token;
    this.sequence = data.sequence;
    this.state = data.state;
    this.nextCommandId = 0;
    this.ui.$('mp-chat-messages').replaceChildren();
    this.game = new RemoteGame(this.state, command => this.sendCommand(command));
    this.ui.app.lastCfg = { mode: 'multiplayer', difficulty: 'medium' };
    this.ui.app.attach(this.game);
    this.ui.addMessage('Multiplayer-Partie gestartet.', 'info');
  }

  applyState(state, mapChanged) {
    if (!this.game || this.ui.app.game !== this.game) return;
    const wasAlive = this.game.players[0].alive;
    this.game.applySnapshot(state);
    if (wasAlive && !this.game.players[0].alive && !state.over) this.ui.error('Du wurdest besiegt. Die Partie läuft weiter.');
    if (mapChanged) {
      this.ui.app.renderer.chunks.clear();
      this.ui.app.renderer.buildMiniBase();
    }
    if (state.over && !this.ui.app.ended) {
      const own = state.players.find(p => p.id === state.playerId);
      const winner = state.result && state.result.winningTeam;
      this.ui.app.onEnd(winner == null ? 'draw' : winner === own.team ? 'victory' : 'defeat');
    }
  }

  receiveDelta(data) {
    if (!this.game || this.resyncing || data.sequence <= this.sequence) return;
    if (data.baseSequence !== this.sequence) { this.resync(); return; }
    this.sequence = data.sequence;
    Object.assign(this.state, data.changes);
    this.applyState(this.state, !!data.changes.map);
  }

  async resync() {
    if (!this.socket || !this.socket.connected || this.resyncing) return;
    this.resyncing = true;
    let result;
    try {
      result = await this.socket.timeout(5000).emitWithAck(MULTIPLAYER_EVENTS.RESYNC, {});
    } catch (error) {
      this.ui.error('Synchronisierung fehlgeschlagen: keine Serverantwort.');
      return;
    } finally { this.resyncing = false; }
    if (!result || typeof result.ok !== 'boolean') { this.ui.error('Ungültige Serverantwort bei der Synchronisierung.'); return; }
    if (!result.ok) { this.ui.error(result.error); return; }
    this.state = result.state;
    this.sequence = result.sequence;
    this.applyState(this.state, true);
  }

  async resumeGame() {
    const socket = this.socket;
    let result;
    try {
      result = await socket.timeout(5000).emitWithAck(MULTIPLAYER_EVENTS.RECONNECT, { token: this.token });
    } catch (error) {
      if (this.socket === socket) this.ui.error('Wiederverbindung fehlgeschlagen: keine Serverantwort.');
      return;
    }
    if (this.socket !== socket || !this.game) return;
    if (!result || typeof result.ok !== 'boolean') { this.ui.error('Ungültige Serverantwort bei der Wiederverbindung.'); return; }
    if (!result.ok) { this.ui.error(result.error); return; }
    this.token = result.token;
    this.state = result.state;
    this.sequence = result.sequence;
    this.applyState(this.state, true);
    this.ui.addMessage('Verbindung wiederhergestellt.', 'good');
  }

  async sendCommand(command) {
    if (!this.socket || !this.socket.connected) return { ok: false, reason: 'Keine Verbindung zum Server.' };
    let result;
    try {
      result = await this.socket.timeout(5000).emitWithAck(MULTIPLAYER_EVENTS.GAME_COMMAND, { id: this.nextCommandId++, command });
    } catch (error) {
      return { ok: false, reason: 'Keine Serverantwort; der Befehl wurde möglicherweise ausgeführt.' };
    }
    if (!result || typeof result.ok !== 'boolean' || (!result.ok && typeof result.error !== 'string')) {
      return { ok: false, reason: 'Ungültige Antwort vom Server.' };
    }
    return result.ok ? result : { ok: false, reason: result.error };
  }

  status(text) {
    if (this.game && this.ui.app.game === this.game) this.ui.error(text);
    else this.$('lobby-status').textContent = text;
  }

  async request(event, data) {
    const socket = this.socket;
    if (!socket || !socket.connected) { this.status('Keine Verbindung zum Server.'); return null; }
    if (this.busy) { this.status('Bitte warten: Eine Anfrage läuft bereits.'); return null; }
    this.busy = true;
    this.render();
    let result;
    try {
      result = await socket.timeout(5000).emitWithAck(event, data);
    } catch (error) {
      if (this.socket === socket && this.active) this.status('Keine Antwort vom Server.');
      return null;
    } finally {
      if (this.socket === socket) { this.busy = false; this.render(); }
    }
    if (this.socket !== socket || !this.active) return null;
    if (!result || typeof result.ok !== 'boolean' || (!result.ok && typeof result.error !== 'string')) {
      this.status('Ungültige Antwort vom Server.');
      return null;
    }
    if (!result.ok) { this.status(result.error); return null; }
    return result;
  }

  async create() {
    if (this.$('lobby-mode').value === 'teams' && Number(this.$('lobby-capacity').value) % 2 !== 0) {
      this.status('Für Teams bitte 2, 4 oder 6 Spieler wählen.');
      return;
    }
    const result = await this.request(MULTIPLAYER_EVENTS.CREATE, {
      name: this.$('lobby-room-name').value.trim(),
      playerName: this.$('lobby-player').value.trim(),
      private: this.$('lobby-private').checked,
      maxPlayers: Number(this.$('lobby-capacity').value),
      mode: this.$('lobby-mode').value
    });
    if (result) { this.room = result.room; this.status('Raum erstellt.'); this.render(); }
  }

  async join(code) {
    const result = await this.request(MULTIPLAYER_EVENTS.JOIN, {
      code, playerName: this.$('lobby-player').value.trim()
    });
    if (result) { this.room = result.room; this.status('Raum beigetreten.'); this.render(); }
  }

  async leave() {
    const result = await this.request(MULTIPLAYER_EVENTS.LEAVE, {});
    if (result) { this.room = null; this.status('Raum verlassen.'); this.render(); }
  }

  async toggleReady() {
    const player = this.room && this.room.players.find(p => p.id === this.socket.id);
    if (!player) { this.status('Spieler nicht im Raum gefunden.'); return; }
    const result = await this.request(MULTIPLAYER_EVENTS.READY, { ready: !player.ready });
    if (result) { this.room = result.room; this.render(); }
  }

  async kick(playerId) {
    const result = await this.request(MULTIPLAYER_EVENTS.KICK, { playerId });
    if (result) this.status('Spieler entfernt.');
  }

  async sendChat(scope, input) {
    const result = await this.request(MULTIPLAYER_EVENTS.CHAT_SEND, {
      scope, text: input.value, playerName: this.$('lobby-player').value.trim()
    });
    if (result) input.value = '';
  }

  appendChat(message) {
    const target = message.scope === 'game' || message.scope === 'team'
      ? this.ui.$('mp-chat-messages') : this.$('lobby-chat-messages');
    const line = document.createElement('div');
    const time = new Date(message.time).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
    const name = document.createElement('span');
    name.textContent = message.name;
    if (typeof message.color === 'string' && /^#[0-9a-f]{6}$/i.test(message.color)) name.style.color = message.color;
    line.append(document.createTextNode('[' + time + '] ' + (message.scope === 'team' ? '[Team] ' : '')), name, document.createTextNode(': ' + message.text));
    target.appendChild(line);
    while (target.children.length > 100) target.firstElementChild.remove();
    target.scrollTop = target.scrollHeight;
  }

  render() {
    const connected = !!(this.socket && this.socket.connected);
    this.$('lobby-list-view').classList.toggle('hidden', !!this.room);
    this.$('lobby-room-view').classList.toggle('hidden', !this.room);
    this.$('lobby-reconnect').classList.toggle('hidden', connected || this.connecting || !this.active || location.protocol === 'file:');
    for (const button of this.screen.querySelectorAll('.lobby-action')) button.disabled = this.busy || (!connected && button.id !== 'lobby-reconnect');
    const list = this.$('lobby-rooms');
    list.replaceChildren();
    if (!this.rooms.length) {
      const empty = document.createElement('p');
      empty.className = 'dim';
      empty.textContent = 'Keine öffentlichen Räume.';
      list.appendChild(empty);
    }
    for (const room of this.rooms) {
      const row = document.createElement('div');
      row.className = 'lobby-row';
      const label = document.createElement('span');
      label.textContent = room.name + ' (' + room.players.length + '/' + room.maxPlayers + ') · ' + (room.mode === 'teams' ? 'Teams' : 'Jeder gegen jeden');
      const join = document.createElement('button');
      join.className = 'btn small';
      join.textContent = 'Beitreten';
      join.disabled = !connected || this.busy || room.players.length >= room.maxPlayers;
      join.onclick = () => this.join(room.code);
      row.append(label, join);
      list.appendChild(row);
    }
    if (!this.room) return;
    this.$('lobby-room-title').textContent = this.room.name;
    this.$('lobby-room-code').textContent = this.room.code;
    const players = this.$('lobby-players');
    players.replaceChildren();
    for (const player of this.room.players) {
      const row = document.createElement('div');
      row.className = 'lobby-row';
      const label = document.createElement('span');
      label.textContent = player.name + (player.id === this.room.host ? ' (Host)' : '') + (player.ready ? ' – Bereit' : ' – Nicht bereit');
      row.appendChild(label);
      if (this.room.mode === 'teams' && (player.id === this.socket.id || this.socket.id === this.room.host)) {
        const team = document.createElement('select');
        team.setAttribute('aria-label', 'Team für ' + player.name);
        for (const [value, name] of [[0, 'Blau'], [1, 'Rot']]) {
          const option = document.createElement('option');
          option.value = String(value); option.textContent = name; option.selected = player.team === value;
          team.appendChild(option);
        }
        team.disabled = this.busy || !connected;
        team.onchange = () => this.request(MULTIPLAYER_EVENTS.TEAM, { playerId: player.id, team: Number(team.value) });
        row.appendChild(team);
      } else if (this.room.mode === 'teams') {
        label.textContent += player.team === 0 ? ' · Blau' : ' · Rot';
      }
      if (this.socket.id === this.room.host && player.id !== this.socket.id) {
        const kick = document.createElement('button');
        kick.className = 'btn small sec';
        kick.textContent = 'Entfernen';
        kick.disabled = this.busy || !connected;
        kick.onclick = () => this.kick(player.id);
        row.appendChild(kick);
      }
      players.appendChild(row);
    }
    const own = this.room.players.find(p => p.id === this.socket.id);
    this.$('lobby-ready').textContent = own && own.ready ? 'Nicht bereit' : 'Bereit';
    const start = this.$('lobby-start');
    start.classList.toggle('hidden', this.socket.id !== this.room.host);
    const balanced = this.room.mode !== 'teams' || (this.room.players.length === this.room.maxPlayers &&
      this.room.players.filter(p => p.team === 0).length === this.room.maxPlayers / 2);
    this.$('lobby-team-status').textContent = balanced ? '' : 'Für den Start müssen zwei gleich große Teams den Raum füllen.';
    start.disabled = !connected || this.busy || this.room.players.length < 2 || this.room.players.some(p => !p.ready) || !balanced;
  }
}
