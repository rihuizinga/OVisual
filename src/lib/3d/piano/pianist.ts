import { melodieVan, type Lied, type Noot } from './liedjes';
import { maakTempo, type Woord } from './tempo';

/** Waar de tonen heen gaan. `over` is hoeveel seconden later ze moeten klinken. */
export interface Klankbord {
  aan: (toets: number, kracht: number, over?: number) => void;
  uit: (toets: number, over?: number) => void;
  stil: () => void;
}

/** `voor`: de piano speelt het voor. `mee`: jij speelt de melodie, op het tempo van het liedje. */
export type Speelwijze = 'voor' | 'mee';

/** Zoveel vooruit gaan tonen naar het geluid, zodat de maat klopt als het beeld hapert. */
const VOORUIT_S = 0.12;
/** Zoveel vooruit krijgt de rol de begeleiding; de rest blijft liggen voor als je even weggaat. */
const KLAAR_S = 0.4;
/** Een kleine adem voor de eerste toon van een voorgespeeld liedje. */
const ADEM_S = 0.5;
const KRACHT = { melodie: 0.7, begeleiding: 0.42 } as const;
/** Een toon stopt net voor de volgende, anders hoor je bij herhaling geen nieuwe aanslag. */
const LOS_S = 0.03;

interface Klinkend {
  toets: number;
  begin: number;
  eind: number;
}

/** Speelt losse noten op tijd: het geluid iets vooruit, de toetsen precies als het klinkt. */
function maakRol(klank: Klankbord) {
  let [tijd, wacht, klinkt]: [number, Noot[], Klinkend[]] = [0, [], []];
  return {
    /** Voegt noten toe die vanaf nu beginnen; `af` is het moment in het liedje dat nu is. */
    voeg(noten: readonly Noot[], af: number) {
      wacht.push(...noten.map((noot) => ({ ...noot, begin: noot.begin - af + tijd })));
      wacht.sort((a, b) => a.begin - b.begin);
    },
    ververs(sec: number): boolean {
      tijd += sec;
      while (wacht[0] && wacht[0].begin <= tijd + VOORUIT_S) {
        const { toets, begin, duur, hand } = wacht.shift()!;
        const eind = begin + Math.max(0.05, duur - LOS_S);
        klank.aan(toets, KRACHT[hand], Math.max(0, begin - tijd));
        klinkt.push({ toets, begin, eind });
      }
      klinkt = klinkt.filter(({ toets, eind }) => {
        if (eind > tijd) return true;
        klank.uit(toets);
        return false;
      });
      return wacht.length > 0 || klinkt.length > 0;
    },
    diep: () => klinkt.filter(({ begin }) => begin <= tijd).map(({ toets }) => toets),
    wis() {
      klinkt.forEach(({ toets }) => klank.uit(toets));
      [tijd, wacht, klinkt] = [0, [], []];
    },
  };
}

export interface Liedstand {
  id: string;
  naam: string;
  hoe: Speelwijze;
  /** Bij zelf spelen loopt de tijd pas na jouw eerste noot. */
  loopt: boolean;
  /** Bij zelf spelen per noot van de melodie: `.` moet nog, `r` was raak, `g` is gemist. */
  uitslag: string;
  woord: Woord | null;
}

/** Hoeveel noten van de melodie op tijd waren. */
export interface Score {
  raak: number;
  van: number;
}

interface Bezig {
  lied: Lied;
  /** Alleen als je zelf speelt. */
  tempo: ReturnType<typeof maakTempo> | null;
  /** Wat de piano er nog bij moet spelen. */
  bij: Noot[];
  /** Waar het voorgespeelde liedje is, in seconden. */
  nu: number;
}

function zetKlaar(lied: Lied, hoe: Speelwijze): Bezig {
  const tempo = hoe === 'mee' ? maakTempo(melodieVan(lied)) : null;
  return { lied, tempo, bij: tempo ? lied.noten.filter(({ hand }) => hand === 'begeleiding') : [], nu: -ADEM_S };
}

function standVan({ lied: { id, naam }, tempo }: Bezig): Liedstand {
  if (!tempo) return { id, naam, hoe: 'voor', loopt: true, uitslag: '', woord: null };
  return { id, naam, hoe: 'mee', loopt: tempo.loopt(), uitslag: tempo.uitslag(), woord: tempo.woord() };
}

/** Alles wat er op de toetsen gebeurt, van jou en van een liedje. Weet niets van beeld, plek of geluidskaart. */
export function maakPianist(klank: Klankbord, bijKlaar: (lied: Lied, score: Score | null) => void = () => {}) {
  /** Welke toets jij vasthoudt, en welke er klinkt: zat je er net naast, dan hoor je de goede. */
  const eigen = new Map<number, number>();
  const rol = maakRol(klank);
  let bezig: Bezig | null = null;

  function stopLied() {
    rol.wis();
    bezig = null;
  }
  function klaar({ lied, tempo }: Bezig) {
    bezig = null;
    bijKlaar(lied, tempo && { raak: tempo.raak(), van: tempo.uitslag().length });
  }
  /** De begeleiding loopt gewoon door, ook als jij een noot mist. */
  function begeleid({ tempo, bij }: Bezig) {
    if (!tempo?.loopt()) return;
    while (bij[0] && bij[0].begin <= tempo.nu() + KLAAR_S) rol.voeg([bij.shift()!], tempo.nu());
  }

  return {
    druk(toets: number, kracht = 0.7) {
      if (eigen.has(toets)) return;
      // Zelf spelen terwijl er iets wordt voorgespeeld mag gewoon: samen spelen.
      const klinkt = bezig?.tempo?.druk(toets) ?? toets;
      eigen.set(toets, klinkt);
      klank.aan(klinkt, kracht);
    },
    los(toets: number) {
      const klinkt = eigen.get(toets);
      eigen.delete(toets);
      if (klinkt !== undefined && ![...eigen.values()].includes(klinkt)) klank.uit(klinkt);
    },
    losAlles() {
      eigen.clear();
      rol.wis();
      klank.stil();
      if (!bezig?.tempo) return void (bezig = null);
      bezig.tempo.wacht();
      const vanaf = bezig.tempo.nu();
      bezig.bij = bezig.bij.filter(({ begin }) => begin >= vanaf);
    },
    speel(lied: Lied, hoe: Speelwijze) {
      stopLied();
      bezig = zetKlaar(lied, hoe);
      if (hoe === 'voor') rol.voeg(lied.noten, -ADEM_S);
    },
    stopLied,
    ververs(sec: number) {
      if (bezig) {
        begeleid(bezig);
        bezig.tempo?.ververs(sec);
        bezig.nu += sec;
      }
      const klinkt = rol.ververs(sec);
      if (bezig && !klinkt && (bezig.tempo?.nu() ?? Infinity) >= bezig.lied.duur) klaar(bezig);
    },
    diep: (): number[] => [...new Set([...eigen.values(), ...rol.diep()])].sort((a, b) => a - b),
    /** De toets die je nu mag indrukken. */
    volgende: (): number | null => bezig?.tempo?.volgende()?.toets ?? null,
    /** Waar het liedje nu is, in seconden; voor de noten die naar beneden glijden. */
    nu: () => (bezig ? bezig.tempo?.nu() ?? bezig.nu : 0),
    lied: (): Liedstand | null => bezig && standVan(bezig),
    /** Speel je zelf, en gaat het de laatste tijd vooral mis? */
    slecht: () => bezig?.tempo?.slecht() ?? false,
  };
}

export type Pianist = ReturnType<typeof maakPianist>;
