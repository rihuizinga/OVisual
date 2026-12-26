import * as THREE from 'three';
import { oppervlak } from '@/lib/wegen/grenzen';
import type { Punt } from '../../../spoor/spoorpad';
import { driehoeken } from '../../straat/vormen';
import type { Plein } from './kies';

/** Wat de grafische kaart op een vlak tekent; dezelfde nummers staan in `materiaal.ts`. */
export const VLAK = { lappen: 0, muur: 1, grond: 2, staal: 3 } as const;
/** Hoogten boven de stoep, geschat. De bestrating ligt een haar boven de gewone straat, zodat ze niet door elkaar flikkeren. */
export const HOOGTE = { lappen: 0.008, muur: 0.36, grond: 0.26, staal: 0.33 } as const;

interface Bak {
  plek: number[];
  normaal: number[];
  /** Soort vlak en de afstand langs een muur. */
  vlak: number[];
}

function legVlak({ plek, normaal, vlak }: Bak, ringen: readonly Punt[][], soort: keyof typeof VLAK) {
  for (const punt of driehoeken(ringen).flat()) {
    plek.push(punt[0], HOOGTE[soort], punt[1]);
    normaal.push(0, 1, 0);
    vlak.push(VLAK[soort], 0);
  }
}

/** Zijkanten langs alle randen, met de buitenkant naar buiten: bij een gat is dat het gat in. */
function legZijkant({ plek, normaal, vlak }: Bak, ringen: readonly Punt[][], soort: keyof typeof VLAK) {
  const hoog = HOOGTE[soort];
  ringen.forEach((ring, nummer) => {
    const kant = (oppervlak(ring) > 0 ? 1 : -1) * (nummer === 0 ? 1 : -1);
    let langs = 0;
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length]!;
      const ver = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (ver < 0.01) return;
      const n = [(kant * (b[1] - a[1])) / ver, 0, (-kant * (b[0] - a[0])) / ver] as const;
      const einde = langs + ver;
      const hoeken = [[a, 0, langs], [b, 0, einde], [b, hoog, einde], [a, 0, langs], [b, hoog, einde], [a, hoog, langs]] as const;
      // De voorkant van een driehoek is de kant waar zijn hoeken linksom gaan.
      const goedom = kant > 0 ? [...hoeken].reverse() : hoeken;
      for (const [[x, z], y, l] of goedom) {
        plek.push(x, y, z);
        normaal.push(...n);
        vlak.push(VLAK[soort], l);
      }
      langs += ver;
    });
  });
}

/** Het hele plein in één vorm, zodat het één tekenopdracht kost. */
export function bouwPlein({ lappen, bedden, muren, platen }: Plein): THREE.BufferGeometry {
  const bak: Bak = { plek: [], normaal: [], vlak: [] };
  for (const ringen of lappen) legVlak(bak, ringen, 'lappen');
  for (const ringen of bedden) legVlak(bak, ringen, 'grond');
  for (const [soort, lijst] of [['muur', muren], ['staal', platen]] as const) {
    for (const ringen of lijst) {
      legVlak(bak, ringen, soort);
      legZijkant(bak, ringen, soort);
    }
  }
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(bak.plek, 3));
  vorm.setAttribute('normal', new THREE.Float32BufferAttribute(bak.normaal, 3));
  return vorm.setAttribute('vlak', new THREE.Float32BufferAttribute(bak.vlak, 2));
}
