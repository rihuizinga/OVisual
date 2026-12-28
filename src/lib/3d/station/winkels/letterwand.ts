import * as THREE from 'three';
import { laatTekeningLos } from '@/lib/3d/licht/zuinig';
import { losseLetters } from '../../merken/losseLetters';
import type { Bouwplaats } from '../basis/bouwplaats';
import { plak } from '../basis/bordenvel';
import { Oppervlak } from '../basis/oppervlak';
import { tekenvel } from '../basis/tekenvel';
import { DONKERSTAAL } from '../onderdelen/verven';
import type { Pandmaat, Winkelpand } from './pand';
import type { Zaak } from './zaak';

const WAND = { kleur: '#f2f4f5', ruw: 0.6 };
/** Gewone hoogte van de letters op de wand, hoe fijn ze getekend zijn, en de maat van het ronde bordje. */
const BORD_LOS_M = 0.3;
const [LETTER_M, PX_PER_M, ROND_M, ROND_PX] = [0.44, 320, 0.74, 192];

/** Witte wand boven de winkel met losse, verlichte letters, en waar dat zo is een rond bordje dat haaks naar voren steekt. */
export function hangLetterwand(plaats: Bouwplaats, pand: Winkelpand, { op, blok }: Pandmaat, zaak: Zaak | null, top: number) {
  const { breed, hoog, y, graden } = pand;
  plaats.lak(blok([breed, top - hoog + 0.02, 0.1], [0.05, hoog, 0], WAND));
  if (!zaak) return;
  const { lang, teken, rond, bord, hoog: letterhoogte = LETTER_M } = losseLetters(zaak.naam);
  const lh = Math.round(letterhoogte * PX_PER_M);
  const [lb, vel] = [Math.ceil(lang * lh), { breed: 0, hoog: Math.max(lh, rond ? ROND_PX : 0) }];
  vel.breed = lb + (rond ? ROND_PX + 4 : 0);
  const beeld = new THREE.CanvasTexture(tekenvel(vel.breed, vel.hoog, (stift) => {
    teken(stift, lb, lh);
    stift.translate(lb + 4, 0);
    rond?.(stift, ROND_PX, ROND_PX);
  }));
  [beeld.colorSpace, beeld.anisotropy] = [THREE.SRGBColorSpace, 8];
  laatTekeningLos(beeld);
  const vlak = new Oppervlak();
  const midden = pand.letters ?? 0;
  const [x, z] = op(bord ? -BORD_LOS_M : -0.06, midden);
  const stand = { x, y: y + (hoog + top) / 2, z, graden };
  plak(vlak, vel, { x: 0, y: 0, b: lb, h: lh }, [lang * letterhoogte, letterhoogte], stand);
  // Een bord hangt vrij voor de wand, op twee pinnen.
  if (bord) {
    for (const opzij of [-0.3, 0.3]) {
      plaats.lak(blok([0.03, 0.03, BORD_LOS_M - 0.03], [0.015 - BORD_LOS_M / 2, (hoog + top) / 2, midden + opzij], DONKERSTAAL));
    }
  }
  if (rond) {
    const [ver, opzij, hoogte] = [-0.5, breed / 2 - 0.6, hoog - 0.28];
    plaats.lak(blok([0.03, 0.03, 0.9], [-0.45, hoogte + ROND_M / 2, opzij], DONKERSTAAL));
    for (const kant of [-1, 1]) {
      const [rx, rz] = op(ver, opzij + kant * 0.03);
      const stand = { x: rx, y: y + hoogte, z: rz, graden: graden + kant * 90 };
      plak(vlak, vel, { x: lb + 4, y: 0, b: ROND_PX, h: ROND_PX }, [ROND_M, ROND_M], stand);
    }
  }
  plaats.los(new THREE.Mesh(vlak.bouw(), new THREE.MeshStandardMaterial({
    map: beeld, emissiveMap: beeld, emissive: '#ffffff',
    // Een bord is een groot vlak en straalt al snel te fel.
    emissiveIntensity: bord ? 0.16 : 0.5,
    roughness: 0.5, transparent: true, depthWrite: false,
  })));
}
