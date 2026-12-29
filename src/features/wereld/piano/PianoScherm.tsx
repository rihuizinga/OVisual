import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type RefObject } from 'react';
import { melodieVan, zoekLied, type Lied } from '@/lib/3d/piano/liedjes';
import type { Piano, Pianostand } from '@/lib/3d/piano/maakPiano';
import type { Speelwijze } from '@/lib/3d/piano/pianist';
import type { Woord } from '@/lib/3d/piano/tempo';
import type { Wereld } from '@/lib/3d/wereld/spel/maakWereld';
import { legOm, MIDDEN, pasOpBreedte, schuif, zegToets, toetsenIn } from './bereik';
import { Klavier } from './Klavier';
import { Liedjes } from './Liedjes';
import { Notenbaan } from './Notenbaan';
import { useVingers } from './useVingers';
import styles from './Piano.module.css';

interface Props {
  piano: Pick<Piano, 'druk' | 'los' | 'losAlles' | 'staOp' | 'speel' | 'stopLied' | 'liedjes' | 'nu'>;
  stand: Pianostand;
  geluid: Pick<Wereld['geluid'], 'volg' | 'stand'>;
}

const nooit = () => () => {};

/** Wat er klinkt zolang jij aan de piano zit, en anders null. Na het opstaan gaat het toetsenbord weer naar de wereld. */
export function usePiano(piano: Piano | null | undefined, wereld: RefObject<HTMLElement | null>): Pianostand | null {
  const stand = useSyncExternalStore(piano?.volg ?? nooit, () => piano?.stand() ?? null);
  const zit = stand?.zit ?? false;
  const zat = useRef(false);
  useEffect(() => {
    if (zat.current && !zit) wereld.current?.querySelector('canvas')?.focus({ preventScroll: true });
    zat.current = zit;
  }, [zit, wereld]);
  return zit ? stand : null;
}

/** Past het toetsenbord aan de breedte aan en onthoudt waar het ligt. */
function useBereik() {
  const vak = useRef<HTMLElement>(null);
  const [bereik, setBereik] = useState(() => pasOpBreedte(MIDDEN, window.innerWidth));
  useLayoutEffect(() => {
    // De toetsen zelf: op een liggende telefoon staan de knoppen ernaast.
    const toetsen = () => vak.current?.querySelector('[role="group"]')?.clientWidth;
    const meet = () => setBereik(({ begin }) => pasOpBreedte(begin, toetsen() || window.innerWidth));
    meet();
    window.addEventListener('resize', meet);
    return () => window.removeEventListener('resize', meet);
  }, []);
  return { vak, bereik, setBereik };
}

const WOORD: Record<Woord, string> = { raak: 'Op tijd!', vroeg: 'Te vroeg', gemist: 'Gemist' };

/** Wat er nu gespeeld wordt, en hoe het gaat. */
function Kop({ lied }: { lied: Pianostand['lied'] }) {
  if (!lied) return <p role="status">Speel wat je wilt.</p>;
  const { naam, hoe, loopt, uitslag, woord } = lied;
  const uitleg = loopt ? 'Speel elke noot als hij de lijn raakt.' : 'Begin met de gele toets.';
  return (
    <div>
      <p role="status">
        <strong>{naam}</strong> <span className={loopt && woord ? 'alleen-voorlezen' : undefined}>
          {hoe === 'mee' ? uitleg : 'De piano speelt het voor.'}
        </span>
      </p>
      {/* Niet voorlezen: dat zou door de muziek heen praten. Na het liedje komt de uitslag als bericht. */}
      {loopt && woord && <p aria-hidden="true">{WOORD[woord]} {[...uitslag].filter((een) => een === 'r').length} raak</p>}
    </div>
  );
}

/** Het toetsenbord en de knoppen zolang je aan de piano zit. */
export function PianoScherm({ piano, stand: { lied, diep, volgende }, geluid }: Props) {
  const { stil } = useSyncExternalStore(geluid.volg, geluid.stand);
  const { vak, bereik: eigen, setBereik } = useBereik();
  const [open, setOpen] = useState(false);
  const id = useId();
  const welk = lied?.id;
  const noten = useMemo(() => {
    const gevonden = welk && zoekLied(welk);
    return gevonden ? melodieVan(gevonden) : null;
  }, [welk]);
  const bereik = useMemo(() => (noten ? legOm(noten.map(({ toets }) => toets), eigen.wit) : eigen), [noten, eigen]);
  // Tijdens een liedje ligt het toetsenbord vast: de noten vallen op hun toets.
  const verschuif = (octaven: number) => void (noten || setBereik((nu) => schuif(nu, octaven)));
  const vingers = useVingers(piano, bereik, verschuif);
  const toetsen = toetsenIn(bereik);
  /** Bij de lijst met liedjes gaan de noten even weg: samen past dat niet. */
  const baan = noten !== null && !open;

  useEffect(() => vak.current?.querySelector<HTMLElement>('[data-toets][tabindex="0"]')?.focus({ preventScroll: true }), [vak]);

  function kies(gekozen: Lied | null, hoe: Speelwijze) {
    setOpen(false);
    if (gekozen) piano.speel(gekozen.id, hoe);
    else piano.stopLied();
  }

  return (
    <section ref={vak} className={baan ? `${styles.piano} ${styles.metLied}` : styles.piano} aria-label="Piano">
      {/* Anders lijkt de piano stuk. */}
      {stil && <p className={styles.tekst} role="status">Het geluid staat uit. Je zet het aan in het menu.</p>}
      {open && <Liedjes id={id} liedjes={piano.liedjes()} onKies={kies} />}
      <div className={styles.kop}>
        <Kop lied={lied} />
        <button type="button" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)}>Liedjes</button>
        <button type="button" className={styles.op} onClick={piano.staOp}>Sta op</button>
      </div>
      {lied && baan && <Notenbaan {...{ noten, bereik, diep }} uitslag={lied.uitslag} nu={piano.nu} />}
      {!noten && (
        <div className={styles.knoppen}>
          <button type="button" disabled={bereik.begin === 0} onClick={() => verschuif(-1)}>Lager</button>
          <p className={styles.tekst} role="status">
            {zegToets(toetsen[0]!.toets)} tot {zegToets(toetsen.at(-1)!.toets)}
          </p>
          <button type="button" disabled={toetsen.at(-1)!.toets === 108} onClick={() => verschuif(1)}>Hoger</button>
        </div>
      )}
      <Klavier bereik={bereik} diep={diep} volgende={volgende} wijs={!lied?.loopt} vingers={vingers} />
    </section>
  );
}
