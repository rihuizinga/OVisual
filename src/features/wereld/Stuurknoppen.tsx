import type { KeyboardEvent, PointerEvent } from 'react';
import styles from './Stuurknoppen.module.css';

type Invoer = { vooruit: number; draai: number };

interface Props {
  onStuur: (invoer: Invoer) => void;
  onZoom: (factor: number) => void;
}

const STIL: Invoer = { vooruit: 0, draai: 0 };
const RICHTINGEN = [
  { plek: 'boven', label: 'Vooruit', teken: '↑', invoer: { vooruit: 1, draai: 0 } },
  { plek: 'links', label: 'Draai naar links', teken: '↶', invoer: { vooruit: 0, draai: -1 } },
  { plek: 'rechts', label: 'Draai naar rechts', teken: '↷', invoer: { vooruit: 0, draai: 1 } },
  { plek: 'onder', label: 'Achteruit', teken: '↓', invoer: { vooruit: -1, draai: 0 } },
] as const;
const isDruk = ({ key }: KeyboardEvent) => key === 'Enter' || key === ' ';

/** Voor wie liever drukt dan veegt of knijpt: alles wat met gebaren kan, kan hier ook. */
export function Stuurknoppen({ onStuur, onZoom }: Props) {
  const stop = () => onStuur(STIL);
  return (
    <>
      <div className={styles.zoom} role="group" aria-label="Dichterbij of verder weg">
        <button type="button" aria-label="Dichterbij" onClick={() => onZoom(0.7)}>+</button>
        <button type="button" aria-label="Verder weg, tot je vliegt" onClick={() => onZoom(1.45)}>−</button>
      </div>
      <div className={styles.kruis} role="group" aria-label="Lopen">
        {RICHTINGEN.map(({ plek, label, teken, invoer }) => (
          <button
            key={plek}
            type="button"
            className={styles[plek]}
            aria-label={label}
            onPointerDown={(event: PointerEvent<HTMLButtonElement>) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              onStuur(invoer);
            }}
            onPointerUp={stop}
            onPointerCancel={stop}
            onKeyDown={(event) => isDruk(event) && !event.repeat && onStuur(invoer)}
            onKeyUp={stop}
            onBlur={stop}
            onContextMenu={(event) => event.preventDefault()}
          >
            <span aria-hidden="true">{teken}</span>
          </button>
        ))}
      </div>
    </>
  );
}
