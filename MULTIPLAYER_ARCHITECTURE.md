# Update 11: Multiplayer-Analyse und Umsetzungsplan

Stand: Serverfundament, Lobby und eine erste autoritative serverseitige
Simulation mit sichtgefilterter Übertragung und Browser-Spielanbindung
sind implementiert. Spielbar ist bisher Jeder gegen jeden mit zwei bis vier
Spielern. Der folgende Zielentwurf beschreibt auch noch offene Arbeiten.

## Bestehendes Projekt

- [index.html](index.html) lädt die JavaScript-Dateien als klassische Skripte
  in fester Reihenfolge. Ein Node-/Socket.IO-Server und ein Paketmanifest sind
  inzwischen vorhanden; der Browser ist an die Raumverwaltung angebunden.
- [js/data.js](js/data.js) definiert Gebäude, Einheiten, Waffen, Forschung,
  KI-Einstellungen und Kartenparameter. Kosten und Voraussetzungen werden
  bereits von der Spiellogik verwendet und sollen die gemeinsame Grundlage
  bleiben.
- [js/game.js](js/game.js) enthält `Game`, Einheiten und Gebäude sowie Bau,
  Ressourcen, Produktion, Forschung, Bewegung, Kampf, Transport, Luftfahrt,
  Sicht, Siegbedingungen und Spielstände. `Game.update(dt)` ist der zentrale
  Simulationsschritt. Die Methoden `startBuild`, `queueUnit`,
  `startResearch`, `orderMove` und weitere sind Ausgangspunkte für serverseitig
  geprüfte Befehle, aber selbst keine vollständige Netzwerkvalidierung.
- [js/map.js](js/map.js) erzeugt Terrain und Vorkommen aus einem Seed und
  enthält Belegung und Wegfindung. `Game` fordert aktuell vier Startplätze an;
  die Generierung und `START_FRACS` unterstützen höchstens vier. Für 3 gegen 3
  sind neue, getestete Karten und mindestens sechs gültige Startplätze nötig.
  Aktuell gibt es drei Kartengrößen und generierte Karten, keine auswählbaren
  benannten Desert-/Forest-Karten.
- [js/ai.js](js/ai.js) steuert Bau, Produktion, Forschung und Angriffe über
  dieselben Spielobjekte. Die KI behandelt derzeit andere Spieler generell als
  Gegner; Teamregeln und zulässige Sicht müssen auch dort berücksichtigt werden.
- [js/main.js](js/main.js) steuert den lokalen festen Simulationsschritt
  (30 Hz), die Render-Schleife und lokale Pausen. Im Multiplayer darf der
  Browser nicht zusätzlich die autoritative Simulation fortschreiben.
- [js/ui.js](js/ui.js) und [js/touch.js](js/touch.js) ändern Spielobjekte
  bisher direkt. Beispiele sind Bau, Produktion, Forschung, Verkauf,
  Sammelpunkte und `hold`. Beide Eingabearten müssen über dieselbe
  Befehlsschnittstelle laufen; eine bloße Socket.IO-Hülle reicht nicht.
- [js/render.js](js/render.js) zeichnet Canvas, Minimap und Nebel aus dem
  lokalen Spielzustand. Besitzer 0, `players[0]`, ein einziges Sichtfeld und
  ein einzelnes `seen`-Flag sind an mehreren Stellen fest vorausgesetzt.
  Der lokale Spieler und sein sichtbarer Zustand müssen explizit werden.
- `Game.serialize()` und `Game.restore()` dienen zusammen mit `localStorage`
  in [js/ui.js](js/ui.js) dem Einzelspieler-Speichern. Das Format enthält
  unter anderem alle Spieler und Einheiten, aber nicht sämtliche temporären
  Simulationszustände. Es ist weder eine geheimhaltende Netzwerkansicht noch
  ohne Erweiterung ein verlustfreier Server-Checkpoint.
