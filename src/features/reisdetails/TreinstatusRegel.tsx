import { useCallback } from 'react';
import { klok } from '@/lib/nederlandseTijd';
import { useOphalen } from '@/lib/useOphalen';
import { ovService } from '@/services/ov/ovService';
import { statusTekst } from './detailLogica';
import styles from './TreinstatusRegel.module.css';

interface Props {
  rit: string;
  station: string;
  vertrek: string;
}

const VERVERS_MS = 20_000;

/** Live: is de trein er al, of waar is hij nog? */
export function TreinstatusRegel({ rit, station, vertrek }: Props) {
  const haal = useCallback(
    (signal: AbortSignal) => ovService.treinstatus(rit, station, vertrek, signal),
    [rit, station, vertrek],
  );
  const { data, fout } = useOphalen(haal, VERVERS_MS);
  if (fout) return <p className={styles.status}>Live status nu niet beschikbaar</p>;
  if (!data) return <p className={styles.status}>Live status ophalen…</p>;
  return (
    <p className={`${styles.status} ${data.stand === 'op-station' ? styles.aanwezig : ''}`} role="status">
      <span className={styles.stip} data-stand={data.stand} aria-hidden="true" />
      {statusTekst(data)}
      <small>{klok(data.bijgewerkt)}</small>
    </p>
  );
}
