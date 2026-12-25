import { useState } from 'react';
import { nederlandseTijd } from '@/lib/nederlandseTijd';
import type { Zoekvraag } from '@/services/ov/types';
import { controleer, LEEG_VELD, wisselHaltes, type Formulier, type Fouten } from './zoekLogica';

export function useZoekformulier(onZoek: (zoekvraag: Zoekvraag) => void) {
  const [formulier, setFormulier] = useState<Formulier>(() => ({
    van: LEEG_VELD,
    naar: LEEG_VELD,
    ...nederlandseTijd(new Date()),
    moment: 'vertrek',
  }));
  const [fouten, setFouten] = useState<Fouten>({});

  function wijzig(wijziging: Partial<Formulier>) {
    setFormulier((huidig) => ({ ...huidig, ...wijziging }));
    setFouten({});
  }

  function wissel() {
    setFormulier(wisselHaltes);
    setFouten({});
  }

  function zoek() {
    const uitkomst = controleer(formulier);
    if ('fouten' in uitkomst) {
      setFouten(uitkomst.fouten);
      return;
    }
    setFouten({});
    onZoek(uitkomst.zoekvraag);
  }

  return {
    formulier,
    fouten,
    wijzig,
    wissel,
    zetOpNu: () => wijzig(nederlandseTijd(new Date())),
    zoek,
  };
}
