# Implementierte Socket.IO-Ereignisse

Stand: Raumverwaltung und erste serverseitige Partie mit Browser-Anbindung. Die
Ereignisnamen sind in [js/multiplayer-events.js](js/multiplayer-events.js)
zentral für Server und Browser definiert.
Anfragen verwenden ein Socket.IO-Acknowledgement und erhalten `{ ok: true, … }`
oder `{ ok: false, error }`. Ein Socket kann höchstens einem Raum angehören.

| Anfrage | Nutzdaten | Erfolg |
| --- | --- | --- |
| `lobby:list` | `{}` | `{ ok, rooms }`: öffentliche Räume |
| `lobby:create` | `{ name, playerName, private, maxPlayers, mode }` | `{ ok, room }`, Modus `ffa` oder `teams` |
| `lobby:join` | `{ code, playerName }` | `{ ok, room }` |
| `lobby:ready` | `{ ready }` | `{ ok, room }` |
| `lobby:leave` | `{}` | `{ ok }` |
| `room:kickPlayer` | `{ playerId }` | `{ ok }`, nur für den Host |
| `room:teamChanged` | `{ playerId, team }` | `{ ok, room }`, eigenes Team oder durch den Host |
| `chat:send` | `{ scope, text, playerName }` | `{ ok }`, Scope `lobby`, `room`, `game` oder `team` |
| `lobby:start` | `{}` | `{ ok }`, Host und mindestens zwei bereite Spieler |
| `game:command` | `{ id, command }` | `{ ok, … }`, monoton steigende Befehls-ID |
| `game:resync` | `{}` | `{ ok, sequence, state }` |
| `reconnect:request` | `{ token }` | `{ ok, token, sequence, state }` |

Der Server sendet `lobby:updated` mit der aktuellen öffentlichen Raumliste
und `room:updated` mit dem geänderten Raum an dessen Teilnehmer. Raumdaten
enthalten Code, Name, Sichtbarkeit, Kapazität, Host-ID und Teilnehmer mit
Namen, Team und Bereitschaft. Namen sind auf 32 Zeichen, Räume auf zwei bis
sechs Teilnehmer beschränkt. Teamräume benötigen eine gerade Platzanzahl
und werden nur voll besetzt mit gleich großen Teams gestartet. Pro
Verbindung sind höchstens 100 Anfragen je zehn Sekunden erlaubt.

`chat:message` überträgt Name, Text, Scope, Zeitpunkt und gegebenenfalls
Teamfarbe. Nachrichten sind auf 300 Zeichen und fünf pro zehn Sekunden
beschränkt. Teamnachrichten gehen nur an Mitglieder desselben Teams.

Ein entfernter Teilnehmer erhält `room:kicked` und verlässt den Raum.

Raumbeitritte und Hostwechsel setzen vor Spielstart die Bereitschaft zurück.
Bei Verlassen oder Verbindungsabbruch in der Lobby wird ein verbleibender
Teilnehmer zum Host; leere Räume werden entfernt.

Beim Start erhält jeder Teilnehmer `game:start` mit eigenem `token`,
`sequence` und sichtgefiltertem `state`. Danach folgen `game:stateDelta`
mit `baseSequence`, `sequence` und auf oberster Ebene geänderten Feldern.
Bei fehlender Basis ist `game:resync` erforderlich. Der aktuelle Server
unterstützt unter anderem Bewegung, Angriff, Bau, Produktion, Forschung,
Sammelpunkt, Transport und Reparatur. Es gelten serverseitige Besitz-,
Sicht- und Ressourcenprüfungen. Geschosse und kurzlebige Kampfeffekte werden
nur für die jeweils sichtbaren Bereiche übertragen.

Nach einem Verbindungsabbruch während der Partie bleibt der Slot 60 Sekunden
reserviert. `reconnect:request` liefert nach gültigem Token einen neuen
Snapshot und ein neues Token. Der Browser versucht bei Verbindungsverlust
automatisch die Wiederverbindung; beim Neuladen geht sein Token verloren.
Nach einem Serverneustart gehen Räume und Partien verloren.
