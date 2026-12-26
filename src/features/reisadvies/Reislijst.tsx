import { Melding } from '@/components/Melding';
import type { Reis } from '@/services/ov/types';
import styles from './ReisadviesScherm.module.css';
import { ReisKaart } from './ReisKaart';
import { andereDag, verdeel } from './reisLogica';

interface Props {
  reizen: Reis[];
  /** De gezochte datum. */
  datum: string;
  nu: number;
  onKies: (reis: Reis) => void;
}

/** Eerst waar je iets aan hebt. Wat niet gaat staat eronder, dichtgeklapt zolang er een andere reis is. */
export function Reislijst({ reizen, datum, nu, onKies }: Props) {
  const { gaan, gaanNiet, oorzaak } = verdeel(reizen);
  const kaart = (reis: Reis) => (
    <ReisKaart key={reis.id} reis={reis} dag={andereDag(reis, datum, nu)} bekendeOorzaak={oorzaak} onKies={() => onKies(reis)} />
  );
  const nietsGaat = gaan.length === 0 && gaanNiet.length > 0;

  return (
    <>
      {nietsGaat && (
        <Melding soort="fout">
          <strong>Rond deze tijd kun je deze reis niet maken.</strong>
          <br />
          {oorzaak ?? 'De reden weten we niet.'} Kijk bij latere reizen.
        </Melding>
      )}
      {!nietsGaat && oorzaak && <Melding>{oorzaak}</Melding>}
      {gaan.map(kaart)}
      {gaanNiet.length > 0 && (
        <details className={styles.gaanNiet} open={nietsGaat}>
          <summary>{gaanNiet.length === 1 ? '1 reis gaat niet door' : `${gaanNiet.length} reizen gaan niet door`}</summary>
          <div className={styles.lijst}>{gaanNiet.map(kaart)}</div>
        </details>
      )}
    </>
  );
}
