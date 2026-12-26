import { useCallback } from 'react';
import { Laden } from '@/components/Laden';
import { Melding } from '@/components/Melding';
import { Schermkop } from '@/components/Schermkop';
import { useOphalen } from '@/lib/useOphalen';
import { ovService } from '@/services/ov/ovService';
import type { Reis, Zoekvraag } from '@/services/ov/types';
import styles from './ReisadviesScherm.module.css';
import { ReisKaart } from './ReisKaart';
import { beperkingen, ritten } from './reisLogica';

interface Props {
  zoekvraag: Zoekvraag;
  onTerug: () => void;
  onKies: (reis: Reis) => void;
}

const VERVERS_MS = 60_000;

export function ReisadviesScherm({ zoekvraag, onTerug, onKies }: Props) {
  const { van, via, naar, moment, tijd, opties } = zoekvraag;
  const haal = useCallback(
    (signal: AbortSignal) => ovService.planReis(zoekvraag, signal),
    [zoekvraag],
  );
  const { data: reizen, fout, bezig, vernieuw } = useOphalen(haal, VERVERS_MS);

  const metAnderVervoer = reizen?.some((reis) => ritten(reis).some(({ soort }) => soort !== 'trein'));

  return (
    <section>
      <Schermkop titel={`${van.naam} naar ${naar.naam}`} onTerug={onTerug}>
        <p className={styles.vraag}>
          {via && `Via ${via.naam}, `}
          {moment} {tijd}
        </p>
      </Schermkop>
      <div className={styles.lijst}>
        {beperkingen(opties).map((tekst) => <Melding key={tekst}>{tekst}</Melding>)}
        {fout && (
          <Melding soort="fout" actie={{ label: 'Opnieuw', onKlik: vernieuw }}>
            {reizen ? 'Verversen lukt nu niet. Tijden kunnen verouderd zijn.' : 'Reisadvies ophalen lukt nu niet.'}
          </Melding>
        )}
        {!reizen && bezig && <Laden wat="Reizen zoeken" />}
        {reizen?.length === 0 && <Melding>Geen reizen gevonden. Probeer een ander tijdstip.</Melding>}
        {reizen?.map((reis) => <ReisKaart key={reis.id} reis={reis} onKies={onKies} />)}
        {/* Voorwaarde van de makers: een zichtbare link naar hun bronnen. */}
        {metAnderVervoer && <a className={styles.bron} href="https://transitous.org/sources/">Met dank aan Transitous</a>}
      </div>
    </section>
  );
}
