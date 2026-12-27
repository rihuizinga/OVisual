import type { Landschapsdoek } from '@/lib/3d/rit/verte';
import type { Omroep } from '@/lib/3d/geluid/omroep/stationsomroep';
import type { Overdracht } from '@/lib/3d/trein/halte/sporen';
import type { MagMee, Volgende } from '@/lib/3d/trein/meerijden/meereis';
import type { Navigatie } from '@/lib/3d/wereld/typen';
import { werkVolgende, zetInBeeld, type Volgendstation, type Wereldbouw } from '../spel/bouwWereld';
import type { Doek } from './doek';
import type { Luisteraars } from './luisteraars';
import type { Spel } from './maakSpel';
import type { Deelopties } from './stationsdeel';
import type { Rijdend } from './vervoer';
import { maakVooruit, type Vooruit } from './vooruit';

/** Zo lang heb je om weer uit te stappen als je op het volgende station niet van het perron kunt. */
const BEDENKTIJD_MS = 8000;

export const geenUitgang = (naam: string) =>
  `Let op: in ${naam} kun je nog niet van het perron af. Je kunt daar wel overstappen of uitzoomen om te vliegen.`;

export interface Ritopzet {
  overdracht: Overdracht;
  toneel: Landschapsdoek;
  navigatie: Navigatie;
  basis: number;
  /** Zit de speler in een rolstoel? */
  inRolstoel: () => boolean;
  ondergronds: { van: boolean; naar: boolean };
  /** Komt uit de luidsprekers van de trein, en als tekst in beeld. */
  bijOmroep: (omroep: Omroep) => void;
}

/** Maakt van een vertrokken trein de rit naar het volgende station. */
export type Ritmaker = (opzet: Ritopzet) => Rijdend;

/** Waarschuwt één keer per station, en wacht dan even zodat je nog kunt uitstappen. */
function maakWaarschuwer(bijBericht: (tekst: string) => void) {
  let gezegd: { code: string; sinds: number } | null = null;
  return ({ code, naam }: Volgende, uitgang: boolean): boolean => {
    if (uitgang) return true;
    if (gezegd?.code !== code) {
      gezegd = { code, sinds: performance.now() };
      bijBericht(geenUitgang(naam));
    }
    return performance.now() - gezegd.sinds > BEDENKTIJD_MS;
  };
}

/** Mag de trein vertrekken? Pas als het station er staat en je weet waar je aan toe bent. */
function maakToestemming(vooruit: () => Vooruit<Volgendstation> | null, bijBericht: (tekst: string) => void) {
  const waarschuw = maakWaarschuwer(bijBericht);
  return (volgende: Volgende): ReturnType<MagMee> => {
    const mag = vooruit()?.vraag(volgende) ?? false;
    if (mag !== true) return mag;
    const uitgang = vooruit()!.klaar()!.uitgang();
    return uitgang !== null && waarschuw(volgende, uitgang);
  };
}

/** Het oude station uit beeld; de gebouwen eromheen geven hun geheugen meteen terug. */
function verberg(anker: Wereldbouw['anker'], { aarde }: Doek) {
  anker.visible = false;
  aarde.toonGebouwen(false);
  aarde.laatLos();
}

/** Reizen met de trein: het volgende station klaarzetten, onderweg zijn en daar aankomen. Zonder `maakRit` blijft elke trein staan. */
export function maakReis({ bron, bijBericht }: Pick<Luisteraars, 'bron' | 'bijBericht'>, spel: () => Spel, maakRit?: Ritmaker) {
  let doek: Doek;
  let vooruit: Vooruit<Volgendstation> | null = null;
  let stil = () => {};
  const magMee = maakToestemming(() => (maakRit ? vooruit : null), bijBericht);

  /** De trein is het station uit: vanaf nu schuift het land onder je door en is het station uit beeld. */
  function vertrek(overdracht: Overdracht) {
    const { bouw, acties } = spel();
    const { station, anker, halte, klank } = bouw;
    const rit = maakRit!({
      overdracht, toneel: doek.toneel, navigatie: station.navigatie, basis: station.wereld.basis, bijOmroep: klank.roepOm,
      ondergronds: { van: bouw.ondergronds, naar: vooruit?.klaar()?.bouw.ondergronds ?? false }, inRolstoel: doek.speler.rijdt,
    });
    acties.vergeet();
    verberg(anker, doek);
    doek.toneel.scene.add(rit.groep);
    halte.stapOver(rit);
    stil = klank.trein({ ...rit.bron, trein: rit.trein, ikBinnen: true });
  }

  /** In één beeld van de rijdende trein naar het nieuwe station; binnen in de trein verandert er niets. */
  function komAan(nu: number): Wereldbouw | null {
    const { bouw: oud, acties } = spel();
    const rit = oud.halte.rit();
    const nieuw = vooruit?.neem();
    if (!rit || !nieuw) return null;
    const [{ speler, kijker, toneel }, { y }] = [doek, doek.speler.stand()];
    nieuw.grond.neem();
    const waar = nieuw.bouw.halte.ontvang(rit.stop(), nu);
    if (!waar) throw new Error('Het spoor van aankomst staat niet op de kaart');
    acties.vergeet();
    stil();
    stil = () => {};
    toneel.scene.remove(rit.groep, oud.anker);
    speler.gaMee(waar.plaats, waar.draai);
    kijker.gaMee(waar.draai, waar.plaats.y - y);
    zetInBeeld(nieuw.bouw);
    nieuw.bouw.poortgang.neemOver(oud.poortgang.ingecheckt());
    nieuw.bouw.reizigers.praat?.neemOver(oud.reizigers.praat?.geefDoor() ?? null);
    oud.opruimen();
    return nieuw.bouw;
  }

  return {
    opties: { magMee, bijMeerijden: vertrek } satisfies Pick<Deelopties, 'magMee' | 'bijMeerijden'>,
    begin(nieuw: Doek, opties: Deelopties) {
      doek = nieuw;
      vooruit = maakVooruit(({ code, naam }) => bron.haalStation(code, naam), (gegevens) => werkVolgende(doek, gegevens, opties));
    },
    /** Elk beeld. Geeft het nieuwe station op het moment dat je er aankomt. */
    ververs(sec: number, nu: number): Wereldbouw | null {
      const { bouw } = spel();
      const rit = bouw.halte.rit();
      if (rit) bouw.ontruim();
      vooruit?.ververs(rit !== null);
      const isEr = rit?.ververs(sec, nu, doek.speler.stand(), doek.toneel.camera.position, vooruit?.klaar() != null);
      return isEr ? komAan(nu) : null;
    },
    staatKlaar: () => vooruit?.klaar() != null,
    opruimen() {
      stil();
      vooruit?.opruimen();
    },
  };
}
