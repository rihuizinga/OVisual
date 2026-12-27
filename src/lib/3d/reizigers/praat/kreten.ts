import { KRAMEN, type Marktkraam } from '@/lib/gesprek';
import type { Toeval } from '@/lib/rekenen/toeval';
import type { Plaats } from '../../wereld/typen';
import type { Reiziger } from '../typen';
import type { Kreten } from './lader';
import type { Wolkjes } from './wolkje';

/** Van verder weg versta je het niet. Sta je zelf voor een kraam, dan roept niemand: je kiest, betaalt of praat. */
const [HOOR_M, KLANT_M] = [14, 2.6];
const [EERST_S, STILTE_S, EXTRA_S] = [3, 9, 9];
/** Minder dan het aantal kreten van één kraam, anders valt die stil. */
const ONTHOUD = 6;

const isKraam = (balie: string | undefined): balie is Marktkraam => (KRAMEN as readonly string[]).includes(balie ?? '');

/** De kooplui op de markt roepen af en toe iets: één tegelijk, en alleen wie op dat moment ook echt staat te roepen. */
export function maakKreten(wolkjes: Pick<Wolkjes, 'zeg' | 'bezig'>, toeval: Toeval, laad: () => Kreten | null) {
  let rust = EERST_S;
  const gehad: string[] = [];

  return (sec: number, personeel: readonly Reiziger[], ik: Plaats) => {
    const ver = ({ houding }: Reiziger) => Math.hypot(houding.x - ik.x, houding.y - ik.y, houding.z - ik.z);
    const bij = personeel.filter((r) => r.dienst === 'markt' && ver(r) < HOOR_M);
    if (bij.length === 0) return;
    const kreten = laad();
    if (bij.some((r) => r.aandacht || ver(r) < KLANT_M)) return void (rust = Math.max(rust, EERST_S));
    rust -= sec;
    if (rust > 0 || !kreten || wolkjes.bezig()) return;
    const roeper = bij.find(({ houding }) => houding.gebaar === 'praten');
    const soort = roeper?.balie?.soort;
    if (!roeper || !isKraam(soort)) return;
    const nieuw = kreten[soort].filter((kreet) => !gehad.includes(kreet));
    const kreet = nieuw[Math.floor(toeval() * nieuw.length)];
    if (!kreet) return;
    gehad.push(kreet);
    if (gehad.length > ONTHOUD) gehad.shift();
    rust = wolkjes.zeg(roeper, kreet, false) + STILTE_S + toeval() * EXTRA_S;
  };
}
