import styles from './Routeprofiel.module.css';
import type { Routestap, Verdieping } from './routestappen';

interface Props {
  stappen: Routestap[];
  van: string;
  naar: string;
  gekozen: number | null;
  onKies: (nummer: number | null) => void;
}

const HOOGTE: Record<Verdieping, number> = { boven: 22, perron: 58, onder: 94 };
const LABEL: Record<Verdieping, string> = { boven: 'Boven de sporen', perron: 'Perron', onder: 'Onder de sporen' };
const BREEDTE = 340;
const RAND = 26;

/** Verdeelt de stappen over de breedte; lopen krijgt meer ruimte dan een trap. */
function maakLijnen(stappen: Routestap[]) {
  const stukken = stappen.map(({ stap }) => (stap.soort === 'lopen' ? 1.5 : 1));
  const totaal = stukken.reduce((som, stuk) => som + stuk, 0);
  const xNa = (aantal: number) => RAND + ((BREEDTE - RAND * 2) * stukken.slice(0, aantal).reduce((som, stuk) => som + stuk, 0)) / totaal;
  return stappen.map(({ nummer, pijl, verdieping }, i) => ({
    nummer,
    pijl,
    verdieping,
    begin: { x: xNa(i), y: HOOGTE[stappen[i - 1]?.verdieping ?? 'perron'] },
    eind: { x: xNa(i + 1), y: HOOGTE[verdieping] },
  }));
}

/** Zijaanzicht van de route: zo zie je op welke verdieping je loopt. */
function Zijaanzicht({ stappen, van, naar }: Pick<Props, 'stappen' | 'van' | 'naar'>) {
  const verdiepingen = [...new Set<Verdieping>(['perron', ...stappen.map(({ verdieping }) => verdieping)])];
  const [top, bodem] = [Math.min(...verdiepingen.map((v) => HOOGTE[v])), Math.max(...verdiepingen.map((v) => HOOGTE[v]))];
  const lijnen = maakLijnen(stappen);
  const stroom = [lijnen[0]!.begin, ...lijnen.map(({ eind }) => eind)].map(({ x, y }) => `${x},${y}`).join(' ');

  return (
    <svg
      className={styles.zijaanzicht}
      viewBox={`0 ${top - 30} ${BREEDTE} ${bodem - top + 48}`}
      role="img"
      aria-label={`Zijaanzicht van de route van spoor ${van} naar spoor ${naar}`}
    >
      {verdiepingen.map((verdieping) => (
        <g key={verdieping}>
          <line className={styles.vloer} x1="0" x2={BREEDTE} y1={HOOGTE[verdieping]} y2={HOOGTE[verdieping]} />
          <text className={styles.label} x="0" y={HOOGTE[verdieping] + (verdieping === 'boven' ? -8 : 17)}>{LABEL[verdieping]}</text>
        </g>
      ))}
      {lijnen.map(({ nummer, verdieping, begin, eind }) => (
        <line
          key={nummer}
          className={verdieping === 'perron' ? styles.perron : styles.anders}
          x1={begin.x}
          y1={begin.y}
          x2={eind.x}
          y2={eind.y}
        />
      ))}
      <polyline className={styles.stroom} points={stroom} />
      {lijnen.map(({ nummer, pijl, begin, eind }) => pijl && (
        <g key={nummer} transform={`translate(${(begin.x + eind.x) / 2} ${(begin.y + eind.y) / 2})`}>
          <circle className={styles.stip} r="10" />
          <text className={styles.pijl} y="4" textAnchor="middle">{pijl}</text>
        </g>
      ))}
      <text className={styles.spoor} x="2" y={HOOGTE.perron - 16}>Spoor {van}</text>
      <text className={styles.spoor} x={BREEDTE - 2} y={lijnen.at(-1)!.eind.y - 16} textAnchor="end">Spoor {naar}</text>
    </svg>
  );
}

export function Routeprofiel({ stappen, van, naar, gekozen, onKies }: Props) {
  return (
    <div className={styles.kaart}>
      <Zijaanzicht stappen={stappen} van={van} naar={naar} />
      <ol className={styles.stappen}>
        {stappen.map(({ nummer, tekst, pijl }) => (
          <li key={nummer}>
            <button type="button" aria-pressed={gekozen === nummer} onClick={() => onKies(gekozen === nummer ? null : nummer)}>
              <b aria-hidden="true" className={pijl ? styles.trap : styles.lopen}>{pijl}</b> {tekst}
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
