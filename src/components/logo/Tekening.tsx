import styles from './Logo.module.css';
import { HORIZON, type Haal, type LogoBeeld } from './logoBeeld';
import { LETTERS, PUNT_OP_I, TREIN } from './vormen';

/** Een geschreven lijn. Vlak achter de pen is de inkt nog geel; elke laag droogt iets later. */
function Penlijn({ d, haal: { tot, vers } }: { d: string; haal: Haal }) {
  if (tot <= 0) return null;
  return (
    <>
      <path d={d} pathLength="1" strokeDasharray={tot < 1 ? `${tot} 2` : undefined} />
      {vers.map((van, i) => van < tot && (
        <path key={i} className={styles.inkt} d={d} pathLength="1" strokeDasharray={`${tot - van} 2`} strokeDashoffset={-van} />
      ))}
    </>
  );
}

function Spoor({ spoor, bielzen }: Pick<LogoBeeld, 'spoor' | 'bielzen'>) {
  const { boven, onder, zicht } = spoor;
  if (onder <= boven) return null;
  const dik = (y: number) => 1.5 * Math.min(1, Math.max(0.12, (y - HORIZON) / 16.25));
  const [b, o] = [dik(boven), dik(onder)];
  return (
    <g className={styles.spoor} opacity={zicht}>
      {[-1, 1].map((kant) => {
        const x = (y: number) => 32 + kant * 0.4 * (y - HORIZON);
        return (
          <g key={kant} className={styles.rail}>
            <path d={`M${x(boven) - b} ${boven}L${x(boven) + b} ${boven}L${x(onder) + o} ${onder}L${x(onder) - o} ${onder}Z`} />
            <circle cx={x(boven)} cy={boven} r={b} />
            <circle cx={x(onder)} cy={onder} r={o} />
          </g>
        );
      })}
      {bielzen.map(({ y, half, dik: dikte, zicht: helder }) => y < onder && (
        <path key={y} d={`M${32 - half} ${y}H${32 + half}`} strokeWidth={dikte} opacity={helder} />
      ))}
    </g>
  );
}

function Trein({ trein: { maat, duik, zicht }, lampen }: Pick<LogoBeeld, 'trein' | 'lampen'>) {
  if (zicht <= 0) return null;
  // Van ver zie je alleen twee lichten; de gloed krimpt daarom minder dan de trein.
  const gloed = 3.5 + 5 * maat;
  const lamp = (x: number) => 32 + (x - 32) * maat;
  const lampY = HORIZON + (36 - HORIZON) * maat + duik;
  return (
    <>
      <g className={styles.trein} opacity={zicht} transform={`translate(32 ${HORIZON + duik}) scale(${maat}) translate(-32 ${-HORIZON})`}>
        <path d={TREIN} />
        <rect x="24.6" y="23" width="14.8" height="8" rx="2" />
        {[26.4, 37.6].map((x) => <circle key={x} cx={x} cy="36" r="1.7" />)}
      </g>
      {lampen > 0 && [26.4, 37.6].map((x) => (
        <g key={x} className={styles.licht} opacity={lampen}>
          <circle cx={lamp(x)} cy={lampY} r={gloed} fill="url(#logo-gloed)" />
          <circle cx={lamp(x)} cy={lampY} r={Math.max(0.45, 1.7 * maat)} />
        </g>
      ))}
    </>
  );
}

export function Tekening({ beeld }: { beeld: LogoBeeld }) {
  const { oog, binnen, ooglijn, letters, punt, puntVers } = beeld;
  return (
    <svg viewBox="1 7 225 55" aria-hidden="true">
      <defs>
        <radialGradient id="logo-gloed">
          <stop offset="0" stopColor="#fff" stopOpacity="0.9" />
          <stop offset="0.35" stopColor="#ffe08a" stopOpacity="0.45" />
          <stop offset="1" stopColor="#ffcc33" stopOpacity="0" />
        </radialGradient>
        <clipPath id="logo-binnen"><path d={binnen} /></clipPath>
      </defs>
      <Spoor {...beeld} />
      <g clipPath="url(#logo-binnen)"><Trein {...beeld} /></g>
      <Penlijn d={oog} haal={ooglijn} />
      <g transform="translate(68)">
        {LETTERS.map(({ haal }, i) => <Penlijn key={haal} d={haal} haal={letters[i]!} />)}
        {punt > 0 && [1, puntVers].map((zicht, i) => (
          <circle
            key={i} className={i ? styles.verseInkt : styles.punt} opacity={zicht}
            cx={PUNT_OP_I.x} cy={PUNT_OP_I.y} r={2.5 * punt}
          />
        ))}
      </g>
    </svg>
  );
}
