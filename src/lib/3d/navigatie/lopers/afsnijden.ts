import type { Navigatie, Plaats, Vloer } from '../../wereld/typen';
import type { Loper } from './loper';

/** Zo ver vooruit kijkt iemand, met stapjes van deze lengte; en pas na zo'n eind weer opnieuw. */
const [VOORUIT_M, STAPJE_M, OPNIEUW_M] = [14, 0.5, 0.4];
/** Zo breed moet het vrij zijn. */
const RUIM_M = 0.35;
/** Steiler dan dit is een trap of helling: daar volg je de punten van de route. */
const VLAK_M = 0.25;

/** Stoep, rijbaan of oversteek: het deel van de naam voor het nummer. */
const aard = ({ id }: Vloer) => id.split(':', 1)[0]!;

/** Loop je in een rechte lijn naar deze plek zonder ergens tegenaan te komen of een straat over te gaan die niet bij de route hoort? */
function kanRecht(navigatie: Navigatie, van: Plaats, punt: Plaats, naar: Plaats): boolean {
  const ver = Math.hypot(naar.x - van.x, naar.z - van.z);
  if (ver > VOORUIT_M || Math.abs(naar.y - van.y) > VLAK_M) return false;
  const bekend = new Set<string>();
  for (const plek of [van, punt, naar]) {
    const vloer = navigatie.vloerBij(plek);
    if (vloer?.soort !== 'straat') return false;
    bekend.add(aard(vloer));
  }
  const stappen = Math.max(1, Math.ceil(ver / STAPJE_M));
  const [dx, dz] = [(naar.x - van.x) / stappen, (naar.z - van.z) / stappen];
  let plek = van;
  for (let i = 1; i <= stappen; i++) {
    plek = navigatie.stap(plek, dx, dz, RUIM_M);
    if (Math.hypot(plek.x - van.x - dx * i, plek.z - van.z - dz * i) > 0.05) return false;
    const vloer = navigatie.vloerBij(plek);
    if (vloer?.soort !== 'straat' || vloer.poort || !bekend.has(aard(vloer))) return false;
  }
  return true;
}

/** Waar deze loper het laatst vooruitkeek. */
const gekeken = new WeakMap<Loper, { volgende: number; x: number; z: number }>();

/**
 * Een route over straat gaat van stuk naar stuk en maakt bij elk stuk een hoekje. Kan iemand rechtstreeks naar het punt
 * daarna, dan slaat die het hoekje over: zo loop je vloeiend in plaats van steeds een kwartslag te draaien.
 */
export function snijAf(navigatie: Navigatie, loper: Loper): void {
  const { plek, route } = loper;
  const laatst = gekeken.get(loper);
  if (laatst?.volgende === loper.volgende && Math.hypot(plek.x - laatst.x, plek.z - laatst.z) < OPNIEUW_M) return;
  const daarna = () => route[loper.volgende + 1];
  for (let naar = daarna(); naar && kanRecht(navigatie, plek, route[loper.volgende]!, naar); naar = daarna()) loper.volgende++;
  gekeken.set(loper, { volgende: loper.volgende, x: plek.x, z: plek.z });
}
