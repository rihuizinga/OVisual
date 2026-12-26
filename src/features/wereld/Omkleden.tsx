import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Wereld } from '@/lib/3d/wereld/spel/maakWereld';
import styles from './Wereld.module.css';

export type Personagevenster = (onKlaar: () => void) => ReactNode;

interface Props {
  wereld: Pick<Wereld, 'pauzeer' | 'kleedOm'>;
  venster: Personagevenster;
}

/** Knop om je personage te veranderen. De wereld staat zolang stil, en daarna sta je er met je nieuwe kleren. */
export function Omkleden({ wereld, venster }: Props) {
  const [open, setOpen] = useState(false);
  const knop = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  // Het venster verdwijnt in één keer; zonder dit ben je met het toetsenbord je plek kwijt.
  useEffect(() => {
    if (wasOpen.current && !open) knop.current?.focus();
    wasOpen.current = open;
  }, [open]);

  function zet(aan: boolean) {
    wereld.pauzeer(aan);
    if (!aan) wereld.kleedOm();
    setOpen(aan);
  }

  return (
    <>
      <button
        ref={knop}
        type="button"
        className={`${styles.wissel} ${styles.omkleden}`}
        aria-haspopup="dialog"
        aria-label="Jouw personage"
        onClick={() => zet(true)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="7.5" r="4" />
          <path d="M4.5 21c0-4.5 3.2-7 7.5-7s7.5 2.5 7.5 7" />
        </svg>
      </button>
      {open && venster(() => zet(false))}
    </>
  );
}
