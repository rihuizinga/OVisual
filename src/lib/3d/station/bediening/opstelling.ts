import * as THREE from 'three';
import type { Bedienbaar, Handeling, Plaats, Stand } from '../../wereld/typen';
import type { Bouwplaats, Laag } from '../basis/bouwplaats';
import type { Plaatsing } from '../basis/inrichting';
import type { Drie, Vorm } from '../basis/vormen';
import type { Stationsgebeurtenis } from '../typen';
import type { Beeldschermen } from './beeldschermen';

/** Wat de reiziger heeft gedaan, en wat dus voor het hele station geldt. */
export interface Reisstand {
  ingecheckt: boolean;
  /** Uitgecheckt, maar nog niet opnieuw ingecheckt: een poortje laat je dan gewoon uit. */
  netUit?: boolean;
}

/** Eén bedienbaar ding op zijn plek. Maten zijn die van het meubel zelf: x opzij, y omhoog, +z naar voren. */
export interface Opstelling {
  id: string;
  /** Wat er beweegt of oplicht. Alles hierin is onzichtbaar zolang niemand het gebruikt, dus het kost dan geen tekenwerk. */
  groep: THREE.Group;
  schermen: Beeldschermen;
  reis: Reisstand;
  deel: (vorm: Vorm) => THREE.Mesh;
  plek: (hier: Drie) => Plaats;
  /** Laat horen dat het ding gebruikt wordt. */
  klink: (wat: Stationsgebeurtenis, sec?: number) => void;
  /** Staan op `ver` meter voor het ding, met je neus ernaartoe. */
  sta: (ver: number, opzij?: number) => Stand;
}

export interface Voorwerp {
  bedienbaar: Bedienbaar;
  ververs?: (sec: number) => void;
}

export const doe = (id: string, naam: string, gebaar: Handeling['gebaar'], actie: () => void): Handeling => ({
  id,
  naam,
  ...(gebaar && { gebaar }),
  doe: actie,
});

/** Zet een meubel klaar om te bedienen; de vorm zelf staat er al. */
export function maakOpstelling(
  plaats: Bouwplaats,
  laag: Laag,
  id: string,
  { x: v, y, z: u, hoek }: Plaatsing,
  gedeeld: Pick<Opstelling, 'schermen' | 'reis'>,
): Opstelling {
  const groep = new THREE.Group();
  groep.position.set(v, y, u);
  groep.rotation.y = Math.PI - hoek;
  const plek = ([x, hoog, z]: Drie): Plaats => {
    const [a, b] = plaats.stelsel.naarWereld(v - Math.cos(hoek) * x + Math.sin(hoek) * z, u - Math.sin(hoek) * x - Math.cos(hoek) * z);
    return { x: a, y: y + hoog, z: b };
  };
  return {
    ...gedeeld,
    id,
    groep,
    plek,
    klink: (wat, sec) => plaats.meld(wat, plek([0, 1.1, 0.1]), sec),
    sta: (ver, opzij = 0) => ({ ...plek([opzij, 0, ver]), hoek: plaats.stelsel.hoek(hoek + Math.PI) }),
    deel(vorm) {
      const deel = new THREE.Mesh(vorm, plaats.materialen.lak);
      deel.castShadow = laag === 'boven';
      deel.visible = false;
      groep.add(deel);
      return deel;
    },
  };
}
