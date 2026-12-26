import { useState } from 'react';
import { nederlandseTijd } from '@/lib/nederlandseTijd';
import type { Halte, Zoekvraag } from '@/services/ov/types';
import { bewaarRecent, type RecenteReis } from './recent';
import { opDitMoment, useInvoer } from './useInvoer';
import { bewaarVoorkeur } from './voorkeur';
import { isCompleet, vulAan } from './vulAan';
import { controleer, type Formulier, type Fouten } from './zoekLogica';

export function useZoekformulier(onZoek: (zoekvraag: Zoekvraag) => void) {
  const [fouten, setFouten] = useState<Fouten>({});
  const [bezig, setBezig] = useState(false);
  const { ronde, ...invoer } = useInvoer(() => {
    setFouten({});
    setBezig(false);
  });
  const { formulier, vanafNu, wijzig, zetOpNu } = invoer;

  function verwerk(keuze: Formulier, gevonden: Fouten = {}) {
    const uitkomst = controleer(keuze, nederlandseTijd(new Date()).datum);
    if ('fouten' in uitkomst) {
      setFouten({ ...uitkomst.fouten, ...gevonden });
      return;
    }
    setFouten({});
    bewaarRecent(uitkomst.zoekvraag);
    bewaarVoorkeur(uitkomst.zoekvraag.opties);
    onZoek(uitkomst.zoekvraag);
  }

  async function zoek() {
    if (bezig) return;
    const keuze = vanafNu ? opDitMoment(formulier) : formulier;
    if (isCompleet(keuze)) return verwerk(keuze);
    const dezeRonde = ronde.current;
    setBezig(true);
    const aangevuld = await vulAan(keuze);
    if (dezeRonde !== ronde.current) return;
    wijzig(aangevuld.formulier);
    verwerk(aangevuld.formulier, aangevuld.fouten);
  }

  /** Een eerdere reis, vanaf nu en met de opties die nu gekozen zijn. */
  function zoekOpnieuw({ van, naar }: RecenteReis) {
    const veld = (halte: Halte) => ({ tekst: halte.naam, halte });
    const keuze = opDitMoment({ ...formulier, van: veld(van), via: null, naar: veld(naar) });
    zetOpNu();
    wijzig(keuze);
    verwerk(keuze);
  }

  return { ...invoer, fouten, bezig, zoek, zoekOpnieuw };
}
