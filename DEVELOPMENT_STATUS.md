# Entwicklungsstand: Update 3

## Analyse

WARFORGE ist ein JavaScript-Browserspiel ohne die in der Aufgabenstellung
genannten TypeScript-Dateien. Die gemeinsamen Systeme liegen in `js/game.js`,
die Daten in `js/data.js`, die Darstellung in `js/render.js` und die Oberfläche
in `js/ui.js`. Gebäude verwenden bereits Bauvoraussetzungen, Energie, Schaden,
Zerstörung und Speicherung; Einheiten verwenden gemeinsame Produktions-,
Bewegungs- und Kampflogik.

## Phase 1: Gebäude und Produktionsmenüs – teilweise umgesetzt

- Neun Gebäude einschließlich der für Artilleriemunition benötigten
  Munitionsfabrik sind baubar und haben eigene Darstellungen, Kosten,
  Voraussetzungen, Bauzeiten und Energiewerte.
- Die Munitionsfabrik produziert Granaten mit Ressourcenprüfung, Warteschlange,
  Fortschrittsanzeige und Abbruch. Die Artilleriestellung verbraucht Munition
  und feuert mit Flächenschaden auf Bodenziele.
- Das Lazarett heilt bis zu drei Infanteristen gleichzeitig. Die Panzerwerkstatt
  repariert Fahrzeuge und ist über den Reparaturbefehl erreichbar. Da das
  bisherige Reparatursystem bereits kostenlos ist, gibt es noch keine
  zusätzlichen Reparaturkosten, die reduziert werden könnten.
- Das militärische Hauptquartier beschleunigt die Produktion von Kampfeinheiten
  und schaltet zwei Forschungen frei. Das Kommunikationszentrum bietet Sicht
  und Radar bei ausreichender Energie.
- Luftabwehrstellung und Raketenabwehr bekämpfen konfigurierte Luftziele;
  ergänzend sind Flugabwehrsoldaten und mobile Flugabwehr verfügbar.
- Der Flugplatz produziert vier Hubschraubertypen auf vier Stellplätzen.
  Rückkehr, Betankung gegen Öl, Reparatur und Nachladen sind implementiert.

## Tests

- `node --test tests/update1.test.js tests/update3.test.js`: Regressionstests
  und Tests für Bau, Kosten, Munition, Warteschlange, Speichern/Laden,
  Zielklassen, Heilung, Reparatur und Forschung.
- Im Browser wurde eine Munitionsfabrik über das Baumenü platziert, fertiggestellt
  und zur Produktion verwendet; der Munitionsbestand wurde beim Laden geprüft.

## Ausstehende Phasen

- Phase 2 und 3: neue Infanterie und Bodenfahrzeuge.
- Luftfahrzeuge und Flugabwehr sind spielbar; die Gegner-KI nutzt Flugplätze
  und reagiert mit Flugabwehr auf Luftfahrzeuge.
- Phase 8: ergänzende Animationen, Sound und Balancing im gesamten neuen System.

# Entwicklungsstand: Update 5 – Mobile Version

## Phase 1: Analyse – abgeschlossen

### Projekt und Spielsysteme

- Das Projekt besteht aus `index.html`, `css/style.css` und eingebundenen
  JavaScript-Dateien ohne Framework oder Paketmanifest. `js/data.js` enthält
  Spielwerte, Einheiten, Gebäude und Forschung; `js/game.js` verwaltet Spiel,
  Wirtschaft, Kampf, Bau, Produktion und Spielstände. `js/ai.js` steuert die KI,
  `js/map.js` Karte und Wegfindung, `js/render.js` das Canvas-Rendering,
  `js/ui.js` die Oberfläche und Eingabe, `js/audio.js` Web Audio,
  `js/main.js` die Spielschleife und `js/util.js` gemeinsame Hilfsfunktionen.
