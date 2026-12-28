import { useEffect, useState } from 'react';
import { LAADSTAPPEN, type Laadnieuws } from '@/lib/3d/wereld/laden/klaarzetter';
import type { Startplek } from '@/lib/3d/wereld/waar/startplekken';
import { Doelring } from './Doelring';
import { Landkaart } from './Landkaart';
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

type Haltestand = 'af' | 'over' | 'nu' | 'straks';

/** De echte stappen, in volgorde. De eerste die er nog niet is, is nu bezig. */
function maakHaltes({ stand, nieuws: { klaar, later }, toch }: Laadbeeld): { tekst: string; stand: Haltestand }[] {
  const haltes = [
    { tekst: 'Het station', af: stand !== 'station' && toch !== undefined, over: false },
    ...LAADSTAPPEN.map((stap) => ({ tekst: TEKST[stap], af: klaar.includes(stap), over: later.includes(stap) })),
  ];
  const nu = haltes.findIndex(({ af, over }) => !af && !over);
  return haltes.map(({ tekst, af, over }, i) => ({ tekst, stand: af ? 'af' : over ? 'over' : i === nu ? 'nu' : 'straks' }));
}

const LEES: Record<Haltestand, string> = { af: ', klaar', over: ', komt later', nu: ', bezig', straks: '' };

interface Props {
  naam: string;
  /** Waar je landt; zonder plek zie je geen kaart. */
  plek: Pick<Startplek, 'opKaart' | 'soort' | 'station'> | null;
  beeld: Laadbeeld;
}

/** Je zweeft boven de kaart van je bestemming tot alles er is. Elk stuk van de ring is een echte stap: vol betekent dat het er staat. */
export function Laadscherm({ naam, plek, beeld }: Props) {
  const { stand, nieuws: { vast }, toch, opnieuw } = beeld;
  const weg = useVervaagd(stand === 'open');
  if (stand === 'dicht') return null;
  const haltes = maakHaltes(beeld);
  const nu = haltes.find((halte) => halte.stand === 'nu') ?? haltes.at(-1)!;
  return (
    <>
      <p className="alleen-voorlezen" role="status">{voorlezen(naam, beeld)}</p>
      {!weg && (
        <div className={styles.scherm} data-open={stand === 'open' || undefined}>
          {plek && <Landkaart midden={plek.opKaart} />}
          <p className={styles.kop}>
            <span>{stand === 'terug' ? 'Het beeld was even weg' : 'Op weg naar'}</span>
            <strong>{naam}</strong>
            {plek && plek.soort !== 'station' && <span>{plek.station.naam}</span>}
          </p>
          <Doelring standen={haltes.map((halte) => halte.stand)} />
          <ol className="alleen-voorlezen">
            {haltes.map((halte) => <li key={halte.tekst} data-stand={halte.stand}>{halte.tekst}{LEES[halte.stand]}</li>)}
          </ol>
          {vast ? (
            <div className={styles.vast}>
              <p>De straten komen nog niet binnen. Misschien is je internet traag. Zonder straten kun je alleen bij het station lopen.</p>
              <button type="button" onClick={opnieuw}>Opnieuw proberen</button>
              <button type="button" onClick={toch}>Toch beginnen</button>
            </div>
          ) : (
            <p className={styles.stap} aria-hidden="true">
              <span>{nu.tekst}</span>
              <strong>{haltes.indexOf(nu) + 1} van {haltes.length}</strong>
            </p>
          )}
        </div>
      )}
    </>
  );
}
