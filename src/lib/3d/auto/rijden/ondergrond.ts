import type { Grond, Wegdeel, Terreindeel } from '../../../wegen/grond';
import type { RustigeNavigatie } from '../../navigatie';
import type { Werk } from '../../navigatie/werk';
import { maakZoeker, type Zoeker } from '../../omgeving/straat/kaart/zoekGrond';
import type { Punt } from '../../spoor/spoorpad';
import { ligtIn, type maakProjectie } from '../../spoor/wereld';
import type { Stationsplaats } from '../../wereld/plaats/stationsplaats';

/** Zoveel stukken kaart per hapje. */
const HAP = 250;
/** Rond het station weet de straat zelf precies waar treden, hellingen en gaten zijn. */
const THUIS_M = 165;
/** Een stoeprand hoogte. */
const RIJBAAN_Y = -0.08;
/** Op deze hoogte boven de straat voelen we of er een gebouw staat. */
const GEVEL_M = 1;

const LAAG = /^(rijbaan|woonerf|parkeervlak|OV-baan|inrit)/;
/** Rails, trappen en alles wat geen grond is. Op de trambaan mag je wel. */
const GEEN_GROND = /spoorbaan|trap|overkapping|transitie/;
const GROEN = new Set(['begroeid', 'onbegroeid', 'eiland']);

type Kaart = Pick<Grond, 'wegdelen' | 'terrein'>;
const magOp = ({ functie, hoogte }: Pick<Wegdeel | Terreindeel, 'functie' | 'hoogte'>) => hoogte >= 0 && !GEEN_GROND.test(functie ?? '');

/** Waar op de kaart grond ligt waar een auto overheen kan: alle wegen, pleinen en gras, maar geen water, gebouw of treinspoor. */
export function* werkGrondkaart({ wegdelen, terrein }: Kaart, naar: ReturnType<typeof maakProjectie>): Werk<Zoeker[]> {
  const delen = [
    ...wegdelen.filter(magOp).map((deel) => ({ deel, weg: true })),
    ...terrein.filter((deel) => GROEN.has(deel.laag) && magOp(deel)).map((deel) => ({ deel, weg: false })),
  ];
  const zoekers: Zoeker[] = [];
  for (let i = 0; i < delen.length; i += HAP) {
    zoekers.push(maakZoeker(delen.slice(i, i + HAP).map(({ deel: { randen, functie }, weg }) => ({
      ringen: randen.map((rand) => rand.map(naar)), soort: weg ? 'asfalt' : 'gras', peil: weg && LAAG.test(functie ?? '') ? 'laag' : 'hoog',
    }))));
    yield;
  }
  return zoekers;
}

/** Waar water ligt. Een brug erover staat gewoon op de kaart met wegen, en gaat dus voor. */
export function* werkWaterkaart({ terrein }: Pick<Kaart, 'terrein'>, naar: ReturnType<typeof maakProjectie>): Werk<Zoeker[]> {
  const water = terrein.filter(({ laag, hoogte }) => laag === 'water' && hoogte === 0);
  const zoekers: Zoeker[] = [];
  for (let i = 0; i < water.length; i += HAP) {
    zoekers.push(maakZoeker(water.slice(i, i + HAP).map(({ randen }) => ({
      ringen: randen.map((rand) => rand.map(naar)), soort: 'water', peil: 'water',
    }))));
    yield;
  }
  return zoekers;
}

export interface Autogrond {
  /** Hoe hoog het wegdek hier ligt, of null als een auto hier niet mag komen. */
  hoogte: (x: number, z: number) => number | null;
  /** Staat hier iets: een gebouw, boom, paal, andere auto of een bus? */
  botst: (x: number, z: number, straal: number) => boolean;
  /** Is hier water, zonder brug eroverheen? */
  water?: (x: number, z: number) => boolean;
}

export interface Grondopzet {
  station: Pick<Stationsplaats, 'grond' | 'straat'> & { navigatie: Pick<RustigeNavigatie, 'vloerBij' | 'botst'> };
  /** Het station zelf en gaten in de straat, zoals trappen naar beneden. */
  dicht: readonly (readonly Punt[])[];
  kaart: () => readonly Zoeker[];
  water?: () => readonly Zoeker[];
}

/** Waar een auto kan rijden. Alleen gebouwen, bomen, palen, water en treinspoor houden hem tegen. */
export function maakAutogrond({ station: { grond, straat, navigatie }, dicht, kaart, water = () => [] }: Grondopzet): Autogrond {
  function opKaart(plek: Punt) {
    for (const zoek of kaart()) {
      const deel = zoek(plek);
      if (deel) return deel;
    }
    return null;
  }
  return {
    hoogte(x, z) {
      const y = grond(x, z);
      const vloer = navigatie.vloerBij({ x, y, z });
      if (vloer) return vloer.soort === 'straat' && !vloer.poort ? vloer.hoogte(x, z) : null;
      if (dicht.some((ring) => ligtIn([x, z], ring))) return null;
      const deel = opKaart([x, z]);
      const thuis = Math.max(Math.abs(x), Math.abs(z)) < THUIS_M;
      // Ligt er bij het station geen vloer terwijl de kaart een weg noemt, dan is daar een gat of een trap.
      if (!deel || (thuis && deel.soort === 'asfalt')) return null;
      return y + (deel.peil === 'laag' ? RIJBAAN_Y : 0);
    },
    water: (x, z) => !navigatie.vloerBij({ x, y: grond(x, z), z }) && !opKaart([x, z]) && water().some((zoek) => zoek([x, z]) !== null),
    botst(x, z, straal) {
      const y = grond(x, z);
      return navigatie.botst({ x, y, z }, straal) || straat.dicht(x, y + GEVEL_M, z);
    },
  };
}
