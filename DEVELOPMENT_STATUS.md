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
- Luftabwehrstellung und Raketenabwehr verwenden Zielklassen und können
  konfigurierte Luftziele bekämpfen. Ein synthetisches Luftziel wurde getestet;
  echte Luftfahrzeuge existieren noch nicht.
- Der Flugplatz ist baubar und zeigt vier geplante Stellplätze an. Produktion,
  Stellplatzbelegung, Landung, Betankung und Reparatur von Hubschraubern sind
  **noch nicht implementiert**. Sein Produktionsmenü weist darauf hin.

Phase 1 ist wegen der noch fehlenden Flugplatzfunktionen nicht vollständig
abgeschlossen. Diese hängen vom Luftfahrzeugsystem der Phasen 4 bis 6 ab.

## Tests

- `node --test tests/update1.test.js tests/update3.test.js`: Regressionstests
  und Tests für Bau, Kosten, Munition, Warteschlange, Speichern/Laden,
  Zielklassen, Heilung, Reparatur und Forschung.
- Im Browser wurde eine Munitionsfabrik über das Baumenü platziert, fertiggestellt
  und zur Produktion verwendet; der Munitionsbestand wurde beim Laden geprüft.

## Ausstehende Phasen

- Phase 2 und 3: neue Infanterie und Bodenfahrzeuge.
- Phase 4 bis 6: Luftfahrzeuge, Flugplatzbetrieb, Treibstoff und vollständige
  Luftabwehr gegen echte Hubschrauber.
- Phase 7: Nutzung der neuen Möglichkeiten durch die Gegner-KI.
- Phase 8: ergänzende Animationen, Sound und Balancing im gesamten neuen System.
