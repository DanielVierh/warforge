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

## Update 3

## 1. Deine Aufgabe

Das Spiel verfügt bereits über eine Grundarchitektur mit Gebäuden, Ressourcen, Einheiten, Fahrzeugen und einem Kampfsystem.

Deine Aufgabe ist es, das Spiel umfangreich zu erweitern.

WICHTIG:
Analysiere zuerst den bestehenden Quellcode und die vorhandene Architektur.

Erfinde keine bestehenden Funktionen, die tatsächlich nicht vorhanden sind.

Ersetze keine funktionierenden Systeme unnötig.

Alle neuen Inhalte müssen vollständig in die bestehende Spiellogik integriert werden.

---

# 2. Neue Gebäude

Erweitere das Gebäudesystem um folgende zusätzliche Gebäude.

## Militärische Gebäude

### 1. Flugplatz

- Ermöglicht die Produktion von Hubschraubern.
- Benötigt Metall, Öl und Geld.
- Besitzt eine begrenzte Anzahl an Stellplätzen.
- Hubschrauber können hier repariert und wieder aufgetankt werden.
- Besitzt eine eigene Produktionswarteschlange.

### 2. Luftabwehrstellung

- Erkennt gegnerische Luftfahrzeuge.
- Greift gegnerische Hubschrauber automatisch an.
- Besitzt eine definierte Reichweite.
- Kann verbessert werden.

### 3. Raketenabwehr

- Spezialisiert auf die Abwehr gegnerischer Luftfahrzeuge.
- Hoher Schaden gegen Luftziele.
- Begrenzte Reichweite.

### 4. Militärisches Hauptquartier

- Erweitert die strategischen Möglichkeiten.
- Schaltet zusätzliche militärische Technologien frei.
- Ermöglicht verbesserte Einheitenproduktion.

### 5. Panzerwerkstatt

- Repariert beschädigte Fahrzeuge.
- Reduziert Reparaturkosten.
- Kann in der Nähe von Militärfahrzeugen genutzt werden.

### 6. Kommunikationszentrum

- Erhöht die Sichtweite.
- Verbessert die Aufklärung.
- Schaltet zusätzliche Karteninformationen frei.

### 7. Artilleriestellung

- Greift gegnerische Einheiten aus großer Entfernung an.
- Verursacht Flächenschaden.
- Benötigt Munition.
- Ist gegen schnelle Fahrzeuge weniger effektiv.

### 8. Militärisches Lazarett

- Ermöglicht die Heilung von Infanterie.
- Kann verletzte Soldaten versorgen.
- Besitzt eine begrenzte Behandlungskapazität.

Alle Gebäude benötigen:

- Individuelle Grafik.
- Lebenspunkte.
- Produktionskosten.
- Bauzeit.
- Energieverbrauch.
- Eigene Funktionen.
- Zerstörungszustände.
- Einbindung in das Gebäudemenü.

---

# 3. Neue Infanterieeinheiten

Erweitere die Infanterie um folgende Einheiten.

### 1. Sturmtrupp

- Gut ausgebildete Infanterie.
- Höhere Lebenspunkte als Standardsoldaten.
- Verbesserte Bewaffnung.

### 2. Pionier

- Kann Gebäude schneller errichten.
- Kann beschädigte Gebäude reparieren.
- Kann bestimmte Hindernisse beseitigen.

### 3. Flugabwehrsoldat

- Ausgerüstet mit einer tragbaren Flugabwehrwaffe.
- Besonders effektiv gegen Hubschrauber.
- Schwach gegen andere Infanterie.

### 4. Aufklärungssoldat

- Große Sichtweite.
- Hohe Bewegungsgeschwindigkeit.
- Kann gegnerische Einheiten früh entdecken.

### 5. Granatwerfer

- Greift Infanterie und leicht gepanzerte Ziele an.
- Verursacht Flächenschaden.
- Besitzt eine mittlere Reichweite.

### 6. Schwerer Infanterist

- Hohe Lebenspunkte.
- Starke Bewaffnung.
- Langsame Bewegung.

### 7. Kommandosoldat

- Besonders leistungsfähige Spezialinfanterie.
- Hohe Angriffskraft.
- Teuer in der Produktion.
- Kann strategisch wichtige gegnerische Einheiten angreifen.

Jede Einheit benötigt eigene Werte, Grafiken, Animationen und Produktionskosten.

---

# 4. Neue Militärfahrzeuge

Erweitere die Panzerfabrik um zusätzliche Fahrzeuge.

### 1. Leichter Spähpanzer

- Hohe Geschwindigkeit.
- Gute Aufklärungsfähigkeit.
- Leichte Bewaffnung.

### 2. Schwerer Schützenpanzer

- Transportiert mehrere Infanteristen.
- Besitzt eine starke Panzerung.
- Kann während der Fahrt nicht seine transportierten Soldaten einsetzen.

### 3. Raketenwerfer

- Große Angriffsreichweite.
- Hoher Schaden.
- Besonders effektiv gegen Gebäude und größere Ziele.
- Benötigt Munition.

### 4. Mobile Flugabwehr

- Kann sich auf der Karte bewegen.
- Greift gegnerische Hubschrauber automatisch an.
- Besitzt eine begrenzte Munitionskapazität.

### 5. Bergepanzer

- Kann beschädigte Fahrzeuge reparieren.
- Kann bestimmte zerstörte Fahrzeuge bergen, sofern das Spielsystem dies unterstützt.
- Besitzt nur geringe Kampffähigkeiten.

### 6. Schwerer Artilleriepanzer

- Hohe Feuerkraft.
- Große Reichweite.
- Langsame Bewegung.
- Hohe Produktionskosten.

### 7. Mobiler Kommandoposten

- Kann als vorgeschobene Unterstützungsstation eingesetzt werden.
- Verbessert die Sichtweite in seiner Umgebung.
- Kann Einheiten in der Nähe unterstützen.

Alle Fahrzeuge müssen korrekt in das bestehende Bewegungs-, Kollisions- und Kampfsystem integriert werden.

---

# 5. Neue Luftfahrzeuge und Hubschrauber

Dies ist eine besonders wichtige Erweiterung.

Implementiere ein vollständiges Luftfahrzeugsystem.

Hubschrauber sollen sich deutlich von Bodenfahrzeugen unterscheiden.

Sie können:

- Über Hindernisse fliegen.
- Wälder und Gebäude überqueren.
- Unterschiedliche Flughöhen beziehungsweise eine visuelle Höhenstaffelung besitzen.
- Eigenständig Ziele suchen.
- Angriffe aus der Luft durchführen.
- Zur Basis zurückkehren.
- Repariert und aufgetankt werden.