- Bauprüfung, Ressourcen, Produktionswarteschlangen, Forschung und Befehle
  liegen bereits in gemeinsamen Spielmethoden. Die mobile Oberfläche muss
  diese aufrufen statt eigene Spielregeln einzuführen. Insbesondere verteilt
  `Game.orderMove` Gruppen und `Game.orderSmart` behandelt Bewegung, Angriff,
  Sammeln und Einsteigen samt Markierungen.
- Der Flugplatz und die Hubschrauber verwenden dieselben Produktions- und
  Befehlsmechanismen auf Desktop und Mobilgeräten.

### Eingabe und Darstellung

- Die Kartensteuerung verwendet Mausereignisse: Linksklick und Ziehen wählen
  aus, Rechtsklick erteilt kontextabhängige Befehle, das Mausrad zoomt um den
  Zeiger. Tastatur und Bildschirmrand bewegen die Kamera. Touch- oder
  Pointer-Gesten sind nicht implementiert.
- Bauplatzierung verwendet derzeit Mausposition und direkten Linksklick;
  Vorschau, Gültigkeitsprüfung und Fehlermeldungen existieren bereits.
  Produktion abbrechen und mehrere andere Aktionen setzen Rechtsklick,
  Tastatur oder Hover-Tooltips voraus.
- `Renderer` skaliert Canvas bis zu einer Pixeldichte von 2, rechnet Bildschirm-
  in Weltkoordinaten um und begrenzt die Kamera. Die Minimap zeigt Einheiten,
  Gebäude, Nebel und Kameraausschnitt; ihre Navigation ist mausgebunden.
- Das HUD verwendet feste Seiten- und Bodenbereiche. Unter 900 px wird das
  rechte Panel ausgeblendet; damit fehlen auch die dort dargestellten
  Produktionswarteschlangen, Bauprojekte und Meldungen. Safe Areas, mobile
  Menüs und Berührungsgesten sind nicht vorgesehen.
- Im Browser mit simuliertem 390 × 844-Viewport war das Konfigurationspanel
  376 px breit bei 616 px Inhalt; die Ressourcenleiste benötigte 629 px und
  der Befehlsbereich hatte 0 px Breite. Bei 844 × 390 blieb er 434 px breit,
  das rechte Panel war aber ebenfalls ausgeblendet. Dies sind
  Viewport-Messungen, keine Tests auf echten Mobilgeräten.
- Die Spielsimulation läuft mit 30 festen Schritten pro Sekunde, das Rendering
  über `requestAnimationFrame`. Geländechunks und Icons werden zwischengespeichert;
  Partikel und Wegfindungsaufträge sind begrenzt. Automatische Grafikqualität,
  Hintergrundbehandlung und mobile Leistungsmessung fehlen.
- Spielstände liegen als JSON in drei `localStorage`-Plätzen und enthalten
  unter anderem Konfiguration, Ressourcen, Einheiten, Gebäude, Warteschlangen,
  Forschung und Sicht. Speicher-/Ladefehler werden beim eigentlichen Vorgang
  angezeigt. Verfügbarkeit und Speichergrenzen auf Mobilbrowsern sind noch
  nicht geprüft; ein Wechsel zu IndexedDB ist nicht ohne Bedarf vorgesehen.

### Ausgangstests

- `node --test tests/*.test.js`: 23 Tests bestanden. Sie prüfen bestehende
  Spielmechanik, nicht Touch-Bedienung, mobile Layouts oder echte Geräte.
- Mobile Viewports wurden wie oben im Browser vermessen. Android, iOS,
  Touchgesten, Bildschirmrotation und Leistung wurden noch nicht auf echten
  Geräten geprüft.

## Phase 2: Technischer Umsetzungsplan – abgeschlossen

1. **Responsives Fundament und Geräteerkennung:** `index.html` und
   `css/style.css` für schmale Hoch- und Querformate, Safe Areas, ausreichend
   große Bedienelemente und scrollbare Menüs anpassen. Eingabefähigkeiten statt
   Benutzeragent erkennen; Touch und Maus auf Hybridgeräten parallel zulassen.
   Layoutänderungen und Rotation an `Renderer.resize` und dessen tatsächlichen
   sichtbaren Spielbereich koppeln.
