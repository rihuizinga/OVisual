import * as THREE from 'three';
import type { Plaats } from '../../wereld/typen';
import type { Bouwplaats, Laag } from '../basis/bouwplaats';

/** Glazen paneel dat opengaat als er iemand in de buurt komt. */
interface Paneel {
  v: number;
  y: number;
  u: number;
  maat: readonly [breed: number, hoog: number];
  /** Kijkrichting van de deur in graden. */
  graden: number;
  /** Schuift opzij, of draait om de kant waar hij vastzit. */
  soort: 'schuif' | 'klap';
  kant: 1 | -1;
  bereik: number;
}

const S_OPEN = 0.45;

/** Schuifdeuren en klapdeurtjes van poortjes: samen één tekenopdracht per laag. */
export function maakDeuren(plaats: Bouwplaats) {
  const panelen: Record<Laag, Paneel[]> = { boven: [], onder: [] };
  /** Plekken waar een ander dan de speler langs wil, met hoe lang de deur nog openblijft. */
  const bezoek: { v: number; u: number; rest: number }[] = [];
  return {
    voeg: (laag: Laag, paneel: Paneel) => panelen[laag].push(paneel),
    /** Opent de deur of het poortje bij deze plek in de wereld, bijvoorbeeld voor een reiziger. */
    open(x: number, z: number) {
      const [v, u] = plaats.stelsel.naarLokaal([x, z]);
      bezoek.push({ v, u, rest: 1.6 });
    },
    bouw() {
      for (const laag of ['boven', 'onder'] as const) if (panelen[laag].length > 0) bouwPanelen(plaats, laag, panelen[laag], bezoek);
    },
  };
}

function bouwPanelen(plaats: Bouwplaats, laag: Laag, panelen: Paneel[], bezoek: { v: number; u: number; rest: number }[]) {
  const reeks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 0.025), plaats.materialen.matglas, panelen.length);
  reeks.frustumCulled = false;
  reeks.renderOrder = 4;
  const standen = new Float32Array(panelen.length);
  const [matrix, maat] = [new THREE.Matrix4(), new THREE.Matrix4()];
  const zet = (i: number) => {
    const {
      v,
      y,
      u,
      maat: [b, h],
      graden,
      soort,
      kant,
    } = panelen[i]!;
    const hoek = Math.PI - THREE.MathUtils.degToRad(graden);
    const open = standen[i]! ** 2 * (3 - 2 * standen[i]!);
    if (soort === 'schuif') {
      const opzij = kant * (b / 2 + open * (b - 0.08));
      matrix.makeRotationY(hoek).setPosition(v + Math.cos(hoek) * opzij, y + h / 2, u - Math.sin(hoek) * opzij);
      matrix.multiply(maat.makeScale(b, h, 1));
    } else {
      matrix.makeRotationY(hoek).setPosition(v, y + h / 2, u);
      matrix
        .multiply(maat.makeRotationY(kant * open * 1.45))
        .multiply(maat.makeTranslation((kant * b) / 2, 0, 0))
        .multiply(maat.makeScale(b, h, 1));
    }
    reeks.setMatrixAt(i, matrix);
  };
  panelen.forEach((_, i) => zet(i));
  const dichtbij = ({ v, u, y, bereik }: Paneel, ik: Plaats) =>
    (Math.abs(ik.y - y) < 2 && Math.hypot(ik.x - v, ik.z - u) < bereik) || bezoek.some((b) => Math.hypot(b.v - v, b.u - u) < bereik);
  plaats.bewegers.push({
    laag,
    groep: reeks,
    ververs(sec, ik) {
      let anders = false;
      panelen.forEach((paneel, i) => {
        const nieuw = THREE.MathUtils.clamp(standen[i]! + (dichtbij(paneel, ik) ? sec : -sec) / S_OPEN, 0, 1);
        if (nieuw === standen[i]) return;
        standen[i] = nieuw;
        zet(i);
        anders = true;
      });
      if (anders) reeks.instanceMatrix.needsUpdate = true;
      for (const b of bezoek) b.rest -= sec;
      while (bezoek[0] && bezoek[0].rest <= 0) bezoek.shift();
    },
  });
}

export type Deurwerk = ReturnType<typeof maakDeuren>;
