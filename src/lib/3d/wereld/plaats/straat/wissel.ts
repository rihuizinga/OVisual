import type { RustigeNavigatie } from '../../../navigatie';
import type { Speler } from '../../speler';
import type { Plaats, Stand, Vloer } from '../../typen';

export type Wie = Pick<Speler, 'stand' | 'bezig' | 'onderweg' | 'verplaats'>;

interface Wisselopzet {
  navigatie: RustigeNavigatie;
  /** Smalle paden die er liggen tot de echte straten er zijn. */
  paden: readonly Vloer[];
  haalPadenWeg: () => void;
  /** Hier moet je naartoe kunnen. */
  begin: Plaats;
}

/** Kan de wissel hier niet, dan proberen we het pas weer als je zo ver verder bent. */
const OPNIEUW_NA_M = 3;
/** Zoveel hoger dan een oud pad kan de echte grond liggen, zoals in de tuin van het oude station: ruim twee meter. */
const [HOOGSTENS_OP_M, ZOEKSTAP_M] = [2.6, 0.2];

/** De straat die boven deze plek ligt. Een oud pad liep er vlak onderdoor. */
function bovenop({ vloerBij }: RustigeNavigatie, plek: Stand): Stand | null {
  for (let op = ZOEKSTAP_M; op <= HOOGSTENS_OP_M; op += ZOEKSTAP_M) {
    const vloer = vloerBij({ ...plek, y: plek.y + op });
    const y = vloer?.soort === 'straat' ? vloer.hoogte(plek.x, plek.z) : plek.y;
    if (y > plek.y + ZOEKSTAP_M) return { ...plek, y };
  }
  return null;
}

/** Haalt de oude paden pas weg als jij ergens staat waar je daarna ook verder kunt. */
export function maakWissel({ navigatie, paden, haalPadenWeg, begin }: Wisselopzet) {
  let haalWeg = haalPadenWeg;
  let vorige: Plaats | null = null;
  let bezig = false;

  async function kanVerder(wie: Wie): Promise<boolean> {
    const ik = wie.stand();
    if (wie.bezig() === 'vliegen') return true;
    const kanTerug = async (plek: Plaats) => (await navigatie.vraagRoute(plek, begin, { metKaart: true })) !== null;
    const vloer = navigatie.vloerBij(ik);
    if (vloer && (vloer.soort !== 'straat' || (await kanTerug(ik)))) return true;
    const hoger = wie.bezig() === 'lopen' ? bovenop(navigatie, ik) : null;
    if (!hoger || !(await kanTerug(hoger))) return false;
    // Liep je intussen door, dan proberen we het straks opnieuw.
    const nu = wie.stand();
    if (Math.hypot(nu.x - ik.x, nu.z - ik.z) > 0.1) return false;
    wie.verplaats({ ...hoger, hoek: nu.hoek });
    return true;
  }

  /** Geeft waar zodra de paden weg zijn. */
  return async (wie: Wie): Promise<boolean> => {
    const ik = wie.stand();
    if (bezig || wie.onderweg() || (vorige && Math.hypot(ik.x - vorige.x, ik.z - vorige.z) < OPNIEUW_NA_M)) return false;
    [bezig, vorige] = [true, { ...ik }];
    haalWeg();
    const gelukt = await kanVerder(wie);
    if (!gelukt) haalWeg = navigatie.voegToe({ vloeren: paden });
    bezig = false;
    return gelukt;
  };
}
