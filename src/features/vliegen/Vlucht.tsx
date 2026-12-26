import { useCallback, useEffect, useRef, useState } from 'react';
import { Loopknoppen } from '@/components/Loopknoppen';
import type { Coordinaat } from '@/services/ov/types';
import { plaatsService } from '@/services/plaats/plaatsService';
import { maakVlucht } from './maakVlucht';
import styles from './VliegenScherm.module.css';

interface Props {
  begin: Coordinaat;
  bijPlek: (plek: Coordinaat) => void;
  onKaart: () => void;
}

/** Vrij rondvliegen vanaf `begin`. Gaat dit weg, dan komt al het geheugen van het 3D-beeld vrij. */
export function Vlucht({ begin, bijPlek, onKaart }: Props) {
  const houder = useRef<HTMLDivElement>(null);
  const vlucht = useRef<ReturnType<typeof maakVlucht> | null>(null);
  const [waar, setWaar] = useState('');
  const [geen3d, setGeen3d] = useState(false);

  const meldPlek = useCallback((plek: Coordinaat) => {
    bijPlek(plek);
    // Zonder naam vlieg je gewoon verder.
    plaatsService.naamVan(plek).then((naam) => setWaar(naam ?? ''), () => undefined);
  }, [bijPlek]);

  useEffect(() => {
    const canvas = document.createElement('canvas');
    houder.current!.append(canvas);
    try {
      vlucht.current = maakVlucht(canvas, begin, meldPlek);
    } catch {
      queueMicrotask(() => setGeen3d(true));
    }
    return () => {
      vlucht.current?.opruimen();
      vlucht.current = null;
      canvas.remove();
    };
  }, [begin, meldPlek]);

  if (geen3d) return <p>Je toestel kan geen 3D tonen.</p>;
  return (
    <div className={styles.kader}>
      <div ref={houder} className={styles.beeld} role="img" aria-label={`Nederland van boven${waar && `, bij ${waar}`}`} />
      {waar && <p className={styles.waar}>{waar}</p>}
      <button type="button" className={styles.kaartknop} onClick={onKaart}>Kaart</button>
      <Loopknoppen onStuur={(invoer) => vlucht.current?.stuur(invoer)} doen="vliegen" />
      <div className={styles.hoogte} role="group" aria-label="Hoogte">
        <button type="button" onClick={() => vlucht.current?.zetHoogte(1.4)} aria-label="Hoger">+</button>
        <button type="button" onClick={() => vlucht.current?.zetHoogte(1 / 1.4)} aria-label="Lager">−</button>
      </div>
    </div>
  );
}
