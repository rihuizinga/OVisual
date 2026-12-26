import type { Etappe } from '@/services/ov/types';
import { looptijd } from './reisdelen';
import styles from './OverstapKaart.module.css';

/** Lopen naar de eerste halte, of van de laatste halte naar je bestemming. */
export function Loopregel({ loop, onKaart }: { loop: Etappe; onKaart: () => void }) {
  return (
    <div className={styles.overstap}>
      <p>
        <strong>{looptijd(loop)}</strong>
        <span>naar {loop.aankomst.halte}</span>
      </p>
      <div className={styles.acties}>
        <button type="button" onClick={onKaart}>Looproute op kaart</button>
      </div>
    </div>
  );
}
