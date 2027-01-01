# Multiplayer-Server: Entwicklungsstand und Start

Voraussetzung ist Node.js ab Version 18. Im Projektverzeichnis:

```text
npm ci
npm start
```

Der Server lauscht standardmäßig auf `127.0.0.1:3000` und liefert dort
den bestehenden Einzelspieler aus. `HOST` und `PORT` können über
Umgebungsvariablen gesetzt werden. Der Prozess wird mit Strg+C beendet.
Für produktiven Internetzugriff sind unter anderem HTTPS/WSS und eine
geeignete Bereitstellung erforderlich.

Über **Multiplayer** im Hauptmenü können Räume erstellt oder per Code
betreten werden. Teilnehmer können ihre Bereitschaft setzen; der Host kann
andere Teilnehmer entfernen. Wird das Spiel als lokale Datei geöffnet,
weist die Lobby auf den benötigten Server hin.

**Noch nicht spielbar:** Spielstart, Simulation im Raum, Synchronisierung und
Wiederverbindung zum bisherigen Raum fehlen. Die bisher vorhandenen
Netzwerkereignisse stehen in [MULTIPLAYER_EVENTS.md](MULTIPLAYER_EVENTS.md).
Es gibt derzeit keine Passwortfunktion oder dauerhafte Raumverwaltung.

Die vorhandene Einzelspieler-Version kann weiterhin direkt im Browser
oder über den lokalen Server verwendet werden.
