import { useEffect, useId, useRef, useState } from 'react';
import type { Bestemming, Bestemmingsgroep } from '@/lib/3d/wereld/spel/bestemmingen';
import { bewaarKeuze, leesKeuze } from '@/lib/keuze';
import lijststijl from './dingen/Keuzelijst.module.css';
import styles from './GaNaar.module.css';

interface Props {
  /** Opnieuw gevraagd bij het openen, want treinen komen en gaan. */
  groepen: () => readonly Bestemmingsgroep[];
  metLift: boolean;
  onKies: (bestemming: Bestemming, zonderTrappen: boolean) => void;
  /** Waar je nu vanzelf heen loopt. */
  doel: string | null;
  /** Even niet als er op die plek een bericht staat. */
  toonDoel: boolean;
  onStop: () => void;
  /** Naar de kaart van Nederland, om ergens anders te beginnen of te vliegen. */
  onVliegen: () => void;
}

const BEWAAR = 'ovisual.lift';

/** Eén knop met twee rollen: zo houd je met het toetsenbord je plek als je aankomt of stopt. */
function Loopknop({ loopt, onKlik }: { loopt: boolean; onKlik: () => void }) {
  return (
    <button
      type="button"
      className={styles.open}
      data-loopt={loopt || undefined}
      aria-haspopup={loopt ? undefined : 'dialog'}
      aria-label={loopt ? 'Stop met lopen' : 'Loop naar'}
      onClick={onKlik}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {loopt
          ? <path d="M6.5 6.5h11v11h-11z" fill="currentcolor" />
          : <path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11zM12 7.8a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4z" />}
      </svg>
    </button>
  );
}

function Liftkeuze({ aan, onKies }: { aan: boolean; onKies: (aan: boolean) => void }) {
  return (
    <label className={styles.lift}>
      <input
        type="checkbox"
        checked={aan}
        onChange={({ target }) => {
          bewaarKeuze(BEWAAR, target.checked ? 'ja' : 'nee');
          onKies(target.checked);
        }}
      />
      Zonder trappen, met de lift
    </label>
  );
}

const KIJK_MS = 500;

const wachtNog = ({ bestemmingen }: Bestemmingsgroep) => bestemmingen.some(({ wacht }) => wacht);

/** Neemt alleen over wat er stond te wachten. De uitleg houdt een regel, zodat er niets onder je vinger verspringt. */
function werkBij(lijst: readonly Bestemmingsgroep[], vers: readonly Bestemmingsgroep[]): readonly Bestemmingsgroep[] {
  return lijst.flatMap((groep) => {
    if (!wachtNog(groep)) return [groep];
    return vers.filter(({ kop }) => kop === groep.kop).map((nieuw) => ({ uitleg: 'De weg erheen ligt er nu.', ...nieuw }));
  });
}

function Groep({ groep: { kop, uitleg, bestemmingen }, onKies }: { groep: Bestemmingsgroep; onKies: (bestemming: Bestemming) => void }) {
  const id = useId();
  return (
    <section aria-label={kop}>
      <h3>{kop}</h3>
      {uitleg && <p id={id} role="status" className={styles.uitleg}>{uitleg}</p>}
      <ul>
        {bestemmingen.map((bestemming) => (
          <li key={bestemming.id}>
            <button
              type="button"
              aria-disabled={bestemming.wacht}
              aria-describedby={bestemming.wacht ? id : undefined}
              onClick={() => bestemming.wacht || onKies(bestemming)}
            >
              {bestemming.naam}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** De lijst van nu, die zichzelf bijwerkt zolang er iets in staat dat nog niet kan. */
function useLijst(groepen: Props['groepen']) {
  const [open, setOpen] = useState(false);
  const [lijst, setLijst] = useState<readonly Bestemmingsgroep[]>([]);
  const wacht = open && lijst.some(wachtNog);
  useEffect(() => {
    if (!wacht) return;
    const klok = setInterval(() => {
      const nieuw = werkBij(lijst, groepen());
      if (!nieuw.some(wachtNog)) setLijst(nieuw);
    }, KIJK_MS);
    return () => clearInterval(klok);
  }, [wacht, lijst, groepen]);
  return {
    lijst,
    open() {
      setLijst(groepen());
      setOpen(true);
    },
    dicht: () => setOpen(false),
  };
}

/** Kies een plek en je personage loopt er zelf heen; ook handig als vegen niet gaat. */
export function GaNaar({ groepen, metLift, onKies, doel, toonDoel, onStop, onVliegen }: Props) {
  const venster = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [zonderTrappen, setZonderTrappen] = useState(() => leesKeuze(BEWAAR) === 'ja');
  const { lijst, ...stand } = useLijst(groepen);
  function open() {
    stand.open();
    venster.current?.showModal();
  }
  const sluit = () => venster.current?.close();

  return (
    <>
      {doel !== null && toonDoel && <p className={styles.onderweg}>Onderweg naar {doel}</p>}
      <Loopknop loopt={doel !== null} onKlik={doel === null ? open : onStop} />
      <dialog
        ref={venster}
        className={lijststijl.lijst}
        aria-labelledby={id}
        onClose={stand.dicht}
        onClick={(event) => event.target === venster.current && sluit()}
      >
        <div className={lijststijl.kop}>
          <h2 id={id}>Loop naar</h2>
          <button type="button" className={lijststijl.sluit} onClick={sluit}>Sluiten</button>
        </div>
        {metLift && <Liftkeuze aan={zonderTrappen} onKies={setZonderTrappen} />}
        {lijst.map((groep) => (
          <Groep
            key={groep.kop}
            groep={groep}
            onKies={(bestemming) => {
              sluit();
              onKies(bestemming, metLift && zonderTrappen);
            }}
          />
        ))}
        <button type="button" className={styles.vlieg} onClick={onVliegen}>Kies een plek op de kaart</button>
      </dialog>
    </>
  );
}
