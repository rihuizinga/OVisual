import { useCallback, useRef, useState } from 'react';
import { Laden } from '@/components/Laden';
import { Loopknoppen } from '@/components/Loopknoppen';
import { Melding } from '@/components/Melding';
import type { Coordinaat } from '@/services/ov/types';
import { plaatsService } from '@/services/plaats/plaatsService';
import { useVlucht } from './useVlucht';
import styles from './VliegenScherm.module.css';

interface Props {
  begin: Coordinaat;
  bijPlek: (plek: Coordinaat) => void;
  onKaart: () => void;
}

/** Vrij rondvliegen vanaf `begin`. Gaat dit weg, dan komt al het geheugen van het 3D-beeld vrij. */
export function Vlucht({ begin, bijPlek, onKaart }: Props) {
  const houder = useRef<HTMLDivElement>(null);
  const [waar, setWaar] = useState('');

  const meldPlek = useCallback((plek: Coordinaat) => {
    bijPlek(plek);
    // Zonder naam vlieg je gewoon verder.
    plaatsService.naamVan(plek).then((naam) => setWaar(naam ?? ''), () => undefined);
  }, [bijPlek]);

  const { vlucht, stand, opnieuw } = useVlucht(houder, begin, meldPlek);

  if (stand === 'geen-3d') return <p>Je toestel kan geen 3D tonen.</p>;
  return (
    <div className={styles.kader}>
      <div ref={houder} className={styles.beeld} role="img" aria-label={`Nederland van boven${waar && `, bij ${waar}`}`} />
      {stand === 'terug' && <div className={styles.even}><Laden wat="Het beeld was even weg en komt zo terug" /></div>}
      {stand === 'weg' && (
        <div className={styles.even}>
          <Melding soort="fout" actie={{ label: 'Opnieuw proberen', onKlik: opnieuw }}>
            Het beeld valt steeds weg. Je telefoon heeft nu te weinig geheugen. Sluit andere apps en probeer het nog eens.
          </Melding>
        </div>
      )}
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
