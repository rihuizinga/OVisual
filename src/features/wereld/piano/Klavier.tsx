import { useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { letter, lettersVoor, toetsenIn, toetsnaam, ZWART, zegToets, type Bereik } from './bereik';
import type { useVingers } from './useVingers';
import styles from './Piano.module.css';

interface Props {
  bereik: Bereik;
  diep: readonly number[];
  volgende: number | null;
  metNamen: boolean;
  vingers: ReturnType<typeof useVingers>;
}

const STAPPEN: Record<string, number> = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 };

/** De toetsen onderin. Met Tab kom je er in één keer op; daarna ga je met de pijltjes van toets naar toets. */
export function Klavier({ bereik, diep, volgende, metNamen, vingers }: Props) {
  const vak = useRef<HTMLDivElement>(null);
  const toetsen = toetsenIn(bereik);
  const [gekozen, setGekozen] = useState(toetsen[0]!.toets);
  const actief = toetsen.some(({ toets }) => toets === gekozen) ? gekozen : toetsen[0]!.toets;
  const letters = new Map([...lettersVoor(bereik)].map(([code, toets]) => [toets, letter(code)]));

  function omlaag(event: KeyboardEvent, i: number) {
    const stap = STAPPEN[event.key];
    if (stap !== undefined) {
      event.preventDefault();
      const naar = toetsen[Math.min(toetsen.length - 1, Math.max(0, i + stap))]!.toets;
      setGekozen(naar);
      vak.current?.querySelector<HTMLElement>(`[data-toets="${naar}"]`)?.focus();
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!event.repeat) vingers.houd(toetsen[i]!.toets);
    }
  }

  return (
    <div
      ref={vak}
      className={styles.klavier}
      role="group"
      aria-label={`Pianotoetsen, van ${zegToets(toetsen[0]!.toets)} tot ${zegToets(toetsen.at(-1)!.toets)}`}
      style={{ '--wit': bereik.wit, '--breed': ZWART.breed, '--lang': ZWART.lang } as CSSProperties}
      {...vingers.vlak}
    >
      {toetsen.map(({ toets, zwart, plek }, i) => (
        <button
          key={toets}
          type="button"
          className={zwart ? styles.zwart : styles.wit}
          style={{ '--plek': plek } as CSSProperties}
          data-toets={toets}
          data-diep={diep.includes(toets) || undefined}
          data-volgende={toets === volgende || undefined}
          aria-label={toets === volgende ? `${zegToets(toets)}, nu deze` : zegToets(toets)}
          tabIndex={toets === actief ? 0 : -1}
          onFocus={() => setGekozen(toets)}
          onKeyDown={(event) => omlaag(event, i)}
          onKeyUp={() => vingers.laat(toets)}
          onBlur={() => vingers.laat(toets)}
          onClick={(event) => event.detail === 0 && vingers.klik(toets)}
        >
          <span aria-hidden="true" className={styles.opdruk}>
            {letters.has(toets) && <span className={styles.letter}>{letters.get(toets)}</span>}
            {metNamen && <span className={styles.naam}>{toetsnaam(toets)}</span>}
          </span>
        </button>
      ))}
    </div>
  );
}
