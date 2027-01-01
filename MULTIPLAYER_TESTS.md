# Multiplayer-Teststand

`npm test` wurde ausgeführt: 52 Tests bestanden. Drei Tests in
`tests/multiplayer-server.test.js` prüfen:

- Zwei unabhängige Node-Instanzen des bestehenden Spielkerns.
- HTTP-Auslieferung, Beschränkung auf öffentliche Dateien,
  Socket.IO-Verbindungen und Ablehnung einer fremden Browser-Origin.
- Öffentliche und private Räume, ungültige Beitritte, Kapazität,
  Bereitschaft, berechtigtes und unberechtigtes Entfernen, Hostwechsel
  und Aufräumen beim Verlassen bzw. Trennen
  mit drei unabhängigen Socket.IO-Clients.

Im Browser wurden mit zwei getrennten Seiten Erstellung und Beitritt eines
öffentlichen Raums, Bereitschaft und Entfernen durch den Host geprüft.
Ein HTML-artiger Spielername wurde als Text dargestellt. Außerdem wurden
Verbindungsabbruch und erneute Verbindung sowie eine schmale Ansicht geprüft.
Bei Datei-URLs erscheint ein Hinweis auf den benötigten Server.

Es wurden noch keine Multiplayer-Partien, Browser-zu-Browser-Spiele,
Teams, Netzwerksynchronisierung, Wiederverbindungen oder
Mehrspieler-Fog-of-War getestet oder implementiert.