- Die Karte nutzt einen Seed, die Simulation und KI nutzen aber auch
  `Math.random()`, teilweise für spielentscheidende Vorgänge. Ein gleicher
  Seed auf mehreren Clients wäre daher weder eine ausreichende
  Synchronisierung noch ein Ersatz für einen autoritativen Server.

## Zielarchitektur

1. **Gemeinsamer Spielkern:** Daten, Kartenlogik und Simulationsregeln in
   Browser und Node verfügbar machen, ohne für Multiplayer eine zweite
   Spiellogik zu schreiben. Seiteneffekte wie Sound, Benachrichtigungen und
   Canvas bleiben über bestehende bzw. klar abgegrenzte Hooks außerhalb des
   Kerns. Die bisherige Einzelspieler-Initialisierung und alte Spielstände
   bleiben kompatibel.
2. **Server:** Ein Node-Prozess betreibt HTTP und Socket.IO. Eine Raumverwaltung
   hält Lobby-Zustände; jede laufende Partie besitzt genau eine serverseitige
   `Game`-Instanz, eine Spieler-/Teamzuordnung, eine Befehlswarteschlange und
   eine eigene monotone Tickfolge. Der Server validiert und führt Befehle in
   definierter Reihenfolge aus. Die Simulation läuft unabhängig von Clients
   und deren Bildrate. Zunächst sind 30 Hz vorgesehen, um das bestehende
   Verhalten zu erhalten; die in der Anforderung empfohlenen 20 Hz und die
   Netzfrequenz werden anhand von Korrektheit und Lastmessungen bewertet.
3. **Client:** Ein Netzwerkadapter sendet Absichten, keine Zustandsänderungen.
   Eine lokale Einzelspieler-Implementierung derselben Befehlsschnittstelle
   ruft weiterhin den Spielkern auf. Der Multiplayer-Client hält ein vom
   Server gefiltertes Ansichtsmodell; Renderer und HUD lesen dieses Modell.
   Auswahl, Kamera, Eingaben und rein optische Interpolation sind lokal.
   Positionen, Ressourcen, Treffer und Produktionsfortschritt bleiben
   serverautoritiert.
4. **Identität:** Die Verbindung wird serverseitig einem Raumteilnehmer und
   einem Spieler-Slot zugeordnet. Ein vom Client übermitteltes Besitzer- oder
   Teamfeld ist keine Berechtigung. Räume, Teilnehmer, Spiel-Slots und
   Socket-Verbindungen benötigen getrennte stabile Kennungen.

## Räume und Lebenszyklus

- Räume besitzen einen Status (`offen`, `läuft`, `beendet`), Host, Mitglieder,
  Teams, Bereitschaft und validierte Einstellungen. Nur öffentliche offene
  Räume erscheinen in der öffentlichen Liste. Private Raumcodes und
  gegebenenfalls Passwörter werden serverseitig geprüft.
- Nur der Host darf Einstellungen ändern, Mitglieder entfernen und starten.
  Beim Start prüft der Server atomar Mindest- und Höchstzahl, gültige und
  freie Startplätze, Teams, erlaubten Modus und Bereitschaft. Relevante
  Einstellungs- oder Teamänderungen setzen Bereitschaft zurück. Bei
  Hostverlust vor Spielstart wird ein verbleibender Teilnehmer zum Host.
- Verbindungsverlust in einer laufenden Partie reserviert den Spieler-Slot
  während einer festgelegten Frist. Die Simulation läuft auf dem Server weiter;
  ein gültiger Wiederverbindungsnachweis bindet eine neue Verbindung an genau
  diesen Slot. Nach Fristablauf muss der Zustand eindeutig als Aufgabe bzw.
  Niederlage behandelt und allen Betroffenen mitgeteilt werden.
- Nach Spielende liefert der Server Spieler- und Teamresultate sowie
  vorhandene Statistiken. Eine neue Partie braucht einen erneuten,
  serverseitig validierten Bereitschafts- und Startablauf.

