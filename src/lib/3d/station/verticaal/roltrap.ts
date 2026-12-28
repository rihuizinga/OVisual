import * as THREE from 'three';
import type { Punt } from '../../spoor/spoorpad';
import type { Bouwplaats, Laag } from '../basis/bouwplaats';
import { doos, stang, verf, voegSamen, type Verf, type Vorm } from '../basis/vormen';
import { DONKERSTAAL, GEEL, licht, STAAL, ZWART } from '../onderdelen/verven';
import { hoogteOp, kast, maakBegaanbaar, meet, schuin, zetNeer, type Helling, type Loop } from './helling';
import { glasOpzij } from './trap';
import { BANDTREDE_M, bandtrede, opBand } from './trede';

export interface Roltrap extends Helling {
  richting: 'omhoog' | 'omlaag';
  /** Bij deze roltrap staan palen met een licht; dan zitten er geen lampjes onderaan de leuning. */
  palen?: boolean;
}

export const INGANG_GROEN = '#00c03a';
export const UITGANG_ROOD = '#ff0000';

/** Groen aan de kant waar je opstapt, rood aan de kant waar de roltrap uitkomt. */
export const lichtkleur = (richting: Roltrap['richting'], kant: 'boven' | 'onder') =>
  (richting === 'omhoog') === (kant === 'onder') ? INGANG_GROEN : UITGANG_ROOD;

export const ROLTRAP_BREED = 1.5;
const TREDE_BREED = 1;
const HELLING = Math.tan(Math.PI / 6);
const SNELHEID = 0.5;

/** Vlak stuk bovenaan, dertig graden, vlak stuk onderaan. */
export function roltrapLoop({ yBoven, yOnder }: Pick<Roltrap, 'yBoven' | 'yOnder'>, lengte: number): Loop {
  const schuineLengte = (yBoven - yOnder) / HELLING;
  const plat = (lengte - schuineLengte) / 2;
  return [
    [0, yBoven],
    [plat, yBoven],
    [plat + schuineLengte, yOnder],
    [lengte, yOnder],
  ];
}

function romp(loop: Loop, { richting, palen }: Roltrap): Vorm[] {
  const [lengte, half] = [loop.at(-1)![0], ROLTRAP_BREED / 2];
  const binnen = TREDE_BREED / 2 + 0.03;
  const romp: Verf = { kleur: '#aab0b4', ruw: 0.4, metaal: 0.55 };
  const zijkanten = [-1, 1].flatMap((kant) => [
    // Plint langs de treden, dekplaat en buitenkant.
    ...schuin(loop, kant * binnen, 0.03, 0.3, 0.03, STAAL),
    ...schuin(loop, kant * (half - 0.11), 0.24, 0.05, 0.17, STAAL),
    ...schuin(loop, kant * half, 0.03, 0.62, -0.13, romp),
    ...loop
      .slice(1)
      .map(([w, y], i) =>
        stang([kant * (half - 0.1), loop[i]![1] + 0.98, loop[i]![0]], [kant * (half - 0.1), y + 0.98, w], 0.038, ZWART, 8),
      ),
    ...[0, lengte].flatMap((w) => {
      const [x, y, uit] = [kant * (half - 0.1), hoogteOp(loop, w), w === 0 ? -1 : 1];
      return [
        stang([x, y + 0.98, w], [x, y + 0.82, w + uit * 0.26], 0.038, ZWART, 8),
        stang([x, y + 0.82, w + uit * 0.26], [x, y + 0.3, w + uit * 0.14], 0.038, ZWART, 8),
      ];
    }),
    ...(palen ? [] : [0, 1]).map((eind) =>
      doos(
        [0.05, 0.1, 0.05],
        [kant * (half - 0.1), hoogteOp(loop, eind * lengte) + 0.24, eind ? lengte + 0.02 : -0.02],
        licht(lichtkleur(richting, eind ? 'onder' : 'boven'), 1),
      ),
    ),
  ]);
  const uiteinden = [0, lengte].flatMap((w) => {
    const [y, uit] = [hoogteOp(loop, w), w === 0 ? 1 : -1];
    return [
      doos([TREDE_BREED + 0.1, 0.02, 0.9], [0, y - 0.012, w + uit * 0.42], { kleur: '#8f959a', ruw: 0.45, metaal: 0.7 }),
      doos([TREDE_BREED, 0.024, 0.07], [0, y - 0.01, w + uit * 0.88], GEEL),
    ];
  });
  return [...zijkanten, ...uiteinden, ...schuin(loop, 0, ROLTRAP_BREED, 0.05, -0.44, romp)];
}

