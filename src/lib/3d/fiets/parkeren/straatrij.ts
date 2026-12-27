import * as THREE from 'three';
import type { Plaats, Stand } from '../../wereld/typen';
import type { Fietstype } from '../typen';
import { vormGeparkeerd } from '../vorm/geparkeerd';
import { maakFietsmateriaal } from '../vorm/materiaal';
import { vormVeraf } from '../vorm/veraf';

/** Een fiets die iemand buiten heeft neergezet: in een rek, of tegen een reling. */
export interface Straatfiets extends Stand {
  id: string;
  type: Fietstype;
  kleur: string;
  /** Hoe scheef hij staat, naar rechts positief, in radialen. */
  helling: number;
}

/** Waar je de geparkeerde fietsen om je heen vandaan haalt. */
export interface Fietsbron {
  bij: (ik: Plaats) => readonly Straatfiets[];
  /** Deze zijn weg uit de rij; wat er niet meer in staat, komt terug. */
  verberg: (ids: ReadonlySet<string>) => void;
}

/** Tot hier zie je alle onderdelen, tot daar ronde buizen, en daarna een silhouet dat verderop verdwijnt. */
const [FIJN_M, ROND_M, ZICHT_M] = [4, 16, 90];
const HOOGUIT_FIJN = 6;
const OPNIEUW_M = 1;
const BIJ_M = 3;

const [MATRIX, KLEUR, DRAAI] = [new THREE.Matrix4(), new THREE.Color(), new THREE.Euler(0, 0, 0, 'YXZ')];
const [PLEK, STAND, MAAT] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1)];

function voeg(naar: THREE.InstancedMesh, { x, y, z, hoek, helling, kleur }: Straatfiets) {
  MATRIX.compose(PLEK.set(x, y, z), STAND.setFromEuler(DRAAI.set(0, -hoek, -helling)), MAAT);
  naar.setMatrixAt(naar.count, MATRIX);
  naar.setColorAt(naar.count++, KLEUR.set(kleur));
}

function maakReeks(vorm: THREE.BufferGeometry, materiaal: THREE.Material, ruimte: number, schaduw: boolean) {
  const reeks = new THREE.InstancedMesh(vorm, materiaal, Math.max(1, ruimte));
  reeks.frustumCulled = false;
  reeks.castShadow = schaduw;
  reeks.receiveShadow = true;
  reeks.count = 0;
  return reeks;
}

/** Alle fietsen die buiten geparkeerd staan, in een paar tekenopdrachten. Je kunt er elk een uit halen. */
export function maakStraatrij(alle: readonly Straatfiets[]) {
  const { materiaal } = maakFietsmateriaal();
  const groep = new THREE.Group();
  groep.name = 'straatfietsen';
  const per = new Map([...new Set(alle.map(({ type }) => type))].map((type) => {
    const aantal = alle.filter((fiets) => fiets.type === type).length;
    return [type, {
      fijn: maakReeks(vormGeparkeerd(type), materiaal, Math.min(HOOGUIT_FIJN, aantal), true),
      rond: maakReeks(vormVeraf(type, 1), materiaal, aantal, true),
    }] as const;
  }));
  const silhouet = maakReeks(vormVeraf('stadsfiets', 0), materiaal, alle.length, false);
  const reeksen = [silhouet, ...[...per.values()].flatMap(({ fijn, rond }) => [fijn, rond])];
  groep.add(...reeksen);
  let weg: ReadonlySet<string> = new Set();
  let laatst: Plaats | null = null;

  function verdeel(ik: Plaats) {
    laatst = { ...ik };
    for (const reeks of reeksen) reeks.count = 0;
    const zichtbaar = alle.flatMap((fiets) => {
      const m = Math.hypot(fiets.x - ik.x, fiets.y - ik.y, fiets.z - ik.z);
      return m < ZICHT_M && !weg.has(fiets.id) ? [{ fiets, m }] : [];
    });
    zichtbaar.sort((a, b) => a.m - b.m).forEach(({ fiets, m }, i) => {
      const { fijn, rond } = per.get(fiets.type)!;
      voeg(m < FIJN_M && i < HOOGUIT_FIJN ? fijn : m < ROND_M ? rond : silhouet, fiets);
    });
    groep.visible = zichtbaar.length > 0;
    for (const reeks of reeksen) {
      reeks.instanceMatrix.needsUpdate = true;
      if (reeks.instanceColor) reeks.instanceColor.needsUpdate = true;
    }
  }

  return {
    groep,
    bij: (ik: Plaats) => alle.filter(({ id, x, z }) => Math.hypot(x - ik.x, z - ik.z) < BIJ_M && !weg.has(id)),
    verberg(ids: ReadonlySet<string>) {
      if (ids === weg) return;
      weg = ids;
      if (laatst) verdeel(laatst);
    },
    /** Elk beeld, met de plek van de camera; kost niets zolang die stilstaat. */
    ververs(ik: Plaats) {
      if (!laatst || Math.hypot(ik.x - laatst.x, ik.y - laatst.y, ik.z - laatst.z) > OPNIEUW_M) verdeel(ik);
    },
    opruimen() {
      groep.removeFromParent();
      for (const reeks of reeksen) {
        reeks.geometry.dispose();
        reeks.dispose();
      }
      materiaal.dispose();
    },
  };
}

export type Straatrij = ReturnType<typeof maakStraatrij>;