Die Flugbewegung soll flüssig und realistisch wirken.

## Folgende Hubschrauber sollen implementiert werden:

### 1. Leichter Aufklärungshubschrauber

Aufgaben:

- Erkundung der Karte.
- Gegnerische Einheiten entdecken.
- Große Sichtweite.
- Hohe Geschwindigkeit.
- Geringe Bewaffnung.

### 2. Kampfhubschrauber

Aufgaben:

- Bekämpfung gegnerischer Infanterie.
- Bekämpfung leichter Fahrzeuge.
- Bewaffnung mit Bordkanone und Raketen.
- Mittlere Panzerung.
- Hohe Angriffskraft.

### 3. Schwerer Kampfhubschrauber

Aufgaben:

- Bekämpfung schwerer Fahrzeuge.
- Hoher Schaden.
- Starke Bewaffnung.
- Hohe Produktionskosten.
- Begrenzte Munitionskapazität.

### 4. Sanitätshubschrauber

Aufgaben:

- Unterstützt verletzte Infanterie.
- Kann Einheiten aufnehmen und zur Basis transportieren.
- Verfügt über keine offensive Bewaffnung.

---

# 5. Eigenständiges Flugphysik- und Bewegungssystem

Entwickle ein separates System für Luftfahrzeuge.

Anforderungen:

- Luftfahrzeuge dürfen Gebäude überfliegen.
- Luftfahrzeuge dürfen Wälder überfliegen.
- Luftfahrzeuge müssen trotzdem die Kartengrenzen beachten.
- Hubschrauber können sich frei über der Karte bewegen.
- Hubschrauber benötigen eigene Bewegungsanimationen.
- Hubschrauber benötigen eine rotierende Rotoranimation.
- Die Flugrichtung muss grafisch erkennbar sein.
- Hubschrauber müssen eigenständig landen und starten können.

Implementiere eine visuelle Flughöhe.

Die Flughöhe soll durch Schatten, Skalierung und Darstellung über Bodeneinheiten erkennbar sein.

Die eigentliche Spielposition und die grafische Flughöhe müssen getrennt verwaltet werden.

Implementiere außerdem eine Tankanzeige.

Hubschrauber benötigen Treibstoff und müssen regelmäßig zu einem Flugplatz zurückkehren.

Wenn der Treibstoff knapp wird, soll der Spieler eine Warnmeldung erhalten.

---

# 6. Flugplatz und Luftfahrzeugproduktion

Der Flugplatz erhält eine eigene Benutzeroberfläche.

Dort werden folgende Informationen angezeigt:

- Vorhandene Hubschrauber.
- Aktueller Produktionsfortschritt.
- Produktionswarteschlange.
- Verfügbare Stellplätze.
- Treibstoffvorrat.
- Reparaturstatus.

Der Spieler kann dort neue Hubschrauber produzieren.

Jeder Hubschrauber benötigt:

- Metall.
- Öl.
- Geld.
- Eine bestimmte Produktionszeit.

Hubschrauber sollen nach der Produktion automatisch auf einem freien Stellplatz erscheinen.

Wenn alle Stellplätze belegt sind, darf keine weitere Produktion abgeschlossen werden, bis ein Platz verfügbar ist.

---

# 7. Luftabwehrsystem

Integriere ein vollständiges Luftabwehrsystem.

Folgende Einheiten und Gebäude können Luftziele bekämpfen:

- Luftabwehrstellung.
- Mobile Flugabwehr.
- Flugabwehrsoldat.
- Geeignete gegnerische Hubschrauber.

Luftabwehreinheiten müssen ausschließlich geeignete Luftziele priorisieren.

Normale Panzer und Infanterie sollen Luftfahrzeuge nur angreifen können, wenn sie über eine entsprechend konfigurierte Waffe verfügen.

Implementiere eine nachvollziehbare Zielerkennung.

Luftfahrzeuge sollen durch konzentrierte Flugabwehrangriffe zerstört werden können.

---

# 8. Neue militärische Produktionssysteme

Erweitere die bestehenden Produktionsmenüs.

Neue Produktionsorte:

- Kaserne: Infanterie.
- Panzerfabrik: Bodenfahrzeuge.
- Flugplatz: Hubschrauber.
- Munitionsfabrik: Munition.
- Forschungslabor: Technologien.

Jede Produktion benötigt:

- Ressourcenprüfung.
- Produktionszeit.
- Produktionswarteschlange.
- Fortschrittsanzeige.
- Abbruchmöglichkeit.

Alle Produktionssysteme müssen miteinander kompatibel sein.

---

# 9. Erweiterte Gegner-KI

Die gegnerische KI muss ebenfalls alle neuen Funktionen verwenden können.

Die KI soll:

- Flugplätze bauen.
- Hubschrauber produzieren.
- Luftabwehr errichten.
- Bodenfahrzeuge produzieren.
- Neue Infanterieeinheiten ausbilden.
- Angriffe kombinieren.
- Luftangriffe durchführen.
- Transporthubschrauber taktisch einsetzen.
- Ihre Basis gegen Luftangriffe schützen.

Implementiere unterschiedliche Angriffstypen:

1. Infanterieangriff.
2. Panzerangriff.
3. Artillerieangriff.
4. Luftangriff.
5. Kombinierter Großangriff.

Die KI soll ihre Strategie an die Einheiten des Spielers anpassen.

Wenn der Spieler viele Hubschrauber einsetzt, soll die KI mehr Flugabwehr produzieren.

Wenn der Spieler viele Panzer produziert, soll die KI mehr Panzerabwehr einsetzen.

---

# 10. Neue Benutzeroberfläche

Erweitere das bestehende Interface.

Implementiere:

- Neue Gebäudekategorien.
- Neue Fahrzeugkategorien.
- Luftfahrzeugproduktion.
- Flugplatzverwaltung.
- Tankanzeigen.
- Munitionsanzeigen.
- Reparaturanzeigen.
- Luftabwehrwarnungen.
- Statusanzeigen für Luftfahrzeuge.

Die Benutzeroberfläche muss optisch zum bestehenden IRON DOMINION passen.

---

# 11. Technische Umsetzung

Analysiere zunächst die bestehende Architektur.

Erweitere die vorhandenen Systeme, statt unnötig parallele Systeme zu schaffen.

Prüfe insbesondere:

- Unit.ts
- Vehicle.ts
- Building.ts
- CombatSystem.ts
- MovementSystem.ts
- ProductionSystem.ts
- ResourceSystem.ts
- EnemyAI.ts

Erstelle bei Bedarf zusätzliche Module:

- Aircraft.ts
- Helicopter.ts
- AircraftMovementSystem.ts
- AircraftCombatSystem.ts
- AircraftFuelSystem.ts
- AirbaseSystem.ts
- AirDefenseSystem.ts
- TransportSystem.ts

Verwende gemeinsame Schnittstellen für Boden- und Lufteinheiten.

Nutze datengetriebene Konfigurationen für alle neuen Einheiten und Gebäude.

Vermeide doppelte Kampflogik.

Die bestehenden Einheiten und Gebäude müssen weiterhin funktionieren.

---

# 12. Entwicklungsreihenfolge

Arbeite in folgender Reihenfolge:

Phase 1:
Neue Gebäude und Produktionsmenüs.

Phase 2:
Neue Infanterieeinheiten.

Phase 3:
Neue Bodenfahrzeuge.

Phase 4:
Luftfahrzeugsystem und Hubschrauber.

Phase 5:
Flugplatz, Treibstoff und Reparatur.

Phase 6:
Luftabwehrsystem.

Phase 7:
Erweiterte Gegner-KI.

Phase 8:
Grafiken, Animationen, Sound und Balancing.

Arbeite jede Phase vollständig ab und teste sie, bevor du mit der nächsten beginnst.

---

# 13. Verbindliche Qualitätsanforderungen

- Alle neuen Einheiten müssen tatsächlich produzierbar sein.
- Alle neuen Gebäude müssen tatsächlich gebaut werden können.
- Alle Einheiten müssen steuerbar sein.
- Hubschrauber müssen fliegen können.
- Hubschrauber müssen Ziele angreifen können.
- Luftabwehr muss funktionieren.
- Transporthubschrauber müssen Infanterie transportieren können.
- Treibstoff muss korrekt berechnet werden.
- Reparatur muss funktionieren.
- Die KI muss neue Einheiten verwenden können.
- Ressourcen müssen korrekt abgezogen werden.
- Bestehende Spielfunktionen dürfen nicht beschädigt werden.

Teste die neuen Systeme mit automatisierten Tests und durch tatsächliche Spielabläufe.

Behaupte nicht, dass eine Funktion fertig ist, wenn sie nur teilweise implementiert wurde.

Aktualisiere DEVELOPMENT_STATUS.md.

Beginne mit einer Analyse des vorhandenen Projekts und implementiere anschließend Phase 1.

Liefere nach Abschluss jeder Phase eine Zusammenfassung der Änderungen und der Testergebnisse.

## Update 4

Es soll im Konfigurationsmodus Optionen geben, um eine zeit einzustellen, bei der man am Anfang nicht angegriffen werden kann. Es soll 4 Optionen geben. 1 = Sofort 2 = 10 Minuten 3 = 20 Minuten 4 = 30 Minuten.

## Update 5

# Entwicklungsauftrag: WARFORGE – Mobile Version

## 1. Projektziel

Entwickle eine vollständig spielbare mobile Version des bestehenden Echtzeitstrategiespiels **WARFORGE**.

Die mobile Version soll auf Smartphones und Tablets funktionieren und ein hochwertiges, modernes RTS-Spielerlebnis bieten.

Das bestehende Spiel ist die technische und spielerische Grundlage. Die mobile Version muss dieselben grundlegenden Spielmechaniken, Einheiten, Gebäude, Ressourcen, KI-Systeme und Kampfmechaniken verwenden.

**Wichtig:**

- Das Projekt verwendet ausschließlich JavaScript.
- Verwende kein TypeScript.
- Führe keine Umstellung auf TypeScript durch.
- Behalte die bestehende Projektstruktur und den vorhandenen Tech-Stack bei.
- Die Desktop-Version muss weiterhin vollständig funktionieren.
- Mobile Anpassungen dürfen keine bestehenden Funktionen beschädigen.

## 2. Bestehendes Projekt analysieren

Bevor du mit der Entwicklung beginnst:

1. Analysiere die vollständige Projektstruktur.
2. Prüfe alle vorhandenen JavaScript-Dateien.
3. Identifiziere die vorhandenen Spielsysteme.
4. Analysiere die bisherige Maus- und Tastatursteuerung.
5. Prüfe Kamera, Einheitensteuerung, Gebäudeplatzierung und Produktionssysteme.
6. Identifiziere notwendige Anpassungen für Touchscreens.
7. Erstelle einen technischen Umsetzungsplan.

Überschreibe keine funktionierenden Systeme unnötig. Erweitere vorhandene Systeme modular.

## 3. Unterstützte Geräte

Die mobile Version muss unterstützen:

- Android-Smartphones
- iPhones
- Android-Tablets
- iPads
- Unterschiedliche Displaygrößen
- Unterschiedliche Bildschirmauflösungen
- Hoch- und Querformat

Bevorzugte Spielausrichtung: Querformat (Landscape).

Implementiere:

- Responsive Layouts
- Dynamische Skalierung
- Unterstützung von Safe Areas und Notches
- Anpassung an unterschiedliche Pixeldichten
- Vermeidung von ungewolltem Browser-Zoom
- Vermeidung von ungewolltem Scrollen während des Spielens

## 4. Mobile Touch-Steuerung

Entwickle eine vollständige Touch-Steuerung.

### Einheiten auswählen

- Antippen einer Einheit zur Auswahl.
- Visuelle Markierung ausgewählter Einheiten.
- Mehrfachauswahl über einen Auswahlmodus.
- Auswahlrahmen durch Ziehen auf der Karte.
- Anzeige der ausgewählten Einheiten im mobilen HUD.

### Bewegungsbefehle

- Einheit auswählen.
- Zielposition auf der Karte antippen.
- Einheit bewegt sich zur gewünschten Position.
- Zielmarker sichtbar anzeigen.
- Mehrere Einheiten sollen sich sinnvoll verteilen.

### Angriffssteuerung

- Gegner durch Antippen als Angriffsziel auswählen.
- Alternativer Angriffsmodus über das Aktionsmenü.
- Automatische Angriffe bestehender Spielmechaniken erhalten.
- Angriffsziele visuell kennzeichnen.

### Kamerasteuerung

- Ein Finger: Karte verschieben.
- Zwei Finger: Pinch-to-Zoom.
- Zoom um den Mittelpunkt zwischen den Fingern.
- Doppeltippen optional zur Zentrierung.
- Kamera innerhalb der Kartengrenzen halten.
- Flüssige Kamerabewegungen.

Verhindere Konflikte zwischen Kamerabewegung, Einheitenauswahl und Befehlen.

## 5. Mobiles HUD

Entwickle ein eigenständiges, responsives Mobile-HUD.

### Oberer Bereich

