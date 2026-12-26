import type { Lied, Noot } from './liedjes';

/** Waar de tonen heen gaan. `over` is hoeveel seconden later ze moeten klinken. */
export interface Klankbord {
  aan: (toets: number, kracht: number, over?: number) => void;
  uit: (toets: number, over?: number) => void;
  stil: () => void;
}

/** `voor`: de piano speelt het voor. `mee`: jij speelt de melodie, en de piano wacht op je. */
export type Speelwijze = 'voor' | 'mee';

/** Zoveel vooruit gaan tonen naar het geluid, zodat de maat klopt als het beeld hapert. */
const VOORUIT_S = 0.12;
const KRACHT = { melodie: 0.62, begeleiding: 0.36 } as const;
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
  /** Bij meespelen: hoeveel van de melodie je al hebt, van 0 tot 1. */
  deel: number;
}

/** Alles wat er op de toetsen gebeurt, van jou en van een liedje. Weet niets van beeld, plek of geluidskaart. */
export function maakPianist(klank: Klankbord, bijKlaar: (lied: Lied, hoe: Speelwijze) => void = () => {}) {
  const eigen = new Set<number>();
  const rol = maakRol(klank);
  let [lied, hoe, stap]: [Lied | null, Speelwijze, number] = [null, 'voor', 0];
  let melodie: readonly Noot[] = [];

  function stopLied() {
    rol.wis();
    lied = null;
  }
  function klaar() {
    const [af, wijze] = [lied!, hoe];
    lied = null;
    bijKlaar(af, wijze);
  }
  /** Goed gespeeld: de begeleiding tot aan de volgende toon klinkt mee. Een ander octaaf is ook goed. */
  function volgStap(toets: number) {
    const nu = melodie[stap];
    if (!lied || hoe !== 'mee' || !nu || toets % 12 !== nu.toets % 12) return;
    const tot = melodie[stap + 1]?.begin ?? Infinity;
    // Op de eerste toon komt ook mee wat ervoor stond.
    const van = stap === 0 ? -Infinity : nu.begin;
    rol.voeg(lied.noten.filter(({ hand, begin }) => hand === 'begeleiding' && begin >= van && begin < tot), nu.begin);
    stap += 1;
    if (stap === melodie.length) klaar();
  }

  return {
    druk(toets: number, kracht = 0.7) {
      if (eigen.has(toets)) return;
      eigen.add(toets);
      // Zelf spelen terwijl er iets wordt voorgespeeld mag gewoon: samen spelen.
      klank.aan(toets, kracht);
      volgStap(toets);
    },
    los: (toets: number) => void (eigen.delete(toets) && klank.uit(toets)),
    losAlles() {
      eigen.clear();
      rol.wis();
      if (hoe === 'voor') lied = null;
      klank.stil();
    },
    speel(nieuw: Lied, wijze: Speelwijze) {
      stopLied();
      [lied, hoe, stap] = [nieuw, wijze, 0];
      melodie = nieuw.noten.filter(({ hand }) => hand === 'melodie');
      // Een kleine adem voor de eerste toon.
      if (wijze === 'voor') rol.voeg(nieuw.noten, -0.5);
    },
    stopLied,
    ververs(sec: number) {
      const bezig = rol.ververs(sec);
      if (!bezig && lied && hoe === 'voor') klaar();
    },
    diep: (): number[] => [...new Set([...eigen, ...rol.diep()])].sort((a, b) => a - b),
    /** De toets die je nu mag indrukken. */
    volgende: (): number | null => (lied && hoe === 'mee' ? (melodie[stap]?.toets ?? null) : null),
    /** De komende tonen van de melodie, om het toetsenbord goed te leggen. */
    straks: (aantal: number): number[] =>
      lied && hoe === 'mee' ? melodie.slice(stap, stap + aantal).map(({ toets }) => toets) : [],
    lied: (): Liedstand | null => lied && { id: lied.id, naam: lied.naam, hoe, deel: hoe === 'mee' ? stap / melodie.length : 0 },
  };
}

export type Pianist = ReturnType<typeof maakPianist>;
