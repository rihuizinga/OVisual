import * as THREE from 'three';
import { isZuinig } from '../licht/zuinig';
import { bouwGrondfoto } from '../omgeving/grondfoto';
import { ruimOp } from '../omgeving/ruimOp';
import { bouwSporen } from '../spoor/bouwSporen';
import type { Materialen } from '../spoor/materialen';
import { herhaal, stroken } from '../spoor/vlakken';
import { SPOOR_Y } from '../spoor/wereld';
import type { Coordinaat } from '@/services/ov/types';
import type { Baan } from './baan';

export const BLOK_M = 300;
const FOTO_STRAAL_M = 210;
/** Vanuit de trein zie je op een telefoon geen verschil, en het scheelt per blok ruim twee megabyte. */
const [FOTO_PX, ZUINIG_PX] = [1024, 768];
const TUSSEN_MASTEN_M = 60;
const MAST_OPZIJ_M = 3.4;
const DRAAD_Y = SPOOR_Y + 5.5;

/** Iets in de wereld dat opschuift als het middelpunt verandert. */
export interface Blok {
  groep: THREE.Group;
  midden: Coordinaat;
  opruimen: () => void;
}

/** Stuk van je eigen spoor met bovenleiding en een scherpe luchtfoto eronder. In een tunnel staan geen masten. */
export function bouwBlok(
  baan: Baan, nummer: number, materialen: Materialen, vraagBeeld: () => void, inTunnel: (langs: number) => boolean = () => false,
): Blok {
  const [van, tot] = [nummer * BLOK_M, Math.min(baan.lengte, (nummer + 1) * BLOK_M)];
  const midden = baan.plek((van + tot) / 2);
  const { punten, plekOp } = baan.stuk(van, tot, midden);
  const { vlak, foto } = bouwGrondfoto(midden, FOTO_STRAAL_M, -0.12 + (nummer % 3) * 0.02, vraagBeeld, isZuinig() ? ZUINIG_PX : FOTO_PX);

  const mastplekken = Array.from({ length: Math.floor((tot - van) / TUSSEN_MASTEN_M) }, (_, i) => van + (i + 0.5) * TUSSEN_MASTEN_M);
  const masten = mastplekken.filter((langs) => !inTunnel(langs)).map((langs) => {
    const { x, z, dx, dz } = plekOp(langs);
    const opzij = (afstand: number) => ({ x: x - dz * afstand, z: z + dx * afstand, hoek: Math.atan2(-dz, dx) });
    return { paal: { ...opzij(MAST_OPZIJ_M), y: 3.5 }, arm: { ...opzij(MAST_OPZIJ_M / 2 - 0.2), y: DRAAD_Y + 0.9 } };
  });
  const groep = new THREE.Group();
  const palen = herhaal(new THREE.BoxGeometry(0.22, 7, 0.22), materialen.paal, masten.map(({ paal }) => paal));
  palen.castShadow = true;
  groep.add(
    vlak,
    ...bouwSporen([punten], materialen),
    palen,
    herhaal(new THREE.BoxGeometry(0.08, 0.08, MAST_OPZIJ_M + 0.6), materialen.paal, masten.map(({ arm }) => arm)),
    stroken([punten], [{ van: -0.02, tot: 0.02 }], DRAAD_Y, materialen.paal),
  );
  return {
    groep,
    midden,
    opruimen() {
      ruimOp(groep);
      foto.dispose();
      vlak.material.dispose();
    },
  };
}
