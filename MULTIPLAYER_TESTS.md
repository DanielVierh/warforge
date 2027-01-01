# Multiplayer-Teststand

`npm test` wurde ausgeführt: 60 Tests bestanden. Elf Tests in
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

Im Browser wurden mit zwei getrennten Seiten Erstellung und Beitritt eines
öffentlichen Raums, Bereitschaft und Entfernen durch den Host geprüft.
Ein HTML-artiger Spielername wurde als Text dargestellt. Außerdem wurden
Verbindungsabbruch und erneute Verbindung sowie eine schmale Ansicht geprüft.
Bei Datei-URLs erscheint ein Hinweis auf den benötigten Server.

In zwei Browserseiten wurden außerdem Partiestart, serverseitig bestätigte
Bewegung beider Spieler, Bau, Produktion eines Sammlers, Wiederverbindung
und Sieg nach Verlassen des Gegners geprüft. In simulierter Touchansicht
wurde eine Einheit ausgewählt und bewegt.

Ein vollständiges Spiel bis zur Zerstörung einer Kommandozentrale, sämtliche
Befehle, echte Mobilgeräte, Teams und öffentlicher Internetbetrieb wurden
nicht End-to-End geprüft.
