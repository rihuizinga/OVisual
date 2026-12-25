import type { TreinOpPerron } from '@/services/ov/types';
import { rijtuigen } from './perronLogica';
import styles from './TreinTekening.module.css';
import { VoorzieningIcoon } from './VoorzieningIcoon';

interface Props {
  trein: TreinOpPerron;
  gekozen: number | null;
  onKies: (rijtuig: number | null) => void;
}

const NAAM = { trap: 'Trap', roltrap: 'Roltrap', lift: 'Lift' };
const RIJTUIG_REM = 3.75;

/** Perron met daarlangs de trein, op schaal. */
export function TreinTekening({ trein, gekozen, onKies }: Props) {
  const lijst = rijtuigen(trein);
  const { vakken = [], voorzieningen = [] } = trein.perron ?? {};
  // Het perron kan verder doorlopen dan de trein.
  const links = Math.min(0, ...vakken.map((vak) => vak.begin), ...voorzieningen.map((v) => v.positie - 0.05));
  const rechts = Math.max(1, ...vakken.map((vak) => vak.eind), ...voorzieningen.map((v) => v.positie + 0.05));
  const plek = (positie: number) => `${((positie - links) / (rechts - links)) * 100}%`;
  const vlak = (begin: number, eind: number) => ({ left: plek(begin), width: `${((eind - begin) / (rechts - links)) * 100}%` });

  return (
    <div className={styles.rol} tabIndex={0} role="group" aria-label="Trein langs het perron">
      <div className={styles.tekening} style={{ width: `${lijst.length * RIJTUIG_REM * (rechts - links)}rem` }}>
        {trein.voorkant && (
          <p className={styles.rijrichting}>{trein.voorkant === 'links' ? '← Rijrichting' : 'Rijrichting →'}</p>
        )}
        {trein.perron && (
          <div className={styles.perron}>
            {vakken.map(({ letter, begin, eind }) => (
              <span key={letter} className={styles.vak} style={vlak(begin, eind)}>{letter}</span>
            ))}
            {voorzieningen.map(({ soort, positie }, i) => (
              <span key={i} className={styles.voorziening} style={{ left: plek(positie) }} title={NAAM[soort]}>
                <VoorzieningIcoon soort={soort} />
              </span>
            ))}
          </div>
        )}
        <div className={styles.trein}>
          {lijst.map(({ nummer, begin, eind, deel }, i) => (
            <button
              key={nummer}
              type="button"
              className={styles.rijtuig}
              data-begin={i === 0 || lijst[i - 1]!.deel !== deel || undefined}
              data-eind={i === lijst.length - 1 || lijst[i + 1]!.deel !== deel || undefined}
              style={vlak(begin, eind)}
              aria-pressed={nummer === gekozen}
              aria-label={`Rijtuig ${nummer}`}
              onClick={() => onKies(nummer === gekozen ? null : nummer)}
            >
              {nummer}
            </button>
          ))}
        </div>
        <div className={styles.delen}>
          {trein.delen.map(({ nummer, toilet, begin, eind }, i) => (
            <span key={`${nummer}-${i}`} style={vlak(begin, eind)}>
              {toilet ? <><VoorzieningIcoon soort="toilet" /> Toilet</> : 'Geen toilet'}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
