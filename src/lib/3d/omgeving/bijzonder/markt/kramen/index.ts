import * as THREE from 'three';
import { maakStandplaats, type Werkstuk } from '../neerzetten';
import { NOORDKANT } from '../terras/maten';
import { tekenAlleenInBeeld, toonLagen } from '../vorm/lagen';
import { maakMetselaar } from '../vorm/metselaar';
import { maakVeel, type Veel } from '../vorm/veel';
import { opPlek } from '../vorm/vormen';
import { bouwKraam, bouwWaren } from './kraam';
import { KRAMEN, SOORTEN } from './maten';

const DICHTBIJ_M = 130;
const WEG_M = 170;
/** Binnen deze afstand liggen er losse appels en kazen op tafel. */
const WAREN_M = 5.5;

interface Staat {
  kramen?: THREE.Mesh;
  waren: Veel[];
}

/** De weekmarkt. Hij bestaat alleen op marktdagen, en als je op of vlak bij de Markt bent. */
export function maakKramen(materiaal: THREE.Material, marktdag: boolean): Werkstuk {
  const { groep, zet, ver, voegToe } = maakStandplaats(NOORDKANT);
  const [punt, draaiTerug] = [new THREE.Vector3(), new THREE.Quaternion()];
  let stappen: (() => void)[] = [];
  let staat: Staat | null = null;

  function maakStappen(nu: Staat): (() => void)[] {
    const m = maakMetselaar();
    const standen = KRAMEN.map(({ x, z, graden, soort }) => ({ soort, stand: opPlek(x, 0, z, graden) }));
    return [
      ...standen.map(({ stand, soort }) => () => m.in(stand, () => bouwKraam(m, soort))),
      () => {
        nu.kramen = voegToe(new THREE.Mesh(m.klaar(), materiaal));
        tekenAlleenInBeeld(nu.kramen);
        toonLagen(nu.kramen, 'dichtbij');
      },
      ...SOORTEN.map((soort) => () => {
        const deel = maakMetselaar();
        bouwWaren(deel, soort);
        // Van ver ligt er niets los: de bergjes zitten al in de kraam.
        nu.waren.push(maakVeel({
          fijn: [deel.klaar()], grof: new THREE.BufferGeometry(),
          stukken: standen.flatMap((kraam) => (kraam.soort === soort ? [{ stand: kraam.stand }] : [])),
          dichtbij: WAREN_M, zichtbaar: 0,
        }, materiaal, voegToe));
      }),
    ];
  }
  function ruimOp() {
    staat?.waren.forEach((waren) => waren.opruimen());
    staat?.kramen?.removeFromParent();
    staat?.kramen?.geometry.dispose();
    staat = null;
    stappen = [];
  }
  return {
    groep, zet,
    ververs(camera, tot) {
      if (!marktdag) return false;
      const afstand = ver(camera);
      if (afstand > WEG_M) ruimOp();
      if (!staat && afstand <= DICHTBIJ_M) stappen = maakStappen((staat = { waren: [] }));
      const bouwt = stappen.length > 0;
      while (stappen.length && performance.now() < tot) stappen.shift()!();
      const hier = punt.set(camera.x, 0, camera.z).sub(groep.position).applyQuaternion(draaiTerug.copy(groep.quaternion).invert());
      staat?.waren.forEach((waren) => waren.ververs(hier.x, hier.z));
      return bouwt;
    },
    opruimen() {
      ruimOp();
      groep.removeFromParent();
    },
  };
}