2. **Touch-Gesten und Kamera:** Einen gekapselten Touch-Controller in JavaScript
   ergänzen und an `js/ui.js` anbinden. Pointer-IDs, Capture, Abbruch,
   Bewegungsgrenzen und Mehrfingerwechsel behandeln; synthetische Mausereignisse
   dürfen keine doppelten Befehle auslösen. Ein Finger verschiebt die Karte,
   zwei Finger zoomen um ihren Mittelpunkt. Bestehende Maus-, Mausrad- und
   Tastatursteuerung bleibt unverändert nutzbar.
3. **Auswahl und Befehle:** Antippen eigener Objekte zur Auswahl;
   ausgewählte Einheiten per Antippen von Gelände oder Gegnern über die
   vorhandene Befehlslogik steuern. Ein expliziter Mehrfachauswahlmodus trennt
   Auswahlrahmen und additive Auswahl vom Kameraschwenk. Angriffsbewegung,
   Transport und Abbruch erhalten erreichbare Touch-Aktionen und sichtbare
   Rückmeldung.
4. **Bauen und HUD:** Ein responsives, kontextabhängiges HUD ergänzt die
   Desktop-Ansicht und verwendet dieselben Auswahl-, Bau- und
   Produktionsmethoden. Gebäude kategorisieren und Kosten sowie
   Voraussetzungen ohne Hover anzeigen. Eine Berührung setzt zunächst die
   bereits vorhandene Bauvorschau; separate Bestätigung und Abbruch verhindern
   versehentliche Platzierungen. Ungültige Positionen zeigen den Grund.
5. **Produktion, Forschung und Minimap:** Warteschlangen mit Fortschritt und
   expliziten Abbruchaktionen auch bei ausgeblendetem Desktop-Seitenpanel
   zugänglich machen; Forschung, Reparatur und Sammelpunkte ebenfalls.
   Minimap ein- und ausklappbar machen und Touch-Navigation mit derselben
   Kameraumrechnung anbinden.
6. **Vorhandene Spezialfunktionen:** Sammler, Transporter, Reparatur und
   Spezialbefehle auf Touch prüfen und erreichbar machen.
7. **Einstellungen und Leistung:** Niedrig/Mittel/Hoch und automatische
   Qualität mit expliziter manueller Auswahl ergänzen. Zuerst Rendering,
   Partikel, Schatten, Pixeldichte und Aktualisierungsintervalle anhand von
   Messungen anpassen; Spielregeln und KI-Verhalten nicht qualitätsabhängig
   verändern. Sichtbarkeit, Audio und Schleifen im Hintergrund prüfen;
   60 FPS sind ein Zielwert und müssen auf geeigneten Geräten gemessen werden.
   Kamera-, Zoom- und Touch-Empfindlichkeit sowie optionales unterstütztes
   haptisches Feedback in den bestehenden Einstellungen speichern.
8. **Speicherung und Kompatibilität:** Vorhandenes Spielstandsformat
   beibehalten, Fehler und Speichergrenzen auf unterstützten Mobilbrowsern
   prüfen und erst bei nachgewiesenem Bedarf eine kompatible Migration planen.
   Beim Wechsel des Eingabegeräts darf der Spielzustand nicht zurückgesetzt
   werden.
9. **Tests und Abschluss:** Gezielt Tests für Gestenzustände, Auswahllogik,
   Kameragrenzen und Zoommittelpunkt, Befehle, Bauvalidierung, Warteschlangen,
   Minimap und Laden ergänzen. Browserprüfungen für Hoch-/Querformat,
   Größenwechsel, Touch und Maus sowie reale Android-/iOS-Geräte einschließlich
   Safe Areas, Mehrfingerbedienung und Leistung durchführen. Ergebnisse und
   nicht verfügbare Geräte ausdrücklich dokumentieren; alle bestehenden
   Node-Regressionstests erneut ausführen.

