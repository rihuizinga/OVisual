import { useRef, useState } from 'react';
import { ovService } from '@/services/ov/ovService';
import type { Halte } from '@/services/ov/types';

export type Zoekstatus = 'dicht' | 'bezig' | 'klaar' | 'fout';

/** Zo snel is het antwoord meestal al; eerder melden geeft alleen geflikker. */
const GEDULD_MS = 800;

export function useHalteSuggesties() {
  const [haltes, setHaltes] = useState<Halte[]>([]);
  const [status, setStatus] = useState<Zoekstatus>('dicht');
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
    const klok = setTimeout(() => vraag === laatsteVraag.current && setStatus('bezig'), GEDULD_MS);
    try {
      const gevonden = await ovService.zoekHaltes(tekst);
      if (vraag !== laatsteVraag.current) return;
      setHaltes(gevonden);
      setStatus('klaar');
    } catch {
      if (vraag === laatsteVraag.current) setStatus('fout');
    } finally {
      clearTimeout(klok);
    }
  }

  return { haltes, status, zoek, sluit };
}
