import { useRef, useState } from 'react';
import { GaNaar } from './GaNaar';
import { Stuurknoppen } from './Stuurknoppen';
import { useWereld, type Wereldinvoer } from './useWereld';
import styles from './Wereld.module.css';

const BEWAAR = 'ovisual.lopen';

/** Het levende beeld, met alleen de knoppen die je nu nodig hebt. */
export function WereldBeeld(invoer: Wereldinvoer) {
  const houder = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const { wereld, stand, melding, bericht, sprong } = useWereld(houder, ring, invoer);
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
          <button type="button" className={styles.wissel} aria-pressed={metKnoppen} aria-label="Loopknoppen tonen" onClick={wissel}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3" />
            </svg>
          </button>
          {!metKnoppen && <p className={styles.tip}>Houd je duim onderin en schuif om te lopen</p>}
          {metKnoppen && <Stuurknoppen onStuur={wereld.stuur} onZoom={wereld.zoom} />}
          {!melding.vliegt && <GaNaar
            groepen={wereld.bestemmingen}
            metLift={wereld.metLift}
            onKies={({ plekken }) => wereld.loopNaar(plekken)}
          />}
        </>
      )}
    </>
  );
}
