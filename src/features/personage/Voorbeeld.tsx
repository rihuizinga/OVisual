import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';
import type { Uiterlijk } from '@/lib/3d/personage/uiterlijk';
import styles from './Personage.module.css';
import { maakVoorbeeld } from './voorbeeld3d';

interface Props {
  uiterlijk: Uiterlijk;
  dichtbij: boolean;
}

type Beeld = ReturnType<typeof maakVoorbeeld>;

const STAP = Math.PI / 4;
const PER_PIXEL = 0.012;

const DRAAI = [
  { naam: 'Draai naar links', hoek: STAP, pad: 'M9 6L4 11l5 5M4 11h10a5 5 0 0 1 5 5v2' },
  { naam: 'Draai naar rechts', hoek: -STAP, pad: 'M15 6l5 5-5 5M20 11H10a5 5 0 0 0-5 5v2' },
];

/** Je personage in 3D. Draaien kan met vegen of met de twee knoppen. */
export function Voorbeeld({ uiterlijk, dichtbij }: Props) {
  const begin = useRef(uiterlijk);
  const veeg = useRef<number | null>(null);
  const [beeld, setBeeld] = useState<Beeld | null>(null);
  const [kanNiet, setKanNiet] = useState(false);

  const zetCanvas = useCallback((canvas: HTMLCanvasElement) => {
    let nieuw: Beeld | undefined;
    try {
      nieuw = maakVoorbeeld(canvas, begin.current);
      setBeeld(nieuw);
    } catch {
      setKanNiet(true);
    }
    return () => nieuw?.opruimen();
  }, []);

  useEffect(() => beeld?.kleed(uiterlijk), [beeld, uiterlijk]);
  useEffect(() => beeld?.kijkNaar(dichtbij), [beeld, dichtbij]);

  function begint(event: PointerEvent<HTMLCanvasElement>) {
    veeg.current = event.clientX;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function schuift({ clientX }: PointerEvent) {
    if (veeg.current === null) return;
    beeld?.draai((veeg.current - clientX) * PER_PIXEL);
    veeg.current = clientX;
  }

  function stopt() {
    veeg.current = null;
  }

  if (kanNiet) return <p className={styles.geenBeeld}>Je toestel kan geen 3D tonen. Kiezen kan wel.</p>;
  return (
    <div className={styles.voorbeeld}>
      <canvas
        ref={zetCanvas}
        role="img"
        aria-label="Je personage"
        onPointerDown={begint}
        onPointerMove={schuift}
        onPointerUp={stopt}
        onPointerCancel={stopt}
      />
      {DRAAI.map(({ naam, hoek, pad }) => (
        <button key={naam} type="button" aria-label={naam} onClick={() => beeld?.draai(hoek)}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={pad} />
          </svg>
        </button>
      ))}
    </div>
  );
}
