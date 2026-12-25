import { useRef, useState } from 'react';
import { ovService } from '@/services/ov/ovService';
import type { Halte } from '@/services/ov/types';

type Status = 'dicht' | 'klaar' | 'fout';

export function useHalteSuggesties() {
  const [haltes, setHaltes] = useState<Halte[]>([]);
  const [status, setStatus] = useState<Status>('dicht');
  const laatsteVraag = useRef(0);

  function sluit() {
    laatsteVraag.current += 1;
    setStatus('dicht');
  }

  async function zoek(tekst: string) {
    if (!tekst.trim()) {
      sluit();
      return;
    }
    // Een traag antwoord op een oudere zoektekst mag een nieuwer niet overschrijven.
    const vraag = ++laatsteVraag.current;
    try {
      const gevonden = await ovService.zoekHaltes(tekst);
      if (vraag !== laatsteVraag.current) return;
      setHaltes(gevonden);
      setStatus('klaar');
    } catch {
      if (vraag === laatsteVraag.current) setStatus('fout');
    }
  }

  return { haltes, status, zoek, sluit };
}
