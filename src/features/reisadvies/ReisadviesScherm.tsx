import { useCallback, useRef, useState } from 'react';
import { Laden } from '@/components/Laden';
import { Melding } from '@/components/Melding';
import { Schermkop } from '@/components/Schermkop';
import { Verouderd } from '@/components/Verouderd';
import { useNu } from '@/lib/useNu';
import { useOphalen } from '@/lib/useOphalen';
import { ovService } from '@/services/ov/ovService';
import type { Reis, Zoekvraag } from '@/services/ov/types';
import styles from './ReisadviesScherm.module.css';
import { Reislijst } from './Reislijst';
import { beperkingen, kanEerder, nogNietWeg, ritten, vatVraagSamen, verschuif, type Richting } from './reisLogica';

interface Props {
  zoekvraag: Zoekvraag;
  onTerug: () => void;
  /** Met de vraag die deze reis opleverde, en het moment waarop de tijden zijn opgehaald. */
  onKies: (keuze: { zoekvraag: Zoekvraag; reis: Reis; moment: number }) => void;
}

const VERVERS_MS = 60_000;

export function ReisadviesScherm({ zoekvraag: gezocht, onTerug, onKies }: Props) {
  const nu = useNu(60_000);
  /** Ander deel van de dag, na een tik op eerder of later. */
  const [verschoven, setVerschoven] = useState<{ vraag: Zoekvraag; richting: Richting } | null>(null);
  const zoekvraag = verschoven?.vraag ?? gezocht;
  const lijst = useRef<HTMLDivElement>(null);
  const haal = useCallback((signal: AbortSignal) => ovService.planReis(zoekvraag, signal), [zoekvraag]);
  const { data, moment: opgehaald, fout, bezig, vernieuw } = useOphalen(haal, VERVERS_MS);
  // Bij eerder zoeken geeft de bron ook treinen die al weg zijn.
  const reizen = data && verschoven?.richting === 'eerder' ? nogNietWeg(data, nu) : data;
  const metAnderVervoer = Boolean(reizen?.some((reis) => ritten(reis).some(({ soort }) => soort !== 'trein')));

  function ga(naar: typeof verschoven) {
    setVerschoven(naar);
    // De knop verdwijnt; begin weer bovenaan de nieuwe lijst.
    lijst.current?.focus({ preventScroll: true });
    scrollTo(0, 0);
  }
  const schuif = (richting: Richting) => ga({ vraag: verschuif(zoekvraag, reizen ?? [], richting), richting });

  return (
    <section>
      <Schermkop titel={`${gezocht.van.naam} naar ${gezocht.naar.naam}`} onTerug={onTerug}>
        <p className={styles.vraag}>{vatVraagSamen(gezocht, nu)}</p>
      </Schermkop>
      <div className={styles.lijst} ref={lijst} tabIndex={-1} role="group" aria-label="Reizen">
        {beperkingen(gezocht.opties, metAnderVervoer).map((tekst) => <Melding key={tekst}>{tekst}</Melding>)}
        {fout && opgehaald === null && (
          <Melding soort="fout" actie={{ label: 'Opnieuw', onKlik: vernieuw }}>Reisadvies ophalen lukt nu niet.</Melding>
        )}
        {fout && opgehaald !== null && <Verouderd moment={opgehaald} onOpnieuw={vernieuw} />}
        {!reizen && bezig && <Laden wat="Reizen zoeken" kaarten />}
        {reizen?.length === 0 && !verschoven && <Melding>Geen reizen gevonden. Probeer een ander tijdstip.</Melding>}
        {reizen?.length === 0 && verschoven && (
          <Melding actie={{ label: 'Naar de lijst', onKlik: () => ga(null) }}>
            {`We vinden geen reizen die ${verschoven.richting} gaan.`}
          </Melding>
        )}
        {reizen && kanEerder(reizen, nu) && (
          <button type="button" className={styles.schuif} onClick={() => schuif('eerder')}>Eerdere reizen</button>
        )}
        {reizen && (
          <Reislijst
            reizen={reizen}
            datum={gezocht.datum}
            nu={nu}
            onKies={(reis) => onKies({ zoekvraag, reis, moment: opgehaald ?? 0 })}
          />
        )}
        {reizen && reizen.length > 0 && (
          <button type="button" className={styles.schuif} onClick={() => schuif('later')}>Latere reizen</button>
        )}
        {/* Voorwaarde van de makers: een zichtbare link naar hun bronnen. */}
        {metAnderVervoer && <a className={styles.bron} href="https://transitous.org/sources/">Met dank aan Transitous</a>}
      </div>
    </section>
  );
}
