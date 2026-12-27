import * as THREE from 'three';
import type { Haltevertrek } from '@/services/ov/types';
import { REGELBORD_PX, tekenRegelbord, tekenTrambord, TRAMBORD_PX } from '../../borden/tekenHangbord';
import type { Schermregel } from '../../borden/tekenVertrekscherm';
import { plak, schermmateriaal } from '../basis/bordenvel';
import type { Bouwplaats } from '../basis/bouwplaats';
import { Oppervlak } from '../basis/oppervlak';
import type { Stift } from '../basis/tekenvel';
import { doos } from '../basis/vormen';
import { STAAL } from '../onderdelen/verven';

/** Een bord aan twee stangen: `y` is het midden, `tot` het plafond. */
export interface Hangplek {
  v: number;
  y: number;
  u: number;
  graden: number;
  breed: number;
  tot: number;
}

const DIK_M = 0.12;
const VEL = { breed: Math.max(REGELBORD_PX[0], TRAMBORD_PX[0]), hoog: REGELBORD_PX[1] + TRAMBORD_PX[1] };

function hangKast(plaats: Bouwplaats, { v, y, u, graden, breed, tot }: Hangplek, hoog: number, kleur: string) {
  const hoek = THREE.MathUtils.degToRad(graden);
  const [lv, lu] = [Math.cos(hoek), Math.sin(hoek)];
  plaats.lak(doos([breed + 0.06, hoog + 0.06, DIK_M], [v, y, u], { kleur, ruw: 0.35 }, { draai: [0, 180 - graden, 0] }));
  for (const opzij of [-breed * 0.36, breed * 0.36]) {
    plaats.lak(doos([0.09, tot - y + hoog / 2, 0.05], [v + lv * opzij, (tot + y - hoog / 2) / 2, u + lu * opzij], STAAL, {
      draai: [0, 180 - graden, 0],
    }));
  }
  // Je loopt eronderdoor, maar de camera kan er niet doorheen.
  const [b, d] = [breed / 2 + 0.03, DIK_M];
  const hoeken = [[-b, -d], [b, -d], [b, d], [-b, d]].map(([a, k]): [number, number] => [v + lv * a! - lu * k!, u + lu * a! + lv * k!]);
  plaats.hindernis(hoeken, y - hoog / 2, y + hoog / 2);
}

/** Het bord met de eerstvolgende treinen en het scherm met de trams; er staat alleen op wat de bron geeft. */
export function maakHalborden(plaats: Bouwplaats, trein: Hangplek, tram: Hangplek) {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [VEL.breed, VEL.hoog];
  const beeld = new THREE.CanvasTexture(canvas);
  [beeld.colorSpace, beeld.anisotropy] = [THREE.SRGBColorSpace, 8];
  const vlak = new Oppervlak();
  for (const [plek, [b, h], begin, kleur] of [
    [trein, REGELBORD_PX, 0, '#0b3b91'], [tram, TRAMBORD_PX, REGELBORD_PX[1], '#16181b'],
  ] as const) {
    const hoog = (plek.breed * h) / b;
    hangKast(plaats, plek, hoog, kleur);
    const hoek = THREE.MathUtils.degToRad(plek.graden);
    const [x, z] = [plek.v + Math.sin(hoek) * (DIK_M / 2 + 0.005), plek.u - Math.cos(hoek) * (DIK_M / 2 + 0.005)];
    plak(vlak, VEL, { x: 0, y: begin, b, h }, [plek.breed, hoog], { x, y: plek.y, z, graden: plek.graden });
  }
  let [treinen, trams]: [readonly Schermregel[] | null, readonly Haltevertrek[] | null] = [null, null];
  let minuut = -1;
  const teken = () => {
    const stift: Stift | null = canvas.getContext('2d');
    if (!stift) return;
    const nu = Date.now();
    // Een trein die al weg is, hoeft er niet meer op.
    tekenRegelbord(stift, treinen?.filter(({ verwacht }) => Date.parse(verwacht) > nu - 30_000) ?? null);
    stift.save();
    stift.translate(0, REGELBORD_PX[1]);
    tekenTrambord(stift, trams, nu);
    stift.restore();
    beeld.needsUpdate = true;
  };
  const ververs = () => {
    const nu = Math.floor(Date.now() / 60_000);
    if (nu !== minuut) teken();
    minuut = nu;
  };
  ververs();
  plaats.bewegers.push({ laag: 'boven', groep: new THREE.Mesh(vlak.bouw(), schermmateriaal(beeld, 0.7)), vanBuiten: 24, ververs });
  return {
    zetTreinen(regels: readonly Schermregel[]) {
      treinen = [...regels].sort((a, b) => a.gepland.localeCompare(b.gepland));
      teken();
    },
    zetTrams(ritten: readonly Haltevertrek[] | null) {
      trams = ritten;
      teken();
    },
  };
}

export type Halborden = ReturnType<typeof maakHalborden>;
