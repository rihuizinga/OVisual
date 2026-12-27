import * as THREE from 'three';
import { klem, meng } from '@/lib/rekenen/getal';
import { doos, stang, voegSamen, zacht, type Verf, type Vorm } from '../../station/basis/vormen';
import { BINNEN, DEUREN, DEUR_BOVEN, DEUR_ONDER, HALF } from './maten';
import { GEEL } from './stoelen';

const LIJST: Verf = { kleur: '#1a1d20', ruw: 0.35 };
const HOOGTE = DEUR_BOVEN - DEUR_ONDER;
const VLEUGEL_M = (DEUREN[0]!.tot - DEUREN[0]!.van) / 2 - 0.012;
/** Zover draait een vleugel naar binnen; open staat hij dwars op de bus, tegen de zijkant van de opening. */
const OPEN = THREE.MathUtils.degToRad(88);

type Kant = 1 | -1;

/** Een vleugel met het scharnier op nul; dicht loopt hij naar achteren (1) of naar voren (-1). */
function bouwLijst(kant: Kant): Vorm {
  const [l, m] = [VLEUGEL_M, (kant * VLEUGEL_M) / 2];
  const greep = kant * (l - 0.1);
  return voegSamen([
    ...[0.022, l - 0.022].map((z) => doos([0.04, HOOGTE, 0.045], [0, 0, kant * z], LIJST)),
    doos([0.04, 0.09, l], [0, 0, m], LIJST), doos([0.04, 0.08, l], [0, HOOGTE - 0.08, m], LIJST),
    stang([-0.06, 0.75, greep], [-0.06, 1.45, greep], 0.014, GEEL, 6),
    ...[0.75, 1.42].map((y) => zacht([0.06, 0.03, 0.03], [-0.03, y, greep], GEEL, 0.005)),
  ]);
}

export interface Deurvormen {
  lijsten: Record<'voor' | 'achter', Vorm>;
  glas: THREE.BufferGeometry;
}

export const bouwDeurvormen = (): Deurvormen => ({
  lijsten: { voor: bouwLijst(1), achter: bouwLijst(-1) },
  glas: new THREE.BoxGeometry(0.012, HOOGTE - 0.16, VLEUGEL_M - 0.08).translate(0, HOOGTE / 2, 0),
});

/** Alle vleugels van de bus: twee per deur, die tegelijk naar binnen draaien. */
export function maakDeuren({ lijsten, glas }: Deurvormen, lak: THREE.Material, ruit: THREE.Material) {
  const aantal = DEUREN.length;
  const [voor, achter] = [lijsten.voor, lijsten.achter].map((vorm) => new THREE.InstancedMesh(vorm, lak, aantal)) as
    [THREE.InstancedMesh, THREE.InstancedMesh];
  const ruiten = new THREE.InstancedMesh(glas, ruit, aantal * 2);
  const alle = [voor, achter, ruiten];
  const [as, een] = [new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 1, 1)];
  const [stand, midden, draai, plek] = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3()];

  function zetVleugel(deur: number, kant: Kant, open: number) {
    const { van, tot } = DEUREN[deur]!;
    draai.setFromAxisAngle(as, -kant * OPEN * open);
    // Het scharnier schuift een stukje mee naar binnen, zodat de vleugel nergens buiten steekt.
    plek.set(meng(HALF - 0.03, BINNEN + 0.02, open), DEUR_ONDER, (kant === 1 ? van : tot) + kant * 0.03 * open);
    stand.compose(plek, draai, een);
    (kant === 1 ? voor : achter).setMatrixAt(deur, stand);
    ruiten.setMatrixAt(deur * 2 + (kant === 1 ? 0 : 1), stand.multiply(midden.makeTranslation(0, 0, (kant * VLEUGEL_M) / 2)));
  }
  /** Per deur hoe ver hij openstaat, van 0 tot 1. */
  function zet(open: readonly number[]) {
    open.forEach((deel, deur) => {
      zetVleugel(deur, 1, klem(deel));
      zetVleugel(deur, -1, klem(deel));
    });
    for (const beeld of alle) beeld.instanceMatrix.needsUpdate = true;
  }
  zet(DEUREN.map(() => 0));
  for (const beeld of alle) beeld.frustumCulled = false;
  return { beelden: alle, zet, opruimen: () => alle.forEach((beeld) => beeld.dispose()) };
}
