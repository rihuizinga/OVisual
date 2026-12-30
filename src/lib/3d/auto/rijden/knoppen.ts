import type { Bedienbaar, Plaats } from '../../wereld/typen';
import { MATEN } from '../model/maten';
import type { Geparkeerd } from '../typen';
import { naast } from './instap';
import type { Mijn } from './zelfRijden';

/** Zo dichtbij moet je staan om in te stappen. */
const BEREIK_M = 2.6;
/** Pas als hij zo stil staat, kun je eruit. */
const STIL_MS = 0.25;

/** De knop bij de dichtstbijzijnde auto. Je stapt in waar je staat: omlopen naar de andere deur hoeft niet. */
export function instapding(autos: readonly Geparkeerd[], ik: Plaats, stapIn: (auto: Geparkeerd) => void): Bedienbaar[] {
  const ver = ({ x, y, z }: Geparkeerd) => (Math.abs(y - ik.y) > 1.5 ? Infinity : Math.hypot(x - ik.x, z - ik.z));
  const [auto] = autos.filter((een) => ver(een) < BEREIK_M + 1).sort((a, b) => ver(a) - ver(b));
  if (!auto) return [];
  const deur = { ...naast(auto, 0.35, 0), y: auto.y + MATEN[auto.soort].hoog * 0.7 };
  return [{
    id: `instap-${auto.id}`, naam: 'Auto', bereik: BEREIK_M, plek: () => deur,
    handelingen: () => [{ id: 'instappen', naam: 'Instappen', doe: () => stapIn(auto) }],
  }];
}

/** De knoppen onder het rijden. Uitstappen kan pas als je stilstaat. */
export function rijding({ auto, rijder }: Mijn, stapUit: () => void, toeter: () => void): Bedienbaar {
  const rit = rijder.stand();
  const [uit, claxon] = [{ id: 'uitstappen', naam: 'Uitstappen', doe: stapUit }, { id: 'claxon', naam: 'Claxon', doe: toeter }];
  return {
    id: 'mijn-auto', naam: 'Je auto', altijd: true, bereik: 99,
    plek: () => ({ x: rit.x, y: rit.y + MATEN[auto.soort].hoog, z: rit.z }),
    handelingen: () => (Math.abs(rit.snelheid) < STIL_MS ? [uit, claxon] : [claxon]),
  };
}
