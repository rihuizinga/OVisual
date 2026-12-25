import { Tijd } from '@/components/Tijd';
import type { Stopmoment } from '@/services/ov/types';
import styles from './EtappeKaart.module.css';

export function StopRegel({ stop }: { stop: Stopmoment }) {
  return (
    <p className={styles.stop}>
      <Tijd moment={stop} />
      <strong>{stop.halte}</strong>
      {stop.spoor && (
        <span className={stop.spoorGewijzigd ? styles.gewijzigd : styles.spoor}>
          {stop.spoorGewijzigd && 'Nu '}Spoor {stop.spoor}
        </span>
      )}
    </p>
  );
}
