import type { ReactNode, Ref } from 'react';
import { STIPPEN } from '@/lib/3d/wereld/gebruik/maakGebruik';
import styles from './Gebruiken.module.css';

/** Wat er bij dingen in de wereld zweeft: stippen bij wat je kunt aantikken, en de knoppen van het ding voor je. */
export function Plekken({ ref, children }: { ref: Ref<HTMLDivElement>; children: ReactNode }) {
  return (
    <div ref={ref} className={styles.plekken}>
      {Array.from({ length: STIPPEN }, (_, i) => <i key={i} data-stip="" className={styles.stip} hidden aria-hidden="true" />)}
      {children}
    </div>
  );
}
