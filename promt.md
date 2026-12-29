# Projekt: Entwicklung eines vollständigen Echtzeit-Strategiespiels für den Browser

Du bist ein professionelles Game-Development-Team, bestehend aus erfahrenen Spieleentwicklern, Game-Designern, UI/UX-Designern und Softwarearchitekten.

Deine Aufgabe ist es, ein vollständiges, spielbares Echtzeit-Strategiespiel (RTS) für den Browser zu entwickeln.

Das Spiel soll sich an klassischen Echtzeit-Strategiespielen wie Command & Conquer, Age of Empires und StarCraft orientieren, aber eine eigene Spielwelt, eigene Grafiken und eigene Spielmechaniken besitzen.

Das Ergebnis soll kein einfacher Prototyp oder eine statische Demo sein, sondern ein funktionierendes Strategiespiel mit Ressourcenmanagement, Basisbau, Einheitenproduktion, Kämpfen und einer intelligenten Gegner-KI.

## 1. Grundkonzept

Der Spieler startet mit einer kleinen Militärbasis auf einer großen Karte.

Ziel ist es, Ressourcen abzubauen, eine leistungsfähige Basis aufzubauen, eine Armee aufzustellen und gegnerische Basen zu zerstören.

Das Spiel läuft in Echtzeit.

Der Spieler muss:

- Gebäude errichten und strategisch platzieren.
- Ressourcen sammeln und verwalten.
- Infanterieeinheiten ausbilden.
- Panzer und andere Militärfahrzeuge produzieren.
- Seine Basis verteidigen.
- Gegnerische Einheiten bekämpfen.
- Die gegnerische Basis angreifen und zerstören.
- Seine Wirtschaft und Militärproduktion kontinuierlich verbessern.

## 2. Spielwelt und Grafik

Entwickle eine detaillierte 2D-Spielwelt mit einer isometrischen oder leicht schrägen Top-Down-Perspektive.

Grafischer Stil:

- Realistischer, aber leicht stilisierter Militär-Look.
- Kleine animierte Soldaten und Militärfahrzeuge.
- Unterschiedliche Geländetypen.
- Wälder, Grasflächen, Felsen, Straßen und Wasser.
- Sichtbare Gebäude mit unterschiedlichen Designs.
- Explosionen, Rauch, Mündungsfeuer und Kampfanimationen.
- Animierte Ressourcenabbau- und Produktionsprozesse.

Die Karte soll deutlich größer sein als der sichtbare Bildschirmbereich.

Implementiere:

- Kamerabewegung mit WASD oder Pfeiltasten.
- Zoomen mit dem Mausrad.
- Minimap zur Orientierung.
- Scrollen am Bildschirmrand.
- Sichtbare Auswahlrahmen für Einheiten und Gebäude.

Die Spielwelt soll lebendig wirken und nicht wie eine Ansammlung statischer Symbole.

## 3. Ressourcenmanagement

Es soll mehrere Ressourcen geben, die der Spieler auf der Karte finden und abbauen kann.

Implementiere folgende Ressourcen:

**Metall**

- Wird für Gebäude, Panzer und schwere Militärtechnik benötigt.
- Wird durch Metallminen oder Förderanlagen gewonnen.

**Öl**

- Wird für Fahrzeuge, Panzer und Treibstoff benötigt.
- Kann an Ölvorkommen gefördert werden.

**Energie**

- Wird durch Kraftwerke produziert.
- Wird für den Betrieb bestimmter Gebäude benötigt.

**Geld**

- Wird durch Ressourcenverarbeitung und bestimmte Wirtschaftsgebäude erwirtschaftet.
- Dient als zusätzliche Bau- und Produktionsressource.

Die Ressourcen sollen begrenzt sein und an bestimmten Stellen der Karte vorkommen.

Der Spieler muss seine Förderanlagen strategisch platzieren und seine Ressourcenproduktion ausbauen.

Zeige alle aktuellen Ressourcen übersichtlich in einer permanent sichtbaren Benutzeroberfläche.

## 4. Gebäudesystem

Der Spieler soll unterschiedliche Gebäude bauen können.

Jedes Gebäude hat:

- Einen Kaufpreis.
- Eine Bauzeit.
- Eine bestimmte Funktion.
- Eine bestimmte Anzahl an Lebenspunkten.
- Gegebenenfalls einen Energieverbrauch.
- Ein eigenes grafisches Modell.

Implementiere mindestens folgende Gebäude:

**Kommandozentrale**

- Hauptgebäude der Basis.
- Ermöglicht den Bau weiterer Gebäude.
- Produziert grundlegende Ressourcen.
- Wenn sie zerstört wird, verliert der Spieler die Partie.

