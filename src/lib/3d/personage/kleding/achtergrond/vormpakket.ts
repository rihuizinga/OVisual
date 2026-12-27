import * as THREE from 'three';

type Getallen = Float32Array | Uint8Array | Uint16Array | Uint32Array;

/** Een vorm als losse getallen, om van de werker naar het beeld te sturen. */
export interface Vormpakket {
  naam: string;
  lijsten: { soort: string; getallen: Getallen; maat: number; genormaliseerd: boolean }[];
  index: Getallen;
  /** De driehoeken voor een paar meter verderop. */
  grof: Uint32Array;
}

export function pakIn(naam: string, vorm: THREE.BufferGeometry): Vormpakket {
  const lijsten = Object.entries(vorm.attributes).map(([soort, deel]) => {
    const { array, itemSize, normalized } = deel as THREE.BufferAttribute;
    return { soort, getallen: array as Getallen, maat: itemSize, genormaliseerd: normalized };
  });
  return { naam, lijsten, index: vorm.getIndex()!.array as Getallen, grof: vorm.userData.grof as Uint32Array };
}

export function pakUit({ lijsten, index, grof }: Vormpakket): THREE.BufferGeometry {
  const vorm = new THREE.BufferGeometry();
  for (const { soort, getallen, maat, genormaliseerd } of lijsten) {
    vorm.setAttribute(soort, new THREE.BufferAttribute(getallen, maat, genormaliseerd));
  }
  vorm.setIndex(new THREE.BufferAttribute(index, 1));
  vorm.userData.grof = grof;
  return vorm;
}

/** De geheugenblokken, om over te dragen in plaats van te kopiëren. */
export const blokkenVan = ({ lijsten, index, grof }: Vormpakket): ArrayBuffer[] =>
  [...lijsten.map(({ getallen }) => getallen), index, grof].map(({ buffer }) => buffer as ArrayBuffer);
