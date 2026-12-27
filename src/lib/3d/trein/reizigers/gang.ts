import { klem, kortsteDraai, meng } from '@/lib/rekenen/getal';
import type { Plaats } from '../../wereld/typen';
import type { Spoorbocht, TreinPlek } from '../vorm/spoorbocht';

/** Iemand die door de trein loopt, in de meters van de trein zelf. */
export interface Ganger {
  plek: Plaats;
  hoek: number;
  weg: Plaats[];
  snelheid: number;
}

export const LOOP_MS = 1.05;
const [DRAAI_PER_S, GEDRAAID] = [4, 0.1];
/** Een andere verdieping is verder dan het lijkt. */
const TREDE_M = 4;

export const ver = (a: Plaats, b: Plaats) => Math.hypot(a.x - b.x, a.z - b.z) + Math.abs(a.y - b.y) * TREDE_M;
export const inTrein = ({ langs, opzij, hoogte }: TreinPlek): Plaats => ({ x: langs, y: hoogte, z: opzij });
export const hoekNaar = (van: Plaats, naar: Plaats) => Math.atan2(naar.x - van.x, van.z - naar.z);

/** Van de trein naar de wereld, waar de trein nu is. */
export const inWereld = (bocht: Spoorbocht, { x, y, z, hoek }: Plaats & { hoek: number }) => ({
  ...bocht.naarWereld({ langs: x, opzij: z, hoogte: y }), hoek: bocht.hoek(x, [Math.sin(hoek), -Math.cos(hoek)]),
});

/** Draait rustig bij; waar als iemand de goede kant op kijkt. */
export function draai(wie: Ganger, naar: number, sec: number): boolean {
  const over = kortsteDraai(naar - wie.hoek);
  wie.hoek += klem(over, -DRAAI_PER_S * sec, DRAAI_PER_S * sec);
  return Math.abs(over) < GEDRAAID;
}

/** Waar iemand na deze stap zou zijn. Er moet nog weg over zijn. */
export function volgendePlek({ plek: { x, y, z }, weg }: Ganger, sec: number): { naar: Plaats; er: boolean } {
  const doel = weg[0]!;
  const ver = Math.hypot(doel.x - x, doel.z - z);
  const deel = ver <= LOOP_MS * sec ? 1 : (LOOP_MS * sec) / ver;
  return { naar: { x: meng(x, doel.x, deel), y: meng(y, doel.y, deel), z: meng(z, doel.z, deel) }, er: deel === 1 };
}

/** Zet de stap; `hoogte` zegt hoe hoog de vloer daar is. */
export function zetStap(wie: Ganger, { naar, er }: ReturnType<typeof volgendePlek>, sec: number, hoogte: (plek: Plaats) => number) {
  const doel = wie.weg[0]!;
  if (Math.hypot(doel.x - wie.plek.x, doel.z - wie.plek.z) > 0.01) draai(wie, hoekNaar(wie.plek, doel), sec);
  wie.plek = { ...naar, y: hoogte(naar) };
  wie.snelheid = LOOP_MS;
  if (er) wie.weg.shift();
}
