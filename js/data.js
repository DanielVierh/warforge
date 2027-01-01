'use strict';
/* Spieldaten: Einheiten, Gebäude, Forschung, Missionen, Schwierigkeitsgrade */

const PLAYER_COLORS = ['#3b82f6', '#ef4444', '#f59e0b', '#a855f7', '#06b6d4', '#ec4899'];
const PLAYER_NAMES = ['Spieler', 'Gegner Rot', 'Gegner Gelb', 'Gegner Violett'];
const POP_CAP = 100;

/* Beförderungen: Abschüsse, die für den Rang nötig sind, und Boni je Rang */
const RANKS = [
  { name: 'Rekrut', kills: 0, dmg: 0, hp: 0, armor: 0 },
  { name: 'Veteran', kills: 3, dmg: 0.1, hp: 0.15, armor: 0.03 },
  { name: 'Elite', kills: 7, dmg: 0.2, hp: 0.3, armor: 0.06 },
  { name: 'Held', kills: 12, dmg: 0.3, hp: 0.45, armor: 0.09 }
];
const RANKED_VEHICLES = ['apc', 'medium', 'heavy'];
function canRank(type) {
  const d = UNITS[type];
  return !!d && (d.cls === 'inf' ? !!d.w : RANKED_VEHICLES.indexOf(type) >= 0);
}

/* Schadensmultiplikatoren: Waffenart -> Zielklasse (Infanterie, Fahrzeug, Gebäude) */
const DMG = {
  bullet: { inf: 1.0, veh: 0.35, bld: 0.25, air: 0.5 },
  mg:     { inf: 1.3, veh: 0.25, bld: 0.2 },
  ap:     { inf: 0.35, veh: 1.6, bld: 1.0, air: 0.8 },
  shell:  { inf: 0.6, veh: 1.2, bld: 1.3 },
  art:    { inf: 1.3, veh: 1.0, bld: 1.5 },
  sniper: { inf: 2.0, veh: 0.15, bld: 0.1 },
  flak: { inf: 0, veh: 0, bld: 0, air: 1 },
  missile: { inf: 0, veh: 0, bld: 0, air: 1 }
};
const DMG_NAMES = { bullet: 'Gewehr', mg: 'Maschinengewehr', ap: 'Panzerabwehr', shell: 'Kanone', art: 'Artillerie', sniper: 'Präzision', flak: 'Flugabwehr', missile: 'Flugabwehrrakete' };

