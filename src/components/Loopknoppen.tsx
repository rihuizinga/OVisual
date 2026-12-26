import { useState, type KeyboardEvent, type PointerEvent } from 'react';
import styles from './Loopknoppen.module.css';
import type { Loopinvoer } from '@/lib/3d/lopen/loper';
import { bewaarKeuze, leesKeuze } from '@/lib/keuze';

interface Props {
  onStuur: (invoer: Loopinvoer) => void;
  doen?: 'lopen' | 'vliegen';
}

const KNOPPEN: { plek: string; label: string; teken: string; invoer: Loopinvoer }[] = [
  { plek: 'boven', label: 'Vooruit', teken: '↑', invoer: { vooruit: 1, draai: 0 } },
  { plek: 'links', label: 'Draai naar links', teken: '↶', invoer: { vooruit: 0, draai: -1 } },
  { plek: 'rechts', label: 'Draai naar rechts', teken: '↷', invoer: { vooruit: 0, draai: 1 } },
  { plek: 'onder', label: 'Achteruit', teken: '↓', invoer: { vooruit: -1, draai: 0 } },
];
const BEWAAR = 'ovisual.lopen';
const STIL: Loopinvoer = { vooruit: 0, draai: 0 };
const isDruk = ({ key }: KeyboardEvent) => key === 'Enter' || key === ' ';

function lees(): boolean {
  return leesKeuze(BEWAAR) === 'knoppen';
}

/** Vegen is de standaard; wie dat niet kan of wil, kiest knoppen die je vasthoudt. */
export function Loopknoppen({ onStuur, doen = 'lopen' }: Props) {
  const [metKnoppen, setMetKnoppen] = useState(lees);
  const stop = () => onStuur(STIL);

  function wissel() {
    bewaarKeuze(BEWAAR, metKnoppen ? 'vegen' : 'knoppen');
    setMetKnoppen(!metKnoppen);
  }

  return (
    <>
      <button type="button" className={styles.wissel} aria-pressed={metKnoppen} onClick={wissel}>Knoppen</button>
      {!metKnoppen && <p className={styles.uitleg}>Veeg omhoog en houd vast om te {doen}</p>}
      {metKnoppen && (
      <div className={styles.kruis} data-loopknoppen role="group" aria-label={`Rond${doen}`}>
        {KNOPPEN.map(({ plek, label, teken, invoer }) => (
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
      )}
    </>
  );
}
