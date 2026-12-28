import { useEffect, useState } from 'react';
import styles from './Wereld.module.css';

/** Even lang als een tip in beeld staat; zie `.tip`. */
export const TIP_MS = 6600;

interface Props {
  /** Er staat nu iets anders onderin, of je vliegt al; dan wacht de tip. */
  wacht: boolean;
  /** Je loopt met de knoppen; dan hoef je niet te weten hoe het met je duim gaat. */
  metKnoppen: boolean;
}

/** Eén tip tegelijk: eerst hoe je weer opstijgt, want daar kwam je net vandaan, en daarna hoe je loopt. */
export function Tips({ wacht, metKnoppen }: Props) {
  const [gezien, setGezien] = useState(false);
  useEffect(() => {
    if (wacht || gezien) return;
    const klok = setTimeout(() => setGezien(true), TIP_MS);
    return () => clearTimeout(klok);
  }, [wacht, gezien]);
  if (wacht) return null;
  if (gezien) return metKnoppen ? null : <p key="ren" className={styles.tip}>Houd je duim onderin en schuif om te rennen</p>;
  return (
    <p key="vlieg" className={styles.tip} data-hoog={metKnoppen || undefined}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 21l7-7M10 19v-5H5M21 3l-7 7M14 5v5h5" />
      </svg>
      Zoom uit om te vliegen
    </p>
  );
}