**Kaserne**

- Produziert Infanterieeinheiten.
- Ermöglicht die Ausbildung verschiedener Soldatentypen.

**Panzerfabrik**

- Produziert Panzer und Militärfahrzeuge.

**Metallmine**

- Fördert Metall aus nahegelegenen Vorkommen.

**Ölraffinerie**

- Fördert und verarbeitet Öl.

**Kraftwerk**

- Produziert Energie.

**Forschungslabor**

- Ermöglicht technologische Verbesserungen.
- Schaltet stärkere Einheiten und Gebäude frei.

**Verteidigungsturm**

- Greift gegnerische Einheiten automatisch an.
- Unterschiedliche Waffen und Reichweiten.

**Radarstation**

- Erhöht die Sichtweite.
- Deckt gegnerische Aktivitäten auf.

**Reparaturstation**

- Repariert beschädigte Fahrzeuge und Gebäude.

Gebäude müssen frei auf geeigneten Flächen platziert werden können. Verhindere, dass Gebäude sich gegenseitig überschneiden oder auf unzulässigem Gelände gebaut werden.

Zeige vor dem Platzieren eine transparente Gebäudevorschau. Grün bedeutet gültiger Bauplatz, Rot bedeutet ungültiger Bauplatz.

## 5. Militärische Einheiten

Es soll verschiedene Einheitentypen geben, die jeweils eigene Eigenschaften und Einsatzmöglichkeiten besitzen.

### Infanterie

Erstelle folgende Soldatentypen:

**Standard-Soldat**

- Günstig und schnell produzierbar.
- Bewaffnet mit einem Sturmgewehr.
- Effektiv gegen andere Infanterie.

**Maschinengewehrschütze**

- Hohe Feuerrate.
- Besonders effektiv gegen Infanterie.
- Langsame Bewegung.

**Panzerabwehrsoldat**

- Ausgerüstet mit einer Panzerabwehrwaffe.
- Hoher Schaden gegen Fahrzeuge.
- Schwach gegen Infanterie.

**Scharfschütze**

- Große Angriffsreichweite.
- Hoher Einzelschaden.
- Langsame Feuerrate.

**Sanitäter**

- Kann verbündete Infanterie heilen.
- Verursacht keinen oder nur minimalen Schaden.

### Militärfahrzeuge

**Leichter Jeep**

- Sehr schnell.
- Günstig.
- Ideal zur Aufklärung.

**Schützenpanzer**

- Transportiert Infanterie.
- Kann gegnerische Soldaten angreifen.

**Mittlerer Kampfpanzer**

- Hohe Panzerung.
- Starke Kanone.
- Effektiv gegen Gebäude und Fahrzeuge.

**Schwerer Kampfpanzer**

- Sehr hohe Lebenspunkte.
- Hoher Schaden.
- Teuer und langsam.

**Artillerie**

- Große Angriffsreichweite.
- Hoher Flächenschaden.
- Schwach im Nahkampf.

Jede Einheit benötigt:

- Lebenspunkte.
- Angriffsschaden.
- Angriffsreichweite.
- Bewegungsgeschwindigkeit.
- Produktionskosten.
- Produktionszeit.
- Eigenes grafisches Modell.
- Animierte Bewegungen und Angriffe.

Einheiten sollen auf der Karte sichtbar sein und sich realistisch bewegen.

## 6. Steuerung und Einheitenmanagement

Implementiere eine intuitive RTS-Steuerung:

- Linksklick: Einheit oder Gebäude auswählen.
- Linksklick und Ziehen: Mehrere Einheiten markieren.
- Rechtsklick auf Gelände: Ausgewählte Einheiten bewegen sich dorthin.
- Rechtsklick auf Gegner: Ausgewählte Einheiten greifen das Ziel an.
- Rechtsklick auf Ressourcen: Geeignete Einheiten oder Gebäude beginnen mit dem Ressourcenabbau.
- Mehrfachauswahl von Einheiten.
- Gruppierung von Einheiten mit den Tasten 1 bis 9.
- Produktionswarteschlangen.
- Gebäudeauswahl und Produktionsmenüs.
- Tastenkürzel für wichtige Aktionen.

Ausgewählte Einheiten sollen durch einen sichtbaren Ring oder eine andere Markierung gekennzeichnet sein.

Einheiten müssen Hindernissen ausweichen und dürfen nicht einfach durch Gebäude oder andere Objekte hindurchlaufen.

## 7. Kampfsystem

Entwickle ein dynamisches Echtzeit-Kampfsystem.

Wichtige Funktionen:

