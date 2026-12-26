import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Wereld } from '@/lib/3d/wereld/spel/maakWereld';
import menu from './menu/Menu.module.css';
import styles from './Wereld.module.css';

/** Kan het venster niet komen, dan meldt het dat met `onMislukt` en toont het zelf niets. */
export type Personagevenster = (onKlaar: () => void, onMislukt: () => void) => ReactNode;

interface Props {
  wereld: Pick<Wereld, 'pauzeer' | 'kleedOm'>;
  venster: Personagevenster;
}

/** Knop om je personage te veranderen. De wereld staat zolang stil, en daarna sta je er met je nieuwe kleren. */
export function Omkleden({ wereld, venster }: Props) {
  const [stand, setStand] = useState<'dicht' | 'open' | 'mislukt'>('dicht');
  const knop = useRef<HTMLButtonElement>(null);
  const vorige = useRef(stand);

  // Venster en melding verdwijnen in één keer; zonder dit ben je met het toetsenbord je plek kwijt.
  useEffect(() => {
    if (vorige.current !== stand && stand !== 'open') knop.current?.focus();
    vorige.current = stand;
  }, [stand]);

  function begin() {
    wereld.pauzeer(true);
    setStand('open');
  }

  function klaar() {
    wereld.pauzeer(false);
    wereld.kleedOm();
    setStand('dicht');
  }

  /** De wereld gaat gewoon door; je personage houdt aan wat het aanhad. */
  function mislukt() {
    wereld.pauzeer(false);
    setStand('mislukt');
  }

  return (
    <>
      <button
        ref={knop}
        type="button"
        className={menu.rij}
        aria-haspopup="dialog"
        onClick={begin}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="7.5" r="4" />
          <path d="M4.5 21c0-4.5 3.2-7 7.5-7s7.5 2.5 7.5 7" />
        </svg>
        Jouw personage
      </button>
      {stand === 'open' && venster(klaar, mislukt)}
      {stand === 'mislukt' && (
        <div className={styles.landen}>
          <p role="alert">Je personage aanpassen lukt nu niet.</p>
          <button type="button" onClick={begin}>Opnieuw</button>{' '}
          <button type="button" onClick={() => setStand('dicht')}>Sluiten</button>
        </div>
      )}
    </>
  );
}
