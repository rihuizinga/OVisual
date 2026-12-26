import { useId, useRef, useState } from 'react';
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
  /** Naar een heel andere plaats in het land. */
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

/** Kies een plek en je personage loopt er zelf heen; ook handig als vegen niet gaat. */
export function GaNaar({ groepen, metLift, onKies, doel, toonDoel, onStop, onVliegen }: Props) {
  const venster = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [zonderTrappen, setZonderTrappen] = useState(() => leesKeuze(BEWAAR) === 'ja');
  const [lijst, setLijst] = useState<readonly Bestemmingsgroep[]>([]);
  function open() {
    setLijst(groepen());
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
        onClick={(event) => event.target === venster.current && sluit()}
      >
        <div className={lijststijl.kop}>
          <h2 id={id}>Loop naar</h2>
          <button type="button" className={lijststijl.sluit} onClick={sluit}>Sluiten</button>
        </div>
        {metLift && <Liftkeuze aan={zonderTrappen} onKies={setZonderTrappen} />}
        {lijst.map(({ kop, bestemmingen }) => (
          <section key={kop} aria-label={kop}>
            <h3>{kop}</h3>
            <ul>
              {bestemmingen.map((bestemming) => (
                <li key={bestemming.id}>
                  <button
                    type="button"
                    onClick={() => {
                      sluit();
                      onKies(bestemming, metLift && zonderTrappen);
                    }}
                  >
                    {bestemming.naam}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <button type="button" className={styles.vlieg} onClick={onVliegen}>Vlieg naar een andere plaats</button>
      </dialog>
    </>
  );
}
