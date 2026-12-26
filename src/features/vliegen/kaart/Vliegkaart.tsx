import { useRef, useState, type CSSProperties } from 'react';
import type { Coordinaat } from '@/services/ov/types';
import { BREED, HOOG, opKaart, plaatsenIn, PROVINCIES, zicht, type Provincie, type Vliegplaats } from './nederland';
import styles from './Vliegkaart.module.css';

interface Props {
  /** Waar je net vloog. */
  hier: Coordinaat | null;
  onKies: (plek: Coordinaat) => void;
}

/** Kaart van Nederland: tik een plaats aan om erheen te vliegen, of een provincie voor meer plaatsen. */
export function Vliegkaart({ hier, onKies }: Props) {
  const [provincie, setProvincie] = useState<Provincie | null>(null);
  const kop = useRef<HTMLHeadingElement>(null);
  const { maal, x, y } = zicht(provincie);

  function plaatsVan(plek: Coordinaat): CSSProperties {
    const [px, py] = opKaart(plek);
    return { left: `${((px * maal + x) / BREED) * 100}%`, top: `${((py * maal + y) / HOOG) * 100}%` };
  }

  function toon(nieuw: Provincie | null) {
    setProvincie(nieuw);
    // De knop waar je op drukte verdwijnt; zo weet ook een schermlezer waar je nu bent.
    kop.current?.focus();
  }

  const knop = ({ naam, plek, kant = 'rechts', kantLand = kant }: Vliegplaats) => (
    <li key={naam} className={styles[provincie ? kant : kantLand]} style={plaatsVan(plek)}>
      <button type="button" onClick={() => onKies(plek)}>{naam}</button>
    </li>
  );

  return (
    <div>
      <div className={styles.kop}>
        <h2 ref={kop} tabIndex={-1}>{provincie?.naam ?? 'Waar wil je heen?'}</h2>
        {provincie && <button type="button" onClick={() => toon(null)}>Heel Nederland</button>}
      </div>
      <div className={styles.kaart}>
        <svg viewBox={`0 0 ${BREED} ${HOOG}`} aria-hidden="true">
          <g style={{ transform: `translate(${x}px, ${y}px) scale(${maal})` }}>
            {PROVINCIES.map((een) => (
              <path
                key={een.naam}
                d={een.vorm}
                className={een === provincie ? styles.gekozen : undefined}
                onClick={() => een !== provincie && toon(een)}
              />
            ))}
          </g>
        </svg>
        {hier && <span className={styles.hier} style={plaatsVan(hier)}><span className="alleen-voorlezen">Hier vloog je net</span></span>}
        <ul aria-label="Plaatsen op de kaart">{plaatsenIn(provincie).map(knop)}</ul>
      </div>
      {!provincie && (
        <ul className={styles.provincies} aria-label="Meer plaatsen per provincie">
          {PROVINCIES.map((een) => <li key={een.naam}><button type="button" onClick={() => toon(een)}>{een.naam}</button></li>)}
        </ul>
      )}
    </div>
  );
}
