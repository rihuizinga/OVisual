import { bakBij } from '../plan/bakken';
import { bijToilet } from '../plan/toilet';
import type { Omtrek, Stoelplek, Treinplan } from '../plan/typen';
import type { Punt3 } from '../vorm/bouwer';

export interface Coupebak {
  punt: Punt3;
  maat: readonly [lang: number, breed: number, hoog: number];
  vloer: number;
  /** Zoveel stukjes afval passen erin. */
  ruimte: number;
}

interface AanWand {
  punt: Punt3;
  kant: 1 | -1;
  vloer: number;
}

/** Klaptafeltje op de rug van de stoel voor je. */
export interface Klaptafel {
  scharnier: Punt3;
  kijk: 1 | -1;
  vloer: number;
  /** Nummer van de stoel waar je dit tafeltje gebruikt: die erachter. */
  stoel: number;
}

/** Hoort bij één stoel, met het nummer uit de indeling. */
interface BijStoel extends AanWand {
  stoel: number;
}

/** Je telefoon ligt tijdens het laden op de armleuning aan de wandkant. */
export interface Stopcontact extends BijStoel {
  telefoon: Punt3;
}

export interface Deurknop extends AanWand {
  /** Nummer van de deur die hij opent, geteld over de hele trein. */
  deur: number;
  buiten: boolean;
}

/** Waar in de coupés en op de balkons alles zit wat je kunt gebruiken, in meters vanaf de neus van de trein. */
export interface Coupeplekken {
  bakken: Coupebak[];
  klaptafels: Klaptafel[];
  leeslampjes: BijStoel[];
  stopcontacten: Stopcontact[];
  noodremmen: AanWand[];
  hamers: AanWand[];
  deurknoppen: Deurknop[];
}

const KANTEN = [-1, 1] as const;
const MET_STOPCONTACT = /^(icng|virm|ddz|sng)/;
const MET_LEESLAMP = /^(icng|virm|ddz|icm)/;
/** Eén hamer per zoveel ramen. */
const HAMER_OM = 4;

function bakkenVan({ tafels, prullenbakken, stoelen }: Treinplan): Coupebak[] {
  return [
    ...tafels.map((tafel): Coupebak => {
      const { langs, opzij, hoogte, maat } = bakBij(tafel, { stoelen });
      return { punt: [langs, hoogte, opzij], maat, vloer: tafel.hoogte - 0.7, ruimte: 6 };
    }),
    ...prullenbakken.map(({ langs, opzij, hoogte, maat }): Coupebak =>
      ({ punt: [langs, hoogte, opzij], maat, vloer: hoogte - 0.45, ruimte: 20 })),
  ];
}

function klaptafelsVan({ stoelen }: Treinplan): Klaptafel[] {
  return stoelen.flatMap(({ langs, opzij, hoogte, kijk }) => {
    const richting = kijk[0] > 0 ? 1 : -1;
    const erachter = stoelen.findIndex((ander) => {
      const ver = (langs - ander.langs) * richting;
      return ander.kijk[0] === kijk[0] && ander.hoogte === hoogte && Math.abs(ander.opzij - opzij) < 0.05 && ver > 0.6 && ver < 1.15;
    });
    if (erachter < 0) return [];
    return [{ scharnier: [langs - richting * 0.29, hoogte + 0.68, opzij], kijk: richting, vloer: hoogte, stoel: erachter }];
  });
}

/** Stoelen bij het raam: daar horen een lampje en een stopcontact bij. */
const raamstoelen = ({ stoelen }: Treinplan) => stoelen.map((stoel, nr) => ({ ...stoel, nr })).filter((stoel) =>
  !stoelen.some(({ langs, opzij, hoogte }) =>
    langs === stoel.langs && hoogte === stoel.hoogte && opzij * stoel.opzij > 0 && Math.abs(opzij) > Math.abs(stoel.opzij)));

function bijRaamstoelen(plan: Treinplan, omtrek: Omtrek, beeld: string): Pick<Coupeplekken, 'leeslampjes' | 'stopcontacten'> {
  const stoelen = raamstoelen(plan);
  const aan = ({ opzij }: Stoelplek) => (opzij > 0 ? 1 : -1);
  const leeslampjes = stoelen.flatMap((stoel): BijStoel[] => {
    const { langs, hoogte } = stoel;
    const rek = plan.rekken.find((een) =>
      een.kant === aan(stoel) && een.van < langs && een.tot > langs && een.hoogte > hoogte + 1.2 && een.hoogte < hoogte + 2.3);
    if (!rek) return [];
    const wand = omtrek.breedte(langs, rek.hoogte + 0.05) - rek.diep + 0.09;
    const punt = [langs + stoel.kijk[0] * 0.1, rek.hoogte - 0.016, aan(stoel) * wand] as const;
    return [{ punt, kant: aan(stoel), vloer: hoogte, stoel: stoel.nr }];
  });
  const stopcontacten = stoelen.map((stoel): Stopcontact => {
    const [langs, hoogte, kant] = [stoel.langs + stoel.kijk[0] * 0.25, stoel.hoogte + 0.56, aan(stoel)] as const;
    const telefoon = [stoel.langs + stoel.kijk[0] * 0.05, stoel.hoogte + 0.643, stoel.opzij + kant * 0.2] as const;
    return { punt: [langs, hoogte, kant * (omtrek.breedte(langs, hoogte) - 0.012)], kant, vloer: stoel.hoogte, telefoon, stoel: stoel.nr };
  });
  return { leeslampjes: MET_LEESLAMP.test(beeld) ? leeslampjes : [], stopcontacten: MET_STOPCONTACT.test(beeld) ? stopcontacten : [] };
}

