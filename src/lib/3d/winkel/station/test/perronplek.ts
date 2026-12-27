import type { Stationswereld } from '../../../station/typen';
import type { Navigatie, Plaats, Stand } from '../../../wereld/typen';
import { PERRONKIOSK } from '../../indeling/perronkiosk';
import { maakPlaatser } from '../../plaatsWinkel';

/** Zoveel blijft er aan beide kanten vrij tot de rand van het perron, en zo ver voor het luik staan mensen. */
const [NAAST_M, ERVOOR_M] = [2.4, 5];
const STAP_M = 0.4;
/** Vanaf een wachtplek zoeken we steeds een stukje verder langs het perron. */
const LANGS_M = [0, 2, -2, 4, -4, 6, -6];

function* raster({ breed, diep }: { breed: number; diep: number }): Generator<Plaats> {
  for (let x = -breed / 2 - NAAST_M; x <= breed / 2 + NAAST_M; x += STAP_M) {
    for (let z = -diep - 1; z <= ERVOOR_M; z += STAP_M) yield { x, y: 0, z };
  }
}

/** Midden tussen de twee randen van een perron, dwars op de sporen. */
function middenVan(navigatie: Navigatie, { x, y, z, hoek }: Stand, vloer: string): Plaats | null {
  const op = (ver: number) => ({ x: x + Math.sin(hoek) * ver, y, z: z - Math.cos(hoek) * ver });
  const erop = Array.from({ length: 121 }, (_, i) => (i - 60) * 0.2).filter((ver) => navigatie.vloerBij(op(ver))?.id === vloer);
  return erop.length > 0 ? op((erop[0]! + erop.at(-1)!) / 2) : null;
}

/** Een klein stapje mag overal: dan staat er niets in de weg. */
function isVrij(navigatie: Navigatie, stand: Stand, vloer: string): boolean {
  const op = maakPlaatser(stand);
  for (const punt of raster(PERRONKIOSK)) {
    const p = op.plaats(punt);
    if (navigatie.vloerBij(p)?.id !== vloer) return false;
    const na = navigatie.stap(p, 0.05, 0.05);
    if (Math.hypot(na.x - p.x, na.z - p.z) < 0.04) return false;
  }
  return true;
}

/** Een vrije plek voor een losstaande kiosk op het perron bij dit spoor, alleen voor de proef: in de app kiest het station die. */
export function zoekPerronplek({ plekken }: Stationswereld, navigatie: Navigatie, spoor: string): Stand | null {
  for (const wacht of plekken.filter(({ soort, sporen }) => soort === 'wachtplek' && sporen.includes(spoor))) {
    for (const ver of LANGS_M) {
      const langs = { ...wacht, x: wacht.x + Math.cos(wacht.hoek) * ver, z: wacht.z + Math.sin(wacht.hoek) * ver };
      const midden = middenVan(navigatie, langs, wacht.vloer);
      const stand = midden && { ...midden, hoek: wacht.hoek + Math.PI / 2 };
      if (stand && isVrij(navigatie, stand, wacht.vloer)) return stand;
    }
  }
  return null;
}

/** Zet er een kiosk neer zoals het station dat straks doet. */
export function zetPerronkiosk(station: Stationswereld, navigatie: Navigatie, spoor: string, open = () => true): Stand | null {
  const plek = zoekPerronplek(station, navigatie, spoor);
  if (!plek) return null;
  const id = `winkel-perron-${spoor}`;
  station.winkels.push({
    id, naam: 'Kiosk', geschat: true, tijdGeschat: true, open, soort: 'perronkiosk', tint: '#e23218', pand: { plek, ...PERRONKIOSK },
  });
  const ervoor = maakPlaatser(plek).stand({ x: 0, y: 0, z: 0.9, hoek: 0 });
  const vloer = navigatie.vloerBij(ervoor)?.id ?? '';
  station.plekken.push({ ...ervoor, id, soort: 'winkel', naam: 'Kiosk', geschat: true, sporen: [], vloer });
  return plek;
}
