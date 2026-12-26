import { useEffect, useRef, useState } from 'react';
import { Schermkop } from '@/components/Schermkop';
import { bewaarPersonage, leesPersonage } from '@/lib/3d/personage/opslag';
import type { Uiterlijk } from '@/lib/3d/personage/uiterlijk';
import { willekeurigUiterlijk } from '@/lib/3d/personage/willekeurig';
import { Keuze } from './Keuze';
import { ONDERDELEN } from './onderdelen';
import styles from './Personage.module.css';
import { Voorbeeld } from './Voorbeeld';

interface Props {
  onKlaar: () => void;
}

/** Je personage, elke keuze meteen bewaard op dit toestel. */
function usePersonage() {
  const [uiterlijk, setUiterlijk] = useState(leesPersonage);
  const [vorige, setVorige] = useState<Uiterlijk | null>(null);
  const [bericht, setBericht] = useState('');

  function kies(nieuw: Uiterlijk) {
    setUiterlijk(nieuw);
    bewaarPersonage(nieuw);
  }

  return {
    uiterlijk,
    vorige,
    bericht,
    kies,
    verras() {
      setVorige(uiterlijk);
      kies(willekeurigUiterlijk(Math.random));
      setBericht('Je hebt een nieuw personage.');
    },
    maakOngedaan() {
      if (!vorige) return;
      kies(vorige);
      setVorige(null);
      setBericht('Je vorige personage is terug.');
    },
  };
}

/** Stel je eigen personage samen. Opent over de wereld heen: daarna sta je nog op dezelfde plek. */
export function PersonageScherm({ onKlaar }: Props) {
  const venster = useRef<HTMLDialogElement>(null);
  const { uiterlijk, vorige, bericht, kies, verras, maakOngedaan } = usePersonage();
  const [onderdeel, setOnderdeel] = useState(ONDERDELEN[0]!);

  useEffect(() => {
    const dialoog = venster.current!;
    dialoog.showModal();
    // De browser kiest anders de terugknop; zo leest een schermlezer eerst waar je bent.
    dialoog.querySelector('h1')?.focus({ preventScroll: true });
    return () => dialoog.close();
  }, []);

  return (
    <dialog
      ref={venster}
      className={styles.scherm}
      aria-label="Jouw personage"
      onCancel={(event) => {
        event.preventDefault();
        onKlaar();
      }}
    >
      <Schermkop titel="Jouw personage" onTerug={onKlaar} />
      <Voorbeeld uiterlijk={uiterlijk} dichtbij={onderdeel.dichtbij} />
      <div className={styles.paneel}>
        <fieldset className={styles.onderdelen}>
          <legend className="alleen-voorlezen">Wat wil je veranderen?</legend>
          {ONDERDELEN.map((deel) => (
            <label key={deel.naam}>
              <input type="radio" name="onderdeel" checked={deel === onderdeel} onChange={() => setOnderdeel(deel)} />
              {deel.naam}
            </label>
          ))}
        </fieldset>
        <div key={onderdeel.naam} className={styles.keuzes}>
          {onderdeel.groepen
            .filter(({ telt }) => telt(uiterlijk))
            .map((groep) => (
              <Keuze key={groep.titel} groep={groep} uiterlijk={uiterlijk} onKies={kies} />
            ))}
        </div>
      </div>
      <div className={styles.knoppen}>
        <button type="button" onClick={verras}>Verras me</button>
        {vorige && <button type="button" onClick={maakOngedaan}>Vorige</button>}
        <button type="button" className={styles.klaar} onClick={onKlaar}>Klaar</button>
      </div>
      <p className="alleen-voorlezen" role="status">{bericht}</p>
    </dialog>
  );
}