/** Een stuk wand naast de deur waar geen raam of toilet zit. */
function naastDeur(plan: Treinplan, { van, tot }: { van: number; tot: number }, kant: 1 | -1, ver: number): number | null {
  const vrij = (langs: number) => !plan.ramen.some((raam) => raam.van < langs + 0.1 && raam.tot > langs - 0.1)
    && !bijToilet(plan, kant, langs - 0.08, langs + 0.08, plan.instap);
  return [tot + ver, van - ver].find(vrij) ?? null;
}

function bijDeuren(plan: Treinplan, omtrek: Omtrek, buitenkant: (langs: number, hoogte: number) => number) {
  const deurknoppen: Deurknop[] = [];
  const noodremmen: AanWand[] = [];
  for (const [nummer, deur] of plan.deuren.entries()) {
    for (const kant of KANTEN) {
      const [langs, vloer] = [naastDeur(plan, deur, kant, 0.12), deur.onder];
      if (langs === null) continue;
      const hoogte = vloer + 1.1;
      deurknoppen.push(
        { punt: [langs, hoogte, kant * (omtrek.breedte(langs, hoogte) - 0.015)], kant, vloer, deur: nummer, buiten: false },
        { punt: [langs, hoogte, kant * (buitenkant(langs, hoogte) + 0.008)], kant, vloer, deur: nummer, buiten: true },
      );
      if (kant > 0) continue;
      // Hoog genoeg om de gele sticker naast de deur vrij te laten.
      const hoog = vloer + 1.76;
      noodremmen.push({ punt: [langs, hoog, kant * (omtrek.breedte(langs, hoog) - 0.02)], kant, vloer });
    }
  }
  return { deurknoppen, noodremmen };
}

function hamersVan(plan: Treinplan, omtrek: Omtrek): AanWand[] {
  return plan.ramen.filter((_, i) => i % HAMER_OM === 1).flatMap(({ van, boven }, i) => {
    const [kant, langs] = [KANTEN[i % 2]!, van - 0.11];
    // Onder het bagagerek, anders zie je hem niet hangen.
    const rek = plan.rekken.filter((een) => een.kant === kant && een.van < langs && een.tot > langs && een.hoogte > boven - 0.6);
    const hoogte = Math.min(boven - 0.1, ...rek.map((een) => een.hoogte - 0.26));
    const vloer = plan.vloeren.map((vlak) => (vlak.van < langs && vlak.tot > langs ? vlak.begin : -9))
      .filter((hoog) => hoog < hoogte - 0.9).sort((a, b) => b - a)[0];
    if (vloer === undefined || vloer < 0 || bijToilet(plan, kant, langs - 0.1, langs + 0.1, vloer)) return [];
    return [{ punt: [langs, hoogte, kant * (omtrek.breedte(langs, hoogte) - 0.02)] as const, kant, vloer }];
  });
}

export function vindCoupeplekken(
  beeld: string, plan: Treinplan, omtrek: Omtrek, buitenkant: (langs: number, hoogte: number) => number,
): Coupeplekken {
  return {
    bakken: bakkenVan(plan), klaptafels: klaptafelsVan(plan), hamers: hamersVan(plan, omtrek),
    ...bijRaamstoelen(plan, omtrek, beeld), ...bijDeuren(plan, omtrek, buitenkant),
  };
}

export const LEEG: Coupeplekken = {
  bakken: [], klaptafels: [], leeslampjes: [], stopcontacten: [], noodremmen: [], hamers: [], deurknoppen: [],
};

/** Waar een treindeel in de hele trein komt: zoveel meter na de neus, en na zoveel deuren en stoelen. */
interface Plek {
  begin: number;
  eersteDeur: number;
  eersteStoel: number;
}

/** Voegt de plekken van een volgend treindeel toe. */
export function voegSamen(eerder: Coupeplekken, deel: Coupeplekken, { begin, eersteDeur, eersteStoel }: Plek): Coupeplekken {
  const op = ([langs, hoogte, opzij]: Punt3): Punt3 => [langs + begin, hoogte, opzij];
  const schuif = <T extends { punt: Punt3 }>(lijst: T[]): T[] => lijst.map((ding) => ({ ...ding, punt: op(ding.punt) }));
  const bijStoel = <T extends { stoel: number }>(lijst: T[]) => lijst.map((ding) => ({ ...ding, stoel: ding.stoel + eersteStoel }));
  return {
    bakken: [...eerder.bakken, ...schuif(deel.bakken)],
    klaptafels: [...eerder.klaptafels, ...bijStoel(deel.klaptafels).map((tafel) => ({ ...tafel, scharnier: op(tafel.scharnier) }))],
    leeslampjes: [...eerder.leeslampjes, ...schuif(bijStoel(deel.leeslampjes))],
    stopcontacten: [
      ...eerder.stopcontacten, ...schuif(bijStoel(deel.stopcontacten)).map((een) => ({ ...een, telefoon: op(een.telefoon) })),
    ],
    noodremmen: [...eerder.noodremmen, ...schuif(deel.noodremmen)],
    hamers: [...eerder.hamers, ...schuif(deel.hamers)],
    deurknoppen: [...eerder.deurknoppen, ...schuif(deel.deurknoppen).map((knop) => ({ ...knop, deur: knop.deur + eersteDeur }))],
  };
}