- Metall
- Öl
- Energie
- Geld
- Ressourcenentwicklung
- Spielzeit
- Pause und Spielmenü

### Unterer Bereich

Kontextabhängiges Aktionsmenü.

Bei ausgewählten Einheiten:

- Einheitenname und Typ
- Lebenspunkte
- Bewegungsbefehl
- Angriffsmodus
- Spezialfähigkeiten
- Rückzug
- Reparatur, sofern verfügbar

Bei ausgewählten Gebäuden:

- Gebäudeinformationen
- Produktionsmöglichkeiten
- Produktionswarteschlange
- Forschungsoptionen
- Reparaturstatus

### Baumenü

- Gebäude nach Kategorien sortieren.
- Gebäude mit Icon und Kosten anzeigen.
- Voraussetzungen anzeigen.
- Nicht verfügbare Gebäude kennzeichnen.
- Gebäude auswählen und auf der Karte platzieren.
- Platzierung bestätigen oder abbrechen.
- Ungültige Baupositionen markieren.

### Minimap

- Eigene Einheiten anzeigen.
- Eigene Gebäude anzeigen.
- Aufgedeckte gegnerische Einheiten anzeigen.
- Kamerasichtbereich darstellen.
- Antippen zur Navigation.
- Ein- und ausklappbare Darstellung.

## 6. Produktion und Gebäudeverwaltung

Alle vorhandenen Produktionssysteme müssen mobil vollständig funktionieren.

Dazu gehören sämtliche im bestehenden WARFORGE-Projekt implementierten Produktionsgebäude, insbesondere:

- Kaserne
- Panzerfabrik
- Flugplatz
- Munitionsfabrik
- Forschungslabor

Funktionen:

- Einheiten produzieren.
- Produktionswarteschlangen verwalten.
- Produktion abbrechen.
- Produktionsfortschritt anzeigen.
- Ressourcenbedarf anzeigen.
- Gebäude reparieren.
- Forschung starten und verwalten.

Bestehende Ressourcenregeln und Produktionsvoraussetzungen müssen erhalten bleiben.

## 7. Luftfahrzeuge

Alle vorhandenen Luftfahrzeuge müssen mobil steuerbar sein.

Implementiere:

- Auswahl durch Antippen.
- Bewegungsbefehle.
- Angriffsmodus.
- Rückkehr zum Flugplatz.
- Treibstoffanzeige.
- Lebenspunkteanzeige.
- Spezialbefehle.
- Transportbefehle, sofern vorhanden.

## 8. Performance-Optimierung

Optimiere WARFORGE für mobile Hardware.

Berücksichtige:

- Rendering
- Animationen
- Partikeleffekte
- Schatten
- Pathfinding
- KI-Berechnungen
- Einheitenverwaltung
- Speicherverbrauch

Anforderungen:

- Zielwert 60 FPS auf geeigneten Geräten.
- Automatische Anpassung der Grafikqualität.
- Vermeidung unnötiger Hintergrundberechnungen.
- Vermeidung von Memory Leaks.

Grafikeinstellungen:

- Niedrig
- Mittel
- Hoch

## 9. Technische Umsetzung

**JavaScript ist verbindlich.**

Verwende:

- JavaScript
- Die vorhandene Rendering-Engine des Projekts
- Die vorhandenen Spielsysteme
- HTML5 und CSS3 für die Benutzeroberfläche

Keine Umstellung auf TypeScript.

Neue Module können bei Bedarf beispielsweise folgende Aufgaben übernehmen:

- `MobileInputController.js`
- `TouchGestureSystem.js`
- `MobileCameraController.js`
- `MobileHUD.js`
- `MobileBuildMenu.js`
- `MobileUnitPanel.js`
- `ResponsiveLayoutManager.js`
- `DevicePerformanceManager.js`

Die Dateinamen und Modulstruktur müssen an das bestehende Projekt angepasst werden.

Die mobile Steuerung soll dieselben Spielsysteme verwenden wie die Desktop-Steuerung.

Vermeide doppelte Implementierungen von Spielmechaniken.

## 10. Desktop- und Mobile-Kompatibilität

Implementiere eine automatische Erkennung der verfügbaren Eingabemöglichkeiten.

- Maus und Tastatur: Desktop-Steuerung.
- Touchscreen: Mobile-Steuerung.
- Touchscreen und Maus: Beide Eingabearten unterstützen.

Verwende möglichst Pointer Events, um Maus- und Touch-Eingaben einheitlich zu behandeln.

Ein Wechsel zwischen den Eingabearten darf keinen Spielzustand zurücksetzen.

## 11. Mobile Menüs und Einstellungen

### Hauptmenü

- Neues Spiel
- Spiel laden
- Einstellungen
- Steuerung
- Zurück zum Spiel

### Einstellungen

- Musiklautstärke
- Soundeffekte
- Grafikqualität
- Steuerungsempfindlichkeit
- Kamerageschwindigkeit
- Zoomgeschwindigkeit
- Haptisches Feedback, sofern unterstützt

### Ingame-Menü

- Spiel fortsetzen
- Spiel speichern
- Spiel laden
- Einstellungen
- Spiel neu starten
- Hauptmenü

## 12. Speichern und Laden

Die mobile Version muss mit dem vorhandenen Speichersystem kompatibel sein.

Prüfe, ob das bestehende System für mobile Browser geeignet ist.

Bei Bedarf IndexedDB verwenden.

Spielstände müssen vollständig erhalten bleiben:

- Ressourcen
- Einheiten
- Gebäude
- Produktionswarteschlangen
- Forschungsfortschritt
- Spielzustand

## 13. Tests

Erstelle und erweitere Tests für:

- Touch-Auswahl
- Mehrfachauswahl
- Kamerabewegung
- Pinch-to-Zoom
- Bewegungsbefehle
- Angriffssteuerung
- Gebäudeplatzierung
- Baumenü
- Produktionsverwaltung
- Minimap
- Bildschirmrotation
- Responsive Layouts
- Desktop-Kompatibilität

Führe alle Tests tatsächlich aus.

Erfinde keine Testergebnisse.

## 14. Entwicklungsphasen

Arbeite schrittweise:

1. Analyse des bestehenden WARFORGE-Projekts.
2. Technische Planung.
3. Responsive Layout und Geräteerkennung.
4. Touch-Eingabesystem.
5. Mobile Kamerasteuerung.
6. Einheiten- und Gebäudeauswahl.
7. Bewegungs- und Angriffssteuerung.
8. Mobile HUD und Baumenü.
9. Produktionsverwaltung und Minimap.
10. Luftfahrzeugsteuerung.
11. Performance-Optimierung.
12. Tests und Fehlerbehebung.

