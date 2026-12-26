import { useRef, useState } from 'react';
import { Gesprek } from '@/components/Gesprek';
import { Loopknoppen } from '@/components/Loopknoppen';
import { Sirenetest } from '@/components/Sirenetest';
import type { Vertrek, Weer } from '@/services/ov/types';
import type { Kijkpunt } from './camerastanden';
import type { Opdracht } from './maakStation3d';
import { Routeprofiel } from './Routeprofiel';
import styles from './Station3dScherm.module.css';
import { Vertrekkaart } from './Vertrekken';
import { useStation3d } from './useStation3d';

interface Props extends Opdracht {
  naam: string;
  weer: Weer | null;
  vertrekken: Vertrek[] | null;
}

const KIJKPUNTEN: { punt: Kijkpunt; label: string }[] = [
  { punt: 'route', label: 'Route' },
  { punt: 'loop', label: 'Loop mee' },
  { punt: 'trein', label: 'Trein' },
  { punt: 'binnen', label: 'Binnen' },
  { punt: 'station', label: 'Station' },
];

export function Station3dCanvas({ naam, weer, vertrekken, ...opdracht }: Props) {
  const { plattegrond, trein, looproute } = opdracht;
  const houder = useRef<HTMLDivElement>(null);
  const { beeld, stand, gesprek, keuze, sluitKeuze } = useStation3d(houder, opdracht, weer, vertrekken);
  const [gekozen, setKijkpunt] = useState<Kijkpunt>(looproute ? 'route' : trein ? 'trein' : 'station');
  const [stap, setStap] = useState<number | null>(null);
  // Zonder trein valt het beeld zelf terug op het station.
  const kijkpunt = gekozen === 'trein' && stand === 'zonder-trein' ? 'station' : gekozen;

  function kiesStap(nummer: number | null) {
    setKijkpunt('route');
    setStap(nummer);
    if (nummer === null) beeld.current?.kijkNaar('route');
    else beeld.current?.kijkNaarStap(nummer);
  }

  function kies(punt: Kijkpunt) {
    setKijkpunt(punt);
    setStap(null);
    beeld.current?.kijkNaar(punt);
  }

  function stapIn(vertrek: Vertrek | null) {
    sluitKeuze();
    setKijkpunt('coupe');
    beeld.current?.stapIn(vertrek);
  }

  const zichtbaar = KIJKPUNTEN.filter(({ punt }) => {
    if (punt === 'route' || punt === 'loop') return looproute !== null;
    if (punt === 'binnen') return plattegrond.perrons.some(({ soort }) => soort === 'trein');
    return punt === 'station' || stand !== 'zonder-trein';
  });

  if (stand === 'geen-3d') return <p>Je toestel kan geen 3D tonen. Gebruik de plattegrond.</p>;
  return (
    <>
      <div className={styles.kader}>
        <div ref={houder} className={styles.beeld} role="img" aria-label={`${naam} in 3D`} />
        {stand === 'laden' && <p className={styles.laden} role="status">Station opbouwen…</p>}
        <Sirenetest />
        {keuze && <Vertrekkaart {...keuze} onSluit={sluitKeuze} onStapIn={() => stapIn(keuze.vertrek)} />}
        {kijkpunt === 'trein' && stand === 'klaar' && (
          <button type="button" className={styles.stap} onClick={() => stapIn(null)}>Stap in</button>
        )}
        {(kijkpunt === 'binnen' || kijkpunt === 'coupe') && (
          <>
            <Loopknoppen onStuur={(invoer) => beeld.current?.stuur(invoer)} />
            <Gesprek stand={gesprek} onVraag={(vraag) => beeld.current?.praat(vraag)} />
          </>
        )}
        <div className={styles.knoppen} role="group" aria-label="Kijk naar">
          {kijkpunt === 'coupe' && <button type="button" onClick={() => kies('binnen')}>Stap uit</button>}
          {kijkpunt !== 'coupe' && zichtbaar.map(({ punt, label }) => (
            <button key={punt} type="button" aria-pressed={kijkpunt === punt} onClick={() => kies(punt)}>{label}</button>
          ))}
        </div>
      </div>
      {looproute && <Routeprofiel {...looproute} gekozen={stap} onKies={kiesStap} />}
    </>
  );
}
