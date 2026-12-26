import { useRef, useState } from 'react';
import type { Stationsgegevens } from '@/lib/3d/wereld/plaats/stationsplaats';
import type { Weer } from '@/services/ov/types';
import { GaNaar } from './GaNaar';
import { Stuurknoppen } from './Stuurknoppen';
import { useWereld } from './useWereld';
import styles from './Wereld.module.css';

const BEWAAR = 'ovisual.lopen';

/** Het levende beeld, met alleen de knoppen die je nu nodig hebt. */
export function WereldBeeld({ gegevens, weer }: { gegevens: Stationsgegevens; weer: Weer | null }) {
  const houder = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const { wereld, stand, melding, bericht, sprong } = useWereld(houder, ring, gegevens, weer);
  const [metKnoppen, setMetKnoppen] = useState(() => localStorage.getItem(BEWAAR) === 'knoppen');

  function wissel() {
    localStorage.setItem(BEWAAR, metKnoppen ? 'vegen' : 'knoppen');
    setMetKnoppen(!metKnoppen);
  }

  if (stand === 'geen-3d') return <p className={styles.midden}>Je toestel kan geen 3D tonen. Gebruik de plattegrond.</p>;
  return (
    <>
      <div ref={houder} className={styles.beeld} />
      <div ref={ring} className={styles.duim} hidden aria-hidden="true" />
      {sprong > 0 && <div key={sprong} className={styles.sprong} aria-hidden="true" />}
      {stand === 'laden' && <p className={styles.midden} role="status">Station opbouwen…</p>}
      <p className="alleen-voorlezen" role="status">{melding.waar}</p>
      <p className={bericht ? styles.bericht : 'alleen-voorlezen'} role="status">{bericht}</p>
      {wereld && stand === 'klaar' && (
        <>
          <button type="button" className={styles.wissel} aria-pressed={metKnoppen} onClick={wissel}>Knoppen</button>
          {!metKnoppen && <p className={styles.tip}>Houd je duim onderin en schuif om te lopen</p>}
          {metKnoppen && <Stuurknoppen onStuur={wereld.stuur} onZoom={wereld.zoom} />}
          {!melding.vliegt && <GaNaar bestemmingen={wereld.bestemmingen} onKies={({ plekken }) => wereld.loopNaar(plekken)} />}
        </>
      )}
    </>
  );
}