## Umsetzung von Update 5

### Phase 3: Responsives Layout und Geräteerkennung

`index.html`, `css/style.css` und `js/main.js` enthalten ein kompaktes Touch-HUD
für Hoch- und Querformat mit Safe-Area-Abständen, skalierbaren Menüs und
umschaltbaren Karten- und Statusbereichen. Touch- und Mauseingaben wechseln die
Oberfläche, ohne das laufende Spiel zurückzusetzen. Die Bildschirmmitte der
Kamera bleibt beim Größenwechsel erhalten.

### Phase 4 und 5: Touch-Eingabe und Kamera

`js/touch.js` verarbeitet Pointer-Ereignisse, Einzelberührungen,
Mehrfachberührungen, Abbruch und Pointer-Capture. Ein Finger verschiebt die
Kamera, zwei Finger zoomen um ihren Mittelpunkt. Die Kamera verwendet weiterhin
die vorhandenen Kartengrenzen. Das Spielfeld unterbindet native Touch-Gesten,
während Menüs und Listen scrollbar bleiben.

### Phase 6 und 7: Auswahl und Befehle

Antippen wählt Einheiten und Gebäude aus oder erteilt ausgewählten Einheiten
kontextabhängige Bewegungs-, Angriffs-, Sammel- und Transportbefehle. Ein
größerer Touch-Trefferbereich berücksichtigt weiterhin die Sichtbarkeit.
„Mehrfach“ schaltet additive Auswahl und Auswahlrahmen ein; die Auswahl lässt
sich separat aufheben. Das Aktionsmenü bietet außerdem Bewegung,
Angriffsbewegung, Rückzug sowie die vorhandenen Spezial- und
Reparaturbefehle.

### Phase 8: HUD und Baumenü

Das HUD zeigt Ressourcen, Entwicklung, Spielzeit, Schutzzeit und
Kontextinformationen. Das mobile Baumenü gruppiert Gebäude und zeigt Kosten
und fehlende Voraussetzungen. Ein Bauplatz wird zuerst als gültige oder
ungültige Vorschau gewählt und erst über eine separate Schaltfläche bestätigt;
Abbruch und Fehlerhinweise sind ohne Maus erreichbar. Die Spielhilfe wurde
ergänzt.

### Phase 9: Produktion, Forschung und Minimap

Produktionswarteschlangen und ihr Fortschritt sind beim ausgewählten Gebäude
sichtbar und Einträge lassen sich einzeln abbrechen. Der ausklappbare
Statusbereich bietet auch Bauprojekte, Warteschlangen, Forschung und
Meldungen. Die vorhandene Forschungsübersicht und Minimap sind mobil
bedienbar; die Minimap kann ein- und ausgeklappt werden. Die existierenden
Ressourcen- und Produktionsprüfungen bleiben maßgeblich.

### Phase 10: Luftfahrzeuge

Vier Hubschraubertypen können am Flugplatz produziert und über die gemeinsamen
Befehle gesteuert werden. Die Auswahl zeigt Treibstoff und gegebenenfalls
Munition; der Rückkehrbefehl steht auch im Befehlsmenü bereit.

### Phase 11: Einstellungen und Leistung

`js/render.js`, `js/main.js`, `js/audio.js` und `js/ui.js` ergänzen eine
automatische sowie die manuell wählbaren Grafikstufen Niedrig, Mittel und Hoch.
Sie steuern Pixeldichte und visuelle Effekte; die automatische Stufe reagiert
auf gemessene Bildraten, ohne Spielregeln oder KI anzupassen. Versteckte Seiten
zeichnen nicht weiter und planen keine neue Musik. Einstellungen für Kamera-,
Zoom- und Berührungsempfindlichkeit sowie optionales haptisches Feedback sind
vorhanden. Ein 60-FPS-Ergebnis auf realer Hardware wurde nicht gemessen.

### Phase 12: Tests und Kompatibilität