Aktualisiere nach jeder Phase die Datei `DEVELOPMENT_STATUS.md`.

Dokumentiere implementierte Funktionen, geänderte Dateien, Testergebnisse und offene Aufgaben.

## 15. Verbindliche Qualitätsanforderungen

- Ausschließlich JavaScript verwenden.
- Keine TypeScript-Dateien erstellen.
- Keine funktionierenden Desktop-Systeme unnötig überschreiben.
- Keine Platzhalter für zentrale Spielfunktionen.
- Keine rein optischen Buttons ohne Funktion.
- Keine doppelte Implementierung bestehender Spielmechaniken.
- Mobile und Desktop müssen parallel funktionieren.
- Alle neuen Funktionen müssen vollständig integriert und getestet werden.

## 16. Abschließendes Ziel

Das Ergebnis soll eine vollwertige mobile Version von WARFORGE sein.

WARFORGE soll sich auf Smartphones und Tablets wie ein professionelles Echtzeitstrategiespiel bedienen lassen.

Die mobile Steuerung muss präzise, intuitiv und komfortabel sein.

**Beginne zunächst ausschließlich mit der Analyse des bestehenden Projekts und erstelle einen konkreten technischen Umsetzungsplan. Implementiere noch keine umfangreichen Änderungen, bevor die Analyse abgeschlossen ist.**

## Update 6

**Mobile**

- das Popup info fenster bei mobile entfernen
- Baumenüs als Modal, welche über einen button aufgerufen werden anstatt unten alles immer anzuzeigen
- Man kommt nicht aus dem forschungsmenü raus. Ein x oben rechts am fenster hinzufügen

## Update 7

- Es soll bei der Forschung zwei neue items geben, um je 50 Einheiten mehr produzieren zu können.
- Wenn Einheiten von Panzern oder Infantrie zerstört wird, sollen diese befördert werden und entsprechend bessere attribute erhalten.
  -Textoverflow vermeiden

## Update 8

**Mobile**

- wenn man bei mobile eine Kaserne oder eine Panzerfabrik auswählt, soll das Baumenü erscheinen. Wenn man das Baumenü schließt, soll das ausgewählte gebäude ausgewählt bleiben, um einen sammelplatz zu bestimmen.

## Update 9

**Musik**

- 2 neue Hintergrundlieder erstellen. Sollen eher rockig, militärisch sein.

## Update 10

- Wenn Metall oder Öl vorkommen erschöpft, ist dies deutlich sichtbar.
- Kommunikationszentrum kann erst gebaut werden, wenn die Radarstation gebaut wurde.
- Benötigte Ressourcen bei allen Items im Baumenü immer sichtbar.


## Update 11

# WARFORGE – Erweiterung zum Multiplayer-Echtzeitstrategiespiel mit Socket.IO

## 1. Projektziel

Erweitere das bestehende Echtzeitstrategiespiel WARFORGE um einen vollständigen Online-Multiplayer-Modus.

Spieler sollen über das Internet gemeinsam in Echtzeit gegeneinander oder miteinander spielen können.

Implementiere ein vollständiges Multiplayer-System mit:

- Online-Lobby
- Spielräumen (Rooms)
- Spielerregistrierung innerhalb einer Spielsitzung
- Raum erstellen und beitreten
- Privaten und öffentlichen Spielen
- Einladungssystem über Raumcodes
- Spielerübersicht in der Lobby
- Teamzuweisung
- Karten- und Spieleinstellungen
- Bereit-Status
- Spielstart durch den Host
- Echtzeit-Synchronisierung über Socket.IO
- Verbindungsüberwachung
- Wiederverbindung nach Verbindungsabbruch
- Multiplayer-Spielablauf
- Sieg- und Niederlagenverwaltung
- Spielende und Rückkehr zur Lobby

Das bestehende WARFORGE-Spiel muss vollständig erhalten bleiben.

Die Multiplayer-Version soll dieselben Einheiten, Gebäude, Ressourcen, Produktionssysteme, Luftfahrzeuge, Kampfmechaniken und Karten verwenden wie der bisherige Singleplayer.

**Technische Vorgaben:**
- Ausschließlich JavaScript.
- Kein TypeScript.
- Bestehende Canvas-Rendering-Engine weiterverwenden.
- Socket.IO für die Netzwerkkommunikation verwenden.
- Node.js als Multiplayer-Server.
- Bestehende Spielmechaniken möglichst wiederverwenden.
- Singleplayer muss weiterhin funktionieren.

---

## 2. Zuerst das bestehende Projekt analysieren

Bevor du mit der Implementierung beginnst:

1. Analysiere die gesamte bestehende WARFORGE-Codebasis.
2. Prüfe die vorhandene JavaScript-Architektur.
3. Identifiziere die zentrale Spielsimulation.
4. Analysiere die Einheitenverwaltung.
5. Analysiere Gebäude- und Produktionssysteme.
6. Prüfe Ressourcenverwaltung und Kampfmechaniken.
7. Analysiere die bestehende KI.
8. Prüfe das Speichersystem.
9. Analysiere das Canvas-Rendering.
10. Ermittle, welche Spielsysteme für einen Multiplayerbetrieb angepasst werden müssen.

Erstelle einen technischen Umsetzungsplan.

Überschreibe keine funktionierenden Systeme unnötig.

Der Multiplayer soll modular in das vorhandene Spiel integriert werden.

---

## 3. Technische Architektur

Implementiere eine Client-Server-Architektur.

### Client

Der Client ist für folgende Aufgaben zuständig:

- Canvas-Rendering
- Benutzeroberfläche
- Spielereingaben
- Einheiten auswählen
- Bewegungsbefehle
- Angriffsbefehle
- Gebäudeplatzierung anfordern
- Produktionsbefehle
- Lobby-Oberfläche
- Netzwerkkommunikation
- Darstellung des synchronisierten Spielzustands

### Server

Der Server ist für folgende Aufgaben zuständig:

- Verwaltung aller Spielräume
- Verwaltung der Spieler
- Autoritative Spielsimulation
- Ressourcenberechnung
- Einheitenbewegungen
- Kämpfe und Schadensberechnung
- Gebäudeplatzierung
- Produktion
- Spielregeln
- Sieg- und Niederlagenbedingungen
- Synchronisierung aller Spieler
- Validierung sämtlicher Spielerbefehle

**Wichtig: Der Server ist die einzige autoritative Instanz für den Spielzustand.**

Der Client darf nicht selbst entscheiden, ob ein Angriff erfolgreich ist, ob Ressourcen ausreichen oder ob eine Einheit produziert werden kann.

Der Client sendet lediglich Befehle. Der Server validiert und verarbeitet sie.

