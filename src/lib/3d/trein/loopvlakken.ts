import type { Punt } from '../spoor/spoorpad';
import { PERRON_Y, SPOOR_Y } from '../spoor/wereld';
import type { Handeling, Hindernis, Plaats, Stand, Vloer, Zitplek } from '../wereld/typen';
import { vloerhoogte, type Deur, type Klasse, type Stoelplek, type Vloervlak } from './plan/typen';
import type { Uitzicht } from './plan/uitzicht';
import type { Spoorbocht } from './vorm/spoorbocht';

/** Hoogte van het perron boven het spoor. */
export const PERRON_HOOGTE = PERRON_Y - SPOOR_Y;
/** Buitenkant van de bak, en hoe ver de deurvloer daar voorbij over het perron ligt. */
export const WAND = 1.42;
const OVER_PERRON = 0.55;
/** Een stoel verder van het midden dan dit staat aan het raam. */
const RAAM_OPZIJ = 0.8;
const STUK_M = 4;
/** Zo ver van het midden staat een rolstoel op het balkon: de deur aan het perron blijft dan vrij. Een schatting. */
const ROLSTOEL_OPZIJ = 0.6;

export interface TreinZitplek extends Zitplek {
  klasse: Klasse;
  /** Plek in het gangpad naast de stoel: loop hierheen en ga dan zitten. */
  gang: Plaats;
  /** Waar je vanaf deze stoel naar buiten kijkt; weg als er alleen wand is. */
  raam?: Plaats & { diep: number };
  /** Aan het raam en niet dwars bij de deur, zoals een klapstoel. */
  fijn?: boolean;
  /** Wat je kunt doen zolang je hier zit: tafeltje, leeslampje en opladen. */
  bijStoel?: () => Handeling[];
}

export interface Loopdeel {
  vloeren: Vloer[];
  hindernissen: Hindernis[];
  zitplekken: TreinZitplek[];
  /** Waar je met een rolstoel staat, met je rug naar de dichte deur. Leeg als we de plek in deze trein niet weten. */
  rolstoelplekken: Stand[];
}

/** Alles waar je in de trein kunt lopen en zitten, in meters vanaf de neus. */
export interface Treinindeling {
  vloeren: Vloervlak[];
  deuren: Deur[];
  stoelen: Stoelplek[];
  /** Per stoel waar je naar buiten kijkt; null is alleen wand. */
  uitzicht?: (Uitzicht | null)[];
  /** Balkons met een rolstoelplek. */
  rolstoel?: { langs: number; hoogte: number }[];
  bakken: { langs: number; opzij: number; hoogte: number; maat: readonly [number, number, number] }[];
}

/** Nummers van stoelen waar iemand zit; `versie` verandert als dat er andere worden. */
export interface Bezetting {
  versie: number;
  stoelen: ReadonlySet<number>;
}

/** Rekent treinmaten om; de rechte trein is er voor wie meerijdt, de gebogen voor wie op het perron staat. */
export interface Stelsel {
  naar: (langs: number, opzij: number, hoogte: number) => Plaats;
  /** Terug: van een plek op de kaart naar een plek in de trein. */
  terug: (x: number, z: number) => { langs: number; opzij: number };
  hoek: (langs: number, kijk: readonly [number, number]) => number;
  spoorhoogte: number;
}

/** In de trein zelf: x is langs, z is opzij en y de hoogte boven het spoor. */
export const TREINSTELSEL: Stelsel = {
  naar: (langs, opzij, hoogte) => ({ x: langs, y: hoogte, z: opzij }),
  terug: (x, z) => ({ langs: x, opzij: z }),
  hoek: (_, [vooruit, zij]) => Math.atan2(vooruit, -zij),
  spoorhoogte: 0,
};

export const wereldstelsel = (bocht: Spoorbocht): Stelsel => ({
  naar: (langs, opzij, hoogte) => bocht.naarWereld({ langs, opzij, hoogte }),
  terug: (x, z) => bocht.naarTrein({ x, y: 0, z }),
  hoek: (langs, kijk) => bocht.hoek(langs, kijk),
  spoorhoogte: bocht.nul.y,
});

function omtrek({ naar }: Stelsel, van: number, tot: number, links: number, rechts: number): Punt[] {
  const stukken = Math.max(1, Math.ceil((tot - van) / STUK_M));
  const rand = (opzij: number) => Array.from({ length: stukken + 1 }, (_, i): Punt => {
    const { x, z } = naar(van + ((tot - van) * i) / stukken, opzij, 0);
    return [x, z];
  });
  return [...rand(links), ...rand(rechts).reverse()];
}

const SOORT = {
  balkon: 'trein', gang: 'trein', doorgang: 'trein', deur: 'deur', trap: 'trap', toilet: 'trein', toiletdeur: 'deur',
} as const;

