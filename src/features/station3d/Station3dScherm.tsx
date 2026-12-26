import { useCallback, useMemo } from 'react';
import { Laden } from '@/components/Laden';
import { Melding } from '@/components/Melding';
import { Schermkop } from '@/components/Schermkop';
import { Uitleg } from '@/components/Uitleg';
import { Weerzin } from '@/components/Weerzin';
import { BRON } from '@/lib/bronnen';
import type { Vertrekinfo } from '@/lib/3d/borden/vertrekbord';
import { useOphalen } from '@/lib/useOphalen';
import { ovService } from '@/services/ov/ovService';
import { useLooproute, type Overstap } from '@/services/ov/useLooproute';
import { useWeer } from '@/services/ov/useWeer';
import type { Coordinaat, Drukte } from '@/services/ov/types';
import { maakRoutestappen } from './routestappen';
import { Station3dCanvas } from './Station3dCanvas';
import { Vertreklijst } from './Vertrekken';

const VERVERS_MS = 30_000;

export interface TreinInStation {
  rit: string;
  moment: string;
  spoor: string | null;
  richting: Coordinaat | null;
  /** Verwacht, geen meting. */
  drukte: Drukte;
  /** Voor het vertrekbord op het perron. */
  vertrek: Vertrekinfo | null;
}

interface Props {
  station: { id: string; naam: string };
  trein: TreinInStation | null;
  overstap: Overstap | null;
  onTerug: () => void;
}

export function Station3dScherm({ station, trein, overstap, onTerug }: Props) {
  const haal = useCallback(
    async (signal: AbortSignal) => {
      const [plattegrond, samenstelling] = await Promise.all([
        ovService.plattegrond(station.id, signal),
        trein ? ovService.treinOpPerron(trein.rit, station.id, trein.moment, signal).catch(() => null) : null,
      ]);
      return plattegrond && { plattegrond, samenstelling };
    },
    [station.id, trein],
  );
  const { data, fout, bezig, vernieuw } = useOphalen(haal);
  const { route, bezig: routeBezig } = useLooproute(overstap);
  const looproute = useMemo(() => {
    if (!route || !overstap) return null;
    const { van, naar } = overstap;
    return { stappen: maakRoutestappen(route, van, naar), van, naar };
  }, [route, overstap]);
  const weer = useWeer(station.id);
  const haalVertrekken = useCallback((signal: AbortSignal) => ovService.vertrekken(station.id, signal), [station.id]);
  const { data: vertrekken } = useOphalen(haalVertrekken, VERVERS_MS);
  const types = [...new Set(data?.samenstelling?.delen.map(({ type }) => type))].join(' en ');

  const uitleg = (
    <Uitleg titel="Rondkijken in 3D" bronnen={[BRON.kadaster, BRON.luchtfoto, BRON.ns, BRON.weer, BRON.osm]}>
      <p>Sleep om te draaien en knijp om te zoomen. Tik op een trein of bord voor meer.</p>
      <p>Bij Binnen loop je zelf rond: veeg omhoog en houd vast. De mensen zijn verzonnen, de treinen niet.</p>
      {types && <p>Je trein is een {types}. Waar hij stopt is bij benadering.</p>}
      <p>{weer ? <Weerzin weer={weer} plaats={station.naam} /> : 'Het weer is nu niet bekend.'}</p>
      <p>Perrons, sporen en gebouwen komen van echte kaarten. Gevelkleuren en de binnenkant zijn nagemaakt.</p>
    </Uitleg>
  );

  return (
    <section>
      <Schermkop titel={station.naam} onTerug={onTerug} uitleg={uitleg} />
      {bezig && !data && <Laden wat="Station laden" />}
      {fout && <Melding soort="fout" actie={{ label: 'Opnieuw', onKlik: vernieuw }}>Het station laden lukt nu niet.</Melding>}
      {!bezig && !fout && !data && <Melding>Voor dit station is geen 3D-beeld beschikbaar.</Melding>}
      {data && !(overstap && routeBezig) && (
        <>
          <Station3dCanvas
            naam={station.naam}
            station={station.id}
            vertrekken={vertrekken}
            weer={weer}
            plattegrond={data.plattegrond}
            trein={data.samenstelling}
            spoor={trein?.spoor ?? null}
            richting={trein?.richting ?? null}
            vertrek={trein?.vertrek ?? null}
            looproute={looproute}
            drukte={trein?.drukte ?? 'onbekend'}
          />
          <Vertreklijst vertrekken={vertrekken ?? []} />
          {trein && !data.samenstelling && <Melding>De samenstelling van deze trein is nog niet bekend.</Melding>}
        </>
      )}
    </section>
  );
}
