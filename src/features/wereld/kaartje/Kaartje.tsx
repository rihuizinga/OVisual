import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { Wereld } from '@/lib/3d/wereld/spel/maakWereld';
import type { Kaartplek } from '@/lib/3d/wereld/waar/kaartplek';
import { magBewegen } from '@/lib/beweging';
import type { Grond } from '@/lib/wegen/grond';
import styles from './Kaartje.module.css';
import { maakTekenaar } from './tekenaar';

interface Props {
  wereld: Pick<Wereld, 'hier'>;
  /** De straten; null zolang die er niet zijn. */
  grond: Grond | null;
  /** Het vak onder de kop van het scherm. */
  houder: HTMLElement | null;
  /** Een tik opent de grote kaart. */
  onOpen: () => void;
}

/** Straal van de witte rand; het hele vak is 100 breed. */
const RAND = 48.5;

/** Zo weinig verschil zie je niet: 10 centimeter, of een halve graad. */
const zelfde = (a: Kaartplek, b: Kaartplek) =>
  Math.abs(a.x - b.x) < 0.1 && Math.abs(a.z - b.z) < 0.1 && Math.abs(a.hoek - b.hoek) < 0.008
  && a.vliegt === b.vliegt && a.midden === b.midden && a.erbij === b.erbij && a.route === b.route;

/** Waar je loopt, van boven gezien. Wat voor je ligt, ligt boven; de N op de rand wijst naar het noorden. */
export function Kaartje({ wereld, grond, houder, onOpen }: Props) {
  const knop = useRef<HTMLButtonElement>(null);
  const doek = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!doek.current) return;
    const teken = maakTekenaar(doek.current);
    let vorige: Kaartplek | null = null;
    let beeld = 0;
    // Rechtstreeks in de pagina, want dit gebeurt elk beeld.
    function ververs() {
      beeld = requestAnimationFrame(ververs);
      const ik = wereld.hier();
      if (vorige && zelfde(ik, vorige)) return;
      vorige = ik;
      // Wie weinig beweging wil, houdt het noorden boven; dan draait alleen je kijkrichting.
      const draait = magBewegen();
      teken(grond, ik, draait ? -ik.hoek : 0);
      knop.current?.style.setProperty('--noord', `${draait ? -ik.hoek : 0}rad`);
      knop.current?.style.setProperty('--blik', `${draait ? 0 : ik.hoek}rad`);
    }
    ververs();
    return () => cancelAnimationFrame(beeld);
  }, [wereld, grond, houder]);

  return houder && createPortal(
    <button ref={knop} type="button" className={styles.kaartje} data-kaartje="" aria-label="Open de kaart" onClick={onOpen}>
      <canvas ref={doek} />
      <span className={styles.blik} aria-hidden="true" />
      <span className={styles.stip} aria-hidden="true" />
      <svg className={styles.rand} viewBox="-50 -50 100 100" aria-hidden="true">
        <circle r={RAND} />
        <g className={styles.noord}>
          {/* Het rondje ligt met zijn midden op de rand; de N is een vorm, zodat hij precies in het midden zit. */}
          <g transform={`translate(0 ${-RAND})`}>
            <circle r="9" />
            <path d="M-3 4V-4L3 4V-4" />
          </g>
        </g>
      </svg>
    </button>,
    houder,
  );
}