/** De drempel: binnen de vloer van de trein, buiten het perron, met een kleine opstap ertussen. */
function drempelhoogte(opzij: number, instap: number): number {
  const deel = Math.max(0, Math.min(1, (Math.abs(opzij) - WAND + 0.12) / 0.3));
  return instap + (PERRON_HOOGTE - instap) * deel;
}

function deurvloeren(
  stelsel: Stelsel, { deuren }: Treinindeling, kant: 1 | -1 | null, naam: string, open: (deur: number) => boolean,
): Vloer[] {
  if (!kant) return [];
  return deuren.map(({ van, tot, onder }, i): Vloer => {
    const [binnen, buiten] = [kant * 1, kant * (WAND + OVER_PERRON)];
    return {
      id: `${naam}-deur-${i}`,
      soort: 'deur',
      vlak: omtrek(stelsel, van + 0.1, tot - 0.1, Math.min(binnen, buiten), Math.max(binnen, buiten)),
      hoogte: (x, z) => stelsel.spoorhoogte + drempelhoogte(stelsel.terug(x, z).opzij, onder),
      open: () => open(i),
    };
  });
}

/** Alleen de vrije stoelen; onderweg gaan er mensen zitten, dus dat verandert. */
function maakVrijelijst(stoelen: TreinZitplek[], bezet?: Bezetting): () => TreinZitplek[] {
  let [lijst, versie] = [stoelen, -1];
  return () => {
    if (bezet && bezet.versie !== versie) [lijst, versie] = [stoelen.filter((_, i) => !bezet.stoelen.has(i)), bezet.versie];
    return lijst;
  };
}

/** Zet de indeling om naar vloeren, hindernissen en zitplekken voor `Navigatie`. */
export function maakLoopdeel(
  stelsel: Stelsel, indeling: Treinindeling, { kant, naam, open, toiletOpen = () => true, bezet, bijStoel }: {
    kant: 1 | -1 | null; naam: string; open: (deur: number) => boolean; toiletOpen?: (toilet: number) => boolean;
    /** Waar al iemand zit; die stoelen kun je niet kiezen. */
    bezet?: Bezetting;
    /** Wat je vanaf de stoel met dit nummer kunt doen. */
    bijStoel?: (stoel: number) => Handeling[];
  },
): Loopdeel {
  const vloeren = indeling.vloeren.map((vlak, i): Vloer => ({
    id: `${naam}-${vlak.soort}-${i}`,
    soort: SOORT[vlak.soort],
    vlak: omtrek(stelsel, vlak.van, vlak.tot, vlak.links, vlak.rechts),
    hoogte: (x, z) => stelsel.spoorhoogte + (vlak.begin === vlak.eind ? vlak.begin : vloerhoogte(vlak, stelsel.terug(x, z).langs)),
    ...(vlak.toilet !== undefined && { open: () => toiletOpen(vlak.toilet!) }),
  }));
  const stoelen = indeling.stoelen.map(({ langs, opzij, hoogte, kijk, klasse }, i): TreinZitplek => {
    const uitzicht = indeling.uitzicht?.[i];
    return {
      id: `${naam}-stoel-${i}`, ...stelsel.naar(langs, opzij, hoogte), hoek: stelsel.hoek(langs, kijk), klasse,
      gang: stelsel.naar(langs, 0, hoogte),
      ...(bijStoel && { bijStoel: () => bijStoel(i) }),
      ...(uitzicht && Math.abs(kijk[0]) > 0.7 && Math.abs(opzij) > RAAM_OPZIJ && { fijn: true }),
      ...(uitzicht && { raam: { ...stelsel.naar(uitzicht.langs, uitzicht.opzij, uitzicht.hoogte), diep: uitzicht.diep } }),
    };
  });
  const vrij = maakVrijelijst(stoelen, bezet);
  return {
    vloeren: [...vloeren, ...deurvloeren(stelsel, indeling, kant, naam, open)],
    hindernissen: indeling.bakken.map(({ langs, opzij, hoogte, maat: [lang, breed, hoog] }) => ({
      vlak: omtrek(stelsel, langs - lang / 2, langs + lang / 2, opzij - breed / 2, opzij + breed / 2),
      van: stelsel.spoorhoogte + hoogte - hoog / 2,
      tot: stelsel.spoorhoogte + hoogte + hoog / 2,
    })),
    get zitplekken() { return vrij(); },
    rolstoelplekken: (indeling.rolstoel ?? []).map(({ langs, hoogte }) =>
      ({ ...stelsel.naar(langs, -(kant ?? 1) * ROLSTOEL_OPZIJ, hoogte), hoek: stelsel.hoek(langs, [0, kant ?? 1]) })),
  };
}