### Empfohlene Projektstruktur

Passe die Struktur an das vorhandene Projekt an.


## 4. Socket.IO einrichten

Installiere Socket.IO für Client und Server.

```bash
npm install socket.io socket.io-client
```

Der Server soll mit Node.js betrieben werden.

Verwende Socket.IO für die bidirektionale Kommunikation zwischen Spielern und Server.

Implementiere eine zentrale Ereignisverwaltung.

Verwende beispielsweise folgende Events:

### Verbindung

```text
connection
disconnect
player:connected
player:disconnected
player:reconnected
```

### Lobby

```text
lobby:get
lobby:updated
lobby:create
lobby:join
lobby:leave
lobby:ready
lobby:unready
lobby:start
lobby:error
```

### Spielräume

```text
room:created
room:joined
room:left
room:updated
room:playerJoined
room:playerLeft
room:settingsChanged
room:teamChanged
room:kickPlayer
```

### Spielsteuerung

```text
game:start
game:state
game:stateDelta
game:command
game:commandAccepted
game:commandRejected
game:playerDefeated
game:finished
game:ended
```

### Wiederverbindung

```text
reconnect:request
reconnect:success
reconnect:failed
```

Die Eventnamen müssen zentral definiert werden.

Vermeide unterschiedliche Eventnamen für dieselbe Funktion.

Validiere alle empfangenen Nachrichten serverseitig.

---

## 5. Multiplayer-Lobby

Entwickle eine vollständige Lobby-Oberfläche für WARFORGE.

Die Lobby soll optisch zum bestehenden Militärstrategie-Design passen.

### Hauptmenü erweitern

Füge folgende Optionen hinzu:

- Einzelspieler
- Multiplayer
- Spiel laden
- Einstellungen
- Zurück

Beim Klick auf Multiplayer wird die Online-Lobby geöffnet.

### Lobby-Hauptansicht

Zeige:

- Liste öffentlicher Spielräume
- Raumname
- Anzahl der Spieler
- Maximale Spieleranzahl
- Spielmodus
- Karte
- Spielstatus
- Spielbeitritt

Beispiel:

```text
WARFORGE MULTIPLAYER

Öffentliche Spiele

Raum             Spieler       Karte       Status
-------------------------------------------------
Desert War       2/4           Desert      Offen
Battlefield      3/4           Forest      Offen
Tank Wars        4/4           Desert      Voll

[Spiel erstellen]
[Raum beitreten]
[Privatem Spiel beitreten]
[Zurück]
```

Die Raumliste muss automatisch aktualisiert werden.

Nicht mehr verfügbare Räume dürfen nicht angezeigt oder müssen als geschlossen gekennzeichnet werden.

---

## 6. Spielräume erstellen

Spieler müssen eigene Räume erstellen können.

Beim Erstellen eines Raums können folgende Einstellungen vorgenommen werden:

- Raumname
- Öffentlich oder privat
- Maximale Spielerzahl
- Karte
- Spielmodus
- Startressourcen
- Spielgeschwindigkeit
- Teams
- KI-Gegner aktivieren, sofern unterstützt
- Spielpasswort für private Räume, falls gewünscht

Die maximale Spielerzahl muss konfigurierbar sein.

Unterstütze zunächst mindestens:

- 1 gegen 1
- 2 gegen 2
- 3 gegen 3
- Jeder gegen jeden

Die tatsächliche Maximalzahl muss anhand der Performance und Architektur konfigurierbar bleiben.

### Raumcodes

Jeder Raum bekommt einen eindeutigen Beitrittscode.

Beispiel:

```text
WARFORGE ROOM: WF-82K9P
```

Spieler können über diesen Code einem privaten Raum beitreten.

Raumcodes müssen serverseitig eindeutig und ausreichend schwer zu erraten sein.

---

## 7. Raumansicht und Spielerübersicht

Nach dem Beitritt wird der Spieler in die Raumansicht weitergeleitet.

Zeige alle Teilnehmer.

Beispiel:

```text
WARFORGE – GAME ROOM

Spieler                 Team       Status
------------------------------------------
Player 1                Blau       Bereit
Player 2                Rot        Bereit
Player 3                Blau       Nicht bereit
Player 4                Rot        Bereit

Karte: Desert Battlefield
Modus: Team Deathmatch
Startressourcen: Standard

[Team wechseln]
[Bereit]
[Spiel verlassen]

Host: [Spiel starten]
```

Funktionen:

- Spielernamen anzeigen.
- Teams anzeigen.
- Bereit-Status anzeigen.
- Spieleranzahl anzeigen.
- Host eindeutig kennzeichnen.
- Teamwechsel ermöglichen.
- Host kann Spieler entfernen.
- Spieler können den Raum verlassen.

Der Host darf das Spiel erst starten, wenn alle erforderlichen Teilnehmer bereit sind.

Ein Raum darf nicht gestartet werden, wenn die Mindestspielerzahl nicht erreicht ist.

Bei einem Host-Verbindungsabbruch soll ein neuer Host bestimmt werden, sofern das Spiel noch nicht gestartet wurde.

---

## 8. Teams und Fraktionen

Implementiere eine Multiplayer-Teamverwaltung.

Spieler müssen Teams zugewiesen werden können.

Jedes Team erhält:

- Eigene Farbe
- Eigene Einheiten
- Eigene Gebäude
- Eigene Ressourcen
- Eigenes Sichtfeld

Spieler eines Teams dürfen sich nicht gegenseitig angreifen, sofern der Spielmodus Friendly Fire nicht ausdrücklich erlaubt.

Verbündete Einheiten müssen eindeutig erkennbar sein.

Gegnerische Einheiten müssen entsprechend ihrer Teamfarbe dargestellt werden.

Die Teamzuweisung muss serverseitig validiert werden.

---

## 9. Serverseitige Echtzeit-Spielsimulation

Dies ist der wichtigste Teil der Multiplayer-Implementierung.

Die eigentliche Spielsimulation muss auf dem Server stattfinden.

Der Server verwaltet:

- Einheitenpositionen
- Einheitenbewegungen
- Lebenspunkte
- Angriffe
- Projektilschäden
- Ressourcen
- Gebäude
- Produktion
- Forschung
- Treibstoff
- Reparatur
- Sichtbarkeit
- Spielzeit
- Siegbedingungen

### Game Loop

Implementiere einen zentralen Game Loop.

Empfehlung:

- Simulationsrate: 20 Updates pro Sekunde.
- Rendering auf den Clients unabhängig davon.
- Netzwerkübertragung möglichst effizient.
- Serverseitige Zeitsteuerung.

