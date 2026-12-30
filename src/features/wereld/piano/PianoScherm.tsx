import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type RefObject } from 'react';
import { melodieVan, zoekLied } from '@/lib/3d/piano/liedjes';
import type { Piano, Pianostand } from '@/lib/3d/piano/maakPiano';
import type { Woord } from '@/lib/3d/piano/tempo';
import type { Wereld } from '@/lib/3d/wereld/spel/maakWereld';
import { legOm, MIDDEN, pasOpBreedte } from './bereik';
import { Klavier } from './Klavier';
import { Notenbaan } from './Notenbaan';
import { useVingers } from './useVingers';
import styles from './Piano.module.css';

interface Props {
  piano: Pick<Piano, 'druk' | 'los' | 'losAlles' | 'staOp' | 'nu'>;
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

/** Past het toetsenbord aan de breedte aan. */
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
  return { vak, bereik };
}

const WOORD: Record<Woord, string> = { raak: 'Op tijd!', vroeg: 'Te vroeg', gemist: 'Gemist' };

/** Wat er nu gespeeld wordt, en hoe het gaat. `klaar`: het liedje is net uit. */
function Kop({ lied, klaar }: { lied: Pianostand['lied']; klaar: boolean }) {
  if (!lied) return <p role="status">Speel wat je wilt.</p>;
  const { naam, loopt, uitslag, woord } = lied;
  const uitleg = klaar ? 'Zo komt het volgende liedje.' : loopt ? 'Speel elke noot als hij de lijn raakt.' : 'Begin met de gele toets.';
  return (
    <div>
      <p role="status">
        <strong>{naam}</strong> <span className={loopt && woord ? 'alleen-voorlezen' : undefined}>{uitleg}</span>
      </p>
      {/* Niet voorlezen: dat zou door de muziek heen praten. Na het liedje komt de uitslag als bericht. */}
      {loopt && woord && <p aria-hidden="true">{WOORD[woord]} {[...uitslag].filter((een) => een === 'r').length} raak</p>}
    </div>
  );
}

/** Het toetsenbord en de knoppen zolang je aan de piano zit. */
export function PianoScherm({ piano, stand: { lied, diep, volgende }, geluid }: Props) {
  const { stil } = useSyncExternalStore(geluid.volg, geluid.stand);
  const { vak, bereik: eigen } = useBereik();
  const welk = lied?.id;
  const noten = useMemo(() => {
    const gevonden = welk && zoekLied(welk);
    return gevonden ? melodieVan(gevonden) : null;
  }, [welk]);
  // Het toetsenbord ligt vast: de noten vallen op hun toets.
  const bereik = useMemo(() => (noten ? legOm(noten.map(({ toets }) => toets), eigen.wit) : eigen), [noten, eigen]);
  const vingers = useVingers(piano, bereik);

  useEffect(() => vak.current?.querySelector<HTMLElement>('[data-toets][tabindex="0"]')?.focus({ preventScroll: true }), [vak]);

  return (
    <section ref={vak} className={noten ? `${styles.piano} ${styles.metLied}` : styles.piano} aria-label="Piano">
      {/* Anders lijkt de piano stuk. */}
      {stil && <p className={styles.tekst} role="status">Het geluid staat uit. Je zet het aan in het menu.</p>}
      <div className={styles.kop}>
        <Kop lied={lied} klaar={volgende === null && !lied?.uitslag.includes('.')} />
        <button type="button" className={styles.op} onClick={piano.staOp}>Sta op</button>
      </div>
      {lied && noten && <Notenbaan {...{ noten, bereik, diep }} uitslag={lied.uitslag} nu={piano.nu} />}
      <Klavier bereik={bereik} diep={diep} volgende={volgende} wijs={!lied?.loopt} vingers={vingers} />
    </section>
  );
}
