import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Wereld } from '@/lib/3d/wereld/spel/maakWereld';
import type { Vervoer } from '@/lib/3d/wereld/vervoer/vervoer';
import styles from './Vervoerkeuze.module.css';

interface Props {
  wereld: Pick<Wereld, 'vervoer' | 'kiesVervoer'>;
  /** Het vak waar ook het kaartje staat. */
  houder: HTMLElement | null;
}

const KIJK_MS = 200;

const SOORTEN: readonly { soort: Vervoer; naam: string; vorm: string }[] = [
  {
    soort: 'lopen', naam: 'Lopen',
    vorm: 'M13 5.5a1.5 1.5 0 1 0-3 0 1.5 1.5 0 0 0 3 0zM11.5 9l-1 6 3 2 1 4.5M10.5 15l-3 6.5M11.5 9l-4 2.5V15M11.5 9l2 3 3.5 1',
  },
  {
    soort: 'fiets', naam: 'Fiets',
    vorm: 'M9.5 16a4 4 0 1 0-8 0 4 4 0 0 0 8 0zM22.5 16a4 4 0 1 0-8 0 4 4 0 0 0 8 0zM5.5 16l4-7h6l3 7M9.5 9l3 7h-7'
      + 'M15.5 9l-3 7M8 9h3M14 6h2l1 3',
  },
  {
    soort: 'auto', naam: 'Auto',
    vorm: 'M3 17v-5l2.5-6h13L21 12v5zM3 12h18M6.5 14.5h.01M17.5 14.5h.01M6 17v3M18 17v3',
  },
  {
    soort: 'bezem', naam: 'Bezem',
    vorm: 'M21 3l-9.5 9.5M9.5 10.5l4 4M9.5 10.5C6 11 4 13.5 2.5 17.5l4 4c4-1.5 6.5-3.5 7-7M6 15l-2 4M9 18l-3.5 2.5',
  },
];

/** Onder het kaartje: hoe je vooruitkomt. Eén tik opent de keuze, zodat er onderweg maar één knop in beeld staat. */
export function Vervoerkeuze({ wereld, houder }: Props) {
  const [nu, setNu] = useState<Vervoer>(() => wereld.vervoer());
  const [open, setOpen] = useState(false);
  const knop = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const klok = setInterval(() => setNu(wereld.vervoer()), KIJK_MS);
    return () => clearInterval(klok);
  }, [wereld]);
  if (!houder) return null;
  const { naam, vorm } = SOORTEN.find(({ soort }) => soort === nu)!;
  function kies(soort: Vervoer) {
    wereld.kiesVervoer(soort);
    setOpen(false);
    knop.current?.focus();
  }
  return createPortal(
    <div className={styles.keuze} onKeyDown={({ key }) => key === 'Escape' && setOpen(false)}>
      <button ref={knop} type="button" aria-expanded={open} aria-label={`Vervoer: ${naam}. Wissel`} onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={vorm} /></svg>
      </button>
      {open && (
        <div role="group" aria-label="Kies je vervoer" className={styles.rij}>
          {SOORTEN.filter(({ soort }) => soort !== nu).map((een) => (
            <button key={een.soort} type="button" onClick={() => kies(een.soort)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={een.vorm} /></svg>
              {een.naam}
            </button>
          ))}
        </div>
      )}
    </div>,
    houder,
  );
}
