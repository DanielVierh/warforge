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

**Aktueller Umfang:** Zwei bis sechs Spieler können „Jeder gegen jeden“
oder Teams spielen. Für Teams einen Raum mit zwei, vier oder sechs Plätzen
erstellen; vor dem Start müssen beide Teams gleich groß und alle Plätze
besetzt sein. Der Host startet, sobald alle bereit sind. Lobby-, Raum- und
Spielchat sind verfügbar; im Spiel kann zwischen Nachrichten an alle und an
das eigene Team gewählt werden.

Spielbefehle und Simulation laufen über den Server; bei kurzem
Verbindungsabbruch versucht der Browser die Wiederverbindung. Der
Wiederverbindungsnachweis bleibt nur im Speicher des geöffneten Tabs und
überlebt kein Neuladen. Geschosse und sichtbare Kampfereignisse werden
sichtgefiltert übertragen.

Kartenwahl, KI-Gegner, Passwörter und dauerhafte Raumverwaltung fehlen noch.
Die Implementierung ist nicht für einen ungeprüften öffentlichen
Produktivbetrieb vorgesehen. Die
Netzwerkereignisse stehen in [MULTIPLAYER_EVENTS.md](MULTIPLAYER_EVENTS.md).

Die vorhandene Einzelspieler-Version kann weiterhin direkt im Browser
oder über den lokalen Server verwendet werden.