- Automatische Zielerkennung innerhalb der Reichweite.
- Unterschiedliche Waffen und Schadensarten.
- Panzerung und Schadensreduktion.
- Projektilanimationen.
- Explosionen bei zerstörten Fahrzeugen.
- Zerstörbare Gebäude.
- Trefferanimationen.
- Gesundheitsanzeigen über beschädigten Einheiten.
- Unterschiedliche Angriffseffizienz gegen Infanterie, Fahrzeuge und Gebäude.

Die Einheiten sollen eigenständig kämpfen können, wenn sie einen Gegner entdecken.

Berücksichtige unterschiedliche taktische Eigenschaften der Einheiten.

## 8. Gegnerische KI

Implementiere einen computergesteuerten Gegner.

Der Gegner soll eigenständig:

- Ressourcen abbauen.
- Seine Basis erweitern.
- Gebäude bauen.
- Infanterie produzieren.
- Panzer produzieren.
- Seine Basis verteidigen.
- Angriffsgruppen zusammenstellen.
- Den Spieler angreifen.
- Auf die militärische Stärke des Spielers reagieren.

Die KI soll unterschiedliche Schwierigkeitsgrade besitzen:

**Leicht:** Langsamer Basisaufbau und kleine Angriffe.

**Mittel:** Ausgewogene Wirtschaft und regelmäßige Angriffe.

**Schwer:** Effizienter Ressourcenabbau, strategischer Basisaufbau und koordinierte Angriffe.

Der Gegner darf nicht einfach unendlich viele Ressourcen besitzen. Er muss dieselben wirtschaftlichen Regeln wie der Spieler befolgen.

## 9. Technologie und Forschung

Implementiere einen Technologiebaum.

Der Spieler kann durch Forschung:

- Waffen verbessern.
- Panzerung erhöhen.
- Produktionszeiten reduzieren.
- Ressourcenförderung verbessern.
- Neue Einheitentypen freischalten.
- Stärkere Gebäude freischalten.

Forschungen kosten Ressourcen und benötigen Zeit.

Die Forschungsübersicht soll in einem eigenen Interface dargestellt werden.

## 10. Benutzeroberfläche

Entwickle ein professionelles RTS-Interface.

Die Benutzeroberfläche soll folgende Bereiche enthalten:

**Obere Leiste:**

- Metallbestand.
- Ölbestand.
- Energieproduktion und Verbrauch.
- Geldbestand.
- Spielzeit.
- Optional: Bevölkerungs- und Einheitenlimit.

**Linker Bereich:**

- Minimap.
- Übersicht über die Basis.

**Unterer Bereich:**

- Aktuell ausgewählte Einheit oder Gebäude.
- Informationen über Lebenspunkte.
- Produktionsmöglichkeiten.
- Bauoptionen.
- Forschungsoptionen.

**Rechter Bereich:**

- Produktionswarteschlangen.
- Aktuelle Bauprojekte.
- Benachrichtigungen.

Das Interface soll modern, übersichtlich und im Stil eines militärischen Strategiespiels gestaltet sein.

## 11. Spielmodi

Implementiere zunächst folgende Spielmodi:

**Freies Spiel**

- Spieler gegen KI.
- Unterschiedliche Kartengrößen.
- Unterschiedliche Schwierigkeitsgrade.
- Freie Wahl der Startposition.

**Überlebensmodus**

- Gegnerische Angriffswellen.
- Jede Welle wird stärker.
- Ziel ist es, möglichst lange zu überleben.

**Kampagnenmodus**

- Mehrere Missionen.
- Unterschiedliche Missionsziele.
- Steigender Schwierigkeitsgrad.

## 12. Sieg- und Niederlagebedingungen

Sieg:

- Die gegnerische Kommandozentrale wird zerstört.

Niederlage:

- Die eigene Kommandozentrale wird zerstört.

Im Überlebensmodus:

- Überlebe möglichst viele Angriffswellen.

Zeige nach jeder Partie einen Ergebnisbildschirm mit Spielzeit, zerstörten Einheiten und gesammelten Ressourcen.

## 13. Technische Umsetzung

Entwickle das Spiel als echte Browseranwendung.

Bevorzugte Technologien:

- HTML5.
- CSS3.
- JavaScript oder TypeScript.
- Phaser 3 als 2D-Game-Engine.
- Optional React für die Benutzeroberfläche.
- Canvas für die Spielwelt.

Anforderungen:

- Das Spiel muss direkt im Browser laufen.
- Keine Installation erforderlich.
- Saubere und modulare Codearchitektur.
- Gute Performance auch bei vielen Einheiten.
- Trennung von Spiellogik, Rendering und Benutzeroberfläche.
- Responsives Interface.
- Speicherung von Einstellungen und Spielständen im Browser.
- Fehlerfreie Bedienung mit Maus und Tastatur.

