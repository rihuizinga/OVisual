import { kortsteDraai } from '@/lib/rekenen/getal';

/** Meters: x is oost, z is zuid. */
interface Punt {
  x: number;
  z: number;
}

export interface Aanwijzing {
  soort: 'links' | 'rechts' | 'rechtdoor' | 'om' | 'bijna';
  tekst: string;
}

const STAPJE_M = 2;
/** Over zoveel meter voor en na een bocht kijken we; zo telt een slinger om een boom of zebrapad niet als bocht. */
const [KIJK_M, BEGIN_M] = [10, 8];
const GRAAD = Math.PI / 180;
const [BOCHT, OMKEREN] = [50 * GRAAD, 125 * GRAAD];
const [BIJNA_M, NU_M] = [20, 12];

const ver = (a: Punt, b: Punt) => Math.hypot(a.x - b.x, a.z - b.z);
const richting = (a: Punt, b: Punt) => Math.atan2(b.x - a.x, a.z - b.z);
const rond = (meters: number) => Math.max(10, Math.round(meters / 10) * 10);

/** Zet om de twee meter een punt op de lijn. */
function verdeel(lijn: readonly Punt[]): Punt[] {
  const uit = [lijn[0]!];
  let over = STAPJE_M;
  for (let i = 1; i < lijn.length; i++) {
    const [a, b] = [lijn[i - 1]!, lijn[i]!];
    const lang = ver(a, b);
    let op = over;
    for (; op <= lang; op += STAPJE_M) uit.push({ x: a.x + ((b.x - a.x) * op) / lang, z: a.z + ((b.z - a.z) * op) / lang });
    over = op - lang;
  }
  return uit;
}

/** De eerste echte bocht: na hoeveel meter, en hoeveel je draait (naar rechts is positief). */
function eersteBocht(punten: readonly Punt[]): { meters: number; draai: number } | null {
  const kijk = KIJK_M / STAPJE_M;
  const draaiBij = (i: number) =>
    kortsteDraai(richting(punten[i]!, punten[i + kijk]!) - richting(punten[Math.max(0, i - kijk)]!, punten[i]!));
  for (let i = 1; i + kijk < punten.length; i++) {
    if (Math.abs(draaiBij(i)) < BOCHT) continue;
    // De bocht ligt waar je het meest draait.
    while (i + kijk + 1 < punten.length && Math.abs(draaiBij(i + 1)) > Math.abs(draaiBij(i))) i++;
    return { meters: i * STAPJE_M, draai: draaiBij(i) };
  }
  return null;
}

/** Wat je nu moet doen om deze lijn te volgen. `hoek` is waar je heen kijkt: 0 is noord, rechtsom. */
export function geefAanwijzing(lijn: readonly Punt[], hoek: number): Aanwijzing {
  const totaal = lijn.slice(1).reduce((som, punt, i) => som + ver(lijn[i]!, punt), 0);
  if (totaal < BIJNA_M) return { soort: 'bijna', tekst: 'Je bent er bijna' };
  const punten = verdeel(lijn);
  const nu = kortsteDraai(richting(punten[0]!, punten[BEGIN_M / STAPJE_M]!) - hoek);
  if (Math.abs(nu) > OMKEREN) return { soort: 'om', tekst: 'Draai je om' };
  const kant = (draai: number) => (draai > 0 ? 'rechts' : 'links');
  if (Math.abs(nu) > BOCHT) return { soort: kant(nu), tekst: `Ga hier ${kant(nu)}af` };
  const bocht = eersteBocht(punten);
  if (!bocht) return { soort: 'rechtdoor', tekst: `Rechtdoor, nog ${rond(totaal)} meter` };
  const wat = `${kant(bocht.draai)}af`;
  return { soort: kant(bocht.draai), tekst: bocht.meters < NU_M ? `Zo meteen ${wat}` : `Over ${rond(bocht.meters)} meter ${wat}` };
}