## Simulation, Teams und Sicht

- Die Initialisierung wird von `setupPlayers()` mit festem Spieler 0 auf
  eine explizite Liste von menschlichen Spielern und optionalen KI-Slots
  erweitert. Teamzuordnung und eigenes Einkommen bleiben pro Spieler;
  `hostile`, Angriff, Flächenschaden, Zielsuche, Reparatur und KI werden
  konsequent an dieselben Team-/Friendly-Fire-Regeln angebunden. Sieg und
  Niederlage werden pro Spieler und Team statt ausschließlich für Spieler 0
  ermittelt.
- Für 1 gegen 1, 2 gegen 2, 3 gegen 3 und Jeder-gegen-jeden sind Anzahl und
  Anordnung der Startplätze sowie unterscheidbare Farben zu erweitern. Bis
  Karten mit sechs fairen, funktionsfähigen Startpositionen tatsächlich
  getestet sind, darf der Server solche Räume nicht als spielbar anbieten.
- Sicht wird serverseitig pro Spieler bzw. Team berechnet. Aktuell gibt
  `visibleTo()` für Besitzer ungleich 0 immer `true` zurück; das ist für
  Mehrspieler und die Validierung von Angriffen nicht verwendbar. Die
  bestehende Radaraufklärung muss ebenfalls in ein serverseitiges,
  empfängerspezifisches Sichtmodell übergehen.
- Pro Empfänger werden nur erlaubte Objekte und Felder übertragen. Eigene
  Einheiten und private Ressourcen sind sichtbar; gegnerische Einheiten
  außerhalb der zulässigen Sicht werden nicht gesendet. Radar-Kontakte
  außerhalb der normalen Sicht dürfen keine versteckten Detaildaten
  preisgeben. Bereits entdeckte Gebäude dürfen nur den zulässigen letzten
  bekannten Zustand zeigen, nicht ihre versteckten späteren Änderungen.
  Sichtverlust, Zerstörung und Wiedererscheinen müssen jeweils ohne
  Informationsleck synchronisiert werden.
- Auch Projektile, Effekte, Audioereignisse, Kartenbelegung, Ressourcendaten
  und Fehlermeldungen dürfen keine verborgenen Gegner verraten. Die Karte
  wird als serverseitig freigegebene Ansicht übertragen; ein Seed oder
  vollständige generierte Daten dürfen nicht versehentlich verborgene
  Informationen rekonstruierbar machen.

## Netzwerkvertrag und Wiederherstellung

- Ein zentraler JavaScript-Vertrag definiert Version, Ereignisnamen, erlaubte
  Nachrichtenformen und Grenzen für Lobby, Räume, Spiel, Chat und
  Wiederverbindung. `MULTIPLAYER_EVENTS.md` wird bei Implementierung des
  Vertrags mit tatsächlichen Nachrichten und Beispielen gepflegt.
- Initialisierung und Wiederverbindung liefern einen vollständigen,
  empfängerspezifischen Snapshot mit Spielzeit, Sequenz und ausschließlich
  erlaubtem Zustand. Aktualisierungen enthalten anschließend gebündelte
  Änderungen und Entfernungen relativ zu einer bekannten Basis. Eine
  fehlende oder unpassende Basis löst einen neuen vollständigen Snapshot aus.
  Keine vollständigen internen `Game.serialize()`-Daten an Clients senden.
- Der Client puffert serverzeitgestempelte Positionen für visuelle
  Interpolation; er rechnet weder Schaden noch Wirtschaft verbindlich voraus.
  Alte oder doppelte Updates werden anhand der Sequenz verworfen.
  Wiederverbindung verwirft veraltete Zwischenstände und beginnt mit einem
  neuen Snapshot.