const BUILDINGS = {
  hq: { name: 'Kommandozentrale', w: 4, h: 4, hp: 2800, cost: { metal: 0, oil: 0, money: 0 }, time: 1, power: 40, buildable: false, height: 26,
    sight: 11, armor: 0.3, desc: 'Hauptgebäude. Bildet Sammler aus, liefert Grundeinkommen und Basis-Energie. Fällt sie, ist die Partie verloren.' },
  power: { name: 'Kraftwerk', w: 2, h: 2, hp: 650, cost: { metal: 150, oil: 0, money: 100 }, time: 18, power: 100, height: 20,
    sight: 6, armor: 0.2, req: [], desc: 'Erzeugt 100 Energie. Bei Energiemangel arbeitet die gesamte Basis langsamer.' },
  mine: { name: 'Metallmine', w: 3, h: 3, hp: 550, cost: { metal: 120, oil: 0, money: 80 }, time: 15, power: -15, height: 18, node: 'metal', rate: 1.6,
    sight: 6, armor: 0.2, req: [], desc: 'Muss auf einem Metallvorkommen stehen. Fördert automatisch Metall und dient Sammlern als Abgabestelle.' },
  refinery: { name: 'Ölraffinerie', w: 3, h: 3, hp: 700, cost: { metal: 150, oil: 0, money: 150 }, time: 20, power: -25, height: 22, node: 'oil', rate: 1.6,
    sight: 6, armor: 0.2, req: [], desc: 'Muss auf einem Ölvorkommen stehen. Fördert Öl und verarbeitet es zu Geld.' },
  barracks: { name: 'Kaserne', w: 3, h: 2, hp: 950, cost: { metal: 200, oil: 0, money: 150 }, time: 20, power: -10, height: 18, prod: 'barracks',
    sight: 7, armor: 0.25, req: [], desc: 'Bildet Infanterie aus: Soldaten, MG-Schützen, Sanitäter und mit Forschung Panzerabwehr und Scharfschützen.' },
  factory: { name: 'Panzerfabrik', w: 4, h: 3, hp: 1250, cost: { metal: 400, oil: 50, money: 300 }, time: 30, power: -25, height: 22, prod: 'factory',
    sight: 7, armor: 0.3, req: ['barracks'], desc: 'Produziert Fahrzeuge: Jeeps, Schützenpanzer, Kampfpanzer und Artillerie.' },
  lab: { name: 'Forschungslabor', w: 3, h: 3, hp: 800, cost: { metal: 350, oil: 100, money: 400 }, time: 30, power: -30, height: 20,
    sight: 7, armor: 0.25, req: ['barracks', 'power'], desc: 'Ermöglicht Forschung: bessere Waffen, Panzerung, neue Einheiten und Gebäude.' },
  turret_mg: { name: 'MG-Turm', w: 1, h: 1, hp: 420, cost: { metal: 100, oil: 0, money: 75 }, time: 12, power: -5, height: 14, turret: true,
    sight: 8, armor: 0.3, req: ['barracks'], w_: { type: 'mg', dmg: 7, cd: 0.15, range: 7, proj: 'bullet', sfx: 'mg' },
    desc: 'Billiger Verteidigungsturm. Sehr effektiv gegen Infanterie, schwach gegen Panzer.' },
  turret_cannon: { name: 'Kanonenturm', w: 2, h: 2, hp: 800, cost: { metal: 250, oil: 50, money: 150 }, time: 18, power: -20, height: 18, turret: true,
    sight: 11, armor: 0.45, req: ['factory'], tech: 'fortify', w_: { type: 'shell', dmg: 55, cd: 1.5, range: 10, proj: 'shell', sfx: 'cannon', splash: 0.8 },
    desc: 'Schwerer Turm mit großer Reichweite. Stark gegen Fahrzeuge und Gebäude. Erfordert Forschung „Befestigungen“.' },
  radar: { name: 'Radarstation', w: 2, h: 2, hp: 500, cost: { metal: 500, oil: 120, money: 600 }, time: 22, power: -30, height: 20, maxCount: 1,
    sight: 34, armor: 0.2, req: ['power', 'lab'], desc: 'Vergrößert die Sichtweite stark und zeigt gegnerische Bewegungen auf der Minimap.' },
  repair: { name: 'Reparaturstation', w: 3, h: 3, hp: 650, cost: { metal: 200, oil: 0, money: 200 }, time: 18, power: -15, height: 12,
    sight: 6, armor: 0.2, req: ['factory'], desc: 'Repariert Fahrzeuge in der Nähe sowie beschädigte Gebäude der Basis.' },
  airfield: { name: 'Flugplatz', w: 4, h: 4, hp: 1100, cost: { metal: 500, oil: 150, money: 450 }, time: 35, power: -35, height: 18, sight: 8, armor: 0.25, req: ['factory'], prod: 'airfield', slots: 4,
    desc: 'Produziert Hubschrauber. Vier Stellplätze ermöglichen Landung, Betankung und Reparatur.' },
  flak: { name: 'Luftabwehrstellung', w: 2, h: 2, hp: 650, cost: { metal: 220, oil: 40, money: 180 }, time: 18, power: -15, height: 14, sight: 11, armor: 0.25, req: ['barracks'], turret: true,
    w_: { type: 'flak', dmg: 18, cd: 0.5, range: 10, proj: 'bullet', sfx: 'mg', targets: ['air'] },
    desc: 'Automatische Flugabwehr. Im Militärhauptquartier kann ihr Schaden verbessert werden.' },
  missile_defense: { name: 'Raketenabwehr', w: 2, h: 2, hp: 700, cost: { metal: 300, oil: 100, money: 280 }, time: 24, power: -25, height: 18, sight: 10, armor: 0.3, req: ['factory'], turret: true,
    w_: { type: 'missile', dmg: 95, cd: 2.2, range: 8, proj: 'rocket', sfx: 'rocket', targets: ['air'] },
    desc: 'Starke Flugabwehrraketen mit begrenzter Reichweite.' },
  military_hq: { name: 'Militärisches Hauptquartier', w: 3, h: 3, hp: 1200, cost: { metal: 400, oil: 80, money: 400 }, time: 30, power: -25, height: 24, sight: 9, armor: 0.3, req: ['barracks', 'power'],
    desc: 'Erhöht die Produktionsgeschwindigkeit von Kampfeinheiten um 15 % und schaltet militärische Forschung frei.' },
  workshop: { name: 'Panzerwerkstatt', w: 3, h: 3, hp: 800, cost: { metal: 250, oil: 50, money: 250 }, time: 22, power: -20, height: 16, sight: 6, armor: 0.25, req: ['factory'],
    desc: 'Repariert Fahrzeuge in der Nähe schneller und kostenlos. Fahrzeuge können sie mit R anfahren.' },
  comms: { name: 'Kommunikationszentrum', w: 2, h: 2, hp: 650, cost: { metal: 320, oil: 60, money: 390 }, time: 25, power: -30, height: 25, sight: 20, armor: 0.2, req: ['power', 'barracks', 'radar'],
    desc: 'Erweitert die Sicht und aktiviert bei ausreichender Energie die Radaraufklärung.' },
  artillery_post: { name: 'Artilleriestellung', w: 3, h: 3, hp: 850, cost: { metal: 400, oil: 80, money: 320 }, time: 28, power: -20, height: 16, sight: 10, armor: 0.3, req: ['factory', 'ammo_factory'], turret: true,
    w_: { type: 'art', dmg: 80, cd: 4, range: 15, proj: 'artillery', sfx: 'art', splash: 2, ammo: 1, noLead: true },
    desc: 'Große Reichweite und Flächenschaden. Verbraucht pro Schuss eine Granate aus der Munitionsfabrik.' },
  hospital: { name: 'Militärisches Lazarett', w: 3, h: 2, hp: 700, cost: { metal: 220, oil: 20, money: 220 }, time: 20, power: -15, height: 16, sight: 6, armor: 0.2, req: ['barracks'], heal: 12, healCapacity: 3, healRange: 5,
    desc: 'Heilt bis zu drei verbündete Infanteristen gleichzeitig in der Nähe.' },
  ammo_factory: { name: 'Munitionsfabrik', w: 3, h: 3, hp: 800, cost: { metal: 250, oil: 50, money: 220 }, time: 22, power: -20, height: 20, sight: 6, armor: 0.25, req: ['factory'], prod: 'ammo_factory',
    desc: 'Produziert Artilleriemunition in einer eigenen Warteschlange.' }
};
const BUILD_ORDER = ['power', 'mine', 'refinery', 'barracks', 'factory', 'lab', 'turret_mg', 'turret_cannon', 'radar', 'repair', 'military_hq', 'workshop', 'hospital', 'comms', 'ammo_factory', 'artillery_post', 'flak', 'missile_defense', 'airfield'];