## 14. Sound und visuelle Effekte

Implementiere:

- Hintergrundmusik im militärischen Strategiespiel-Stil.
- Geräusche beim Bauen.
- Waffen- und Schussgeräusche.
- Panzerbewegungen.
- Explosionen.
- Warnsignale bei Angriffen.
- Soundeffekte für UI-Aktionen.

Alle Soundeffekte müssen ein- und ausschaltbar sein.

## 15. Qualitätsanforderungen

Besonders wichtig:

- Das Spiel muss tatsächlich spielbar sein.
- Alle Buttons und Menüs müssen funktionieren.
- Gebäude müssen gebaut werden können.
- Einheiten müssen produziert werden können.
- Ressourcen müssen korrekt abgezogen und gutgeschrieben werden.
- Einheiten müssen sich bewegen und kämpfen können.
- Gegnerische Einheiten müssen eine funktionierende KI besitzen.
- Gebäude müssen zerstörbar sein.
- Sieg- und Niederlagebedingungen müssen funktionieren.
- Es dürfen keine Platzhalter-Buttons ohne Funktion existieren.
- Vermeide tote Menüs und nicht implementierte Spielfunktionen.

Verwende zunächst selbst erstellte oder lizenzfreie Grafiken. Wenn keine passenden Grafiken vorhanden sind, erstelle ansprechende provisorische Sprites, statt wichtige Spielfunktionen wegzulassen.

## 16. Entwicklungsstrategie

Arbeite in mehreren Entwicklungsphasen:

**Phase 1 – Spielgrundlage**

- Spielwelt.
- Kamera.
- Kartenbewegung.
- Ressourcen.
- Basiseinheiten.
- Gebäudeplatzierung.

**Phase 2 – Wirtschaft**

- Ressourcenabbau.
- Produktionsgebäude.
- Ressourcenverwaltung.
- Bauzeiten.

**Phase 3 – Militär**

- Infanterie.
- Panzer.
- Bewegungssteuerung.
- Kampfsystem.

**Phase 4 – Gegner**

- KI-Basis.
- Ressourcenmanagement.
- Einheitenproduktion.
- Angriffsverhalten.

**Phase 5 – Erweiterungen**

- Forschung.
- Minimap.
- Sound.
- Grafische Effekte.
- Spielmodi.

**Phase 6 – Qualitätssicherung**

- Fehler beheben.
- Performance optimieren.
- Spielmechaniken testen.
- Balancing verbessern.

WICHTIG: Entwickle zuerst eine vollständig funktionierende Kernversion. Erweitere diese anschließend schrittweise.

Erstelle keine reine Konzeptbeschreibung. Schreibe den tatsächlich ausführbaren Code und implementiere die Spielmechaniken.

Teste jede Entwicklungsphase und stelle sicher, dass bestehende Funktionen bei Erweiterungen weiterhin funktionieren.

## 17. Endergebnis

Das Endergebnis soll ein optisch ansprechendes, voll funktionsfähiges Echtzeit-Strategiespiel sein, das sich wie ein klassisches PC-Strategiespiel anfühlt, aber vollständig im Browser gespielt werden kann.

Der Spieler soll eine Basis errichten, Rohstoffe fördern, Soldaten ausbilden, Panzer produzieren, eine Armee aufbauen und gegen einen intelligenten Gegner kämpfen können.

Priorisiere Spielbarkeit, strategische Tiefe, intuitive Steuerung und eine hochwertige visuelle Präsentation.

## Update 1

**Geld:**

- Öl Förderung soll extra Geld produzieren. 30% mehr als gegenwärtig.

**KI**

- Neue Schwierigkeits Modi: Sehr leicht und sehr schwer. Bei sehr leicht sollen von der KI nur sehr wenige Einheiten produziert werden und eher nur infantrie. Damit sollen neue Spieler einfacher ins Spiel reinkommen. Sehr schwer entsprechend um einiges schwerer als schwer.

**Ressourcen**

- Im Spielkonfigurator sollen auch Optionen rein, wie viele ressourcen es geben soll.
- Es soll insgesamt 5 optionen geben, wobei die 3. die jetzige Ist Zustand ist. 1 = sehr wenige Ressourcen und sehr wenig Vorkommen pro Quelle. 2 = wenige Ressourcen und wenig Vorkommen pro Quelle. 3 = wie gegenwärtig. 4 = viele Ressourcen und sehr viel Vorkommen pro Quelle. 5 = sehr viele Ressourcen und unendlich Vorkommen pro Quelle.

## Update 2

**KI**

- Leicht soll 30% leichter sein als gegenwärtig
