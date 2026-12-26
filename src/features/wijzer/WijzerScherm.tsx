import { useCallback } from 'react';
import { Laden } from '@/components/Laden';
import { Melding } from '@/components/Melding';
import { Schermkop } from '@/components/Schermkop';
import { Spoorbord } from '@/components/Spoorbord';
import { Uitleg } from '@/components/Uitleg';
import { BRON } from '@/lib/bronnen';
import { useEigenPlek } from '@/lib/kompas/useEigenPlek';
import { useOphalen } from '@/lib/useOphalen';
import { ovService } from '@/services/ov/ovService';
import { useCamera } from './useCamera';
import { bepaalAanwijzing, inWoorden, plekVanSpoor } from './wijzerLogica';
import styles from './WijzerScherm.module.css';

interface Props {
  station: { id: string; naam: string };
  spoor: string;
  onTerug: () => void;
}

/** Een pijl over het camerabeeld naar je spoor. Zonder camera werkt de pijl ook. */
export function WijzerScherm({ station, spoor, onTerug }: Props) {
  const haal = useCallback((signal: AbortSignal) => ovService.plattegrond(station.id, signal), [station.id]);
  const { data: plattegrond, fout, bezig, vernieuw } = useOphalen(haal);
  const { aan, plek, richting, fout: plekfout, start } = useEigenPlek();
  const { beeld, lukt } = useCamera(aan);
  const doel = plattegrond && plekVanSpoor(plattegrond, spoor);
  const aanwijzing = doel && bepaalAanwijzing({ plek, koers: richting?.koers ?? null, doel });
  const woorden = aanwijzing && inWoorden(aanwijzing, spoor);

  const uitleg = (
    <Uitleg titel="Zo werkt de wijzer" bronnen={[BRON.osm]}>
      <p>De pijl wijst recht naar je spoor, dus soms dwars door een muur. Volg daarom ook de borden en kijk om je heen.</p>
      <p>Binnen in een station is je plek minder precies. Is het te onzeker, dan zie je geen pijl.</p>
      <p>Camerabeeld en locatie blijven op je telefoon.</p>
    </Uitleg>
  );

  return (
    <section>
      <Schermkop titel={`Naar spoor ${spoor}`} onTerug={onTerug} uitleg={uitleg}>{station.naam}</Schermkop>
      {bezig && !plattegrond && <Laden wat="Station laden" />}
      {fout && <Melding soort="fout" actie={{ label: 'Opnieuw', onKlik: vernieuw }}>Het station laden lukt nu niet.</Melding>}
      {!bezig && !fout && !doel && <Melding>Van spoor {spoor} weten we de plek niet. Volg de borden.</Melding>}
      {plekfout && <Melding soort="fout">{plekfout}</Melding>}
      {doel && !aan && (
        <div className={styles.begin}>
          <Spoorbord spoor={spoor} />
          <p>Houd je telefoon rechtop voor je. Een pijl wijst naar je spoor.</p>
          <button type="button" onClick={start}>Wijs me de weg</button>
          <small>Je telefoon vraagt om je camera en locatie. Die blijven op je telefoon.</small>
        </div>
      )}
      {aan && woorden && (
        <div className={styles.kader}>
          {lukt && <video ref={beeld} playsInline muted aria-hidden="true" />}
          {aanwijzing.soort === 'pijl' && (
            <svg className={styles.pijl} viewBox="0 0 100 100" aria-hidden="true">
              <path style={{ rotate: `${Math.round(aanwijzing.hoek)}deg` }} d="M50 4 88 46H65V95H35V46H12Z" />
            </svg>
          )}
          <div className={styles.woorden} role="status">
            <strong>{woorden.kop}</strong>
            <span>{woorden.uitleg}</span>
          </div>
        </div>
      )}
    </section>
  );
}
