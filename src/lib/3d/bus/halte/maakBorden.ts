import * as THREE from 'three';
import type { Haltevertrek } from '@/services/ov/types';
import { plak, schermmateriaal, Vel, type Uitsnede } from '../../station/basis/bordenvel';
import { Oppervlak } from '../../station/basis/oppervlak';
import { tekenvel, type Stift } from '../../station/basis/tekenvel';
import type { Busstelsel } from '../stelsel';
import type { Busstationskaart } from './delft';
import { MATEN } from './indeling';
import { bijPerron, HALTEBORD, leegScherm, SCHERM, tekenHaltebord, tekenScherm, wachttijd } from './tekenBorden';

/** Eén vel voor alle borden en schermen: twee schermen naast elkaar, daaronder de haltebordjes. */
const VEL = { breed: 768, hoog: 736 } as const;
const [SCHERM_M, BORD_M] = [[1.15, 0.52], [0.46, 0.742]] as const;
const [SCHERM_Y, BORD_Y] = [2.62, 2.6];
/** De voor- en achterkant hangen zo ver van de paal af. */
const DIK_M = 0.05;

/** De borden op de palen. De schermen tekenen we alleen opnieuw als er iets anders op moet staan. */
export function maakBorden({ perrons, naam }: Busstationskaart, { naar, hoek }: Busstelsel) {
  const vel = new Vel(VEL.breed, VEL.hoog);
  const vlak = new Oppervlak();
  let stift: Stift | null = null;
  const canvas = tekenvel(VEL.breed, VEL.hoog, (pen) => (stift = pen));

  const hang = (uit: Uitsnede, maat: readonly [number, number], y: number, langs: number, opzij: number) => {
    for (const kant of [-1, 1]) {
      const [x, z] = naar(langs + kant * DIK_M, opzij);
      plak(vlak, vel, uit, [...maat], { x, y, z, graden: THREE.MathUtils.radToDeg(hoek) + (kant < 0 ? 180 : 0) });
    }
  };
  const teken = ({ x, y, b, h }: Uitsnede, doe: (pen: Stift) => void) => {
    if (!stift) return;
    stift.save();
    stift.beginPath();
    stift.rect(x, y, b, h);
    stift.clip();
    stift.translate(x, y);
    doe(stift);
    stift.restore();
  };
  const schermen = perrons.map(({ letter, langs, rand }) => {
    const plek = vel.leg(SCHERM.b, SCHERM.h);
    hang(plek, SCHERM_M, SCHERM_Y, langs + MATEN.scherm.langs, rand + MATEN.scherm.opzij);
    return { letter, plek, stond: '' };
  });
  for (const { letter, langs, rand, lijnen } of perrons) {
    const plek = vel.leg(HALTEBORD.b, HALTEBORD.h);
    hang(plek, BORD_M, BORD_Y, langs + MATEN.paal.langs, rand + MATEN.paal.opzij);
    teken(plek, (pen) => tekenHaltebord(pen, naam.replace(/^.*, /, ''), letter, lijnen));
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const materiaal = schermmateriaal(map, 0.75, 0.8);
  const beeld = new THREE.Mesh(vlak.bouw(), materiaal);

  return {
    beeld,
    /** Zet de tijden op de schermen; kost niets zolang er hetzelfde blijft staan. */
    toon(alle: readonly Haltevertrek[] | null, nu: number) {
      const minuut = Math.floor(nu / 60_000);
      for (const scherm of schermen) {
        const ritten = bijPerron(alle, scherm.letter, nu);
        const regels = ritten.map((rit) => `${rit.lijn} ${rit.bestemming} ${wachttijd(rit, nu)}`);
        const staat = [minuut, leegScherm(alle), ...regels].join('|');
        if (staat === scherm.stond) continue;
        scherm.stond = staat;
        teken(scherm.plek, (pen) => tekenScherm(pen, scherm.letter, alle, nu));
        map.needsUpdate = true;
      }
    },
    opruimen() {
      beeld.geometry.dispose();
      materiaal.dispose();
      map.dispose();
    },
  };
}
