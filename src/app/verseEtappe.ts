import { nederlandseTijd } from '@/lib/nederlandseTijd';
import { ovService } from '@/services/ov/ovService';
import type { Etappe, Halte, Stopmoment } from '@/services/ov/types';

const alsHalte = ({ halteId, halte }: Stopmoment): Halte => ({ id: halteId, naam: halte, toelichting: null, soorten: ['trein'] });

/**
 * Dezelfde treinrit met de tijden van nu; null als NS hem niet meer noemt. We vragen alleen deze rit en niet je hele reis: dat kost
 * één verzoek, en iedereen in dezelfde trein deelt het.
 */
export async function haalVerseEtappe(etappe: Etappe, signal?: AbortSignal): Promise<Etappe | null> {
  const { ritnummer, vertrek, aankomst } = etappe;
  const reizen = await ovService.planReis({
    van: alsHalte(vertrek), via: null, naar: alsHalte(aankomst), ...nederlandseTijd(new Date(vertrek.gepland)), moment: 'vertrek',
    opties: { vervoer: ['trein'], zonderTrappen: false, extraOverstaptijd: false },
  }, signal);
  const alle = reizen.flatMap(({ etappes }) => etappes);
  return alle.find((een) => een.ritnummer === ritnummer && een.vertrek.halteId === vertrek.halteId) ?? null;
}
