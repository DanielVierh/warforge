# Implementierte Socket.IO-Ereignisse

Stand: serverseitige Raumverwaltung, noch keine Multiplayer-Partie. Die
Ereignisnamen sind in [js/multiplayer-events.js](js/multiplayer-events.js)
zentral für Server und Browser definiert.
Anfragen verwenden ein Socket.IO-Acknowledgement und erhalten `{ ok: true, … }`
oder `{ ok: false, error }`. Ein Socket kann höchstens einem Raum angehören.

| Anfrage | Nutzdaten | Erfolg |
| --- | --- | --- |
| `lobby:list` | `{}` | `{ ok, rooms }`: öffentliche Räume |
| `lobby:create` | `{ name, playerName, private, maxPlayers }` | `{ ok, room }` |
| `lobby:join` | `{ code, playerName }` | `{ ok, room }` |
| `lobby:ready` | `{ ready }` | `{ ok, room }` |
| `lobby:leave` | `{}` | `{ ok }` |
| `room:kickPlayer` | `{ playerId }` | `{ ok }`, nur für den Host |

Der Server sendet `lobby:updated` mit der aktuellen öffentlichen Raumliste
und `room:updated` mit dem geänderten Raum an dessen Teilnehmer. Raumdaten
enthalten Code, Name, Sichtbarkeit, Kapazität, Host-ID und Teilnehmer mit
Namen und Bereitschaft. Namen sind auf 32 Zeichen, Räume aktuell auf zwei
bis vier Teilnehmer beschränkt. Pro Verbindung sind höchstens 100 Anfragen
je zehn Sekunden erlaubt.

Ein entfernter Teilnehmer erhält `room:kicked` und verlässt den Raum.

Raumbeitritte und Hostwechsel setzen die Bereitschaft zurück. Bei Verlassen
oder Verbindungsabbruch wird ein verbleibender Teilnehmer zum Host; leere
Räume werden entfernt. Räume und Teilnehmer werden noch nicht über einen
Serverneustart oder eine Wiederverbindung hinweg erhalten.
