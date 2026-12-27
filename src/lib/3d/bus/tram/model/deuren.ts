import * as THREE from 'three';
import { klem } from '@/lib/rekenen/getal';
import { doos, voegSamen, type Verf, type Vorm } from '../../../station/basis/vormen';
import type { Bak } from '../../binnen/ligging';
import { alleDeuren, BAK, DEUR_BOVEN, DEUR_ONDER, HALF } from '../maten';

const LIJST: Verf = { kleur: '#1a1d20', ruw: 0.35 };
const HOOGTE = DEUR_BOVEN - DEUR_ONDER;
/** De vormen zijn één meter breed en worden op maat gerekt. */
const vorm = (): Vorm => voegSamen([
  ...[-0.46, 0.46].map((z) => doos([0.035, HOOGTE, 0.08], [0, 0, z], LIJST)),
  doos([0.035, 0.34, 1], [0, 0, 0], LIJST), doos([0.035, 0.1, 1], [0, HOOGTE - 0.1, 0], LIJST),
]);
export const bouwDeurvormen = () => ({
  lijst: vorm(), glas: new THREE.BoxGeometry(0.012, HOOGTE - 0.42, 0.86).translate(0, 0.33 + (HOOGTE - 0.42) / 2, 0),
});
export type Deurvormen = ReturnType<typeof bouwDeurvormen>;

interface Vleugel {
  bak: number;
  /** Nummer van de deur: eerst alle rechter, dan alle linker. */
  deur: number;
  kant: 1 | -1;
  z: number;
  breed: number;
  /** Kant waar hij heen schuift. */
  heen: 1 | -1;
}

const PER_KANT = alleDeuren(1).length;
const VLEUGELS: readonly Vleugel[] = ([1, -1] as const).flatMap((kant) => alleDeuren(kant).flatMap(({ bak, van, tot }, i): Vleugel[] => {
  const [deur, z0, z1] = [kant === 1 ? i : PER_KANT + i, van - bak * BAK, tot - bak * BAK];
  if (tot - van < 1) return [{ bak, deur, kant, z: (z0 + z1) / 2, breed: z1 - z0, heen: bak === 0 ? 1 : -1 }];
  const breed = (z1 - z0) / 2;
  return [{ bak, deur, kant, z: z0 + breed / 2, breed, heen: -1 }, { bak, deur, kant, z: z1 - breed / 2, breed, heen: 1 }];
}));

/** Zo ver komt een deur eerst naar buiten voor hij langs de wand schuift. */
const UIT_M = 0.07;

/** Deuren die naar buiten komen en langs de wand schuiven. Ze liggen in de wereld en niet in een bak: zo is het één beeld. */
export function maakTramdeuren({ lijst, glas }: Deurvormen, lak: THREE.Material, ruit: THREE.Material) {
  const beelden = [new THREE.InstancedMesh(lijst, lak, VLEUGELS.length), new THREE.InstancedMesh(glas, ruit, VLEUGELS.length)];
  for (const beeld of beelden) beeld.frustumCulled = false;
  const [plek, op, as, draai] = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Vector3(0, 1, 0), new THREE.Quaternion()];
  const [punt, maat] = [new THREE.Vector3(), new THREE.Vector3()];
  return {
    beelden,
    zet(bakken: readonly Bak[], open: readonly number[]) {
      VLEUGELS.forEach(({ bak, deur, kant, z, breed, heen }, i) => {
        const { x: wx, y: wy, z: wz, hoek } = bakken[bak]!.stand;
        const deel = klem(open[deur] ?? 0);
        const [uit, schuif] = [klem(deel * 5), klem((deel - 0.12) / 0.88)];
        op.compose(punt.set(wx, wy, wz), draai.setFromAxisAngle(as, -hoek), maat.set(1, 1, 1));
        punt.set(kant * (HALF - 0.03 + UIT_M * uit), DEUR_ONDER, z + heen * schuif * (breed - 0.03));
        plek.compose(punt, draai.identity(), maat.set(1, 1, breed - 0.01));
        op.multiply(plek);
        for (const beeld of beelden) beeld.setMatrixAt(i, op);
      });
      for (const beeld of beelden) beeld.instanceMatrix.needsUpdate = true;
    },
    opruimen: () => beelden.forEach((beeld) => beeld.dispose()),
  };
}
