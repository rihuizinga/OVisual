import * as THREE from 'three';
import type { Punt } from '../../spoor/spoorpad';
import { vloermateriaal } from '../../materiaal';
import { Oppervlak } from '../basis/oppervlak';
import { doos } from '../basis/vormen';
import type { Bouwplaats } from '../basis/bouwplaats';
import { rechthoek } from '../basis/stelsel';
import { HELLING, HELLINGGAT } from './stalling';

const STRAAT_Y = 0.03;
/** Buitenrand eerst, daarna terug langs de gevels. */
const PLEIN: Punt[] = [
  [-17, 21.4],
  [29.4, 21.4],
  [29.6, -14.6],
  [23.35, -13.4],
  [23.25, 13.75],
  [-16.6, 13.85],
];

/** Het stuk van de helling naar de fietsenstalling dat onder deze tegels valt. */
const PLEINGAT = rechthoek(HELLING.links, HELLINGGAT[0]![1], HELLING.rechts, 21.39);

/** Stenen band die twee hoekpunten verbindt. */
function balkTussen([av, au]: Punt, [bv, bu]: Punt) {
  const lengte = Math.hypot(bv - av, bu - au);
  const graden = (Math.atan2(bv - av, bu - au) * 180) / Math.PI;
  return doos(
    [0.18, 0.05, lengte],
    [(av + bv) / 2, STRAAT_Y - 0.005, (au + bu) / 2],
    { kleur: '#77736b', ruw: 0.9 },
    { draai: [0, graden, 0] },
  );
}

/** Straatmeubilair vlak voor de gevels, buiten de looproutes naar de deuren. */
export function bouwVoorplein(plaats: Bouwplaats) {
  plaats.laag = 'boven';
  // Een strook tegels langs de twee ingangsgevels; verder naar buiten ligt de gewone grond.
  const tegels = new Oppervlak();
  tegels.vlak(PLEIN, STRAAT_Y, [PLEINGAT]);
  const plein = new THREE.Mesh(tegels.bouw(), vloermateriaal('stoeptegel', { buiten: true, plek: 'uv' }));
  plein.receiveShadow = true;
  plaats.los(plein);
  for (let i = 1; i < PLEIN.length - 2; i++) {
    const [a, b] = [PLEIN[i - 1]!, PLEIN[i]!];
    plaats.lak(balkTussen(a, b));
  }
  for (const [bak, u] of [
    ['grasbak', -14.4],
    ['plantenbak', -8.9],
    ['varenbak', 8.2],
  ] as const)
    plaats.plaats(bak, 25.6, 0, u, 90);
  for (const v of [-4.5, 1, 6.5]) plaats.plaats('fietsenrek', v, 0, 17.6, 180);
  for (const v of [-10, 10.8]) plaats.plaats('lantaarn', v, 0, 20.4, 180);
  // Onder de luifel hangen eigen lampen.
  plaats.plaats('lantaarn', 27.4, 0, 11.5, 90);
  for (let i = 0; i < 7; i++) plaats.plaats('paaltje', 12.6 + i * 1.5, 0, 24.5, 0);
  plaats.plaats('steenbank', 25.4, 0, -7.2, 90);
  plaats.plaats('afvalbak', 25.4, 0, 2, 90);
}
