import type { Plaats } from '../typen';

const [ELKE_S, HOOGSTENS_M] = [0.4, 8];

/** Houdt de deur achter je open tot de camera er ook door is; anders kijk je tegen een dichte deur en ben je jezelf kwijt. */
export function maakDeurhouder(openDeur: (x: number, z: number) => void, binnen: (plek: Plaats) => boolean) {
  let wacht = 0;
  return (sec: number, ik: Plaats, camera: Plaats) => {
    wacht -= sec;
    if (wacht > 0 || Math.hypot(ik.x - camera.x, ik.z - camera.z) > HOOGSTENS_M) return;
    wacht = ELKE_S;
    if (binnen(ik) === binnen({ ...camera, y: ik.y })) return;
    // De deur zit ergens tussen jou en de camera.
    for (const deel of [0.25, 0.5, 0.75]) openDeur(ik.x + (camera.x - ik.x) * deel, ik.z + (camera.z - ik.z) * deel);
  };
}
