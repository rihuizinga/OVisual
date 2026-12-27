import * as THREE from 'three';
import type { Hindernis, Plaats, Stand } from '../../wereld/typen';
import { maakBouwsel } from '../vorm/bouwsel';
import { maakFietsmateriaal } from '../vorm/materiaal';
import { maakHuurbord } from './huurbord';
import { rechthoek } from './opstelling';
import { maakVerplaatser } from './plaatsStalling';
import { maakVulling, type Geparkeerd } from './vulling';

/** Een plek waar huurfietsen staan: in een stalling of buiten op de stoep. */
export interface Huurpunt {
  /** De huurfietsen die er nu staan, in de maten van deze plek; met hun neus naar binnen. */
  huurfietsen: () => readonly Geparkeerd[];
  leen: (id: string) => void;
  brengTerug: (id: string) => void;
  naarWereld: (binnen: Stand) => Stand;
}

const AANTAL = 6;
const TUSSEN_M = 0.62;
const HUURGEEL = '#e8b51c';
/** Halve lengte van een fiets, en waar het voorwiel in de beugel staat. */
const [HALF_M, WIEL_M] = [0.95, 0.62];
const BREED_M = (AANTAL - 1) * TUSSEN_M + 0.5;
/** Het bord staat links naast de rij. */
export const BORD_X = -BREED_M / 2 - 0.45;

const xVan = (i: number) => (i - (AANTAL - 1) / 2) * TUSSEN_M;

/** Een ligger op de grond met een beugel voor elk voorwiel, en de paal van het bord. */
function bouwRek(): THREE.BufferGeometry {
  const b = maakBouwsel();
  b.doos([0, 0.03, WIEL_M], [BREED_M, 0.06, 0.08], 'staal');
  for (let i = 0; i < AANTAL; i++) for (const kant of [-0.045, 0.045]) {
    const x = xVan(i) + kant;
    b.bocht([[x, 0.05, WIEL_M - 0.2], [x, 0.4, WIEL_M - 0.14], [x, 0.4, WIEL_M + 0.14], [x, 0.05, WIEL_M + 0.2]], 0.011, 'staal', 10, 5);
  }
  b.buis([BORD_X, 0, 0], [BORD_X, 2.45, 0], 0.035, 'staal', 10);
  return b.klaar();
}

/** Een rij huurfietsen op de stoep, met een bord. Bij hoek 0 wijzen de fietsen naar het noorden en pak je ze aan de zuidkant. */
export function bouwHuurrij(plek: Stand) {
  const { naarWereld, naarBinnen, stand } = maakVerplaatser(plek);
  const alle = Array.from({ length: AANTAL }, (_, i): Geparkeerd => ({
    id: `huur ${i + 1}`, type: 'stadsfiets', kleur: HUURGEEL, houding: { x: xVan(i), y: 0, z: 0, hoek: 0, stijging: 0 },
  }));
  let weg: string[] = [];
  const staan = () => alle.filter(({ id }) => !weg.includes(id));
  const { materiaal } = maakFietsmateriaal();
  const vulling = maakVulling(materiaal, alle);
  const rek = new THREE.Mesh(bouwRek(), materiaal);
  rek.castShadow = rek.receiveShadow = true;
  const bord = maakHuurbord(BORD_X);
  const groep = new THREE.Group().add(rek, vulling.groep, bord.mesh);
  groep.name = 'huurrij';
  groep.position.set(plek.x, plek.y, plek.z);
  groep.rotation.y = -plek.hoek;
  const zet = (nieuw: string[]) => {
    weg = nieuw;
    vulling.zet(staan());
  };
  const vlak = rechthoek(BORD_X - 0.1, -HALF_M, BREED_M / 2, HALF_M).map(([x, z]): [number, number] => {
    const na = naarWereld({ x, y: 0, z });
    return [na.x, na.z];
  });
  const hindernissen: Hindernis[] = [{ vlak, van: plek.y - 0.2, tot: plek.y + 1.2 }];
  const huurpunt: Huurpunt = {
    huurfietsen: staan, naarWereld: stand,
    leen: (id) => zet([...weg, id]),
    brengTerug: (id) => zet(weg.filter((ander) => ander !== id)),
  };
  return {
    groep, hindernissen, huurpunt,
    ververs: (ik: Plaats) => vulling.ververs(naarBinnen(ik)),
    opruimen() {
      groep.removeFromParent();
      vulling.opruimen();
      bord.opruimen();
      rek.geometry.dispose();
      materiaal.dispose();
    },
  };
}