const UNITS = {
  worker: { name: 'Sammler', cls: 'veh', from: 'hq', cost: { metal: 100, oil: 0, money: 0 }, time: 10, hp: 140, speed: 85, armor: 0.1, sight: 7, r: 11, pop: 1, carry: 40, body: 'worker',
    desc: 'Baut Metall und Öl ab und liefert es an Abgabestellen. Rechtsklick auf ein Vorkommen startet den Abbau.' },
  rifle: { name: 'Soldat', cls: 'inf', from: 'barracks', cost: { metal: 50, oil: 0, money: 25 }, time: 6, hp: 70, speed: 72, armor: 0, sight: 8, r: 6, pop: 1, body: 'rifle',
    w: { type: 'bullet', dmg: 8, cd: 0.6, range: 5.5, proj: 'bullet', sfx: 'rifle' },
    desc: 'Günstiger Standardsoldat mit Sturmgewehr. Effektiv gegen Infanterie.' },
  mg: { name: 'MG-Schütze', cls: 'inf', from: 'barracks', cost: { metal: 80, oil: 0, money: 50 }, time: 8, hp: 90, speed: 55, armor: 0.05, sight: 8, r: 7, pop: 1, body: 'mg',
    w: { type: 'mg', dmg: 5, cd: 0.2, range: 5, proj: 'bullet', sfx: 'mg' },
    desc: 'Hohe Feuerrate, besonders gegen Infanterie. Bewegt sich langsam.' },
  at: { name: 'Panzerabwehr', cls: 'inf', from: 'barracks', cost: { metal: 100, oil: 20, money: 60 }, time: 9, hp: 80, speed: 62, armor: 0, sight: 8, r: 6, pop: 1, body: 'at', tech: 'at_inf',
    w: { type: 'ap', dmg: 45, cd: 1.8, range: 6, proj: 'rocket', sfx: 'rocket' },
    desc: 'Raketenwerfer mit hohem Schaden gegen Fahrzeuge. Schwach gegen Infanterie.' },
  sniper: { name: 'Scharfschütze', cls: 'inf', from: 'barracks', cost: { metal: 150, oil: 0, money: 120 }, time: 12, hp: 60, speed: 60, armor: 0, sight: 12, r: 6, pop: 1, body: 'sniper', tech: 'sniper',
    w: { type: 'sniper', dmg: 55, cd: 2.6, range: 11, proj: 'sniper', sfx: 'sniper' },
    desc: 'Enorme Reichweite und hoher Einzelschaden gegen Infanterie, aber langsame Feuerrate.' },
  medic: { name: 'Sanitäter', cls: 'inf', from: 'barracks', cost: { metal: 70, oil: 0, money: 60 }, time: 8, hp: 70, speed: 75, armor: 0, sight: 8, r: 6, pop: 1, body: 'medic', heal: 12,
    desc: 'Heilt verbündete Infanterie in der Nähe. Greift nicht an.' },
  jeep: { name: 'Leichter Jeep', cls: 'veh', from: 'factory', cost: { metal: 100, oil: 30, money: 50 }, time: 8, hp: 170, speed: 150, armor: 0.1, sight: 11, r: 11, pop: 2, body: 'jeep', turn: 7,
    w: { type: 'bullet', dmg: 6, cd: 0.25, range: 5, proj: 'bullet', sfx: 'mg' },
    desc: 'Sehr schnell und günstig. Ideal zur Aufklärung und für Überfälle.' },
  apc: { name: 'Schützenpanzer', cls: 'veh', from: 'factory', cost: { metal: 200, oil: 40, money: 100 }, time: 12, hp: 380, speed: 100, armor: 0.3, sight: 9, r: 13, pop: 2, body: 'apc', cap: 5, turn: 5,
    w: { type: 'bullet', dmg: 7, cd: 0.25, range: 5.5, proj: 'bullet', sfx: 'mg' },
    desc: 'Transportiert bis zu 5 Infanteristen (Rechtsklick auf Transporter). Bekämpft Infanterie.' },
  medium: { name: 'Kampfpanzer', cls: 'veh', from: 'factory', cost: { metal: 300, oil: 60, money: 150 }, time: 16, hp: 560, speed: 70, armor: 0.35, sight: 9, r: 14, pop: 3, body: 'medium', turret: true, turn: 3.5,
    w: { type: 'shell', dmg: 40, cd: 1.6, range: 7, proj: 'shell', sfx: 'cannon', splash: 0.6 },
    desc: 'Gepanzert mit starker Kanone. Effektiv gegen Fahrzeuge und Gebäude.' },
  heavy: { name: 'Schwerer Panzer', cls: 'veh', from: 'factory', cost: { metal: 550, oil: 120, money: 350 }, time: 26, hp: 1150, speed: 50, armor: 0.5, sight: 9, r: 16, pop: 4, body: 'heavy', turret: true, tech: 'heavy', turn: 2.6,
    w: { type: 'shell', dmg: 80, cd: 1.8, range: 8, proj: 'shell', sfx: 'cannon_heavy', splash: 0.9 },
    desc: 'Extrem robust und schlagkräftig, aber teuer und langsam.' },
  artillery: { name: 'Artillerie', cls: 'veh', from: 'factory', cost: { metal: 400, oil: 80, money: 250 }, time: 22, hp: 260, speed: 45, armor: 0.1, sight: 8, r: 13, pop: 3, body: 'artillery', turret: true, tech: 'artillery', turn: 2.5,
    w: { type: 'art', dmg: 70, cd: 3.5, range: 15, proj: 'artillery', sfx: 'art', splash: 2.2 },
    desc: 'Riesige Reichweite und Flächenschaden. Benötigt Sichtkontakt, im Nahkampf wehrlos.' },
  scout_heli: { name: 'Aufklärungshubschrauber', cls: 'air', from: 'airfield', cost: { metal: 180, oil: 90, money: 150 }, time: 16, hp: 220, speed: 155, armor: 0.1, sight: 15, r: 12, pop: 2, body: 'helicopter', turn: 5, fuel: 120,
    w: { type: 'bullet', dmg: 7, cd: 0.4, range: 6, proj: 'bullet', sfx: 'mg', targets: ['inf', 'veh', 'bld', 'air'] },
    desc: 'Schneller Aufklärer mit großer Sichtweite und leichter Bewaffnung.' },
  attack_heli: { name: 'Kampfhubschrauber', cls: 'air', from: 'airfield', cost: { metal: 320, oil: 140, money: 260 }, time: 22, hp: 420, speed: 125, armor: 0.25, sight: 10, r: 14, pop: 3, body: 'helicopter', turn: 4, fuel: 120,
    w: { type: 'bullet', dmg: 18, cd: 0.45, range: 7, proj: 'bullet', sfx: 'mg', targets: ['inf', 'veh', 'bld', 'air'] },
    secondary: { type: 'ap', dmg: 35, cd: 2.5, range: 7, proj: 'rocket', sfx: 'rocket', targets: ['inf', 'veh', 'bld', 'air'] },
    desc: 'Kampfhubschrauber mit Bordkanone und Raketen gegen Boden- und Luftziele.' },
  heavy_heli: { name: 'Schwerer Kampfhubschrauber', cls: 'air', from: 'airfield', cost: { metal: 500, oil: 200, money: 400 }, time: 30, hp: 650, speed: 100, armor: 0.35, sight: 10, r: 16, pop: 4, body: 'helicopter', turn: 3, fuel: 120, ammo: 12,
    w: { type: 'ap', dmg: 65, cd: 1.8, range: 8, proj: 'rocket', sfx: 'rocket', targets: ['inf', 'veh', 'bld', 'air'] },
    desc: 'Schwer bewaffneter Panzerjäger. Munition wird am Flugplatz ergänzt.' },
  medic_heli: { name: 'Sanitätshubschrauber', cls: 'air', from: 'airfield', cost: { metal: 230, oil: 100, money: 200 }, time: 20, hp: 300, speed: 130, armor: 0.1, sight: 9, r: 14, pop: 3, body: 'helicopter', turn: 4, fuel: 120, cap: 3, heal: 15,
    desc: 'Heilt Infanterie und transportiert bis zu drei Soldaten.' },
  aa_infantry: { name: 'Flugabwehrsoldat', cls: 'inf', from: 'barracks', cost: { metal: 110, oil: 20, money: 80 }, time: 10, hp: 80, speed: 60, armor: 0, sight: 10, r: 6, pop: 1, body: 'at',
    w: { type: 'missile', dmg: 32, cd: 1.5, range: 8, proj: 'rocket', sfx: 'rocket', targets: ['air'] },
    desc: 'Tragbare Raketenabwehr gegen Luftfahrzeuge.' },
  aa_vehicle: { name: 'Mobile Flugabwehr', cls: 'veh', from: 'factory', cost: { metal: 270, oil: 70, money: 180 }, time: 16, hp: 380, speed: 85, armor: 0.25, sight: 11, r: 13, pop: 2, body: 'apc', turn: 5,
    w: { type: 'flak', dmg: 16, cd: 0.35, range: 9, proj: 'bullet', sfx: 'mg', targets: ['air'] },
    desc: 'Mobiles Flugabwehrfahrzeug gegen Luftziele.' }
};
const PROD_LISTS = {
  hq: ['worker'],
  barracks: ['rifle', 'mg', 'at', 'sniper', 'medic', 'aa_infantry'],
  factory: ['jeep', 'apc', 'medium', 'heavy', 'artillery', 'aa_vehicle'],
  airfield: ['scout_heli', 'attack_heli', 'heavy_heli', 'medic_heli'],
  ammo_factory: ['shells']
};
const AMMO_PRODUCTS = {
  shells: { name: 'Artilleriegranaten ×8', from: 'ammo_factory', cost: { metal: 60, oil: 0, money: 30 }, time: 12, amount: 8, desc: 'Munition für die Artilleriestellung.' }
};
function productDef(type) { return UNITS[type] || AMMO_PRODUCTS[type]; }

