import { DrukteIndicator } from '@/components/DrukteIndicator';
import { Lijnbord } from '@/components/Lijnbord';
import { Tijd } from '@/components/Tijd';
import { duur, minutenTussen } from '@/lib/nederlandseTijd';
import type { Reis } from '@/services/ov/types';
import styles from './ReisKaart.module.css';
import { overstappen, ritten } from './reisLogica';

interface Props {
  reis: Reis;
  /** Alleen als de reis op een andere dag is dan gezocht. */
  dag: string | null;
  /** De oorzaak die al boven de lijst staat. */
  bekendeOorzaak: string | null;
  onKies: () => void;
}

export function ReisKaart({ reis, dag, bekendeOorzaak, onKies }: Props) {
  const eerste = reis.etappes[0]!;
  const vertrek = eerste.vertrek;
  const { spoor, spoorGewijzigd } = vertrek;
  const aankomst = reis.etappes.at(-1)!.aankomst;

  return (
    <button
      type="button"
      className={`${styles.kaart} ${reis.haalbaar ? '' : styles.vervalt}`}
      onClick={onKies}
    >
      {dag && <strong>{dag} </strong>}
      <span className={styles.tijden}>
        <span className="alleen-voorlezen">Vertrek </span>
        <Tijd moment={vertrek} />
        <span aria-hidden="true">→</span>
        <span className="alleen-voorlezen">, aankomst </span>
        <Tijd moment={aankomst} />
        <span className="alleen-voorlezen">, reistijd </span>
        <span className={styles.duur}>{duur(reis.duurMinuten)}</span>
      </span>
      {reis.melding && <strong className={styles.melding}>{reis.melding}</strong>}
      {!reis.haalbaar && reis.oorzaak && reis.oorzaak !== bekendeOorzaak && <span>{reis.oorzaak}</span>}
      <span className={styles.ritten}>
        {ritten(reis).map((etappe, i) => (
          <span key={i} className={styles.rit}><Lijnbord etappe={etappe} /></span>
        ))}
        {eerste.soort === 'trein' && spoor && <span className={spoorGewijzigd ? styles.gewijzigd : ''}>Spoor {spoor}</span>}
      </span>
      {eerste.soort === 'lopen' && (
        <span className={styles.overstap}>Eerst {duur(minutenTussen(vertrek.verwacht, eerste.aankomst.verwacht))} lopen</span>
      )}
      {overstappen(reis).map(({ halte, minuten }) => (
        <span key={halte} className={styles.overstap}>
          Overstap {halte}, {minuten} min
        </span>
      ))}
      {reis.drukte !== 'onbekend' && <DrukteIndicator drukte={reis.drukte} />}
    </button>
  );
}
