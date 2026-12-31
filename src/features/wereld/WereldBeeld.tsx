import { Luchtlabels } from './kaartje/Schoollabels';
import { lazy, Suspense, useCallback, useEffect, useRef, useState, type ComponentProps } from 'react';
import { createPortal } from 'react-dom';
import { Melding } from '@/components/Melding';
import type { Rijmeter } from '@/lib/3d/wereld/typen';
import type { Wereld } from '@/lib/3d/wereld/spel/maakWereld';
import { maakTerugprojectie } from '@/lib/3d/spoor/wereld';
import type { Coordinaat } from '@/services/ov/types';
import { PianoScherm, usePiano } from './piano';
import { bewaarKeuze, leesKeuze } from '@/lib/keuze';
import type { Laadbeeld } from './beeld/Laadscherm';
import { Berichten } from './Berichten';
import { GaNaar } from './GaNaar';
import { Gebruiken } from './dingen/Gebruiken';
import { Plekken } from './dingen/Plekken';
import { Rondom } from './Rondom';
import { Snelheidsmeter } from './auto/Snelheidsmeter';
import { Tas } from './Tas';
import { Tips } from './Tips';
import { Geluidknop } from './Geluidknop';
import { Menu } from './menu/Menu';
import { Loopknoppenkeuze } from './menu/Loopknoppenkeuze';
import { Praten } from './Praten';
import praatstijl from './Praten.module.css';
import type { Meerit } from './Ritstand';
import { Kaartje } from './kaartje/Kaartje';
import { Doelwijzer } from './rondleiding/Doelwijzer';
import { Vervoerkeuze } from './vervoer/Vervoerkeuze';
import { Tourwijzer } from './rondleiding/Tourwijzer';
import { Omkleden, type Personagevenster } from './Omkleden';
import { Stuurknoppen } from './Stuurknoppen';
import { useTelefoon } from './useTelefoon';
import { useWereld, type Laadstand, type Wereldinvoer } from './useWereld';
import { useDoorgeven } from './beeld/useDoorgeven';
import styles from './Wereld.module.css';

const BEWAAR = 'ovisual.lopen';
const School = lazy(() => import('@/features/leven/school/School'));
const GEEN_3D = 'Je toestel kan geen 3D tonen. Een reis plannen kan wel: pak linksboven je telefoon.';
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

type Wijzers = ComponentProps<typeof Kaartje> & ComponentProps<typeof Tourwijzer> & { wereld: Wereld; meter: Rijmeter | null };

