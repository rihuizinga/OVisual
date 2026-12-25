import { useCallback } from 'react';
import { EigenPlekLaag } from '@/components/kaart/EigenPlekLaag';
import { Kaart } from '@/components/kaart/Kaart';
import { Melding } from '@/components/Melding';
import { Schermkop } from '@/components/Schermkop';
import { useOphalen } from '@/lib/useOphalen';
import { ovService } from '@/services/ov/ovService';
import { PlattegrondLaag } from './PlattegrondLaag';
import styles from './PlattegrondScherm.module.css';
import { NAAM, PERRON_KLEUR, SPOOR_KLEUR, SPOOR_NAAM, TRAP_KLEUR } from './plattegrondStijl';

interface Props {
  station: { id: string; naam: string };
  onTerug: () => void;
}

export function PlattegrondScherm({ station, onTerug }: Props) {
  const haal = useCallback((signal: AbortSignal) => ovService.plattegrond(station.id, signal), [station.id]);
  const { data, fout, bezig, vernieuw } = useOphalen(haal);
  const perrons = [...new Set(data?.perrons.map(({ soort }) => soort))];
  const sporen = [...new Set(data?.sporen.map(({ soort }) => soort))];

  return (
    <section>
      <Schermkop titel={`Plattegrond ${station.naam}`} onTerug={onTerug} />
      {bezig && !data && <p role="status">Plattegrond laden…</p>}
      {fout && <Melding soort="fout" actie={{ label: 'Opnieuw', onKlik: vernieuw }}>Plattegrond laden lukt nu niet.</Melding>}
      {!bezig && !fout && !data && <Melding>Voor dit station is geen plattegrond beschikbaar.</Melding>}
      {data && (
        <>
          <Kaart midden={data.station} zoom={17} label={`Plattegrond van ${station.naam}`}>
            <PlattegrondLaag plattegrond={data} />
            <EigenPlekLaag />
          </Kaart>
          <ul className={styles.legenda}>
            {perrons.map((soort) => (
              <li key={soort}><Vlakje kleur={PERRON_KLEUR[soort]} />{NAAM[soort]}</li>
            ))}
            {sporen.map((soort) => (
              <li key={soort}><Vlakje kleur={SPOOR_KLEUR[soort]} />{SPOOR_NAAM[soort]}</li>
            ))}
            <li><Vlakje kleur={TRAP_KLEUR} />Trap</li>
          </ul>
          <p className={styles.uitleg}>
            Bron: overheidskaart. Spoornummers, liften en trappen binnen gebouwen kunnen ontbreken. Volg op het station de borden.
          </p>
        </>
      )}
    </section>
  );
}

function Vlakje({ kleur }: { kleur: string }) {
  return <svg viewBox="0 0 12 12" aria-hidden="true"><rect width="12" height="12" rx="3" fill={kleur} /></svg>;
}
