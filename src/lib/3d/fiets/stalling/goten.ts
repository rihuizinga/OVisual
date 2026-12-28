import * as THREE from 'three';
import type { Plaats } from '../../wereld/typen';
import { maakBouwsel, type Bouwsel } from '../vorm/bouwsel';
import type { Rekplek } from './opstelling';
import { gootstand, zetMatrix } from './rekken';

/** Oudere rekken hebben een rode greep; de nieuwere een blauwe, met een blauwe wig eronder. */
export type Greep = 'rood' | 'diepblauw';
/** Beugels en stickers zie je alleen van dichtbij. */
const [DICHTBIJ, DICHTBIJ_M, OPNIEUW_M] = [48, 7, 0.5];

/** De blauwe wig: dun bij de greep, dieper naar achteren en daar schuin afgesneden. Vooruit en omhoog, in meters. */
const WIG = [[-0.91, -0.045], [-0.9, -0.065], [-0.27, -0.155], [-0.2, -0.045]] as const;

function bouwNieuweGoot(b: Bouwsel) {
  b.doos([0, -0.03, 0], [0.1, 0.05, 1.8], 'verzinkt');
  // Opstaande randen, zodat het een goot is.
  for (const kant of [-0.046, 0.046]) b.doos([kant, 0.012, 0], [0.008, 0.045, 1.8], 'verzinkt');
  const vlak = new THREE.Shape(WIG.map(([z, y]) => new THREE.Vector2(z, y)));
  const wig = new THREE.ExtrudeGeometry(vlak, { depth: 0.112, bevelEnabled: false });
  b.vorm(wig.translate(0, 0, -0.056).rotateY(Math.PI / 2), 'diepblauw');
  b.buis([-0.17, -0.02, -0.93], [0.17, -0.02, -0.93], 0.017, 'verzinkt', 6);
  for (const kant of [-1, 1]) b.buis([kant * 0.045, -0.02, -0.93], [kant * 0.175, -0.02, -0.93], 0.02, 'diepblauw', 10);
}

/** Gebogen beugels die het wiel overeind houden, en een sticker met een vierkante code. */
function bouwBeugels(b: Bouwsel) {
  for (const kant of [-1, 1]) {
    const x = kant * 0.05;
    const lang: [number, number, number][] = [
      [x, 0.02, -0.62], [x, 0.04, -0.3], [x, 0.05, 0.1], [x, 0.09, 0.32], [x, 0.36, 0.5], [x, 0.42, 0.62], [x, 0.4, 0.78],
    ];
    b.bocht(lang, 0.011, 'verzinkt', 18, 6);
    b.bocht([[x, 0.02, -0.66], [x, 0.14, -0.72], [x, 0.24, -0.82], [x * 0.9, 0.26, -0.92]], 0.011, 'verzinkt', 8, 6);
    b.buis([x, 0.02, 0.62], [x, 0.41, 0.66], 0.011, 'verzinkt', 6);
    b.doos([kant * 0.0515, -0.022, -0.34], [0.002, 0.042, 0.11], 'diepblauw');
    b.doos([kant * 0.0525, -0.022, -0.365], [0.002, 0.032, 0.036], 'wit');
    b.doos([kant * 0.0525, -0.026, -0.315], [0.002, 0.01, 0.044], 'wit');
  }
  b.buis([-0.045, 0.26, -0.92], [0.045, 0.26, -0.92], 0.011, 'verzinkt', 6);
  b.buis([-0.05, 0.4, 0.78], [0.05, 0.4, 0.78], 0.011, 'verzinkt', 6);
}

const maakReeks = (bouw: (b: Bouwsel) => void, materiaal: THREE.Material, aantal: number) => {
  const b = maakBouwsel();
  bouw(b);
  return new THREE.InstancedMesh(b.klaar(), materiaal, Math.max(1, aantal));
};

/** De uittrekbare goten van de bovenste laag; één tekenopdracht, elk apart te bewegen. */
export function maakBovengoten(plekken: readonly Rekplek[], materiaal: THREE.Material, greep: Greep = 'rood') {
  const boven = plekken.filter((plek) => plek.boven);
  const nieuw = greep === 'diepblauw';
  const goten = maakReeks((b) => {
    if (nieuw) return bouwNieuweGoot(b);
    b.doos([0, -0.018, 0], [0.085, 0.025, 1.78], 'staal');
    b.buis([-0.13, -0.05, -0.93], [0.13, -0.05, -0.93], 0.014, 'rood', 3);
  }, materiaal, boven.length);
  goten.count = boven.length;
  const nummer = new Map(boven.map(({ id }, i) => [id, i]));
  const matrix = new THREE.Matrix4();
  const beugels = nieuw ? maakReeks(bouwBeugels, materiaal, DICHTBIJ) : null;
  if (beugels) {
    beugels.count = 0;
    beugels.frustumCulled = false;
    goten.add(beugels);
  }
  let laatst: Plaats | null = null;
  function zetBeugels(ik: Plaats) {
    if (!beugels) return;
    laatst = { ...ik };
    const dichtbij = boven.map((plek, i) => ({ i, m: Math.hypot(plek.stand.x - ik.x, plek.stand.z - ik.z) }))
      .filter(({ m }) => m < DICHTBIJ_M).sort((p, q) => p.m - q.m).slice(0, DICHTBIJ);
    beugels.count = dichtbij.length;
    dichtbij.forEach(({ i }, k) => {
      goten.getMatrixAt(i, matrix);
      beugels.setMatrixAt(k, matrix);
    });
    beugels.instanceMatrix.needsUpdate = true;
  }
  const zet = (plek: Rekplek, uit: number) => {
    const i = nummer.get(plek.id);
    if (i === undefined) return;
    goten.setMatrixAt(i, zetMatrix(matrix, gootstand(plek, uit)));
    goten.instanceMatrix.needsUpdate = true;
    if (laatst) zetBeugels(laatst);
  };
  boven.forEach((plek) => zet(plek, 0));
  return {
    goten, zet,
    ververs(ik: Plaats) {
      if (!laatst || Math.hypot(ik.x - laatst.x, ik.z - laatst.z) > OPNIEUW_M) zetBeugels(ik);
    },
    opruimen() {
      beugels?.geometry.dispose();
      beugels?.dispose();
    },
  };
}
