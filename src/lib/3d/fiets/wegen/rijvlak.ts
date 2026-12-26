import type { Punt } from '../../spoor/spoorpad';
import type { Projectie } from '../../spoor/wereld';
import type { Ondergrond, Rijdbaar, Wegsoort } from '../typen';
import { vulLijn, vulVlak, type Raster } from './raster';
import type { Wegvlak } from '../../../wegen/wegdelen';

export const CEL_M = 0.25;
/** Zo breed blijft een fietser van een treinspoor. */
const SPOOR_VRIJ_M = 2.2;

const SOORTEN: readonly (Wegsoort | null)[] = [null, 'voetgebied', 'parkeervak', 'drukke weg', 'straat', 'fietspad'];

/** Tekenvolgorde: wat later komt, wint waar de kaart overlapt. */
const VOLGORDE: readonly Wegsoort[] = ['voetgebied', 'parkeervak', 'drukke weg', 'straat', 'fietspad'];

interface Opzet {
  wegen: readonly Wegvlak[];
  naarMeters: Projectie;
  /** Tot hoe ver van het midden, in meters. */
  straal: number;
  /** Treinsporen op straathoogte. */
  sporen?: readonly (readonly Punt[])[];
  /** Perrons, trappen, gebouwen en gaten in de grond. */
  verboden?: readonly (readonly Punt[])[];
  /** Hoogte van de grond; een rijbaan ligt iets lager dan de stoep. Laat weg voor een vlakke wereld. */
  hoogteOp?: (x: number, z: number) => number;
}

export interface Rijvlak {
  rijdbaar: Rijdbaar;
  /** Soort weg op deze plek, zonder hoogte. */
  soort: (x: number, z: number) => Wegsoort | null;
  straal: number;
}

function isKruising(raster: Raster, i: number, stap: number): boolean {
  const ligt = (kant: number) => {
    for (let n = 1; n <= 40; n++) {
      const code = raster.cellen[i + kant * stap * n] ?? 0;
      if (code >= 3) return code;
      if (code === 1 || code === 2) return 0;
    }
    return 0;
  };
  return ligt(1) > 0 && ligt(-1) > 0;
}

/** Over een trambaan mag je alleen dwars oversteken, waar aan beide kanten een fietspad of weg ligt. */
function openKruisingen(raster: Raster, trambaan: Raster) {
  const gevonden: number[] = [];
  trambaan.cellen.forEach((ligt, i) => {
    if (ligt && !raster.cellen[i] && (isKruising(raster, i, 1) || isKruising(raster, i, raster.breed))) gevonden.push(i);
  });
  for (const i of gevonden) raster.cellen[i] = SOORTEN.indexOf('straat');
}

/** Maakt van de kaart een fijn rooster: opzoeken kost dan niets, ook niet voor honderd fietsers. */
export function maakRijvlak({ wegen, naarMeters, straal, sporen = [], verboden = [], hoogteOp }: Opzet): Rijvlak {
  const breed = Math.ceil((straal * 2) / CEL_M);
  const maakRaster = (): Raster => ({ breed, straal, cel: CEL_M, cellen: new Uint8Array(breed * breed) });
  const [raster, trambaan] = [maakRaster(), maakRaster()];
  const inMeters = (randen: Wegvlak['randen']) => randen.map((rand) => rand.map(naarMeters));
  for (const { soort, randen } of wegen) if (soort === 'trambaan') vulVlak(trambaan, inMeters(randen), 1);
  for (const soort of VOLGORDE) {
    for (const weg of wegen) if (weg.soort === soort) vulVlak(raster, inMeters(weg.randen), SOORTEN.indexOf(soort));
  }
  openKruisingen(raster, trambaan);
  for (const vlak of verboden) vulVlak(raster, [vlak], 0);
  for (const lijn of sporen) vulLijn(raster, lijn, SPOOR_VRIJ_M, 0);

  const soort = (x: number, z: number): Wegsoort | null => {
    const [kolom, rij] = [Math.floor((x + straal) / CEL_M), Math.floor((z + straal) / CEL_M)];
    if (!(kolom >= 0 && rij >= 0 && kolom < breed && rij < breed)) return null;
    return SOORTEN[raster.cellen[rij * breed + kolom]!] ?? null;
  };
  const vast = new Map(SOORTEN.map((naam): [Wegsoort | null, Ondergrond | null] => [naam, naam && { soort: naam, hoogte: 0 }]));
  const rijdbaar: Rijdbaar = ({ x, z }) => {
    const grond = vast.get(soort(x, z)) ?? null;
    return grond && hoogteOp ? { ...grond, hoogte: hoogteOp(x, z) } : grond;
  };
  return { rijdbaar, soort, straal };
}
