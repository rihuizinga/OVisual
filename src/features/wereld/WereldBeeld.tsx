import { useEffect, useRef, useState } from 'react';
import { Laden } from '@/components/Laden';
import { Melding } from '@/components/Melding';
import type { Wereld } from '@/lib/3d/wereld/spel/maakWereld';
import { PianoScherm, usePiano } from './piano';
import { bewaarKeuze, leesKeuze } from '@/lib/keuze';
import { Berichten } from './Berichten';
import { GaNaar } from './GaNaar';
import { Gebruiken } from './dingen/Gebruiken';
import { Plekken } from './dingen/Plekken';
import { Rondom } from './Rondom';
import { Tas } from './Tas';
import { Geluidknop } from './Geluidknop';
import { Menu } from './menu/Menu';
import { Loopknoppenkeuze } from './menu/Loopknoppenkeuze';
import { Praten } from './Praten';
import praatstijl from './Praten.module.css';
import type { Meerit } from './Ritstand';
import { Omkleden, type Personagevenster } from './Omkleden';
import { Stuurknoppen } from './Stuurknoppen';
import { useWereld, type Laadstand, type Wereldinvoer } from './useWereld';
import styles from './Wereld.module.css';

const BEWAAR = 'ovisual.lopen';
const STORING: Partial<Record<Laadstand, string>> = {
  weg: 'Het beeld valt steeds weg. Je telefoon heeft nu te weinig geheugen. Sluit andere apps en probeer het nog eens.',
  mislukt: 'Het opbouwen van dit station lukt nu niet.',
};

interface Grondknoppen {
  wereld: Wereld;
  doel: string | null;
  bericht: string;
  onVliegen: () => void;
}

/** Wat je alleen kunt als je niet vliegt. */
function OpDeGrond({ wereld, doel, bericht, onVliegen }: Grondknoppen) {
  return (
    <GaNaar
      groepen={wereld.bestemmingen}
      metLift={wereld.metLift}
      onKies={wereld.loopNaar}
      doel={doel}
      toonDoel={!bericht}
      onStop={wereld.stop}
      onVliegen={onVliegen}
    />
  );
}

function NietLanden({ naam, onStation }: { naam: string; onStation: () => void }) {
  return (
    <div className={styles.landen}>
      <p role="status">Hier kun je nog niet landen.</p>
      <button type="button" onClick={onStation}>Land bij station {naam}</button>
    </div>
  );
}

/** Wat je leest terwijl de wereld nog wordt gebouwd. */
function Opbouw({ stand, naam, staat }: { stand: Laadstand; naam: string; staat: boolean }) {
  const wat = stand === 'terug' ? 'Het beeld was even weg en komt zo terug' : `Station ${naam} opbouwen`;
  return <div className={styles.midden}><Laden wat={staat ? 'Straten en gebouwen ophalen' : wat} /></div>;
}

type Props = Wereldinvoer & {
  personage: Personagevenster;
  onVliegen: () => void;
  /** Je bent in- of uitgecheckt; dat staat ook bij de naam van het station. */
  onIncheck: (ingecheckt: boolean) => void;
  /** Je rijdt mee, of je staat weer op een station: dan is het null. */
  onRit: (rit: Meerit | null) => void;
};

/** Het levende beeld, met alleen de knoppen die je nu nodig hebt. */
export function WereldBeeld({ personage, onVliegen, onIncheck, onRit, ...invoer }: Props) {
  const houder = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const plekken = useRef<HTMLDivElement>(null);
  const wolk = useRef<HTMLParagraphElement>(null);
  const { wereld, stand, melding, bericht, gebruik, gesprek, sprong, opnieuw } = useWereld({ houder, ring, plekken, wolk }, invoer);
  const [metKnoppen, setMetKnoppen] = useState(() => leesKeuze(BEWAAR) === 'knoppen');
  const aanPiano = usePiano(wereld?.piano, houder);

  useEffect(() => onIncheck(melding.ingecheckt), [onIncheck, melding.ingecheckt]);

  const { trein, volgende } = melding;
  useEffect(() => onRit(trein ? { trein, volgende } : null), [onRit, trein, volgende]);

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
      {(stand === 'laden' || stand === 'terug') && <Opbouw {...{ stand, naam }} staat={wereld !== null} />}
      {storing && (
        <div className={styles.midden}>
          <Melding soort="fout" actie={{ label: 'Opnieuw opbouwen', onKlik: opnieuw }}>{storing}</Melding>
        </div>
      )}
      <p className="alleen-voorlezen" role="status">{melding.waar}</p>
      <Berichten {...{ wereld, bericht, melding }} inGesprek={gesprek !== null} />
      {wereld?.praat && gesprek && (
        <Praten stand={gesprek} praat={wereld.praat} terug={() => houder.current?.querySelector('canvas')} />
      )}
      {wereld && stand === 'klaar' && !gesprek && (aanPiano && wereld.piano ? (
        <PianoScherm piano={wereld.piano} stand={aanPiano} geluid={wereld.geluid} />
      ) : (
        <>
          <Menu>
            {!melding.vliegt && <Tas inhoud={gebruik.tas} onNeem={wereld.gebruik.neemUitTas} />}
            {!melding.vliegt && <Rondom gebruik={wereld.gebruik} />}
            <Omkleden wereld={wereld} venster={personage} />
            <Geluidknop geluid={wereld.geluid} />
            <Loopknoppenkeuze aan={metKnoppen} onWissel={wissel} />
          </Menu>
          {!metKnoppen && !gebruik.ding && <p className={styles.tip}>Houd je duim onderin en schuif om te rennen</p>}
          {metKnoppen && <Stuurknoppen onStuur={wereld.stuur} onZoom={wereld.zoom} />}
          {melding.kanNietLanden && <NietLanden naam={naam} onStation={() => void wereld.naarStation()} />}
          <Plekken ref={plekken}>
            {!melding.vliegt && <Gebruiken gebruik={wereld.gebruik} ding={gebruik.ding} />}
            {!melding.vliegt && <Gebruiken gebruik={wereld.gebruik} ding={gebruik.erbij} />}
          </Plekken>
          {!melding.vliegt && <OpDeGrond doel={melding.doel} {...{ wereld, gebruik, bericht, onVliegen }} />}
        </>
      ))}
    </>
  );
}
