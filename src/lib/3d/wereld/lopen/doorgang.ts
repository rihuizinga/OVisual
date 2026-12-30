import { klem, kortsteDraai } from '@/lib/rekenen/getal';
import { poortmaat, type Poortmaat } from '../../navigatie/vloeren/poort';
import type { Punt } from '../../spoor/spoorpad';
import type { Navigatie, Plaats, Vloer } from '../typen';

/** Zo ver voor je uit, en zo ver opzij daarvan, zoeken we een poortje of liftdeur. Recht voor je gaat voor. */
const VER_M = [0.3, 0.7, 1.1, 1.5, 1.9, 2.3];
const OPZIJ_M = [0, 0.3, -0.3, 0.6, -0.6];
/** Stuur je schuiner dan dit op de doorgang af, dan wil je er langs en niet doorheen. */
const SCHUIN = 0.8;
/** Zoveel meter voor de stijlen loop je al recht. */
const RECHT_M = 0.25;
/** Schuiner dan dit loop je er nooit naartoe. */
const STEILST = 1.2;
/** Zo sterk blijf je in de doorgang zelf op het midden. */
const MIDDEN = 2.5;
/** Zo ver voorbij de stijlen, een lijf breed, ga je pas weer je eigen kant op; en zo ver opzij hoort de doorgang niet meer bij jou. */
const [ERUIT_M, NAAST_M] = [0.4, 0.8];
/** Dichter bij het midden hoeft niet. */
const GOED_M = 0.03;

const liftmaten = new WeakMap<Vloer, Poortmaat>();

/** Een liftdeur is breder dan diep; je loopt langs de korte kant. */
function liftmaat(vloer: Vloer): Poortmaat {
  const bekend = liftmaten.get(vloer);
  if (bekend) return bekend;
  const [a, b, c] = vloer.vlak as readonly [Punt, Punt, Punt];
  const zijde = (van: Punt, naar: Punt): Punt => [naar[0] - van[0], naar[1] - van[1]];
  const [eerste, tweede] = [zijde(a, b), zijde(b, c)];
  const [kort, lang] = Math.hypot(...eerste) < Math.hypot(...tweede) ? [eerste, tweede] : [tweede, eerste];
  const diep = Math.hypot(...kort);
  const maat = {
    x: (a[0] + c[0]) / 2, z: (a[1] + c[1]) / 2, rx: kort[0] / diep, rz: kort[1] / diep, diep: diep / 2, breed: Math.hypot(...lang) / 2,
  };
  liftmaten.set(vloer, maat);
  return maat;
}

const maatVan = (vloer: Vloer | null | undefined): Poortmaat | null =>
  (vloer?.poort ? poortmaat(vloer) : vloer?.wachtbaar ? liftmaat(vloer) : null);

/** Het poortje of de liftdeur waar je op af stuurt, ook als die nog dicht is. */
export function zoekDoorgang({ deurBij }: Navigatie, { x, y, z }: Plaats, hoek: number): Poortmaat | null {
  if (!deurBij) return null;
  const [s, c] = [Math.sin(hoek), -Math.cos(hoek)];
  for (const opzij of OPZIJ_M) {
    for (const ver of VER_M) {
      const maat = maatVan(deurBij({ x: x + s * ver - c * opzij, y, z: z + c * ver + s * opzij }));
      if (maat && naarMidden(maat, { x, y, z }, hoek) !== null) return maat;
    }
  }
  return null;
}

/** De kant die je op moet om recht door de doorgang te gaan; null als je er niet op af stuurt of er al door bent. */
export function naarMidden({ x, z, rx, rz, diep, breed }: Poortmaat, plek: Plaats, hoek: number): number | null {
  // De as wijst steeds de kant op die jij op wilt.
  const kant = Math.sin(hoek) * rx - Math.cos(hoek) * rz < 0 ? -1 : 1;
  const [ax, az] = [rx * kant, rz * kant];
  const recht = Math.atan2(ax, -az);
  if (Math.abs(kortsteDraai(hoek - recht)) > SCHUIN) return null;
  const [dx, dz] = [plek.x - x, plek.z - z];
  const [voorbij, naast] = [dx * ax + dz * az, dz * ax - dx * az];
  if (voorbij > diep + ERUIT_M || Math.abs(naast) > breed + NAAST_M) return null;
  if (Math.abs(naast) < GOED_M) return recht;
  const tot = -diep - RECHT_M - voorbij;
  const bij = tot > 0 ? Math.atan2(-naast, tot) : -naast * MIDDEN;
  return recht + klem(bij, -STEILST, STEILST);
}