/** Platte streep op een trede, in de rijrichting. */
const streep = (breed: number, x: number, stijl: Verf): Vorm =>
  verf(new THREE.PlaneGeometry(breed, BANDTREDE_M - 0.02).rotateX(-Math.PI / 2).translate(x, -0.004, 0), stijl);

/** Eén trede met groeven en gele randen. */
function trede(): Vorm {
  return voegSamen([
    doos([TREDE_BREED, 0.22, BANDTREDE_M], [0, -0.23, 0], DONKERSTAAL),
    ...Array.from({ length: 12 }, (_, i) => streep(0.04, (i - 5.5) * 0.08, { kleur: '#8b9196', ruw: 0.4, metaal: 0.7 })),
    ...[-0.485, 0.485].map((x) => streep(0.03, x, GEEL)),
  ]);
}

interface Band {
  loop: Loop;
  matrix: THREE.Matrix4;
  lengte: number;
  aantal: number;
  kant: 1 | -1;
  /** Zo ver is de band doorgeschoven, in meters. */
  gelopen: number;
}

/** Alle roltrappen van een laag samen in één tekenopdracht. */
function maakTreden(plaats: Bouwplaats, laag: Laag, banden: Band[]) {
  const reeks = new THREE.InstancedMesh(
    trede(),
    plaats.materialen.lak,
    banden.reduce((som, { aantal }) => som + aantal, 0),
  );
  reeks.frustumCulled = false;
  reeks.receiveShadow = true;
  const [plek, heel] = [new THREE.Matrix4(), new THREE.Matrix4()];
  const zet = () => {
    let i = 0;
    for (const { loop, matrix, lengte, aantal, gelopen } of banden) {
      for (let k = 0; k < aantal; k++) {
        const s = (((k * BANDTREDE_M + gelopen) % lengte) + lengte) % lengte;
        const [w, y] = opBand(loop, s);
        reeks.setMatrixAt(i++, heel.multiplyMatrices(matrix, plek.makeTranslation(0, y, w)));
      }
    }
    reeks.instanceMatrix.needsUpdate = true;
  };
  zet();
  plaats.bewegers.push({
    laag,
    groep: reeks,
    ververs(sec) {
      for (const band of banden) band.gelopen = (band.gelopen + band.kant * sec * SNELHEID) % band.lengte;
      zet();
    },
  });
}

/** Bouwt een groep roltrappen; per roltrap komt terug welk stuk vloer eronder dicht is. */
export function bouwRoltrappen(plaats: Bouwplaats, trappen: readonly Roltrap[]): Punt[][] {
  const banden: Band[] = [];
  const dicht = trappen.map((trap) => {
    const { lengte, matrix, naar } = meet(trap);
    const loop = roltrapLoop(trap, lengte);
    const omhoog = trap.richting === 'omhoog';
    zetNeer(plaats, matrix, romp(loop, trap));
    glasOpzij(plaats, loop, ROLTRAP_BREED / 2 - 0.1, naar, [0.18, 0.95]);
    kast(plaats, trap, loop, { kleur: '#9aa0a5', ruw: 0.4, metaal: 0.4 });
    const band = opBand(loop, 1e6)[0] - loop[0]![0];
    const lang = band - (loop[2]![0] - loop[1]![0]) + Math.hypot(loop[2]![0] - loop[1]![0], loop[2]![1] - loop[1]![1]);
    const aantal = Math.floor(lang / BANDTREDE_M);
    const deze: Band = { loop, matrix, lengte: aantal * BANDTREDE_M, aantal, kant: omhoog ? -1 : 1, gelopen: 0 };
    banden.push(deze);
    const [v, u] = naar(0, lengte / 2);
    plaats.geluid('roltrap', v, (trap.yBoven + trap.yOnder) / 2, u, 18);
    return maakBegaanbaar(plaats, trap, loop, {
      soort: 'roltrap',
      trede: (weg) => bandtrede(loop, weg, deze.gelopen, deze.lengte),
      stroom: deze.kant * SNELHEID * Math.cos(Math.PI / 6),
    });
  });
  if (banden.length > 0) maakTreden(plaats, plaats.laag, banden);
  return dicht;
}
