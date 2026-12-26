import type { RustigeNavigatie } from '../../navigatie';
import type { Haltetrein } from '../../trein/halte/haltetrein';
import { groepVan } from '../gang/gezelschap';
import { volg } from '../gang/lopen';
import type { Reiziger, Stap } from '../typen';
import { naarBuiten, rondDeur, type Deur } from './deuren';
import { LAATSTE_SEC, PER_PERSOON_SEC } from './keuze';
import { isBinnen } from './meerijden';

/** Zoveel tijd zit er tussen twee mensen bij dezelfde deur. */
const [ERUIT_SEC, ERIN_SEC] = [0.95, 1.25];
/** Tussen deze maten uit het midden van de trein sta je in de weg voor wie erin wil. */
const [DREMPEL_M, UIT_DE_WEG_M] = [0.9, 2.6];

function stapUit(r: Reiziger, deur: Deur, navigatie: RustigeNavigatie) {
  const rit = r.rit!;
  const { binnen, buiten, uitloop } = rondDeur(rit.halte, deur);
  const doel = uitloop(navigatie, () => true) ?? buiten;
  const even: Stap = { naam: 'stapt uit', gebied: '', doel, duur: 0, gebaren: ['staan', 'kijken'] };
  r.stap = rit.daarna ?? even;
  Object.assign(r, { nog: r.stap.duur, mislukt: 0, gebaarNog: 0 });
  volg(r, [r.loper.plek, binnen, ...(rit.weg ?? [buiten, doel])]);
  rit.fase = 'loopt';
}

/** Wie er nog in of bij deze deur is. */
function bijDeur(r: Reiziger, deur: Deur): boolean {
  const plek = r.rit!.halte.trein.naarTrein(r.loper.plek);
  const opzij = naarBuiten(r.rit!.halte, plek);
  return r.rit!.fase === 'loopt' && Math.abs(plek.langs - deur.langs) < 1 && opzij > DREMPEL_M && opzij < UIT_DE_WEG_M;
}

function magErin(rij: readonly Reiziger[], nog: number): Reiziger | undefined {
  return rij.find((r) => {
    if (r.fase !== 'is er' || !r.rit!.weg || r.rit!.fase !== 'wacht') return false;
    const groep = groepVan(r);
    // Een groepje gaat samen, of niet: is er een binnen, dan mag de rest ook.
    const bezig = groep.some(({ rit }) => rit?.fase === 'loopt');
    const klaar = groep.every(({ rit, fase }) => rit?.weg && (rit.fase === 'loopt' || fase === 'is er'));
    return bezig || (klaar && nog > LAATSTE_SEC + (groep.length - 1) * PER_PERSOON_SEC);
  });
}

/** Laat bij één deur iedereen om de beurt: eerst wie eruit wil, dan wie erin wil. `beurt` telt af tot de volgende mag. */
export function maakDeurbeurt(navigatie: RustigeNavigatie, stapIn: (r: Reiziger, deur: Deur) => void) {
  return (halte: Haltetrein, deur: Deur, rij: readonly Reiziger[], beurt: Map<string, number>) => {
    if ((beurt.get(deur.id) ?? 0) > 0) return;
    const eruit = rij.filter(({ rit }) => rit!.wil === 'eruit');
    const wacht = eruit.find(({ rit }) => rit!.fase === 'wacht');
    if (wacht) {
      stapUit(wacht, deur, navigatie);
      return void beurt.set(deur.id, ERUIT_SEC);
    }
    if (!halte.instappen || eruit.some((r) => isBinnen(halte, r.loper.plek) || bijDeur(r, deur))) return;
    const volgende = magErin(rij.filter(({ rit }) => rit!.wil === 'erin'), halte.nog);
    if (!volgende) return;
    stapIn(volgende, deur);
    beurt.set(deur.id, ERIN_SEC);
  };
}
