import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Tourstand } from '@/lib/3d/wereld/rondleiding/maakRondleiding';
import type { Wereld } from '@/lib/3d/wereld/spel/maakWereld';
import type { Aanwijzing } from '@/lib/rondleiding';
import styles from './Tourwijzer.module.css';

interface Props {
  wereld: Pick<Wereld, 'rondleiding' | 'stopRondleiding'>;
  /** Het vak waar ook het kaartje staat. */
  houder: HTMLElement | null;
}

const KIJK_MS = 150;

const VORM: Record<Aanwijzing['soort'], string> = {
  rechtdoor: 'M12 20V5M6 11l6-6 6 6',
  links: 'M18 20v-7a4 4 0 0 0-4-4H5M10 4L5 9l5 5',
  rechts: 'M6 20v-7a4 4 0 0 1 4-4h9M14 4l5 5-5 5',
  om: 'M18 20v-9a5 5 0 0 0-10 0v6M3.5 12.5L8 17l4.5-4.5',
  bijna: 'M12 21s-6-5.500-6-10.500a6 6 0 0 1 12 0C18 15.500 12 21 12 21zM12 10.500v0',
};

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
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={VORM[bij ? 'bijna' : (aanwijzing?.soort ?? 'rechtdoor')]} /></svg>
        {tekst}
      </p>
      <p className={styles.naar}>Halte {nummer} van {aantal}: {naar}</p>
      <p className="alleen-voorlezen" role="status">{hoor(stand)}</p>
      <button type="button" onClick={wereld.stopRondleiding}>Stop rondleiding</button>
    </section>,
    houder,
  );
}
