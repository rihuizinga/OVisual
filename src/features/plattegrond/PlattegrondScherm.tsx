import { useCallback } from 'react';
import { EigenPlekLaag } from '@/components/kaart/EigenPlekLaag';
import { Kaart } from '@/components/kaart/Kaart';
import { Laden } from '@/components/Laden';
import { Melding } from '@/components/Melding';
import { Schermkop } from '@/components/Schermkop';
import { Uitleg } from '@/components/Uitleg';
import { BRON } from '@/lib/bronnen';
import { useOphalen } from '@/lib/useOphalen';
import { useLooproute, type Overstap } from '@/services/ov/useLooproute';
import { ovService } from '@/services/ov/ovService';
import { RouteLaag } from './RouteLaag';
import { PlattegrondLaag } from './PlattegrondLaag';
import styles from './PlattegrondScherm.module.css';

interface Props {
  station: { id: string; naam: string };
  sporen: string[];
  overstap: Overstap | null;
  on3d: () => void;
  onTerug: () => void;
}

const UITLEG = (
  <Uitleg titel="Deze kaart" bronnen={[BRON.kadaster, BRON.osm]}>
    <p>Geel is jouw spoor. De roze lijn is de weg die je loopt. Zoom in om trappen en meer sporen te zien.</p>
    <p>Liften en sommige trappen staan niet op de kaart. Volg op het station altijd de borden.</p>
  </Uitleg>
);

export function PlattegrondScherm({ station, sporen: eigen, overstap, on3d, onTerug }: Props) {
  const haal = useCallback((signal: AbortSignal) => ovService.plattegrond(station.id, signal), [station.id]);
  const { data, fout, bezig, vernieuw } = useOphalen(haal);
  const { route } = useLooproute(overstap);

  return (
    <section>
      <Schermkop titel={station.naam} onTerug={onTerug} uitleg={UITLEG}>
        {route && <p className={styles.route}>Ongeveer {route.meters} meter lopen</p>}
      </Schermkop>
      {bezig && !data && <Laden wat="Plattegrond laden" />}
      {fout && <Melding soort="fout" actie={{ label: 'Opnieuw', onKlik: vernieuw }}>Plattegrond laden lukt nu niet.</Melding>}
      {!bezig && !fout && !data && <Melding>Voor dit station is geen plattegrond beschikbaar.</Melding>}
      {data && (
        <>
          <Kaart midden={data.station} zoom={17} label={`Plattegrond van ${station.naam}`}>
            <PlattegrondLaag plattegrond={data} sporen={eigen} />
            {route && <RouteLaag route={route} />}
            <EigenPlekLaag />
          </Kaart>
          <button type="button" className={styles.knop3d} onClick={on3d}>Bekijk station in 3D</button>
        </>
      )}
    </section>
  );
}