const TECHS = {
  weapons1: { name: 'Waffen I', branch: 'Waffen', cost: { metal: 200, oil: 50, money: 250 }, time: 30, desc: '+15 % Schaden aller Einheiten und Türme.', mod: { dmg: 0.15 } },
  weapons2: { name: 'Waffen II', branch: 'Waffen', cost: { metal: 400, oil: 100, money: 500 }, time: 45, req: 'weapons1', desc: 'Weitere +15 % Schaden.', mod: { dmg: 0.15 } },
  weapons3: { name: 'Waffen III', branch: 'Waffen', cost: { metal: 700, oil: 200, money: 900 }, time: 60, req: 'weapons2', desc: 'Weitere +20 % Schaden.', mod: { dmg: 0.2 } },
  armor1: { name: 'Panzerung I', branch: 'Panzerung', cost: { metal: 200, oil: 50, money: 250 }, time: 30, desc: 'Einheiten erleiden 6 % weniger Schaden.', mod: { armor: 0.06 } },
  armor2: { name: 'Panzerung II', branch: 'Panzerung', cost: { metal: 450, oil: 100, money: 500 }, time: 45, req: 'armor1', desc: 'Weitere 6 % Schadensreduktion.', mod: { armor: 0.06 } },
  armor3: { name: 'Panzerung III', branch: 'Panzerung', cost: { metal: 750, oil: 200, money: 900 }, time: 60, req: 'armor2', desc: 'Weitere 8 % Schadensreduktion.', mod: { armor: 0.08 } },
  prod1: { name: 'Schnellproduktion I', branch: 'Produktion', cost: { metal: 250, oil: 0, money: 300 }, time: 35, desc: 'Produktions- und Bauzeiten -12 %.', mod: { prod: 0.12 } },
  prod2: { name: 'Schnellproduktion II', branch: 'Produktion', cost: { metal: 500, oil: 50, money: 600 }, time: 50, req: 'prod1', desc: 'Weitere -12 % Produktions- und Bauzeit.', mod: { prod: 0.12 } },
  logistics1: { name: 'Logistik I', branch: 'Produktion', cost: { metal: 300, oil: 0, money: 400 }, time: 40, req: 'prod1', desc: '+50 Einheitenplätze (Limit 150).', mod: { pop: 50 } },
  logistics2: { name: 'Logistik II', branch: 'Produktion', cost: { metal: 600, oil: 50, money: 800 }, time: 55, req: 'logistics1', desc: 'Weitere +50 Einheitenplätze (Limit 200).', mod: { pop: 50 } },
  eco1: { name: 'Effiziente Förderung I', branch: 'Wirtschaft', cost: { metal: 250, oil: 0, money: 300 }, time: 35, desc: '+25 % Ressourcenförderung und Sammler-Kapazität.', mod: { eco: 0.25 } },
  eco2: { name: 'Effiziente Förderung II', branch: 'Wirtschaft', cost: { metal: 500, oil: 50, money: 600 }, time: 50, req: 'eco1', desc: 'Weitere +25 % Förderung.', mod: { eco: 0.25 } },
  at_inf: { name: 'Panzerabwehr-Training', branch: 'Freischaltung', cost: { metal: 150, oil: 30, money: 200 }, time: 25, desc: 'Schaltet den Panzerabwehrsoldaten frei.', unlocks: 'at' },
  sniper: { name: 'Scharfschützen-Ausbildung', branch: 'Freischaltung', cost: { metal: 250, oil: 0, money: 300 }, time: 35, req: 'at_inf', desc: 'Schaltet den Scharfschützen frei.', unlocks: 'sniper' },
  heavy: { name: 'Schwere Panzer', branch: 'Freischaltung', cost: { metal: 500, oil: 150, money: 500 }, time: 50, req: 'armor1', desc: 'Schaltet den Schweren Kampfpanzer frei.', unlocks: 'heavy' },
  artillery: { name: 'Artillerie-Programm', branch: 'Freischaltung', cost: { metal: 450, oil: 100, money: 450 }, time: 45, req: 'weapons1', desc: 'Schaltet die Artillerie frei.', unlocks: 'artillery' },
  fortify: { name: 'Befestigungen', branch: 'Gebäude', cost: { metal: 300, oil: 50, money: 350 }, time: 40, req: 'armor1', desc: 'Schaltet den Kanonenturm frei.', unlocks: 'turret_cannon' },
  bldhp: { name: 'Verstärkte Bauweise', branch: 'Gebäude', cost: { metal: 400, oil: 0, money: 500 }, time: 45, req: 'fortify', desc: 'Alle Gebäude erhalten +30 % Lebenspunkte.', mod: { bhp: 0.3 } },
  military_tactics: { name: 'Militärtaktik', branch: 'Waffen', cost: { metal: 300, oil: 80, money: 350 }, time: 35, building: 'military_hq', desc: '+10 % Waffenschaden. Benötigt ein militärisches Hauptquartier.', mod: { dmg: 0.1 } },
  air_defense: { name: 'Flugabwehr-Optimierung', branch: 'Gebäude', cost: { metal: 250, oil: 60, money: 300 }, time: 30, building: 'military_hq', desc: '+25 % Schaden der Luftabwehrstellung und Raketenabwehr.' }
};
const TECH_BRANCHES = ['Waffen', 'Panzerung', 'Produktion', 'Wirtschaft', 'Freischaltung', 'Gebäude'];

