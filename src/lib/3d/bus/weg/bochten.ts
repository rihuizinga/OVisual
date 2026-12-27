import type { Punt } from '../../spoor/spoorpad';

/** Een hoek in de weg, met hoe ruim de bus hem neemt. */
export interface Wegpunt {
  op: Punt;
  /** Straal van de bocht, in meters; zonder getal rijdt hij vrijwel recht door. */
  straal?: number;
}

const FLAUW_M = 40;
/** Om de zoveel meter een punt in een bocht. */
const FIJN_M = 0.7;

const min = (a: Punt, b: Punt): Punt => [a[0] - b[0], a[1] - b[1]];
const eenheid = ([x, z]: Punt): Punt => {
  const lang = Math.hypot(x, z) || 1;
  return [x / lang, z / lang];
};

/** Waar twee lijnen elkaar kruisen, elk als een punt en een richting. */
export function kruising(a: Punt, [ax, az]: Punt, b: Punt, [bx, bz]: Punt): Punt {
  const [dx, dz] = min(b, a);
  const t = (dx * bz - dz * bx) / (ax * bz - az * bx);
  return [a[0] + ax * t, a[1] + az * t];
}

/** Maakt van hoeken nette cirkelbogen. Past een boog niet tussen zijn buren, dan wordt hij krapper. */
export function rondAf(weg: readonly Wegpunt[]): Punt[] {
  const uit: Punt[] = [weg[0]!.op];
  for (let i = 1; i < weg.length - 1; i++) {
    const { op, straal = FLAUW_M } = weg[i]!;
    const [terug, verder] = [min(weg[i - 1]!.op, op), min(weg[i + 1]!.op, op)];
    const [a, b] = [eenheid(terug), eenheid(verder)];
    const half = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1]))) / 2;
    const draai = Math.PI - 2 * half;
    if (draai < 0.01) {
      uit.push(op);
      continue;
    }
    const ruimte = Math.min(Math.hypot(...terug), Math.hypot(...verder)) * 0.49;
    const raak = Math.min(straal / Math.tan(half), ruimte);
    const r = raak * Math.tan(half);
    const midden = eenheid([a[0] + b[0], a[1] + b[1]]);
    const hart: Punt = [op[0] + (midden[0] * r) / Math.sin(half), op[1] + (midden[1] * r) / Math.sin(half)];
    const begin = min([op[0] + a[0] * raak, op[1] + a[1] * raak], hart);
    const kant = Math.sign(a[1] * b[0] - a[0] * b[1]);
    const stappen = Math.max(2, Math.ceil((draai * r) / FIJN_M));
    for (let s = 0; s <= stappen; s++) {
      const [sin, cos] = [Math.sin((kant * draai * s) / stappen), Math.cos((kant * draai * s) / stappen)];
      uit.push([hart[0] + begin[0] * cos - begin[1] * sin, hart[1] + begin[0] * sin + begin[1] * cos]);
    }
  }
  uit.push(weg.at(-1)!.op);
  return uit;
}