- `node --test tests/*.test.js`: 29 Tests bestanden. Neue Tests in
  `tests/update5.test.js` decken Auswahl, Mehrfachauswahl, Schwenken, Pinch,
  Bewegungs- und Angriffsbefehle, Bauvalidierung, Minimap, Grafikautomatik
  sowie einen Spielstand mit Touch-Befehl, Produktion und Forschung ab.
- Browserprüfung mit simulierten 320 × 568-, 568 × 320- und 844 × 390-Viewports:
  Menü und Befehlsbereich waren zugänglich; bei Rotation blieb die
  Kameramitte erhalten. Simulierte Touch-Ereignisse prüften Auswahl, Bewegung,
  Mehrfachauswahl, Pinch und bestätigten Gebäudebau. Produktion und Abbruch,
  Spielstand-Roundtrip, Grafikstufe, Karten-/Statusschalter und Wechsel zwischen
  Maus und Touch wurden geprüft.
- Desktop-Browserprüfung: Einheit mit Maus ausgewählt, Angriffsbewegung mit
  `Q` erteilt und mit `X` gestoppt. JavaScript-Syntaxprüfungen der geänderten
  Dateien bestanden.

### Noch offen

Die Browserprüfung ersetzt keine Tests auf tatsächlichen Android-Geräten,
iPhones oder iPads. Reale Safe Areas, iOS-/Android-Speicherbeschränkungen,
Mehrfingerbedienung und Bildraten müssen dort noch geprüft werden.

# Entwicklungsstand: Update 6 – Mobile Menüs

- Die Hover-Infobox wird im Touch-Modus nicht mehr angezeigt; auf dem Desktop
  bleiben Tooltips erhalten.
- „Bauen & Befehle“ öffnet mobil ein schließbares Modal mit Bau, Produktion,
  Auswahl und Einheitenbefehlen statt des dauerhaft sichtbaren unteren Panels.
  Nach Auswahl eines Bauwerks oder eines Zielbefehls schließt sich das Modal.
  Bestätigung und Abbruch bleiben während der Platzierung direkt erreichbar.
  Fehler bei Bau und Produktion werden auch im geöffneten Modal angezeigt.
- Die Forschungsübersicht besitzt einen immer sichtbaren Schließen-Knopf oben
  rechts. Ihr Inhalt scrollt separat; Aktualisierungen erhalten die
  Scrollposition. Der bisherige Schließen-Knopf bleibt ebenfalls verfügbar.
- `node --test tests/*.test.js`: 31 Tests bestanden. Browserprüfungen umfassten
  320 × 568, 390 × 844 und 568 × 320, Bauplatzwahl per simuliertem Touch und
  Bestätigung, Produktionsauftrag und -abbruch, Forschungsdialog sowie
  Desktop-Tooltips. Echte Mobilgeräte wurden nicht geprüft.

# Entwicklungsstand: Update 8 – Mobile Produktionsgebäude

- Die Auswahl einer eigenen Kaserne oder Panzerfabrik öffnet mobil das
  Produktionsmenü. Noch unfertige Gebäude zeigen einen Hinweis bis zum
  Bauabschluss.
- Nach dem Schließen bleibt das Gebäude ausgewählt; ein Tippen auf das Gelände
  setzt seinen Sammelpunkt, auch bei aktivierter Mehrfachauswahl. Die
  Desktop-Bedienung bleibt unverändert.
- `node --test tests/*.test.js`: 44 Tests bestanden. Im Browser wurden
  Hoch- und Querformat mit simulierten Touch-Eingaben sowie die Auswahl am
  Desktop geprüft. Ein Test auf echten Mobilgeräten steht aus.

# Entwicklungsstand: Update 9 – Musik

- Die Hintergrundmusik besitzt jetzt drei rotierende Stücke statt nur eines.
  Neben dem bisherigen Thema laufen zwei neue Kompositionen mit rockiger,
  militärischer Prägung („Iron March“ und „Steel Convoy“).