/* KI-Schwierigkeitsgrade und Entscheidungsparameter */
const DIFFICULTY = {
  veryEasy: { name: 'Sehr leicht', think: 5.5, workers: 2, mines: 1, firstAttack: 600, interval: 360, armyMin: 4, armyGrow: 0, research: false, defenses: 0, expand: false, maxBarracks: 1, maxFactory: 1, maxArmy: 7, maxVehicles: 1 },
  easy:   { name: 'Leicht', think: 4.0, workers: 2, mines: 1, firstAttack: 420, interval: 260, armyMin: 7, armyGrow: 2, research: false, defenses: 0, expand: false, maxBarracks: 1, maxFactory: 1, militaryProductionRate: 0.7 },
  medium: { name: 'Mittel', think: 2.5, workers: 3, mines: 2, firstAttack: 300, interval: 170, armyMin: 11, armyGrow: 3, research: true, defenses: 2, expand: true, maxBarracks: 1, maxFactory: 1 },
  hard:   { name: 'Schwer', think: 1.4, workers: 5, mines: 3, firstAttack: 210, interval: 110, armyMin: 14, armyGrow: 4, research: true, defenses: 4, expand: true, maxBarracks: 2, maxFactory: 2 },
  veryHard: { name: 'Sehr schwer', think: 0.8, workers: 7, mines: 4, firstAttack: 120, interval: 65, armyMin: 9, armyGrow: 2, research: true, defenses: 4, expand: true, maxBarracks: 3, maxFactory: 3 }
};

