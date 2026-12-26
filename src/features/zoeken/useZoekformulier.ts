import { useState } from 'react';
import { nederlandseTijd } from '@/lib/nederlandseTijd';
import type { Halte, Zoekvraag } from '@/services/ov/types';
import { bewaarRecent, type RecenteReis } from './recent';
import { bewaarVoorkeur, leesVoorkeur } from './voorkeur';
import { controleer, LEEG_VELD, STANDAARD_OPTIES, wisselHaltes, type Formulier, type Fouten } from './zoekLogica';

export function useZoekformulier(onZoek: (zoekvraag: Zoekvraag) => void) {
  const [formulier, setFormulier] = useState<Formulier>(() => ({
    van: LEEG_VELD,
    via: null,
    naar: LEEG_VELD,
    ...nederlandseTijd(new Date()),
    moment: 'vertrek',
    opties: { ...STANDAARD_OPTIES, ...leesVoorkeur() },
  }));
  /** Zolang je geen tijd kiest, zoeken we vanaf het moment van zoeken. */
  const [vanafNu, setVanafNu] = useState(true);
  const [fouten, setFouten] = useState<Fouten>({});

  function wijzig(wijziging: Partial<Formulier>) {
    setFormulier((huidig) => ({ ...huidig, ...wijziging }));
    setFouten({});
  }

  function kiesTijd(wijziging: Partial<Formulier>) {
    setVanafNu(false);
    wijzig(wijziging);
  }

  function zetOpNu() {
    setVanafNu(true);
    wijzig({ ...nederlandseTijd(new Date()), moment: 'vertrek' });
  }

  function wissel() {
    setFormulier(wisselHaltes);
    setFouten({});
  }

  function verwerk(keuze: Formulier) {
    const uitkomst = controleer(keuze);
    if ('fouten' in uitkomst) {
      setFouten(uitkomst.fouten);
      return;
    }
    setFouten({});
    bewaarRecent(uitkomst.zoekvraag);
    bewaarVoorkeur(uitkomst.zoekvraag.opties);
    onZoek(uitkomst.zoekvraag);
  }

  const opDitMoment = (keuze: Formulier): Formulier => ({ ...keuze, ...nederlandseTijd(new Date()), moment: 'vertrek' });

  /** Een eerdere reis, vanaf nu en met de opties die nu gekozen zijn. */
  function zoekOpnieuw({ van, naar }: RecenteReis) {
    const veld = (halte: Halte) => ({ tekst: halte.naam, halte });
    const keuze = opDitMoment({ ...formulier, van: veld(van), via: null, naar: veld(naar) });
    setVanafNu(true);
    setFormulier(keuze);
    verwerk(keuze);
  }

  return {
    formulier,
    fouten,
    wijzig,
    wissel,
    vanafNu,
    kiesTijd,
    zetOpNu,
    zoek: () => verwerk(vanafNu ? opDitMoment(formulier) : formulier),
    zoekOpnieuw,
  };
}
