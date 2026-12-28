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

/** Zo weinig verschil zie je niet: 10 centimeter, of een halve graad. */
const zelfde = (a: Kaartplek, b: Kaartplek) =>
  Math.abs(a.x - b.x) < 0.1 && Math.abs(a.z - b.z) < 0.1 && Math.abs(a.hoek - b.hoek) < 0.008
  && a.vliegt === b.vliegt && a.midden === b.midden;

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
      // Wie weinig beweging wil, houdt het noorden boven; dan draait alleen de pijl.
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
      <svg className={styles.pijl} viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 17-7-4-7 4z" /></svg>
      <span className={styles.noord} aria-hidden="true"><span>N</span></span>
    </button>,
    houder,
  );
}