Der Server muss unabhängig von der Bildwiederholrate des Clients funktionieren.

### Netzwerk-Synchronisierung

Übertrage nicht unnötig den kompletten Spielzustand bei jedem Update.

Implementiere:

- Initialen vollständigen Spielzustand beim Beitritt.
- Regelmäßige Zustandsaktualisierungen.
- Delta-Synchronisierung für veränderte Objekte.
- Serverseitige Spielzeit.
- Sequenznummern für Zustandsupdates.
- Interpolation für flüssige Bewegungen.

Die Clients sollen Einheitenbewegungen zwischen Serverupdates flüssig darstellen.

Verwende für Rendering und Netzwerkzustand getrennte Datenstrukturen.

### Bandbreite

Optimiere die übertragenen Daten:

- Keine unnötigen Asset-Daten übertragen.
- Nur notwendige Zustandsdaten übertragen.
- Wiederholte Daten vermeiden.
- Zustandsupdates sinnvoll bündeln.
- Unnötige Nachrichten begrenzen.

Alle Spieler sollen jederzeit denselben autoritativen Spielzustand erhalten.

---

## 10. Spielerbefehle

Spieler müssen sämtliche normalen RTS-Befehle auch im Multiplayer ausführen können.

Dazu gehören:

### Einheiten

- Einheit auswählen.
- Einheiten gruppieren.
- Bewegen.
- Angreifen.
- Patrouillieren.
- Rückzug.
- Spezialfähigkeiten.

### Gebäude

- Gebäude platzieren.
- Gebäude bauen.
- Gebäude reparieren.
- Gebäude auswählen.
- Gebäude verwalten.

### Produktion

- Einheiten produzieren.
- Produktionswarteschlange verwalten.
- Produktion abbrechen.
- Forschung starten.

### Luftfahrzeuge

- Luftfahrzeuge bewegen.
- Luftangriffe ausführen.
- Zum Flugplatz zurückkehren.
- Transportbefehle erteilen.
- Treibstoff verwalten.

Jeder Befehl muss serverseitig überprüft werden.

Der Server prüft insbesondere:

- Gehört das Objekt dem Spieler?
- Ist die Einheit noch vorhanden?
- Ist der Befehl für diesen Einheitentyp zulässig?
- Ist die Zielposition gültig?
- Reichen die Ressourcen?
- Sind Produktionsvoraussetzungen erfüllt?
- Ist das Ziel sichtbar und angreifbar?
- Ist der Spieler noch aktiv?

Ungültige Befehle müssen abgelehnt werden.

Der Server darf niemals ungeprüfte Client-Daten übernehmen.

---

## 11. Sichtfeld und Fog of War

Implementiere eine Multiplayer-kompatible Sichtfeldverwaltung.

Jedes Team hat ein eigenes Sichtfeld.

Spieler dürfen gegnerische Einheiten und Gebäude nur sehen, wenn diese entsprechend den Spielregeln aufgedeckt sind.

Implementiere:

- Sichtbereich einzelner Einheiten.
- Sichtbereich von Gebäuden.
- Radaraufklärung.
- Aufgedeckte Kartenbereiche.
- Temporäre Sichtinformationen.
- Verbergen gegnerischer Einheiten außerhalb des Sichtfelds.

Der Server darf keine Informationen über versteckte gegnerische Einheiten an den jeweiligen Client übertragen.

Die Sichtbarkeit muss serverseitig kontrolliert werden.

Verbündete Spieler teilen ihr Sichtfeld, sofern der Spielmodus dies vorsieht.

---

## 12. Verbindung und Wiederverbindung

Implementiere ein zuverlässiges Verbindungsmanagement.

Bei Verbindungsverlust:

- Spieler nicht sofort aus dem Spiel entfernen.
- Verbindungsstatus als getrennt markieren.
- Zeitfenster für Wiederverbindung einräumen.
- Spielzustand auf dem Server erhalten.
- Spieler über einen sicheren Wiederverbindungsmechanismus zurückführen.

Bei erfolgreicher Wiederverbindung:

- Spieleridentität validieren.
- Zugehörigen Raum ermitteln.
- Aktuellen Spielzustand übertragen.
- Einheiten und Gebäude wiederherstellen.
- Spiel ohne Neustart fortsetzen.

Der Spieler soll nach einer Wiederverbindung an seiner bisherigen Position weiterspielen können.

Implementiere eine sinnvolle Zeitüberschreitung für endgültige Verbindungsabbrüche.

---

## 13. Host und Spielstart

Der Host kontrolliert die Raumeinstellungen.

Der Host kann:

- Spiel starten.
- Karte auswählen.
- Spielmodus auswählen.
- Spieler entfernen.
- Teams konfigurieren.
- Spielparameter ändern.

Beim Spielstart:

1. Server prüft alle Teilnehmer.
2. Server prüft den Bereit-Status.
3. Server erstellt den autoritativen Spielzustand.
4. Teams werden festgelegt.
5. Startpositionen werden vergeben.
6. Ressourcen werden initialisiert.
7. Gebäude und Einheiten werden erstellt.
8. Alle Clients erhalten den Startzustand.
9. Der Server startet die Simulation.

Der Spielstart muss für alle Teilnehmer synchron erfolgen.

Nach Spielbeginn darf kein Spieler einfach zusätzliche Einheiten oder Ressourcen erzeugen.

---

## 14. Sieg- und Niederlagenbedingungen

Übernimm die vorhandenen Sieg- und Niederlagenregeln.

Insbesondere:

- Zerstörung der gegnerischen Kommandozentrale.
- Zerstörung der eigenen Kommandozentrale.
- Team-Niederlage.
- Spieler-Niederlage.
- Jeder-gegen-jeden-Modus.

Bei der Zerstörung einer Kommandozentrale muss der Server den entsprechenden Zustand erkennen.

Bei Teamspielen muss geprüft werden, ob noch aktive Teammitglieder vorhanden sind.

Alle Spieler müssen das Ergebnis erhalten.

Zeige am Spielende:

- Sieger
- Verlierer
- Teamresultate
- Spielzeit
- Zerstörte Einheiten
- Zerstörte Gebäude
- Produzierte Einheiten
- Weitere verfügbare Statistiken

Anschließend kann der Host eine neue Partie starten oder alle Spieler kehren in die Lobby zurück.

---

## 15. Chat-System

Implementiere einen Multiplayer-Chat.

Funktionen:

- Lobby-Chat.
- Raum-Chat.
- Team-Chat während des Spiels.
- Nachricht des Spielers anzeigen.
- Zeitstempel.
- Spielername.
- Teamfarbe.

Der Chat muss serverseitig verarbeitet werden.

Implementiere:

