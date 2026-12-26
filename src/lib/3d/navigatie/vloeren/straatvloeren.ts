import type { Plattegrond } from '@/services/ov/types';
import type { Terreindeel, Wegdeel } from '../../../wegen/grond';
import type { Punt } from '../../spoor/spoorpad';
import type { maakProjectie } from '../../spoor/wereld';
import type { Looplaag, Vloer } from '../../wereld/typen';
import { maakVlakvraag } from '../rand';
import { RIJBAAN } from '../zoektocht';
import { maakOversteken } from './oversteken';

export interface Straatkaart {
  /** Antwoorden van `/api/wegdelen` en `/api/terrein`. */
  wegdelen: readonly Wegdeel[];
  terrein: readonly Terreindeel[];
  /** Voor de oversteekplaatsen: die staan niet op de grondkaart, wel bij de looppaden. */
  plattegrond: Plattegrond;
  naar: ReturnType<typeof maakProjectie>;
  /** Hier gelden de vloeren van het station zelf. */
  openingen?: readonly (readonly Punt[])[];
  /** Hoe ver vanaf het midden van het station. */
  straal?: number;
}

/**
 * De stoep ligt op straathoogte, de rijbaan een stoeprand lager, net als in `omgeving/straat`.
 * Een oversteek ligt een haar hoger dan de rijbaan, zodat die voorgaat.
 */
const RIJBAAN_Y = -0.08;
const OVERSTEEK_Y = RIJBAAN_Y + 0.01;

const STOEP = new Set(['voetpad', 'voetgangersgebied', 'inrit', 'woonerf']);
/** Hier loop je alleen als het niet anders kan. Snelweg en spoor staan er niet bij, en over de trambaan ga je alleen bij een oversteek. */
const RIJDEN = /^(rijbaan (lokale|regionale) weg|fietspad|parkeervlak|ruiterpad)$/;

const LAGEN: readonly [RegExp, Looplaag][] = [
  [/tegel/, 'tegel'], [/asfalt|gesloten verharding|kunststof/, 'asfalt'], [/grind|gravel|schelpen|puin|half verhard/, 'grind'],
  [/zand|onverhard|boomschors/, 'zand'], [/gras/, 'gras'],
];
const laagVan = (oppervlak: string | null): Looplaag => LAGEN.find(([woord]) => woord.test(oppervlak ?? ''))?.[1] ?? 'steen';

/** Houdt van een ring over wat binnen een vierkant rond het midden ligt. */
function knipBij(ring: readonly Punt[], straal: number): Punt[] {
  let uit = [...ring];
  for (const [as, kant] of [[0, 1], [0, -1], [1, 1], [1, -1]] as const) {
    const over = (punt: Punt) => punt[as] * kant - straal;
    uit = uit.flatMap((a, i): Punt[] => {
      const b = uit[(i + 1) % uit.length]!;
      const [da, db] = [over(a), over(b)];
      const t = da / (da - db);
      const snede: Punt[] = da * db < 0 ? [[a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]] : [];
      return da <= 0 ? [a, ...snede] : snede;
    });
  }
  return uit;
}

type Vlak = Wegdeel & { ringen: Punt[][] };

/** Wegdek binnen bereik, in meters. Van een viaduct is de hoogte onbekend; alleen bruggen over water gaan mee. */
function leesVlakken({ wegdelen, terrein, naar, straal = 180 }: Straatkaart): Vlak[] {
  const meters = (randen: Wegdeel['randen']) => randen.map((rand) => knipBij(rand.slice(1).map(([lat, lng]) => naar([lat, lng])), straal));
  const water = terrein.filter(({ laag, hoogte }) => laag === 'water' && hoogte === 0);
  const opWater = maakVlakvraag(water.map(({ randen }) => meters(randen)[0]!));
  return wegdelen.flatMap((deel): Vlak[] => {
    const [buiten, ...gaten] = meters(deel.randen);
    if (!buiten || buiten.length < 3) return [];
    const midden = buiten.reduce(([x, z], [a, b]): Punt => [x + a / buiten.length, z + b / buiten.length], [0, 0]);
    if (deel.hoogte > 0 && !opWater(...midden)) return [];
    return [{ ...deel, ringen: [buiten, ...gaten.filter((gat) => gat.length > 2)] }];
  });
}