- Befehle enthalten eine begrenzte Befehls-ID, Typ und minimale Parameter,
  etwa eigene Objekt-IDs und gültige Zielkoordinaten. Der Server prüft
  Sitzung, aktiven Spieler, Besitz, erlaubten Einheitentyp, Ziel,
  Sichtbarkeit, Karte, Kosten, Technologie und Zustand erneut zum
  Ausführungszeitpunkt. Wiederholte IDs dürfen keine doppelte Aktion
  auslösen. Erlaubte und abgelehnte Befehle werden eindeutig bestätigt.
- Abzudecken sind Bewegung, Angriff und Angriffsbewegung, Stoppen/Halten,
  Sammeln, Transport, Reparatur, Luftrückkehr, Bau/Verkauf, Sammelpunkte,
  Warteschlangen und Forschung. Nicht vorhandene Mechaniken wie Patrouille
  oder zusätzliche Spezialfähigkeiten dürfen nicht durch funktionslose
  Multiplayer-Buttons vorgetäuscht werden; ihr Umfang ist vor ihrer
  Implementierung festzulegen.

## Sicherheit und Betrieb

- Raum- und Wiederverbindungsnachweise mit etablierten Node-Bibliotheken für
  sichere Zufallswerte erzeugen; Nachweise vertraulich behandeln, begrenzen,
  bei Wiederverbindung erneuern und nicht in öffentlichen Raumlisten oder Logs
  ausgeben. Produktive Internetnutzung benötigt HTTPS/WSS und eine
  entsprechend konfigurierte Bereitstellung.
- Nachrichtenschemata, Zeichenlängen, numerische Werte, Array-Größen,
  Raumkapazität und Frequenzen vor Spielzugriff begrenzen. Rechte bei jeder
  Aktion erneut prüfen. Chat serverseitig begrenzen und auf dem Client als
  Text statt HTML ausgeben.
- Verbindungsabbrüche, ungültige Daten, Überlastung, fehlende
  Snapshot-Basen und Serverfehler explizit behandeln. Ressourcen pro Raum
  begrenzen; Raum- und Ticklast sowie Bandbreite messen. Nicht behaupten,
  dass eine lokale Serverinstanz bereits aus dem Internet erreichbar ist.
- Lokale Einzelspieler-Saves bleiben unabhängig. Multiplayer-Wiederverbindung
  stellt eine laufende Serverinstanz wieder her und ist kein clientseitiges
  Laden eines beliebig veränderbaren Spielstands. Persistenz über einen
  Serverneustart ist gesondert zu entwerfen und nicht durch die bisherige
  Einzelspieler-Serialisierung gewährleistet.

## Phasen und Abnahmekriterien

1. **Analyse:** Dieses Konzept und die Ausgangstests; keine
   Multiplayer-Implementierung. Abgeschlossen.
2. **Server und gemeinsamer Kern:** JavaScript-Module für Node und Browser
   zugänglich machen, Paketmanifest und Socket.IO hinzufügen, Serverstart und
   kontrollierten Shutdown testen. Einzelspieler-Regressionen bleiben grün.
   Server und Node-Zugriff auf den bestehenden Spielkern sind implementiert;
   der Kern wird hierfür wie in den bestehenden Tests aus unveränderten
   Browser-Skripten in einen eigenen Node-Kontext geladen.
3. **Lobby:** Erstellen, öffentliche Liste, privater Beitritt, Verlassen,
   Hostwechsel, Bereitschaft, Kapazität und Fehlerzustände serverseitig
   implementieren und mit unabhängigen Socket.IO-Clients testen. Die
   grundlegenden Serverereignisse und die Lobby-Oberfläche sind implementiert.
   Sie wurden mit Node-Clients und zwei Browsern geprüft.
4. **Raumeinstellungen:** Teams, Karten, sechs Startplätze, Farben,
   Ressourcen, Geschwindigkeit und optionale KI validieren; Startbedingungen
   und responsive Desktop-/Touch-Lobby testen.