const MAP_SIZES = { small: 64, medium: 96, large: 128 };
const RESOURCE_LEVELS = {
  1: { name: 'Sehr wenige', count: 0.3, amount: 0.25 },
  2: { name: 'Wenige', count: 0.6, amount: 0.5 },
  3: { name: 'Normal', count: 1, amount: 1 },
  4: { name: 'Viele', count: 1.5, amount: 2.5 },
  5: { name: 'Sehr viele', count: 2, amount: 2.5, unlimited: true }
};
const START_FRACS = [[0.17, 0.17], [0.83, 0.83], [0.83, 0.17], [0.17, 0.83]];
const START_NAMES = ['Nordwest', 'Südost', 'Nordost', 'Südwest'];

/* Kampagne */
const MISSIONS = [
  { id: 'm1', name: 'Mission 1: Brückenkopf', size: 'small', seed: 1101, difficulty: 'easy', enemies: 1, startIndex: 0,
    briefing: 'Kommandant, wir haben einen kleinen Brückenkopf errichtet. Baut eine Metallmine, eine Kaserne und bildet 6 Soldaten aus. Danach zerstört den feindlichen Außenposten im Südosten.',
    startRes: { metal: 900, oil: 200, money: 700 }, objectives: [
      { t: 'build', what: 'mine', n: 1, label: 'Metallmine bauen' },
      { t: 'build', what: 'barracks', n: 1, label: 'Kaserne bauen' },
      { t: 'train', what: 'rifle', n: 6, label: '6 Soldaten ausbilden' },
      { t: 'destroyHQ', label: 'Feindliche Kommandozentrale zerstören' }] },
  { id: 'm2', name: 'Mission 2: Rohstoffe', size: 'small', seed: 2202, difficulty: 'easy', enemies: 1, startIndex: 2,
    briefing: 'Unsere Reserven sind knapp. Sichert Öl und Metall, errichtet eine Panzerfabrik und zerstört dann die feindliche Basis.',
    startRes: { metal: 800, oil: 150, money: 600 }, objectives: [
      { t: 'metal', n: 2500, label: '2500 Metall sammeln' },
      { t: 'build', what: 'refinery', n: 1, label: 'Ölraffinerie bauen' },
      { t: 'build', what: 'factory', n: 1, label: 'Panzerfabrik bauen' },
      { t: 'destroyHQ', label: 'Feindliche Kommandozentrale zerstören' }] },
  { id: 'm3', name: 'Mission 3: Standhalten', size: 'medium', seed: 3303, difficulty: 'medium', enemies: 1, startIndex: 1,
    briefing: 'Der Feind greift früh und hart an. Befestigt Eure Basis, haltet 8 Minuten durch und schlagt dann zurück.',
    startRes: { metal: 1000, oil: 300, money: 800 }, aiOverride: { firstAttack: 150, interval: 120, armyMin: 8 }, objectives: [
      { t: 'build', what: 'turret_mg', n: 2, label: '2 MG-Türme bauen' },
      { t: 'survive', sec: 480, label: '8 Minuten überleben' },
      { t: 'destroyHQ', label: 'Feindliche Kommandozentrale zerstören' }] },
  { id: 'm4', name: 'Mission 4: Stahlfront', size: 'medium', seed: 4404, difficulty: 'medium', enemies: 1, startIndex: 3,
    briefing: 'Das Oberkommando verlangt Panzer. Erforscht Waffen I, stellt 4 Kampfpanzer auf und zerschlagt den Gegner.',
    startRes: { metal: 1200, oil: 400, money: 1000 }, objectives: [
      { t: 'research', id: 'weapons1', label: 'Waffen I erforschen' },
      { t: 'train', what: 'medium', n: 4, label: '4 Kampfpanzer bauen' },
      { t: 'destroyHQ', label: 'Feindliche Kommandozentrale zerstören' }] },
  { id: 'm5', name: 'Mission 5: Entscheidungsschlacht', size: 'large', seed: 5505, difficulty: 'hard', enemies: 1, startIndex: 0,
    briefing: 'Der Feind hat seine gesamte Macht gesammelt. Dies ist die letzte Schlacht. Vernichtet seine Kommandozentrale!',
    startRes: { metal: 1500, oil: 500, money: 1200 }, objectives: [
      { t: 'kills', n: 40, label: '40 feindliche Einheiten vernichten' },
      { t: 'destroyHQ', label: 'Feindliche Kommandozentrale zerstören' }] }
];

/* Überlebensmodus: Welleneinheiten nach Mindestwelle */
const WAVE_UNITS = [
  { t: 'rifle', min: 1, w: 5 }, { t: 'mg', min: 2, w: 3 }, { t: 'jeep', min: 3, w: 3 }, { t: 'at', min: 4, w: 2 },
  { t: 'medium', min: 5, w: 3 }, { t: 'apc', min: 6, w: 2 }, { t: 'sniper', min: 7, w: 2 }, { t: 'heavy', min: 8, w: 2 }, { t: 'artillery', min: 9, w: 2 }
];

function costStr(c) {
  const p = [];
  if (c.metal) p.push(c.metal + 'M');
  if (c.oil) p.push(c.oil + 'Ö');
  if (c.money) p.push(c.money + '$');
  return p.join(' · ') || 'kostenlos';
}