/** Ligt een plek op een van deze vlakken, en niet in een gat ervan? Een halte ligt vaak als eiland in de trambaan. */
function vraag(vlakken: readonly { ringen: Punt[][] }[]): (x: number, z: number) => boolean {
  const delen = vlakken.map(({ ringen: [buiten, ...gaten] }) => ({ op: maakVlakvraag([buiten!]), gat: maakVlakvraag(gaten) }));
  return (x, z) => delen.some(({ op, gat }) => op(x, z) && !gat(x, z));
}

function oversteken({ plattegrond, terrein, naar, straal = 180 }: Straatkaart, vlakken: Vlak[], rijbanen: Vlak[]): Vloer[] {
  const meters = (delen: readonly Terreindeel[]) =>
    delen.map(({ randen }) => ({ ringen: randen.map((rand) => rand.map(([lat, lng]) => naar([lat, lng]))) }));
  const opStraat = terrein.filter(({ hoogte }) => hoogte === 0);
  const opWater = vraag(meters(opStraat.filter(({ laag }) => laag === 'water')));
  // Spoorbaan, overweg en snelweg.
  const dicht = vraag(meters(opStraat.filter(({ laag, functie }) => laag === 'weg' && functie !== 'voetpad op trap')));
  const opBrug = vraag(vlakken.filter(({ hoogte }) => hoogte > 0));
  return maakOversteken({
    plattegrond, naar, y: OVERSTEEK_Y,
    binnen: (x, z) => Math.max(Math.abs(x), Math.abs(z)) < straal,
    opRijbaan: vraag(rijbanen),
    opTram: vraag(vlakken.filter(({ functie }) => functie === 'OV-baan')),
    dicht: (x, z) => dicht(x, z) || (opWater(x, z) && !opBrug(x, z)),
  });
}

function kader(ring: readonly Punt[]) {
  const [xs, zs] = [ring.map(([x]) => x), ring.map(([, z]) => z)];
  return [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)] as const;
}

/**
 * De straat rond een station als vloer: stoepen, pleinen en voetgangersgebied, met de rijbaan als laatste keus.
 * Spoor, water, tuinen en gebouwen krijgen geen vloer, en de trambaan alleen waar een looppad erover gaat.
 */
export function straatVloeren(kaart: Straatkaart): Vloer[] {
  const vlakken = leesVlakken(kaart);
  const openingen = (kaart.openingen ?? []).map((vlak) => ({ vlak, rand: kader(vlak) }));
  const gatenIn = (ring: readonly Punt[]) => {
    const [x1, x2, z1, z2] = kader(ring);
    return openingen.filter(({ rand }) => rand[0] < x2 && rand[1] > x1 && rand[2] < z2 && rand[3] > z1).map(({ vlak }) => vlak);
  };
  const metGaten = (vloer: Vloer): Vloer => ({ ...vloer, gaten: [...(vloer.gaten ?? []), ...gatenIn(vloer.vlak)] });
  const stoepen = vlakken.filter(({ functie }) => STOEP.has(functie ?? ''));
  const rijbanen = vlakken.filter(({ functie }) => RIJDEN.test(functie ?? ''));
  const maak = (naam: string, y: number) => ({ ringen: [vlak, ...gaten], oppervlak }: Vlak, i: number): Vloer =>
    ({ id: `${naam}${i}`, soort: 'straat', vlak: vlak!, gaten, laag: laagVan(oppervlak), hoogte: () => y });
  return [
    ...stoepen.map(maak('stoep:', 0)),
    ...rijbanen.map(maak(RIJBAAN, RIJBAAN_Y)),
    ...oversteken(kaart, vlakken, rijbanen),
  ].map(metGaten);
}
