# Multiplayer-Teststand

`npm test` wurde ausgeführt: 66 Tests bestanden. Sechzehn Tests in
`tests/multiplayer-server.test.js`, `tests/multiplayer-match.test.js` und
`tests/multiplayer-client.test.js` prüfen:

- Zwei unabhängige Node-Instanzen des bestehenden Spielkerns.
- HTTP-Auslieferung, Beschränkung auf öffentliche Dateien,
  Socket.IO-Verbindungen und Ablehnung einer fremden Browser-Origin.
- Öffentliche und private Räume, ungültige Beitritte, Kapazität,
  Bereitschaft, berechtigtes und unberechtigtes Entfernen, Hostwechsel
  und Aufräumen beim Verlassen bzw. Trennen
  mit drei unabhängigen Socket.IO-Clients.
- Serverstart einer Partie, Eigentumsprüfung, verborgene Gegner, Deltafolge,
  ungültige und erfolgreiche Wiederverbindung, Team-Sicht und Spielende.
- Browser-Ansichtsmodell, Befehlsfehler und anonyme Radar-Kontakte.
- Sechs Clients mit ausgeglichenen Teams, Team-Sieg, Chat-Isolation,
  Friendly-Fire-Schutz und gültigen Startvorkommen; Sichtfilter und
  einmalige Darstellung von Kampfeffekten.

Im Browser wurden mit zwei getrennten Seiten Erstellung und Beitritt eines
öffentlichen Raums, Bereitschaft und Entfernen durch den Host geprüft.
Ein HTML-artiger Spielername wurde als Text dargestellt. Außerdem wurden
Verbindungsabbruch und erneute Verbindung sowie eine schmale Ansicht geprüft.
Bei Datei-URLs erscheint ein Hinweis auf den benötigten Server.

In zwei Browserseiten wurden außerdem Partiestart, serverseitig bestätigte
Bewegung beider Spieler, Bau, Produktion eines Sammlers, Wiederverbindung
und Sieg nach Verlassen des Gegners geprüft. In simulierter Touchansicht
wurde eine Einheit ausgewählt und bewegt.

Zusätzlich wurden Teamwahl und Lobby-, Raum-, Spiel- und Teamchat in zwei
Browserseiten geprüft. HTML-artige Namen und Nachrichten wurden als Text
dargestellt. Sechs Socket.IO-Clients wurden automatisiert in einer
3-gegen-3-Partie bis zum Team-Sieg durch Verlassen geprüft. Startvorkommen
wurden für die Seeds 1 bis 5 sowie 42 geprüft.

Ein vollständiges Spiel bis zur Zerstörung einer Kommandozentrale, sämtliche
Befehle, sechs gleichzeitige Browser, echte Mobilgeräte und öffentlicher
Internetbetrieb wurden nicht End-to-End geprüft.
