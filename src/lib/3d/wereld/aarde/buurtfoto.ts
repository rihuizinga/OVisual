import * as THREE from 'three';
import type { Coordinaat } from '@/services/ov/types';
import { bouwGrondfoto } from '../../omgeving/grondfoto';
import { maakTerugprojectie } from '../../spoor/wereld';

/** Vanaf hier zie je de rand van de foto rond het station; dan komt er een bij rond jou. Dichterbij gaat hij weer weg. */
const [KOMT_M, GAAT_M] = [1050, 850];
/** Zo ver van het midden van je eigen foto komt er een nieuwe. */
const VERSCHUIF_M = 700;

type Foto = ReturnType<typeof bouwGrondfoto> & { x: number; z: number };

function ruim({ foto, vlak }: Foto) {
  vlak.removeFromParent();
  foto.dispose();
  vlak.geometry.dispose();
  vlak.material.dispose();
}

/** Een luchtfoto die met je meegaat als je ver van het station bent. De oude blijft liggen tot de nieuwe er is. */
export function maakBuurtfoto(midden: Coordinaat, [straal, y]: readonly [number, number], groep: THREE.Group, vraagBeeld: () => void) {
  const naarGraden = maakTerugprojectie(midden);
  let [nu, straks]: [Foto | null, Foto | null] = [null, null];
  let cirkel = new THREE.Vector3();
  const knip = (foto: Foto | null) => foto?.zetCirkel(cirkel.x - foto.x, cirkel.y - foto.z, cirkel.z);

  function haal(x: number, z: number) {
    if (straks) ruim(straks);
    const nieuw: Foto = {
      x, z,
      ...bouwGrondfoto(naarGraden([x, z]), straal, y, () => {
        if (straks !== nieuw) return;
        if (nu) ruim(nu);
        [nu, straks] = [nieuw, null];
        vraagBeeld();
      }),
    };
    straks = nieuw;
    nieuw.vlak.position.set(x, y, z);
    knip(nieuw);
    groep.add(nieuw.vlak);
  }
  function opruimen() {
    for (const foto of [nu, straks]) if (foto) ruim(foto);
    [nu, straks] = [null, null];
  }

  return {
    /** Hier liggen echte straten: daar maakt de foto plaats. */
    zetCirkel(x: number, z: number, breed: number) {
      cirkel = new THREE.Vector3(x, z, breed);
      knip(nu);
      knip(straks);
    },
    volg(x: number, z: number) {
      const ver = Math.max(Math.abs(x), Math.abs(z));
      if (ver < GAAT_M) return void ((nu || straks) && opruimen());
      const laatste = straks ?? nu;
      if (laatste ? Math.hypot(x - laatste.x, z - laatste.z) > VERSCHUIF_M : ver > KOMT_M) haal(x, z);
    },
    opruimen,
  };
}
