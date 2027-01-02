import * as T from 'three';
import { schoolpunten } from '@/lib/leven/scholen';
import { maakBouwer, ruimOp } from '../../school/bouwer';
import { entree, INGANGEN, werkplaatsdeur, type Schoolletter } from '../../school/entree';
import type { Stationsplaats } from '../plaats/stationsplaats';
import type { Plaats, Stand } from '../typen';

/** Zet de echte ingang neer waar hij in Delft ook zit, met de gevel mee gedraaid. */
function maakIngang(letter: Schoolletter, plek: Plaats, anker: T.Group) {
  const groep = new T.Group();
  groep.position.set(plek.x, plek.y, plek.z);
  groep.rotation.y = INGANGEN[letter].hoek;
  const { bouw, klaar } = maakBouwer(groep);
  (letter === 'W' ? entree : werkplaatsdeur)(bouw);
  klaar();
  anker.add(groep);
  return () => {
    anker.remove(groep);
    ruimOp(groep);
  };
}

/** Zoveel meter voor de deur zoeken we een plek om te staan; het dichtstbij eerst. */
const VOOR_DE_DEUR = [1.4, 3, 5];

type Stad = Pick<Stationsplaats, 'code' | 'midden' | 'straat' | 'grond'>;

export function maakSchoolpoorten(station: Stad, anker: T.Group) {
  const scholen = station.code === 'DT' ? schoolpunten(station.midden) : [];
  const deuren = new Map<string, Stand>();
  const weg: (() => void)[] = [];
  let doel: Stand | null = null;
  let volgende = 0;
  let binnen = false;
  return {
    doel: () => doel,
    opruimen: () => weg.splice(0).forEach(los => los()),
    ververs(ik: Plaats, lopen: boolean) {
      doel = null;
      for (const school of scholen) {
        const { x, z } = school;
        const letter = school.letter as Schoolletter;
        const ver = Math.hypot(x - ik.x, z - ik.z);
        if (ver > 135) continue;
        let deur = deuren.get(letter);
        if (!deur && station.straat.ligt() && performance.now() >= volgende) {
          volgende = performance.now() + 1000;
          const { hoek, deur: langs, ...begin } = INGANGEN[letter];
          const [c, d] = [Math.cos(hoek), Math.sin(hoek)];
          const [gevelX, gevelZ] = [x + begin.x, z + begin.z];
          for (const voor of VOOR_DE_DEUR) {
            const a = gevelX + langs * c + voor * d;
            const b = gevelZ - langs * d + voor * c;
            const p = station.straat.landing({ x: a, y: station.grond(a, b), z: b });
            if (!p || Math.hypot(p.x - a, p.z - b) > 8) continue;
            deur = { ...p, hoek };
            deuren.set(letter, deur);
            weg.push(maakIngang(letter, { x: gevelX, y: deur.y, z: gevelZ }, anker));
            break;
          }
        }
        if (!lopen) return null;
        if (!deur) return ver < 55 ? letter + ':open' : null;
        const afstand = Math.hypot(ik.x - deur.x, ik.z - deur.z);
        if (afstand > 2.4) binnen = false;
        if (afstand < 1.1 && Math.abs(ik.y - deur.y) < 2) binnen = true;
        if (ver > 85 && afstand > 45) return null;
        doel = deur;
        return letter + (binnen ? ':binnen' : afstand < 4 ? ':open' : ':loop');
      }
      binnen = false;
      return null;
    },
  };
}
