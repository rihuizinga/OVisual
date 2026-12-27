import * as THREE from 'three';
import { maakToeval } from '@/lib/rekenen/toeval';
import { maakFietsmateriaal } from '../../../../fiets/vorm/materiaal';
import { FIETSSOORTEN } from '../../../../fiets/vorm/soorten';
import { vormVeraf } from '../../../../fiets/vorm/veraf';
import { maakStandplaats, MIDDEN_MARKT, type Werkstuk } from '../neerzetten';
import * as stadhuis from '../stadhuis/maten';
import { naarGastheer } from '../vorm/stap';

const DICHTBIJ_M = 90;
const WEG_M = 120;
/** Binnen deze afstand van de dichtstbijzijnde fiets krijgen ze ronde buizen; verder weg zie je het verschil niet. */
const [ROND_M, PLAT_M] = [16, 20];
/** Lantaarns op en om het plein, gemeten in de BGT, in meters vanaf het midden. Dat er fietsen tegenaan staan is geschat. */
export const LANTAARNS = [[8.8, 5.8], [-24.1, 26.2], [39.9, -13.8], [23, -42.3], [-50.1, 38.1]] as const;
const LAK = FIETSSOORTEN.stadsfiets.kleuren;

/** Zo ver staat de fiets van het midden van de paal; de voet daarvan is breed. */
const NAAST_M = 0.55;

/**
 * Twee lange rijen gestalde fietsen langs de linkerkant van het stadhuis, gemeten in de luchtfoto: x en z in de meters van het
 * stadhuis. Hoeveel er staan is geschat; op de foto staat het er vol.
 */
export const FIETSVAKKEN = [[-17.7, -13.8, -22.6, -1.6]] as const;
const PER_FIETS_M = 0.55;

export interface Fietsplek {
  x: number;
  z: number;
  draai: number;
  lak: string;
  /** Staat scheef tegen een paal, in plaats van op zijn standaard. */
  leunt?: boolean;
}

/** De rijen langs het stadhuis, met hier en daar een lege plek. */
export function zetStalling(zaad = 31): Fietsplek[] {
  const toeval = maakToeval(zaad);
  const naar = naarGastheer(stadhuis, MIDDEN_MARKT);
  const draai = Math.PI - THREE.MathUtils.degToRad(stadhuis.KIJKT_NAAR);
  return FIETSVAKKEN.flatMap(([x0, x1, z0, z1]) => [0.25, 0.75].flatMap((deel) => {
    const aantal = Math.floor((z1 - z0) / PER_FIETS_M);
    return Array.from({ length: aantal }, (_, i): Fietsplek | null => {
      const [weg, schuif, scheef, keer] = [toeval() < 0.14, toeval() - 0.5, toeval() - 0.5, toeval() < 0.3];
      const lak = LAK[Math.floor(toeval() * LAK.length)]!;
      const plek = new THREE.Vector3(x0 + (x1 - x0) * deel + schuif * 0.12, 0, z0 + (i + 0.5) * PER_FIETS_M).applyMatrix4(naar);
      return weg ? null : { x: plek.x, z: plek.z, draai: draai + Math.PI / 2 + scheef * 0.16 + (keer ? Math.PI : 0), lak };
    }).filter((fiets) => fiets !== null);
  }));
}

/** Aan elke kant van een lantaarn een fiets, behalve waar het toeval er een weghaalt. */
export function zetFietsen(zaad = 15): Fietsplek[] {
  const toeval = maakToeval(zaad);
  return LANTAARNS.flatMap(([x, z]) => {
    const draai = toeval() * Math.PI;
    return [-1, 1].flatMap((kant): Fietsplek[] => {
      const [weg, lak] = [toeval() < 0.25, LAK[Math.floor(toeval() * LAK.length)]!];
      const [naast, vooruit] = [Math.cos(draai) * NAAST_M * kant, Math.sin(draai) * NAAST_M * kant];
      return weg ? [] : [{ x: x + naast, z: z - vooruit, draai: draai + (kant > 0 ? Math.PI : 0), lak, leunt: true }];
    });
  });
}

/** Veel fietsen in één tekenopdracht. */
function maakRij(plekken: readonly Fietsplek[], vorm: THREE.BufferGeometry, materiaal: THREE.Material) {
  const fietsen = new THREE.InstancedMesh(vorm, materiaal, plekken.length);
  const [leun, kleur] = [new THREE.Matrix4(), new THREE.Color()];
  plekken.forEach(({ x, z, draai, lak, leunt }, i) => {
    // Door de halve slag van de rechterfiets staat de paal altijd aan zijn rechterkant.
    const stand = new THREE.Matrix4().makeRotationY(draai).setPosition(x, 0, z).multiply(leun.makeRotationZ(leunt ? -0.13 : 0.06));
    fietsen.setMatrixAt(i, stand);
    fietsen.setColorAt(i, kleur.set(lak));
  });
  fietsen.computeBoundingSphere();
  return fietsen;
}

/** Losse fietsen tegen de lantaarns, en de volle rijen bij het stadhuis die van een afstand eenvoudiger zijn. */
export function maakMarktfietsen(): Werkstuk {
  const { groep, zet, ver, voegToe } = maakStandplaats(MIDDEN_MARKT);
  const { materiaal } = maakFietsmateriaal();
  const stalling = zetStalling();
  let staat: { plat: THREE.BufferGeometry; rond: THREE.BufferGeometry; los: THREE.InstancedMesh; rijen: THREE.InstancedMesh } | null = null;

  function bouw() {
    const [plat, rond] = [vormVeraf('stadsfiets', 0), vormVeraf('stadsfiets', 1)];
    return { plat, rond, los: voegToe(maakRij(zetFietsen(), rond, materiaal)), rijen: voegToe(maakRij(stalling, plat, materiaal)) };
  }
  /** Kiest de vorm bij de afstand, met wat speling zodat hij niet heen en weer springt. */
  function kiesVorm({ x, z }: { x: number; z: number }) {
    if (!staat) return;
    const [lx, lz] = [x - groep.position.x, z - groep.position.z];
    const dichtbij = Math.min(...stalling.map((plek) => Math.hypot(plek.x - lx, plek.z - lz)));
    if (dichtbij < ROND_M) staat.rijen.geometry = staat.rond;
    else if (dichtbij > PLAT_M) staat.rijen.geometry = staat.plat;
  }
  function ruimOp() {
    if (!staat) return;
    for (const fietsen of [staat.los, staat.rijen]) {
      fietsen.removeFromParent();
      fietsen.dispose();
    }
    staat.plat.dispose();
    staat.rond.dispose();
    staat = null;
  }
  return {
    groep, zet,
    ververs(camera) {
      const afstand = ver(camera);
      if (afstand > WEG_M) ruimOp();
      else if (afstand < DICHTBIJ_M) staat ??= bouw();
      kiesVorm(camera);
      return false;
    },
    opruimen() {
      ruimOp();
      materiaal.dispose();
      groep.removeFromParent();
    },
  };
}
