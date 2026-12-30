import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Tourstand } from '@/lib/3d/wereld/rondleiding/maakRondleiding';
import type { Wereld } from '@/lib/3d/wereld/spel/maakWereld';
import { Richtingteken } from './Richtingteken';
import styles from './Tourwijzer.module.css';

interface Props {
  wereld: Pick<Wereld, 'rondleiding' | 'stopRondleiding'>;
  /** Het vak waar ook het kaartje staat. */
  houder: HTMLElement | null;
}

const KIJK_MS = 150;

/** Wat een schermlezer hoort: alleen als er echt iets anders te doen is, en niet elke tien meter. */
const hoor = ({ naar, nummer, aantal, bij, aanwijzing }: Tourstand) => {
  if (bij) return `Je bent bij ${naar}. De gids staat voor je klaar.`;
  const nu = aanwijzing && ['links', 'rechts', 'om'].includes(aanwijzing.soort) && !aanwijzing.tekst.startsWith('Over');
  return `Op weg naar halte ${nummer} van ${aantal}: ${naar}.${nu ? ` ${aanwijzing.tekst}.` : ''}`;
};

/** Onder het kaartje: waar de rondleiding heen gaat, en wat je nu moet doen. */
export function Tourwijzer({ wereld, houder }: Props) {
  const [stand, setStand] = useState<Tourstand | null>(() => wereld.rondleiding());
  useEffect(() => {
    const klok = setInterval(() => setStand(wereld.rondleiding()), KIJK_MS);
    return () => clearInterval(klok);
  }, [wereld]);
  if (!houder || !stand) return null;
  const { naar, nummer, aantal, aanwijzing, bij } = stand;
  const tekst = bij ? 'Praat met de gids' : (aanwijzing?.tekst ?? 'Even de weg zoeken');
  return createPortal(
    <section className={styles.wijzer} data-rondleiding="" aria-label="Rondleiding">
      <p className={styles.doe}>
        <Richtingteken soort={bij ? 'bijna' : aanwijzing?.soort} />
        {tekst}
      </p>
      <p className={styles.naar}>Halte {nummer} van {aantal}: {naar}</p>
      <p className="alleen-voorlezen" role="status">{hoor(stand)}</p>
      <button type="button" onClick={wereld.stopRondleiding}>Stop rondleiding</button>
    </section>,
    houder,
  );
}
