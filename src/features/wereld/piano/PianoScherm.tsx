import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react';
import type { Lied } from '@/lib/3d/piano/liedjes';
import type { Piano, Pianostand } from '@/lib/3d/piano/maakPiano';
import type { Speelwijze } from '@/lib/3d/piano/pianist';
import type { Wereld } from '@/lib/3d/wereld/spel/maakWereld';
import { bewaarKeuze, leesKeuze } from '@/lib/keuze';
import { legBij, MIDDEN, pasOpBreedte, schuif, zegToets, toetsenIn } from './bereik';
import { Klavier } from './Klavier';
import { Liedjes } from './Liedjes';
import { useVingers } from './useVingers';
import styles from './Piano.module.css';

const NAMEN = 'ovisual.notennamen';
/** Zoveel tonen kijkt het toetsenbord vooruit als het moet verschuiven. */
const VOORUIT = 12;

interface Props {
  piano: Pick<Piano, 'druk' | 'los' | 'losAlles' | 'staOp' | 'speel' | 'stopLied' | 'liedjes' | 'straks'>;
  stand: Pianostand;
  geluid: Pick<Wereld['geluid'], 'volg' | 'stand' | 'zetStil'>;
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

/** Het toetsenbord en de knoppen zolang je aan de piano zit. */
export function PianoScherm({ piano, stand: { lied, diep, volgende }, geluid }: Props) {
  const { stil } = useSyncExternalStore(geluid.volg, geluid.stand);
  const { vak, bereik, setBereik } = useBereik();
  const [metNamen, setMetNamen] = useState(() => leesKeuze(NAMEN) !== 'uit');
  const [open, setOpen] = useState(false);
  const id = useId();
  const verschuif = (octaven: number) => setBereik((nu) => schuif(nu, octaven));
  const vingers = useVingers(piano, bereik, verschuif);
  const toetsen = toetsenIn(bereik);

  useEffect(() => vak.current?.querySelector<HTMLElement>('[data-toets][tabindex="0"]')?.focus({ preventScroll: true }), [vak]);
  useEffect(() => {
    if (volgende !== null) setBereik((nu) => legBij(nu, piano.straks(VOORUIT)));
  }, [piano, volgende, setBereik]);

  function kies(gekozen: Lied, hoe: Speelwijze) {
    setOpen(false);
    setBereik((nu) => legBij(nu, gekozen.noten.filter(({ hand }) => hand === 'melodie').map(({ toets }) => toets), true));
    piano.speel(gekozen.id, hoe);
  }
  function wisselNamen() {
    bewaarKeuze(NAMEN, metNamen ? 'uit' : 'aan');
    setMetNamen(!metNamen);
  }

  return (
    <section ref={vak} className={styles.piano} aria-label="Piano">
      {/* Anders lijkt de piano stuk. */}
      {stil && <p className={styles.tekst} role="status">Het geluid staat uit.</p>}
      {open && <Liedjes id={id} liedjes={piano.liedjes()} onKies={kies} />}
      {lied && (
        <div className={styles.nu}>
          <p role="status">
            <strong>{lied.naam}</strong> {lied.hoe === 'mee' ? 'Druk op de gele toets.' : 'De piano speelt het voor.'}
          </p>
          <button type="button" onClick={piano.stopLied}>Stop liedje</button>
          {lied.hoe === 'mee' && <progress value={lied.deel} aria-label="Hoe ver je bent" />}
        </div>
      )}
      <div className={styles.balk}>
        <div className={`${styles.knoppen} ${styles.vier}`}>
          <button type="button" className={styles.op} onClick={piano.staOp}>Sta op</button>
          <button type="button" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)}>Liedjes</button>
          <button type="button" aria-pressed={metNamen} onClick={wisselNamen}>Namen</button>
          <button type="button" aria-pressed={!stil} onClick={() => geluid.zetStil(!stil)}>Geluid</button>
        </div>
        <div className={styles.knoppen}>
          <button type="button" disabled={bereik.begin === 0} onClick={() => verschuif(-1)}>Lager</button>
          <p className={styles.tekst} role="status">
            {zegToets(toetsen[0]!.toets)} tot {zegToets(toetsen.at(-1)!.toets)}
          </p>
          <button type="button" disabled={toetsen.at(-1)!.toets === 108} onClick={() => verschuif(1)}>Hoger</button>
        </div>
      </div>
      <Klavier bereik={bereik} diep={diep} volgende={volgende} metNamen={metNamen} vingers={vingers} />
    </section>
  );
}