- Der Wechsel erfolgt automatisch nach je 128 Taktschritten, sodass die
  Musik im laufenden Spiel abwechslungsreicher bleibt, ohne bestehende
  Lautstärke- oder Intensitätssteuerung zu ändern.
- `node --test tests/*.test.js`: 46 Tests bestanden. Neue Tests in
  `tests/update9.test.js` prüfen den Playlist-Wechsel und dass alle drei
  Stücke eigene Noten-/Drum-Events erzeugen.

# Entwicklungsstand: Update 10

- Erschöpfte Metall- und Ölvorkommen sind in der Spielwelt und auf der Minimap
  markiert, auch wenn eine Mine oder Raffinerie darauf steht.
- Das Kommunikationszentrum benötigt eine fertiggestellte eigene Radarstation.
- Baukarten zeigen Gebäudenamen und Kosten auf Desktop und Mobilgeräten ohne
  Abschneiden an; die Kartenhöhe passt sich ihrem Inhalt an.
- `node --test tests/update3.test.js tests/update5.test.js`: 19 Tests bestanden.
  Im Browser wurden die Baukarten bei fünf Desktop- und Mobilansichten sowie
  die Markierungen belegter Metall- und Ölvorkommen geprüft.

# Entwicklungsstand: Update 11 – Multiplayer

- Phase 1 abgeschlossen: bestehende Simulation, Eingabe, Karten, Sicht,
  Speicherung und Multiplayer-Risiken analysiert. Architektur und
  Umsetzungsphasen stehen in `MULTIPLAYER_ARCHITECTURE.md`.
- Ausgangstest `node --test tests\*.test.js`: 49 Tests bestanden.
- Phase 2: Node-/Socket.IO-Server, kontrollierter Start und Shutdown sowie
  Zugriff auf den bestehenden Spielkern sind implementiert und getestet.
- Phase 3 teilweise: Serverseitige Räume mit öffentlicher Liste, privaten
  Raumcodes, Beitritt, Bereitschaft, Verlassen und Hostwechsel sind mit
  unabhängigen Socket.IO-Clients getestet. Die Lobby-Oberfläche unterstützt
  diese Funktionen und das Entfernen durch den Host.
- Serverseitiger Partiestart für zwei bis sechs bereite Spieler,
  autoritative Simulation, ausgewählte Befehle, sichtgefilterte Snapshots
  und Delta-Updates sind implementiert. Die Wiederverbindung zu einer
  laufenden Partie ist serverseitig innerhalb von 60 Sekunden möglich.
- Browser-Spielsteuerung für Jeder gegen jeden und Teams bis 3 gegen 3 ist
  angebunden; Bewegungen werden interpoliert, Radar-Kontakte sowie sichtbare
  Geschosse und Kampfeffekte übertragen und Verbindungsabbrüche behandelt.
- Lobby-, Raum-, Spiel- und Teamchat sind vorhanden. Kartenwahl, KI-Gegner,
  Passwörter und dauerhafte Räume fehlen. Die Umsetzung ist noch nicht
  vollständig und nicht für ungeprüften öffentlichen Produktivbetrieb vorgesehen.
- `npm test`: 66 Tests bestanden, darunter sechzehn Tests für Multiplayer.
- Browserprüfung mit zwei Seiten: Raum erstellen, beitreten, Bereitschaft,
  Entfernen, Verbindungsabbruch und erneute Verbindung. Mobile Breite und
  Eingaben mit HTML-Sonderzeichen wurden ebenfalls geprüft.
- Zwei Browserseiten: Partiestart, Bewegung beider Spieler, Bau, Produktion,
  Wiederverbindung und Sieg nach Verlassen. Eine simulierte Touchauswahl und
  Bewegung wurde geprüft; echte Geräte wurden nicht getestet.
- Teamwahl, Chat und Ergebnisanzeige wurden in zwei Browserseiten geprüft;
  ein 3-gegen-3-Start, Teamchat und Teamsieg mit sechs Socket.IO-Clients.
