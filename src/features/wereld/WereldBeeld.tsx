import { useEffect, useRef, useState } from 'react';
import { Laden } from '@/components/Laden';
import { Melding } from '@/components/Melding';
import type { Gebruiksstand } from '@/lib/3d/wereld/gebruik/maakGebruik';
import type { Wereld } from '@/lib/3d/wereld/spel/maakWereld';
import { PianoScherm, usePiano } from './piano';
import { bewaarKeuze, leesKeuze } from '@/lib/keuze';
import { GaNaar } from './GaNaar';
import { Gebruiken } from './Gebruiken';
import { Tas } from './Tas';
import { Incheckbericht } from './Incheckstand';
import { Geluidknop } from './Geluidknop';
import { Omroep } from './Omroep';
import { Praten } from './Praten';
import praatstijl from './Praten.module.css';
import { Omkleden, type Personagevenster } from './Omkleden';
import { Stuurknoppen } from './Stuurknoppen';
import { useWereld, type Laadstand, type Wereldinvoer } from './useWereld';
import styles from './Wereld.module.css';

const BEWAAR = 'ovisual.lopen';
const STORING: Partial<Record<Laadstand, string>> = {
  weg: 'Het beeld is weg. Je telefoon had het geheugen even nodig.',
  mislukt: 'Het opbouwen van dit station lukt nu niet.',
};

interface Grondknoppen {
  wereld: Wereld;
  doel: string | null;
  gebruik: Gebruiksstand;
  bericht: string;
  metKnoppen: boolean;
  onVliegen: () => void;
}

/** Wat je alleen kunt als je niet vliegt. */
function OpDeGrond({ wereld, doel, gebruik, bericht, metKnoppen, onVliegen }: Grondknoppen) {
  return (
    <>
      <Tas inhoud={gebruik.tas} onNeem={wereld.gebruik.neemUitTas} metKnoppen={metKnoppen} />
      <Gebruiken gebruik={wereld.gebruik} ding={gebruik.ding} metKnoppen={metKnoppen} />
      <GaNaar
        groepen={wereld.bestemmingen}
        metLift={wereld.metLift}
        onKies={wereld.loopNaar}
        doel={doel}
        toonDoel={!bericht}
        onStop={wereld.stop}
        onVliegen={onVliegen}
      />
    </>
  );
}

type Props = Wereldinvoer & {
  personage: Personagevenster;
  onVliegen: () => void;
  /** Je bent in- of uitgecheckt; dat staat ook bij de naam van het station. */
  onIncheck: (ingecheckt: boolean) => void;
};

/** Het levende beeld, met alleen de knoppen die je nu nodig hebt. */
export function WereldBeeld({ personage, onVliegen, onIncheck, ...invoer }: Props) {
  const houder = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const wolk = useRef<HTMLParagraphElement>(null);
  const { wereld, stand, melding, bericht, gebruik, gesprek, sprong, opnieuw } = useWereld({ houder, ring, wolk }, invoer);
  const [metKnoppen, setMetKnoppen] = useState(() => leesKeuze(BEWAAR) === 'knoppen');
  const aanPiano = usePiano(wereld?.piano, houder);

  useEffect(() => onIncheck(melding.ingecheckt), [onIncheck, melding.ingecheckt]);

  function wissel() {
    bewaarKeuze(BEWAAR, metKnoppen ? 'vegen' : 'knoppen');
    setMetKnoppen(!metKnoppen);
  }

  if (stand === 'geen-3d') return <p className={styles.midden}>Je toestel kan geen 3D tonen. Gebruik de plattegrond.</p>;
  const [{ naam }, storing] = [invoer.gegevens, STORING[stand]];
  return (
    <>
      <div ref={houder} className={styles.beeld} />
      <div ref={ring} className={styles.duim} data-vliegt={melding.vliegt || undefined} hidden aria-hidden="true" />
      <p ref={wolk} className={praatstijl.wolk} />
      {sprong > 0 && <div key={sprong} className={styles.sprong} aria-hidden="true" />}
      {stand === 'laden' && (
        <div className={styles.midden}><Laden wat={wereld ? 'Straten en gebouwen ophalen' : `Station ${naam} opbouwen`} /></div>
      )}
      {storing && (
        <div className={styles.midden}>
          <Melding soort="fout" actie={{ label: 'Opnieuw opbouwen', onKlik: opnieuw }}>{storing}</Melding>
        </div>
      )}
      <p className="alleen-voorlezen" role="status">{melding.waar}</p>
      <p className={bericht ? styles.bericht : 'alleen-voorlezen'} role="status">{bericht}</p>
      <Omroep wereld={wereld} onderBericht={Boolean(bericht)} />
      <Incheckbericht ingecheckt={melding.ingecheckt} />
      {wereld?.praat && gesprek && (
        <Praten stand={gesprek} praat={wereld.praat} terug={() => houder.current?.querySelector('canvas')} />
      )}
      {wereld && stand === 'klaar' && !gesprek && (aanPiano && wereld.piano ? (
        <PianoScherm piano={wereld.piano} stand={aanPiano} geluid={wereld.geluid} />
      ) : (
        <>
          <button type="button" className={styles.wissel} aria-pressed={metKnoppen} aria-label="Loopknoppen tonen" onClick={wissel}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3" />
            </svg>
          </button>
          <Omkleden wereld={wereld} venster={personage} />
          <Geluidknop geluid={wereld.geluid} />
          {!metKnoppen && !gebruik.ding && <p className={styles.tip}>Houd je duim onderin en schuif om te rennen</p>}
          {metKnoppen && <Stuurknoppen onStuur={wereld.stuur} onZoom={wereld.zoom} />}
          {melding.kanNietLanden && (
            <div className={styles.landen}>
              <p role="status">Hier kun je nog niet landen.</p>
              <button type="button" onClick={() => void wereld.naarStation()}>Land bij station {invoer.gegevens.naam}</button>
            </div>
          )}
          {!melding.vliegt && <OpDeGrond doel={melding.doel} {...{ wereld, gebruik, bericht, metKnoppen, onVliegen }} />}
        </>
      ))}
    </>
  );
}
