import { useCallback, useEffect, useRef, useState } from 'react';
import { Loopknoppen } from '@/components/Loopknoppen';
import { Schermkop } from '@/components/Schermkop';
import { Uitleg } from '@/components/Uitleg';
import { BRON } from '@/lib/bronnen';
import type { Coordinaat } from '@/services/ov/types';
import { plaatsService, type Plaats } from '@/services/plaats/plaatsService';
import { maakVlucht } from './maakVlucht';
import { Plaatszoeker } from './Plaatszoeker';
import styles from './VliegenScherm.module.css';

/** Utrecht: het midden van het land en van het spoor. */
const BEGIN: Coordinaat = { lat: 52.0907, lng: 5.1214 };

/** Vrij rondvliegen boven heel Nederland. */
export function VliegenScherm({ onTerug }: { onTerug: () => void }) {
  const houder = useRef<HTMLDivElement>(null);
  const vlucht = useRef<ReturnType<typeof maakVlucht> | null>(null);
  const [waar, setWaar] = useState('');
  const [geen3d, setGeen3d] = useState(false);

  const meldPlek = useCallback((plek: Coordinaat) => {
    // Zonder naam vlieg je gewoon verder.
    plaatsService.naamVan(plek).then((naam) => setWaar(naam ?? ''), () => undefined);
  }, []);

  useEffect(() => {
    const canvas = document.createElement('canvas');
    houder.current!.append(canvas);
    try {
      vlucht.current = maakVlucht(canvas, BEGIN, meldPlek);
    } catch {
      queueMicrotask(() => setGeen3d(true));
    }
    return () => {
      vlucht.current?.opruimen();
      vlucht.current = null;
      canvas.remove();
    };
  }, [meldPlek]);

  const uitleg = (
    <Uitleg titel="Rondvliegen" bronnen={[BRON.kadaster, BRON.luchtfoto, BRON.osm]}>
      <p>Veeg omhoog en houd vast om te vliegen. Veeg opzij om te draaien. Liever knoppen? Die zet je rechtsboven aan.</p>
      <p>Gebouwen en luchtfoto zijn echt. Gevels zijn nagemaakt en de grond is vlak, ook in Limburg.</p>
    </Uitleg>
  );

  return (
    <section>
      <Schermkop titel="Boven Nederland" onTerug={onTerug} uitleg={uitleg} />
      {geen3d ? <p>Je toestel kan geen 3D tonen.</p> : (
        <>
          <div className={styles.kader}>
            <div ref={houder} className={styles.beeld} role="img" aria-label={`Nederland van boven${waar && `, bij ${waar}`}`} />
            {waar && <p className={styles.waar}>{waar}</p>}
            <Loopknoppen onStuur={(invoer) => vlucht.current?.stuur(invoer)} doen="vliegen" />
            <div className={styles.hoogte} role="group" aria-label="Hoogte">
              <button type="button" onClick={() => vlucht.current?.zetHoogte(1.4)} aria-label="Hoger">+</button>
              <button type="button" onClick={() => vlucht.current?.zetHoogte(1 / 1.4)} aria-label="Lager">−</button>
            </div>
          </div>
          <Plaatszoeker onKies={({ plek }: Plaats) => vlucht.current?.springNaar(plek)} />
        </>
      )}
    </section>
  );
}
