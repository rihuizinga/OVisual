import { useEffect, useRef, useState } from 'react';
import { useNu } from '@/lib/useNu';
import type { Weer } from '@/services/ov/types';
import type { Kijkpunt } from './camerastanden';
import { Loopknoppen } from './Loopknoppen';
import { maakStation3d, type Opdracht } from './maakStation3d';
import { Routeprofiel } from './Routeprofiel';
import styles from './Station3dScherm.module.css';

interface Props extends Opdracht {
  naam: string;
  weer: Weer | null;
}

const KIJKPUNTEN: { punt: Kijkpunt; label: string }[] = [
  { punt: 'route', label: 'Route' },
  { punt: 'trein', label: 'Trein' },
  { punt: 'perron', label: 'Perron' },
  { punt: 'binnen', label: 'Binnen' },
  { punt: 'station', label: 'Station' },
];

export function Station3dCanvas({ naam, weer, plattegrond, trein, spoor, richting, vertrek, looproute }: Props) {
  const houder = useRef<HTMLDivElement>(null);
  const beeld = useRef<ReturnType<typeof maakStation3d> | null>(null);
  const [kijkpunt, setKijkpunt] = useState<Kijkpunt>(looproute ? 'route' : trein ? 'trein' : 'station');
  const [stap, setStap] = useState<number | null>(null);
  const [stand, setStand] = useState<'laden' | 'klaar' | 'zonder-trein' | 'geen-3d'>('laden');

  useEffect(() => {
    // Een vers canvas per keer: een opgeruimd canvas kan niet opnieuw 3D tonen.
    const canvas = document.createElement('canvas');
    houder.current!.append(canvas);
    try {
      beeld.current = maakStation3d(canvas, { plattegrond, trein, spoor, richting, vertrek, looproute }, (gelukt) => {
        setStand(gelukt ? 'klaar' : 'zonder-trein');
        if (!gelukt && !looproute) setKijkpunt('station');
      });
    } catch {
      queueMicrotask(() => setStand('geen-3d'));
    }
    return () => {
      beeld.current?.opruimen();
      beeld.current = null;
      canvas.remove();
    };
  }, [plattegrond, trein, spoor, richting, vertrek, looproute]);

  const nu = useNu(60_000);
  useEffect(() => {
    beeld.current?.zetMoment(nu, weer);
    // Ook opnieuw na het herbouwen van het beeld.
  }, [nu, weer, plattegrond, trein, spoor, richting, vertrek, looproute]);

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

  const zichtbaar = KIJKPUNTEN.filter(({ punt }) => {
    if (punt === 'route') return looproute !== null;
    if (punt === 'binnen') return plattegrond.perrons.some(({ soort }) => soort === 'trein');
    return punt === 'station' || stand !== 'zonder-trein';
  });

  if (stand === 'geen-3d') return <p>Je toestel kan geen 3D tonen. Gebruik de plattegrond.</p>;
  return (
    <>
      <div className={styles.kader}>
        <div ref={houder} className={styles.beeld} role="img" aria-label={`${naam} in 3D`} />
        {stand === 'laden' && <p className={styles.laden} role="status">Station opbouwen…</p>}
        {kijkpunt === 'binnen' && <Loopknoppen onStuur={(invoer) => beeld.current?.stuur(invoer)} />}
        <div className={styles.knoppen} role="group" aria-label="Kijk naar">
          {zichtbaar.map(({ punt, label }) => (
            <button key={punt} type="button" aria-pressed={kijkpunt === punt} onClick={() => kies(punt)}>{label}</button>
          ))}
        </div>
      </div>
      {looproute && <Routeprofiel {...looproute} gekozen={stap} onKies={kiesStap} />}
    </>
  );
}
