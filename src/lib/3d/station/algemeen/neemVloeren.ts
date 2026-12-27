import type { Werk } from '../../navigatie/werk';
import type { Stationstrap } from '../../navigatie';
import type { Punt } from '../../spoor/spoorpad';
import { ligtBinnen } from '../basis/vlakzoeker';
import type { Vloer } from '../../wereld/typen';
import type { Bouwplaats } from '../basis/bouwplaats';
import type { Stationskaart } from './meetKaart';
import { grootsteGroep, maakGroepen, metLiften, overDeTrap, trapVan, vindBuren, vindDoodlopend } from './samenhang';
import { schatTrappen } from './schatTrap';
import { metTreden, naarKaarttrap, stukOnder, trapvloer, type Kaarttrap } from './trappen';
import { maakVlakvraag } from './vlakvraag';

export interface Genomen {
  trappen: Kaarttrap[];
  /** Perrons waar geen weg naartoe is. */
  los: string[];
  /** Namen van alle vloeren die met een perron verbonden zijn. */
  bereikbaar: ReadonlySet<string>;
  /** Vloeren die zonder trap of lift in elkaar overlopen, bij hun naam. */
  gelijkvloers: ReadonlySet<string>[];
}

/**
 * Stukken van een schuin pad lopen aan hun uiteinde vlak door en steken daar in het volgende stuk. Op die plek geldt het stuk dat
 * echt helt, anders staat er een drempel waar niemand overheen komt.
 */
function zonderDrempels(vloeren: readonly Vloer[]): Vloer[] {
  const paden = new Map<string, Vloer[]>();
  for (const vloer of vloeren) if (vloer.soort === 'gang') paden.set(trapVan(vloer), [...(paden.get(trapVan(vloer)) ?? []), vloer]);
  /** Helt dit stuk precies hier? In het vlakke uiteinde niet. */
  const helt = ({ vlak: [a, b], hoogte }: Vloer, [x, z]: Punt) => {
    const lengte = Math.hypot(b![0] - a![0], b![1] - a![1]) || 1;
    const [dx, dz] = [((b![0] - a![0]) / lengte) * 0.05, ((b![1] - a![1]) / lengte) * 0.05];
    return Math.abs(hoogte(x + dx, z + dz) - hoogte(x - dx, z - dz)) > 1e-4;
  };
  return vloeren.map((vloer) => {
    const stukken = paden.get(trapVan(vloer)) ?? [];
    if (vloer.soort !== 'gang' || stukken.length < 2) return { ...vloer };
    const hoogte = (x: number, z: number) => {
      if (helt(vloer, [x, z])) return vloer.hoogte(x, z);
      const ander = stukken.find((stuk) => stuk !== vloer && ligtBinnen([x, z], stuk.vlak) && helt(stuk, [x, z]));
      return (ander ?? vloer).hoogte(x, z);
    };
    return { ...vloer, hoogte };
  });
}

/** Opening in het perron boven een geschatte trap naar beneden. */
function maakGat(trap: Kaarttrap, { stelsel, perronY }: Stationskaart, vloeren: readonly Vloer[]) {
  const stuk = stukOnder(trap, perronY);
  if (stuk.length === 0) return;
  const [links, rechts] = [0, 1].map((kant) => stuk.filter((_, i) => i % 2 === kant));
  const omtrek = [...links!, ...rechts!.toReversed()].map(([v, u]) => stelsel.naarWereld(v, u));
  for (const vloer of maakVlakvraag(vloeren).opHoogte(omtrek, perronY)) vloer.gaten = [...(vloer.gaten ?? []), omtrek];
}

/**
 * Neemt de vloeren van de kaart over: met echte treden, zonder stukken die nergens heen gaan, en met een geschatte trap naar een
 * perron dat anders niet te bereiken is. De liften van de kaart gaan eruit, want die maken we zelf.
 */
export function* neemVloeren(plaats: Bouwplaats, kaart: Stationskaart, liften: readonly Punt[]): Werk<Genomen> {
  const { stelsel } = kaart;
  const alle = zonderDrempels(kaart.vloeren.filter(({ soort }) => soort !== 'lift'));
  const vraag = maakVlakvraag(alle);
  const buren = yield* vindBuren(alle, vraag);
  const weg = vindDoodlopend(alle, buren, liften, vraag);
  yield;
  const over = alle.filter((vloer) => !weg.has(vloer));
  const blijft = (vloer: Vloer) => !weg.has(vloer);
  const verbonden = metLiften(buren, liften, vraag, blijft);
  const groep = grootsteGroep(verbonden, blijft);
  const gebruikt = new Set(over.filter(({ soort }) => soort === 'trap').map(trapVan));
  const isVerlengd = ({ lijn: [voet] }: Stationstrap) => kaart.verlengd.some(([x, z]) => Math.hypot(x - voet![0], z - voet![2]) < 0.1);
  const bekend = kaart.trappen.map((trap, i) => naarKaarttrap(trap, `trap:${i}`, stelsel, isVerlengd(trap)))
    .filter(({ id }) => gebruikt.has(id));

  yield;
  const { trappen: nieuw, los: zonderTrap } = yield* schatTrappen(kaart, over, overDeTrap(buren, blijft, groep));
  // Past er geen trap, maar is er wel een lift of een andere weg, dan hoort het perron er gewoon bij.
  const los = zonderTrap.filter((id) => ![...groep].some((vloer) => vloer.id === id));
  const geschat = nieuw.map((trap, i) => naarKaarttrap(trap, `trap:geschat${i}`, stelsel, true));
  for (const trap of geschat) maakGat(trap, kaart, over);
  const trappen = [...bekend, ...geschat];
  const bij = new Map(trappen.map((trap) => [trap.id, trap]));
  for (const vloer of [...over, ...geschat.map((trap) => trapvloer(trap, stelsel))]) {
    const trap = vloer.soort === 'trap' && bij.get(trapVan(vloer));
    plaats.vloeren.push(trap ? metTreden(vloer, trap, stelsel) : vloer);
  }
  // Een geschatte trap maakt ook alles bereikbaar wat al aan dat perron vastzat, zoals het pad naar de straat.
  const perrons = new Set(kaart.perrons.filter(({ id, klein }) => !klein && !los.includes(id)).map(({ id }) => id));
  const erbij = maakGroepen(verbonden, blijft).filter((lid) => [...lid].some(({ id }) => perrons.has(id)));
  const namen = (lid: ReadonlySet<Vloer>) => new Set([...lid].map(({ id }) => id));
  const gelijkvloers = maakGroepen(buren, (vloer) => blijft(vloer) && vloer.soort !== 'trap').map(namen);
  return { trappen, los, gelijkvloers, bereikbaar: new Set([groep, ...erbij].flatMap((lid) => [...lid].map(({ id }) => id))) };
}
