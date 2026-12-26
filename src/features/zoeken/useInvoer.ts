import { useRef, useState } from 'react';
import { nederlandseTijd } from '@/lib/nederlandseTijd';
import { leesVoorkeur } from './voorkeur';
import { LEEG_VELD, STANDAARD_OPTIES, wisselHaltes, type Formulier } from './zoekLogica';

export const opDitMoment = (keuze: Formulier): Formulier => ({ ...keuze, ...nederlandseTijd(new Date()), moment: 'vertrek' });

/** Wat er in het zoekscherm is ingevuld. */
export function useInvoer(bijWijziging: () => void) {
  const [formulier, setFormulier] = useState<Formulier>(() => opDitMoment({
    van: LEEG_VELD, via: null, naar: LEEG_VELD, datum: '', tijd: '', moment: 'vertrek', opties: { ...STANDAARD_OPTIES, ...leesVoorkeur() },
  }));
  /** Zolang je geen tijd kiest, zoeken we vanaf het moment van zoeken. */
  const [vanafNu, setVanafNu] = useState(true);
  /** Telt wijzigingen, zodat een laat antwoord een nieuwere keuze niet overschrijft. */
  const ronde = useRef(0);

  function wijzig(wijziging: Partial<Formulier>) {
    ronde.current += 1;
    setFormulier((huidig) => ({ ...huidig, ...wijziging }));
    bijWijziging();
  }

  function kiesTijd(wijziging: Partial<Formulier>) {
    setVanafNu(false);
    wijzig(wijziging);
  }

  function zetOpNu() {
    setVanafNu(true);
    wijzig({ ...nederlandseTijd(new Date()), moment: 'vertrek' });
  }

  return { formulier, vanafNu, ronde, wijzig, kiesTijd, zetOpNu, wissel: () => wijzig(wisselHaltes(formulier)) };
}
