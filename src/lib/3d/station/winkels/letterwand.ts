import * as THREE from 'three';
import { losseLetters } from '../../merken/losseLetters';
import type { Bouwplaats } from '../basis/bouwplaats';
import { plak } from '../basis/bordenvel';
import { Oppervlak } from '../basis/oppervlak';
import { tekenvel } from '../basis/tekenvel';
import { DONKERSTAAL } from '../onderdelen/verven';
import type { Pandmaat, Winkelpand } from './pand';
import type { Zaak } from './zaak';

const WAND = { kleur: '#f3f0e8', ruw: 0.6 };
/** Hoogte van de letters op de wand en op het vel, en de maat van het ronde bordje. */
const [LETTER_M, LETTER_PX, ROND_M, ROND_PX] = [0.44, 112, 0.74, 192];

/** Witte wand boven de winkel met losse, verlichte letters, en waar dat zo is een rond bordje dat haaks naar voren steekt. */
export function hangLetterwand(plaats: Bouwplaats, pand: Winkelpand, { op, blok }: Pandmaat, zaak: Zaak | null, top: number) {
  const { breed, hoog, y, graden } = pand;
  plaats.lak(blok([breed, top - hoog + 0.02, 0.1], [0.05, hoog, 0], WAND));
  if (!zaak) return;
  const { lang, teken, rond } = losseLetters(zaak.naam);
  const [lb, vel] = [Math.ceil(lang * LETTER_PX), { breed: 0, hoog: rond ? ROND_PX : LETTER_PX }];
  vel.breed = lb + (rond ? ROND_PX + 4 : 0);
  const beeld = new THREE.CanvasTexture(tekenvel(vel.breed, vel.hoog, (stift) => {
    teken(stift, lb, LETTER_PX);
    stift.translate(lb + 4, 0);
    rond?.(stift, ROND_PX, ROND_PX);
  }));
  [beeld.colorSpace, beeld.anisotropy] = [THREE.SRGBColorSpace, 8];
  const vlak = new Oppervlak();
  const [x, z] = op(-0.03, 0);
  plak(vlak, vel, { x: 0, y: 0, b: lb, h: LETTER_PX }, [lang * LETTER_M, LETTER_M], { x, y: y + (hoog + top) / 2, z, graden });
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
    map: beeld, emissiveMap: beeld, emissive: '#ffffff', emissiveIntensity: 0.5, roughness: 0.5, transparent: true, depthWrite: false,
  })));
}
