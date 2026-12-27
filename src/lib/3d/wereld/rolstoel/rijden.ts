import { isSmalPoortje } from '@/lib/3d/navigatie';
import { klem, kortsteDraai } from '@/lib/rekenen/getal';
import type { Navigatie, Plaats, Vloer } from '../typen';

/** Zo hard rijd je in een rolstoel; ongeveer twee keer zo hard als iemand wandelt. */
export const ROL_MS = 2.8;
/** Meters per seconde die er elke seconde bij komen: een stoel moet je op gang duwen. */
export const ROL_OP_GANG = 3.5;
/** Zo vlug draait de stoel, in radialen per seconde. */
const DRAAIT = 3.4;
/** Half zo breed als de stoel, met een beetje speling. */
export const STOEL_M = 0.4;
/**
 * Over zo'n rand duw je de stoel zelf nog heen. Een route gaat alleen over drempels van 2 cm, maar niet elke stoep heeft bij ons
 * al een verlaging: wie daar staat, moet er wel weer af kunnen.
 */
const MAX_RAND_M = 0.1;
/** Steiler omhoog dan dit duw je niet, zoals de opstap van een hoge trein. Omlaag mag: dan kom je er in elk geval uit. */
const STEIL = 0.35;
/** Je voeten steken voor de wielen uit; daar moet ook plek zijn. */
const [VOETEN_M, VOETEN_BREED_M] = [0.35, 0.2];
/** Tot hier komen de voetsteunen: die mogen niet boven een trap hangen. */
const VOETSTEUN_M = 0.6;
/** Schuin langs een muur kom je nog vooruit; bijna recht ertegenaan niet. */
const STUIT_M = 0.18;

export const TE_SMAL = 'Dit poortje is te smal voor je rolstoel. Neem het brede poortje.';
export const GEEN_WEG_ROLSTOEL = 'Daar weet ik met een rolstoel geen weg naartoe.';
/** Op een deel van de weg is de hoogte geschat: beloof dan niet dat de helling te doen is. */
export const ONBEKENDE_HELLING = 'Zonder treden. Hoe steil het hier is, weten we niet.';

/** Een rolstoel gaat niet opzij: hij draait eerst, en komt pas op gang als hij de goede kant op staat. */
export function stuurStoel(hoek: number, wil: { hoek: number; tempo: number }, sec: number): { hoek: number; tempo: number } {
  const draai = kortsteDraai(wil.hoek - hoek);
  const nieuw = hoek + klem(draai, -DRAAIT * sec, DRAAIT * sec);
  const mee = Math.max(0, Math.cos(kortsteDraai(wil.hoek - nieuw)));
  return { hoek: nieuw, tempo: wil.tempo * mee ** 3 };
}

/** Een trap, roltrap, draaideur of gewoon poortje. */
export const isVersperd = (vloer: Vloer): boolean =>
  vloer.soort === 'trap' || vloer.soort === 'roltrap' || vloer.id.startsWith('draaideur:') || isSmalPoortje(vloer);

/** Mag een rolstoel deze stap maken? Wie al op zo'n plek staat, mag er altijd af. */
export function magRijden(navigatie: Navigatie, van: Plaats, naar: Plaats): boolean {
  const [hier, daar] = [navigatie.vloerBij(van), navigatie.vloerBij(naar)];
  if (!daar || (hier && isVersperd(hier))) return true;
  if (isVersperd(daar)) return false;
  if (hier !== daar && Math.abs(naar.y - van.y) > MAX_RAND_M) return false;
  const [dx, dz] = [naar.x - van.x, naar.z - van.z];
  const ver = Math.hypot(dx, dz);
  if (ver < 1e-4) return true;
  const steun = navigatie.vloerBij({ x: naar.x + (dx / ver) * VOETSTEUN_M, y: naar.y, z: naar.z + (dz / ver) * VOETSTEUN_M });
  if (steun && isVersperd(steun)) return false;
  if (daar.soort === 'deur' && naar.y - van.y > ver * STEIL) return false;
  const voeten = navigatie.stap(naar, (dx / ver) * VOETEN_M, (dz / ver) * VOETEN_M, VOETEN_BREED_M);
  return Math.hypot(voeten.x - naar.x, voeten.z - naar.z) > STUIT_M;
}
