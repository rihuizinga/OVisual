import { Spoorbord } from '@/components/Spoorbord';
import { Tijd } from '@/components/Tijd';
import type { Stopmoment } from '@/services/ov/types';
import styles from './EtappeKaart.module.css';

export function StopRegel({ stop, isTrein }: { stop: Stopmoment; isTrein: boolean }) {
  return (
    <p className={styles.stop}>
      <Tijd moment={stop} />
      <strong>{stop.halte}</strong>
      {stop.spoor && <Spoorbord spoor={stop.spoor} gewijzigd={stop.spoorGewijzigd} woord={isTrein ? 'spoor' : 'perron'} />}
    </p>
  );
}
