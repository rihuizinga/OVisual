import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Wereld } from '@/lib/3d/wereld/spel/maakWereld';
import type { Wegstand } from '@/lib/3d/wereld/wegwijs/maakWegwijs';
import { leesMeters } from '@/lib/meters';
import { Richtingteken } from './Richtingteken';
import styles from './Tourwijzer.module.css';

interface Props {
  wereld: Pick<Wereld, 'onderweg' | 'wijsWeg'>;
  /** Het vak waar ook het kaartje staat. */
  houder: HTMLElement | null;
}

const KIJK_MS = 150;

/** Wat een schermlezer hoort: alleen als er iets te doen is, en niet elke tien meter. */
const hoor = ({ naar, aanwijzing }: Wegstand) => {
  const nu = aanwijzing && ['links', 'rechts', 'om'].includes(aanwijzing.soort) && !aanwijzing.tekst.startsWith('Over');
  return `Op weg naar ${naar}.${nu ? ` ${aanwijzing.tekst}.` : ''}`;
};

/** Onder het kaartje: de weg naar wat je op de kaart koos. */
export function Doelwijzer({ wereld, houder }: Props) {
  const [stand, setStand] = useState<Wegstand | null>(() => wereld.onderweg());
  useEffect(() => {
    const klok = setInterval(() => setStand(wereld.onderweg()), KIJK_MS);
    return () => clearInterval(klok);
  }, [wereld]);
  if (!houder || !stand) return null;
  const { naar, meters, aanwijzing } = stand;
  return createPortal(
    <section className={styles.wijzer} data-wegwijzer="" aria-label="De weg">
      <p className={styles.doe}>
        <Richtingteken soort={aanwijzing?.soort} />
        {aanwijzing?.tekst ?? 'Even de weg zoeken'}
      </p>
      <p className={styles.naar}>{naar}{meters !== null && `, nog ${leesMeters(meters)}`}</p>
      <p className="alleen-voorlezen" role="status">{hoor(stand)}</p>
      <button type="button" onClick={() => wereld.wijsWeg(null)}>Stop</button>
    </section>,
    houder,
  );
}
