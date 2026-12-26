import { useCallback } from 'react';
import { Laden } from '@/components/Laden';
import { Melding } from '@/components/Melding';
import { Schermkop } from '@/components/Schermkop';
import { Verouderd } from '@/components/Verouderd';
import { useNu } from '@/lib/useNu';
import { useOphalen } from '@/lib/useOphalen';
import { ovService } from '@/services/ov/ovService';
import type { Reis, Zoekvraag } from '@/services/ov/types';
import styles from './ReisadviesScherm.module.css';
import { ReisKaart } from './ReisKaart';
import { andereDag, beperkingen, ritten, vatVraagSamen } from './reisLogica';

interface Props {
  zoekvraag: Zoekvraag;
  onTerug: () => void;
  /** Met het moment waarop de tijden zijn opgehaald. */
  onKies: (keuze: { reis: Reis; moment: number }) => void;
}

const VERVERS_MS = 60_000;

export function ReisadviesScherm({ zoekvraag, onTerug, onKies }: Props) {
  const { van, naar, datum, opties } = zoekvraag;
  const nu = useNu(60_000);
  const haal = useCallback(
    (signal: AbortSignal) => ovService.planReis(zoekvraag, signal),
    [zoekvraag],
  );
  const { data: reizen, moment: opgehaald, fout, bezig, vernieuw } = useOphalen(haal, VERVERS_MS);

  const metAnderVervoer = reizen?.some((reis) => ritten(reis).some(({ soort }) => soort !== 'trein'));

  return (
    <section>
      <Schermkop titel={`${van.naam} naar ${naar.naam}`} onTerug={onTerug}>
        <p className={styles.vraag}>{vatVraagSamen(zoekvraag, nu)}</p>
      </Schermkop>
      <div className={styles.lijst}>
        {beperkingen(opties).map((tekst) => <Melding key={tekst}>{tekst}</Melding>)}
        {fout && opgehaald === null && (
          <Melding soort="fout" actie={{ label: 'Opnieuw', onKlik: vernieuw }}>Reisadvies ophalen lukt nu niet.</Melding>
        )}
        {fout && opgehaald !== null && <Verouderd moment={opgehaald} onOpnieuw={vernieuw} />}
        {!reizen && bezig && <Laden wat="Reizen zoeken" />}
        {reizen?.length === 0 && <Melding>Geen reizen gevonden. Probeer een ander tijdstip.</Melding>}
        {reizen?.map((reis) => (
          <ReisKaart
            key={reis.id}
            reis={reis}
            dag={andereDag(reis, datum, nu)}
            onKies={() => onKies({ reis, moment: opgehaald ?? 0 })}
          />
        ))}
        {/* Voorwaarde van de makers: een zichtbare link naar hun bronnen. */}
        {metAnderVervoer && <a className={styles.bron} href="https://transitous.org/sources/">Met dank aan Transitous</a>}
      </div>
    </section>
  );
}