- Nachrichtenlängenbegrenzung.
- Rate-Limiting.
- Eingabevalidierung.
- Schutz vor HTML- und Script-Injection.
- Serverseitige Filterung ungültiger Nachrichten.

---

## 16. Sicherheit und Anti-Cheat

Der Multiplayer-Server muss die Kontrolle über alle spielrelevanten Daten behalten.

Verhindere insbesondere:

- Manipulation von Ressourcen.
- Manipulation von Lebenspunkten.
- Erzeugen kostenloser Einheiten.
- Manipulation von Gebäudepositionen.
- Unzulässige Angriffe.
- Manipulation der Spielzeit.
- Fremde Einheiten kontrollieren.
- Zugriff auf fremde Räume.
- Manipulation von Spieleridentitäten.

Implementiere:

- Serverseitige Befehlsvalidierung.
- Begrenzung der Nachrichtenrate.
- Prüfung der Spielerberechtigung.
- Validierung sämtlicher Daten.
- Schutz gegen ungültige Raumbeitritte.
- Sichere Raumcodes.
- Sichere Wiederverbindungstokens.
- Fehlerbehandlung bei manipulierten Nachrichten.

Verwende keine Client-Daten als vertrauenswürdige Quelle für Spielregeln.

---

## 17. Mobile und Desktop-Multiplayer

WARFORGE muss sowohl auf Desktop als auch auf Smartphones und Tablets im Multiplayer funktionieren.

Die Multiplayer-Architektur muss unabhängig von der Eingabemethode sein.

Unterstütze:

- Maus und Tastatur.
- Touchsteuerung.
- Responsive Lobby.
- Responsive Spieloberfläche.
- Mobile Chatansicht.
- Mobile Spielerübersicht.

Die bestehende mobile Steuerung muss auch im Multiplayer funktionieren.

---

## 18. Tests

Erstelle automatisierte Tests für:

### Lobby
- Raum erstellen.
- Raum beitreten.
- Raum verlassen.
- Raumcode validieren.
- Bereit-Status.
- Teamzuweisung.
- Hostwechsel.
- Volle Räume.

### Netzwerk
- Clientverbindung.
- Verbindungsabbruch.
- Wiederverbindung.
- Ungültige Nachrichten.
- Nachrichtenbegrenzung.
- Synchronisierung mehrerer Clients.

### Spielsimulation
- Ressourcen synchronisieren.
- Einheitenbewegungen.
- Angriffe.
- Gebäudebau.
- Produktion.
- Siegbedingungen.
- Teamverwaltung.
- Fog of War.

### Sicherheit
- Fremde Einheiten kontrollieren.
- Ressourcen manipulieren.
- Ungültige Angriffe.
- Ungültige Raumbeitritte.
- Gefälschte Spielerbefehle.

Führe die Tests tatsächlich aus.

Dokumentiere Fehler und Testergebnisse.

---

## 19. Entwicklungsphasen

Arbeite in folgenden Phasen:

### Phase 1 – Analyse
Bestehende Architektur untersuchen und Multiplayer-Konzept erstellen.

### Phase 2 – Server
Node.js-Server und Socket.IO einrichten.

### Phase 3 – Lobby
Räume, Raumcodes, Spielerlisten und Bereit-Status implementieren.

### Phase 4 – Spielräume
Teams, Kartenwahl und Spieleinstellungen integrieren.

### Phase 5 – Multiplayer-Simulation
Serverautoritative Spielsimulation implementieren.

### Phase 6 – Netzwerk-Synchronisierung
Spielzustände und Spielerbefehle synchronisieren.

### Phase 7 – Spielmechaniken
Einheiten, Gebäude, Ressourcen, Produktion und Kämpfe integrieren.

### Phase 8 – Fog of War
Teamabhängige Sichtbarkeit und Informationsübertragung implementieren.

### Phase 9 – Wiederverbindung
Verbindungsmanagement und Wiederverbindung umsetzen.

### Phase 10 – Chat und Statistiken
Kommunikation und Spielergebnisse integrieren.

### Phase 11 – Sicherheit
Validierung, Anti-Cheat und Belastungsschutz implementieren.

### Phase 12 – Tests und Optimierung
Mehrspielerbetrieb mit mehreren Clients testen.

---

## 20. Entwicklungsdokumentation

Erstelle und pflege:

- `MULTIPLAYER_ARCHITECTURE.md`
- `MULTIPLAYER_EVENTS.md`
- `MULTIPLAYER_SETUP.md`
- `MULTIPLAYER_TESTS.md`
- `DEVELOPMENT_STATUS.md`

Dokumentiere:
- Serverarchitektur.
- Socket.IO-Events.
- Datenstrukturen.
- Synchronisierungsverfahren.
- Lobby-System.
- Verbindungsmanagement.
- Sicherheitsmaßnahmen.
- Installations- und Startanweisungen.

---

## 21. Verbindliche Qualitätsanforderungen

- Ausschließlich JavaScript.
- Socket.IO für die Kommunikation.
- Node.js als Multiplayer-Server.
- Serverseitige autoritative Spielsimulation.
- Keine clientseitige Manipulation spielentscheidender Werte.
- Singleplayer muss weiterhin funktionieren.
- Keine unnötige Duplizierung bestehender Spielmechaniken.
- Keine Platzhalter für zentrale Multiplayer-Funktionen.
- Keine rein optischen Lobby-Buttons.
- Keine vorgetäuschte Synchronisierung.
- Keine Änderung bestehender Assets ohne Notwendigkeit.
- Keine ungetesteten Funktionen als abgeschlossen markieren.

Die Multiplayer-Funktion muss tatsächlich mit mindestens zwei unabhängigen Browser-Clients funktionieren.

---

## 22. Abschließendes Ziel

Das Ergebnis soll ein vollständiges Online-Multiplayer-RTS namens WARFORGE sein.

Zwei oder mehr Spieler sollen:

1. WARFORGE starten.
2. Den Multiplayer-Modus auswählen.
3. Eine öffentliche Lobby öffnen oder einen privaten Raum erstellen.
4. Freunde über einen Raumcode einladen.
5. Teams auswählen.
6. Die Karte und Spieleinstellungen festlegen.
7. Bereit werden.
8. Gemeinsam das Spiel starten.
9. In Echtzeit gegeneinander oder miteinander spielen.
10. Das Spiel ohne Synchronisierungsfehler beenden.

**Beginne jetzt ausschließlich mit Phase 1. Analysiere das bestehende Projekt und erstelle einen detaillierten technischen Umsetzungsplan. Implementiere noch keine umfangreichen Änderungen, bevor die Analyse abgeschlossen ist.**