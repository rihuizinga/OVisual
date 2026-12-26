import { type Loopwereld } from '../gang/lopen';
import type { Stappenkiezer } from '../plannen';
import type { Reiziger } from '../typen';
import { rondDeur, type Deur } from './deuren';
import { houVast, isBinnen } from './meerijden';

/** Wat er met iemand gebeurt als de deuren van zijn trein dichtgaan of opengaan. */
export function maakAanBoord({ navigatie, plekken, wegwijzer }: Loopwereld, kies: Stappenkiezer) {
  /** Toch niet mee: terug naar het wachten op de volgende trein. */
  function blijfHier(r: Reiziger) {
    plekken.laatLos(r.nr);
    Object.assign(r, { rit: null, stap: null, plan: r.reisdoel === 'komt aan' ? ['naar buiten'] : ['perron', 'vertrek'] });
  }

  /** De deuren zijn dicht: wie binnen is, gaat mee. */
  function sluitAf(r: Reiziger) {
    const rit = r.rit!;
    if (rit.mee) return;
    if (!isBinnen(rit.halte, r.loper.plek)) return blijfHier(r);
    houVast(r, rit);
    r.fase = 'is er';
    r.gezelschap = null;
  }

  function laatLos(r: Reiziger, deuren: readonly Deur[]) {
    const rit = r.rit!;
    if (!rit.mee) return;
    rit.mee = null;
    const deur = deuren.find(({ id }) => id === rit.deur);
    if (deur && !navigatie.vloerBij(r.loper.plek)) r.loper.plek = navigatie.stap(rondDeur(rit.halte, deur).binnen, 0, 0);
    // Vast de weg zoeken, dan loopt iemand straks in één keer door.
    if (rit.wil !== 'eruit' || !deur || r.gezelschap) return;
    const stap = kies(r);
    if (!stap) return;
    wegwijzer.vraag(rondDeur(rit.halte, deur).buiten, stap.doel, r.metLift, (route) => {
      if (r.rit !== rit || rit.fase !== 'wacht' || !route) return;
      Object.assign(rit, { daarna: stap, weg: route });
    });
  }

  /** Iemand die met een trein bezig is, weet even niet verder. Geeft waar als dat hier is opgelost. */
  function verder(r: Reiziger): boolean {
    const { rit } = r;
    if (!rit) return false;
    if (!isBinnen(rit.halte, r.loper.plek)) {
      blijfHier(r);
      return false;
    }
    const doel = { ...r.loper.plek, hoek: r.loper.hoek };
    r.stap = { naam: 'staat in de trein', gebied: '', doel, duur: Infinity, gebaren: ['staan', 'telefoon'] };
    Object.assign(r, { fase: 'is er', nog: Infinity, thuis: r.loper.plek });
    return true;
  }

  return { blijfHier, sluitAf, laatLos, verder };
}
