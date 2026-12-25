import { useCallback, useMemo } from 'react';
import { Melding } from '@/components/Melding';
import { Schermkop } from '@/components/Schermkop';
import { useOphalen } from '@/lib/useOphalen';
import { ovService } from '@/services/ov/ovService';
import { useLooproute, type Overstap } from '@/services/ov/useLooproute';
import { useWeer } from '@/services/ov/useWeer';
import type { Coordinaat } from '@/services/ov/types';
import { Station3dCanvas } from './Station3dCanvas';
import styles from './Station3dScherm.module.css';

export interface TreinInStation {
  rit: string;
  moment: string;
  spoor: string | null;
  richting: Coordinaat | null;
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
  const looproute = useMemo(() => (route && overstap ? { route, naar: overstap.naar } : null), [route, overstap]);
  const weer = useWeer(station.id);
  const types = [...new Set(data?.samenstelling?.delen.map(({ type }) => type))].join(' en ');

  return (
    <section>
      <Schermkop titel={`${station.naam} in 3D`} onTerug={onTerug} />
      {bezig && !data && <p role="status">Station laden…</p>}
      {fout && <Melding soort="fout" actie={{ label: 'Opnieuw', onKlik: vernieuw }}>Het station laden lukt nu niet.</Melding>}
      {!bezig && !fout && !data && <Melding>Voor dit station is geen 3D-beeld beschikbaar.</Melding>}
      {data && !(overstap && routeBezig) && (
        <>
          <Station3dCanvas
            naam={station.naam}
            weer={weer}
            plattegrond={data.plattegrond}
            trein={data.samenstelling}
            spoor={trein?.spoor ?? null}
            richting={trein?.richting ?? null}
            looproute={looproute}
          />
          {trein && !data.samenstelling && <Melding>De samenstelling van deze trein is nog niet bekend.</Melding>}
          <p className={styles.uitleg}>
            {route && `Looproute van spoor ${overstap?.van} naar spoor ${overstap?.naar}, ongeveer ${route.meters} meter. `}
            {types && `${types}${trein?.spoor ? ` op spoor ${trein.spoor}` : ''}. De stopplek is bij benadering. `}
            {weer ? `Nu ${weer.temperatuur}°, ${weer.omschrijving}. ` : 'Het weer is nu niet bekend. '}
            Sleep om te draaien, knijp om te zoomen. Bronnen: Kadaster, Beeldmateriaal.nl, NS, Open-Meteo en © OpenStreetMap-bijdragers.
          </p>
        </>
      )}
    </section>
  );
}
