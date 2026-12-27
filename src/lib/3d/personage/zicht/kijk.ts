import type * as THREE from 'three';

/** Zo ver naast het beeld tekenen we iemand nog: een uitgestoken arm of een kar hoort er ook bij. */
const RUIM_M = 1.6;
/** En dit deel van de afstand erbij, zodat er ook in een vlugge draai niemand te laat verschijnt. */
const RUIM_DEEL = 0.12;
/** Tot het midden van iemand die staat. */
const MIDDEN_M = 0.9;

const kijk = { aan: false, plek: [0, 0, 0], heen: [0, 0, -1], opzij: [1, 0, 0], op: [0, 1, 0], breed: 1, hoog: 1 };

function zetAs(as: number[], getallen: readonly number[], kolom: number, keer = 1) {
  for (let k = 0; k < 3; k++) as[k] = getallen[kolom * 4 + k]! * keer;
}

/** Elk beeld aanroepen, als de camera op zijn plek staat. Met null tekenen we ook wie buiten beeld is, zoals voor een spiegel. */
export function zetKijk(camera: THREE.PerspectiveCamera | null) {
  kijk.aan = camera !== null;
  if (!camera) return;
  camera.updateMatrixWorld();
  const { elements } = camera.matrixWorld;
  zetAs(kijk.opzij, elements, 0);
  zetAs(kijk.op, elements, 1);
  zetAs(kijk.heen, elements, 2, -1);
  zetAs(kijk.plek, elements, 3);
  kijk.hoog = Math.tan((camera.fov * Math.PI) / 360) / camera.zoom;
  kijk.breed = kijk.hoog * camera.aspect;
}

/** Kan iemand op deze plek in beeld zijn? `groep` zegt waar de groep zelf staat, zoals een trein. */
export function inBeeld(x: number, y: number, z: number, { elements: g }: THREE.Matrix4): boolean {
  if (!kijk.aan) return true;
  const hoog = y + MIDDEN_M;
  const dx = g[0]! * x + g[4]! * hoog + g[8]! * z + g[12]! - kijk.plek[0]!;
  const dy = g[1]! * x + g[5]! * hoog + g[9]! * z + g[13]! - kijk.plek[1]!;
  const dz = g[2]! * x + g[6]! * hoog + g[10]! * z + g[14]! - kijk.plek[2]!;
  const op = (as: readonly number[]) => dx * as[0]! + dy * as[1]! + dz * as[2]!;
  const diep = op(kijk.heen);
  if (diep < -RUIM_M) return false;
  const ruim = RUIM_M + Math.max(0, diep) * RUIM_DEEL;
  return Math.abs(op(kijk.opzij)) < diep * kijk.breed + ruim && Math.abs(op(kijk.op)) < diep * kijk.hoog + ruim;
}
