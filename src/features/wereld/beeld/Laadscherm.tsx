import { useEffect, useState } from 'react';
import { LAADSTAPPEN, type Laadnieuws } from '@/lib/3d/wereld/laden/klaarzetter';
import styles from './Laadscherm.module.css';

const TEKST = { straten: 'De straten', huizen: 'De huizen', mensen: 'De mensen', laatste: 'Bijna klaar' } as const;
/** Zo lang vervaagt het scherm; daarna gaat het echt weg. */
const VERVAAG_MS = 700;

export interface Laadbeeld {
  /** `station`: de kaart moet nog komen. `terug`: het beeld was weg. `open`: je mag de wereld in. */
  stand: 'station' | 'bouwen' | 'terug' | 'open' | 'dicht';
  nieuws: Laadnieuws;
  /** Niet langer wachten; er pas als het station gebouwd is. */
  toch?: () => void;
  opnieuw?: () => void;
}

export const NIETS_KLAAR: Laadnieuws = { klaar: [], later: [], vast: false };
export const BEGINBEELD: Laadbeeld = { stand: 'station', nieuws: NIETS_KLAAR };

/** Wat een schermlezer hoort: kort, en alleen als er iets verandert. */
function voorlezen(naam: string, { stand, nieuws: { klaar, vast } }: Laadbeeld): string {
  if (stand === 'open') return `Je bent er: ${naam}.`;
  if (vast) return 'De straten komen nog niet binnen.';
  const laatste = LAADSTAPPEN.filter((stap) => klaar.includes(stap)).at(-1);
  if (laatste) return `${TEKST[laatste]} ${laatste === 'laatste' ? '' : 'staan klaar'}`.trim();
  return stand === 'terug' ? 'Het beeld was even weg en komt zo terug.' : `${naam} wordt klaargezet.`;
}

/** Blijft nog even staan om te vervagen. */
function useVervaagd(open: boolean): boolean {
  const [weg, setWeg] = useState(false);
  useEffect(() => {
    const klok = open ? setTimeout(() => setWeg(true), VERVAAG_MS) : undefined;
    return () => {
      clearTimeout(klok);
      setWeg(false);
    };
  }, [open]);
  return open && weg;
}

/** Staat voor de wereld tot alles om je heen er is. De haltes op de lijn zijn echte stappen: een vinkje betekent dat het er staat. */
export function Laadscherm({ naam, beeld }: { naam: string; beeld: Laadbeeld }) {
  const { stand, nieuws: { klaar, later, vast }, toch, opnieuw } = beeld;
  const weg = useVervaagd(stand === 'open');
  if (stand === 'dicht') return null;
  const haltes = [
    { tekst: 'Het station', af: stand !== 'station' && toch !== undefined, over: false },
    ...LAADSTAPPEN.map((stap) => ({ tekst: TEKST[stap], af: klaar.includes(stap), over: later.includes(stap) })),
  ];
  const nu = haltes.findIndex(({ af, over }) => !af && !over);
  return (
    <>
      <p className="alleen-voorlezen" role="status">{voorlezen(naam, beeld)}</p>
      {!weg && (
        <div className={styles.scherm} data-open={stand === 'open' || undefined}>
          <p className={styles.kop}>
            <span>{stand === 'terug' ? 'Het beeld was even weg' : 'Je gaat naar'}</span>
            <strong>{naam}</strong>
          </p>
          <ol className={styles.lijn}>
            {haltes.map(({ tekst, af, over }, i) => (
              <li key={tekst} data-stand={af ? 'af' : over ? 'over' : i === nu ? 'nu' : 'straks'}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" />
                  {af && <path d="M7.5 12.5l3 3 6-6.5" />}
                </svg>
                {tekst}
                {over && <small>komt later</small>}
                {af && <span className="alleen-voorlezen">, klaar</span>}
              </li>
            ))}
          </ol>
          {vast && (
            <div className={styles.vast}>
              <p>De straten komen nog niet binnen. Misschien is je internet traag. Zonder straten kun je alleen bij het station lopen.</p>
              <button type="button" onClick={opnieuw}>Opnieuw proberen</button>
              <button type="button" onClick={toch}>Toch beginnen</button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