5. **Autoritative Simulation:** Serverseitiges Starten und Ticksteuerung
   sowie Trennung von lokalem und Remote-Spielmodus. Der Server startet
   derzeit Partien mit zwei bis vier Spielern als Jeder-gegen-jeden;
   der Browser zeigt den gefilterten Zustand und sendet Befehle.
6. **Synchronisierung:** Snapshots, feldbasierte Deltas, Sequenzen und
   Wiederanfrage sind serverseitig implementiert und mit Socket.IO-Clients
   geprüft. Das Browser-Ansichtsmodell interpoliert Einheitenpositionen;
   Protokollversionierung und die Synchronisierung von Effekten fehlen.
7. **Befehle und Regeln:** Sämtliche vorhandenen Eingabepfade auf den
   Adapter umstellen und die serverseitige Befehlsvalidierung für Bau,
   Wirtschaft, Produktion, Forschung, Kampf, Flugzeuge und Transport testen.
8. **Teams und Fog of War:** Sicht pro Empfänger, verbündete Sicht und
   Teamende sind im Spielkern implementiert; die Lobby bietet aktuell nur
   Jeder-gegen-jeden. Radar-Kontakte werden ohne Identitäten übertragen;
   umfassende Prüfungen der Netzwerk-Payloads auf Informationslecks fehlen.
9. **Wiederverbindung:** Slotreservierung für 60 Sekunden, Token-Rotation
   und erneuter Snapshot sind serverseitig implementiert und mit
   Socket.IO-Clients und einem Browser geprüft. Das Neuladen des Tabs wird
   dabei nicht unterstützt.
10. **Chat und Ergebnisse:** Lobby-, Raum- und Teamchat, Statistiken,
    Spielende und erneuten Start implementieren und testen.
11. **Absicherung:** Rechte, manipulierte Nachrichten, Ressourcenlimits,
    Chat-Injection, Rate-Limits und Informationslecks systematisch prüfen.
12. **End-to-End und Optimierung:** Mindestens zwei unabhängige Browser
    spielen tatsächlich eine Partie; zusätzlich 2-gegen-2 und 3-gegen-3,
    Wiederverbindung, Netzwerkverzögerung und Last testen. Desktop,
    simuliertes Touch und möglichst echte Geräte prüfen. Messwerte und
    bekannte Grenzen in `MULTIPLAYER_TESTS.md` dokumentieren.

Die geforderten Dokumente werden mit den jeweils tatsächlich implementierten
Funktionen gepflegt. Keine
Phase gilt allein wegen eines Mockups oder eines lokalen Tests als
abgeschlossen.

## Offene Entscheidungen vor den betreffenden Phasen

- Deployment/Hosting und erreichbare öffentliche Serveradresse für echte
  Internetpartien; ein lokaler Entwicklungsserver genügt dafür nicht.
- Exakte Raum- und Wiederverbindungsfristen, Umgang mit endgültigem
  Verbindungsverlust und ob ein ungleich besetztes Teamspiel zulässig ist.
- Konkrete Kartenauswahl und Fairnesskriterien für sechs Startplätze sowie
  welche KI-Konfigurationen im Multiplayer unterstützt werden.
- Ob Friendly Fire und gemeinsame Teamsicht konfigurierbar sind und welche
  Sichtinformationen bei ausgeschiedenen Spielern gelten.
- Ob die Patrouille und weitere Spezialfähigkeiten neu entwickelt werden
  sollen, da sie nicht einfach als bestehende Multiplayer-Befehle
  übernommen werden können.

## Ausgangsprüfung

`node --test tests\*.test.js`: 49 Tests bestanden. Diese Tests decken
bestehende Einzelspieler- und Teile der mobilen Steuerung ab; sie beweisen
keine Multiplayer-Funktion, Netzwerksicherheit oder tatsächlichen
Mehrclientbetrieb.