/** Bovenin: waar je bent, in een rondleiding ook waar je heen moet, en in de auto hoe hard je gaat. */
function Wegwijzers({ meter, ...props }: Wijzers) {
  return (
    <>
      <Kaartje {...props} /><Vervoerkeuze {...props} /><Tourwijzer {...props} /><Doelwijzer {...props} />
      {meter && props.houder && createPortal(<Snelheidsmeter stand={meter} onHard={props.wereld.zetHard} />, props.houder)}
    </>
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

interface Kaarthier {
  vliegt?: boolean;
  plek: Coordinaat;
  hoek: number;
}

/** Waar je staat, voor op de kaart van de stad. */
function plekOpKaart(wereld: Wereld): Kaarthier {
  const { x, z, hoek, midden, vliegt } = wereld.hier();
  return { plek: maakTerugprojectie(midden)([x, z]), hoek, vliegt };
}

const LAADSTAND: Partial<Record<Laadstand, Laadbeeld['stand']>> = { laden: 'bouwen', terug: 'terug', klaar: 'open' };

type Props = Wereldinvoer & {
  personage: Personagevenster;
  onVliegen: (hier: Kaarthier) => void;
  /** Je kijkt op je telefoon; de wereld staat zolang stil. */
  opTelefoon: boolean;
  kaartOpen?: boolean;
  /** Onder de kop, linksboven: daar komt het kaartje. */
  kaartvak: HTMLElement | null;
  /** Je bent in- of uitgecheckt; dat staat ook bij de naam van het station. */
  onIncheck: (ingecheckt: boolean) => void;
  /** Wat er al klaarstaat; het laadscherm staat voor dit beeld. */
  onLaden: (beeld: Laadbeeld) => void;
  /** Je rijdt mee, of je staat weer op een station: dan is het null. */
  onRit: (rit: Meerit | null) => void;
};

/** Loop je met knoppen in plaats van vegen? Die keuze blijft bewaard. */
function useLoopknoppen() {
  const [aan, setAan] = useState(() => leesKeuze(BEWAAR) === 'knoppen');
  function wissel() {
    bewaarKeuze(BEWAAR, aan ? 'vegen' : 'knoppen');
    setAan(!aan);
  }
  return [aan, wissel] as const;
}

/** Het levende beeld, met alleen de knoppen die je nu nodig hebt. */
export function WereldBeeld({ personage, onVliegen, opTelefoon, kaartOpen = false, kaartvak, onIncheck, onLaden, onRit, ...invoer }: Props) {
  const [houder, ring] = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)];
  const [plekken, wolk] = [useRef<HTMLDivElement>(null), useRef<HTMLParagraphElement>(null)];
  const { wereld, stand, nieuws, melding, bericht, gebruik, gesprek, sprong, meter, opnieuw }
    = useWereld({ houder, ring, plekken, wolk }, invoer);
  const [metKnoppen, wissel] = useLoopknoppen();
  const aanPiano = usePiano(wereld?.piano, houder);
  const [binnen, zetBinnen] = useState<string | null>(null);
  const deur = melding.school;
  const klaar = stand === 'klaar' && !opTelefoon && !kaartOpen && !gesprek && !aanPiano;
  const wisselSchool = useCallback((letter: string | null) => {
    wereld?.bijSchool();
    zetBinnen(letter);
  }, [wereld]);
  const terug = useCallback(() => wisselSchool(null), [wisselSchool]);
  const bezocht = useRef(false);
  useEffect(() => {
    if (!deur?.endsWith(':binnen')) bezocht.current = false;
    else if (klaar && !bezocht.current && !binnen) {
      bezocht.current = true;
      wisselSchool(deur[0]!);
    }
  }, [deur, klaar, binnen, wisselSchool]);
  useTelefoon(wereld, stand === 'klaar', opTelefoon, kaartOpen || !!binnen);
  useDoorgeven({ melding, onIncheck, onRit });
  useEffect(
    () => onLaden({ stand: LAADSTAND[stand] ?? 'dicht', nieuws, toch: wereld?.toch, opnieuw }),
    [onLaden, stand, nieuws, wereld, opnieuw],
  );

  const opKaart = (van: Wereld) => () => onVliegen(plekOpKaart(van));
  const [{ naam }, storing] = [invoer.gegevens, STORING[stand]];
  if (stand === 'geen-3d') return <p className={styles.midden}>{GEEN_3D}</p>;
  return (
    <>
      <div ref={houder} className={styles.beeld} inert={stand !== 'klaar'} />
      {binnen && <Suspense fallback={<button type="button" className={styles.schooldeur} onClick={terug}>School laden… Annuleren</button>}>
        <School vanuitStad techniek={binnen === 'K'} sluit={terug} />
      </Suspense>}
      {wereld && deur && klaar && !binnen && (melding.doel !== 'Schoolingang' || !deur.endsWith(':loop')) && (
        <button type="button" className={styles.schooldeur}
          onClick={() => deur.endsWith(':loop') ? wereld.naarSchool() : wisselSchool(deur[0]!)}>
          {deur[0] === 'K' ? 'Pootstraat' : 'Westplantsoen'} · {deur.endsWith(':loop') ? 'Loop naar de ingang' : 'Naar binnen'} ›
        </button>
      )}
      {wereld && melding.vliegt && !kaartOpen && !opTelefoon && <Luchtlabels wereld={wereld} />}
      <div ref={ring} className={styles.duim} data-vliegt={melding.vliegt || undefined} hidden aria-hidden="true" />
      <p ref={wolk} className={praatstijl.wolk} />
      {sprong > 0 && <div key={sprong} className={styles.sprong} aria-hidden="true" />}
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
          {!melding.trein && <Wegwijzers {...{ wereld, meter }} grond={invoer.kaart} houder={kaartvak} onOpen={opKaart(wereld)} />}
          <Menu>
            {!melding.vliegt && <Tas inhoud={gebruik.tas} onNeem={wereld.gebruik.neemUitTas} />}
            {!melding.vliegt && <Rondom gebruik={wereld.gebruik} />}
            <Omkleden wereld={wereld} venster={personage} />
            <Geluidknop geluid={wereld.geluid} />
            <Loopknoppenkeuze aan={metKnoppen} onWissel={wissel} />
          </Menu>
          <Tips wacht={gebruik.ding !== null || melding.vliegt} metKnoppen={metKnoppen} />
          {metKnoppen && <Stuurknoppen onStuur={wereld.stuur} onZoom={wereld.zoom} />}
          {melding.kanNietLanden && <NietLanden naam={naam} onStation={() => void wereld.naarStation()} />}
          <Plekken ref={plekken}>
            {!melding.vliegt && <Gebruiken gebruik={wereld.gebruik} ding={gebruik.ding} />}
            {!melding.vliegt && <Gebruiken gebruik={wereld.gebruik} ding={gebruik.erbij} />}
          </Plekken>
          {!melding.vliegt && <OpDeGrond doel={melding.doel} {...{ wereld, gebruik, bericht }} onVliegen={opKaart(wereld)} />}
        </>
      ))}
    </>
  );
}
