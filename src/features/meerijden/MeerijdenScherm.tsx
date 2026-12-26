import { useCallback } from 'react';
import { Laden } from '@/components/Laden';
import { Melding } from '@/components/Melding';
import { Schermkop } from '@/components/Schermkop';
import { Uitleg } from '@/components/Uitleg';
import { Weerzin } from '@/components/Weerzin';
import { BRON } from '@/lib/bronnen';
import { useOphalen } from '@/lib/useOphalen';
import { ovService } from '@/services/ov/ovService';
import type { Etappe } from '@/services/ov/types';
import { useWeer } from '@/services/ov/useWeer';
import { maakBaan } from './baan';
import { stopsVanEtappe } from './dienstregeling';
import type { Rit } from './maakRit3d';
import { RitCanvas } from './RitCanvas';

interface Props {
  etappe: Etappe;
  /** Haalt dezelfde etappe op met de tijden van nu. Moet stabiel zijn. */
  haalVers: (signal: AbortSignal) => Promise<Etappe | null>;
  onTerug: () => void;
}

const VERVERS_MS = 10_000;
/** Tijden veranderen niet zo snel, en elk verzoek telt mee voor het dagbudget bij NS. */
const TIJDEN_MS = 60_000;

async function haalRit(etappe: Etappe, signal: AbortSignal): Promise<Rit | null> {
  const stopmomenten = stopsVanEtappe(etappe);
  const { halteId, gepland } = etappe.vertrek;
  const [lijn, trein] = await Promise.all([
    ovService.ritlijn(stopmomenten.map((stop) => ({ station: stop.halteId, spoor: stop.spoor })), signal),
    ovService.treinOpPerron(etappe.ritnummer!, halteId, gepland, signal).catch(() => null),
  ]);
  return lijn && { baan: maakBaan(lijn), stopmomenten, trein };
}

export function MeerijdenScherm({ etappe, haalVers, onTerug }: Props) {
  const { ritnummer, aankomst } = etappe;
  const { data: rit, fout, bezig, vernieuw } = useOphalen(useCallback((signal) => haalRit(etappe, signal), [etappe]));
  const haalPositie = useCallback(
    async (signal: AbortSignal) => (await ovService.treinposities([ritnummer!], signal))[0] ?? null,
    [ritnummer],
  );
  const { data: positie, moment, fout: geenPositie } = useOphalen(haalPositie, VERVERS_MS);
  // Eerst weten waar de trein is, dan pas tonen: anders verspringt hij meteen.
  const plekBekend = moment !== null || geenPositie;
  const { data: vers } = useOphalen(haalVers, TIJDEN_MS);
  const weer = useWeer(aankomst.halteId);

  const uitleg = (
    <Uitleg titel="Meerijden" bronnen={[BRON.ns, BRON.kadaster, BRON.luchtfoto, BRON.weer, BRON.osm]}>
      <p>Je rijdt mee met {etappe.naam} {ritnummer}. Sleep om rond te kijken, knijp om te zoomen.</p>
      <p>
        Bij Live volgt de trein zijn echte plek, op een paar honderd meter na. Meldt NS geen nieuwe plek, dan rijdt hij volgens de
        dienstregeling.
      </p>
      {weer && <p><Weerzin weer={weer} plaats={aankomst.halte} /></p>}
    </Uitleg>
  );

  return (
    <section>
      <Schermkop titel={`Meerijden naar ${aankomst.halte}`} onTerug={onTerug} uitleg={uitleg} />
      {((bezig && !rit) || (rit && !plekBekend)) && <Laden wat="Rit laden" />}
      {fout && <Melding soort="fout" actie={{ label: 'Opnieuw', onKlik: vernieuw }}>De rit laden lukt nu niet.</Melding>}
      {!bezig && !fout && !rit && <Melding>Van deze rit is de weg over het spoor niet bekend.</Melding>}
      {rit && plekBekend && (
        <>
          <RitCanvas rit={rit} positie={positie} vers={vers} weer={weer} />
          {!rit.trein && <Melding>NS meldt nog niet welke trein dit is. Je ziet daarom alleen het spoor.</Melding>}
        </>
      )}
    </section>
  );
}
