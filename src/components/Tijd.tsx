import { klok, minutenTussen } from '@/lib/nederlandseTijd';
import type { Stopmoment } from '@/services/ov/types';
import styles from './Tijd.module.css';

/** Geplande tijd met daarachter de vertraging, als die er is. */
export function Tijd({ moment }: { moment: Pick<Stopmoment, 'gepland' | 'verwacht'> }) {
  const vertraging = moment.gepland ? minutenTussen(moment.gepland, moment.verwacht) : 0;
  return (
    <span className={styles.tijd}>
      <time dateTime={moment.gepland}>{klok(moment.gepland)}</time>
      {vertraging > 0 && (
        <span className={styles.vertraging} aria-label={`${vertraging} minuten vertraging`}>
          +{vertraging}
        </span>
      )}
    </span>
  );
}
