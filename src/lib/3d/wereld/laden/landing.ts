import { magBewegen } from '@/lib/beweging';
import type { Kijker } from '../spel/kijker';
import type { Speler } from '../speler';
import type { Plaats, Stand } from '../typen';
import { kiesAanvlucht, landingsbeeld, RECHT_OMLAAG, type Aanvlucht } from './landingsbaan';

/** Zo lang duurt het dalen, en zo lang hang je eerst stil terwijl het laadscherm vervaagt. */
const [DAAL_S, HANG_S] = [9, 0.6];
/** Tik je onderweg, dan gaat het zoveel keer zo snel. */
const HAAST = 5;
/** Staat het beeld langer stil dan dit, dan slaan we de rest niet over. */
const HAPERING_S = 0.5;

/** Laat je de eerste keer uit de lucht komen en precies op je beginplek landen. */
export function maakLanding(
  { kijker, speler }: { kijker: Kijker; speler: Pick<Speler, 'stand' | 'verplaats' | 'bezig'> }, mag = magBewegen,
  nu = () => performance.now(),
) {
  let doel: Stand | null = null;
  let vorig = nu();
  let aanvlucht: Aanvlucht = RECHT_OMLAAG;
  /** Waar je nu hangt; daaronder kom je neer als je er bent. */
  let onder: Plaats | null = null;
  let [geweest, daalt, tijd, tempo] = [false, false, 0, 1];

  function toon(deel: number, naar: Stand) {
    const { plek, zoom, hoek, helling } = landingsbeeld(deel, naar, aanvlucht);
    kijker.zetZoom(zoom);
    Object.assign(kijker.kijk, { hoek, helling });
    onder = { ...plek, y: naar.y };
    if (speler.bezig() === 'vliegen' || deel === 0) speler.verplaats({ ...plek, hoek });
  }

  return {
    /** Je bent nog onderweg naar beneden, of hangt klaar achter het laadscherm. */
    bezig: () => doel !== null,
    /** De grond onder je, op de hoogte van je beginplek; null als je niet aan het landen bent. */
    onder: (): Plaats | null => (doel ? onder : null),
    /**
     * Hangt je hoog boven de plek waar je nu staat.
     * `vrij` zegt of er geen gebouw in de weg staat. Dat gebeurt één keer, en niet als je toestel om weinig beweging vraagt.
     */
    hang(vrij: (lijn: readonly Plaats[]) => boolean = () => true) {
      if (geweest || !mag()) return;
      geweest = true;
      // Niet de blik van de camera: die draait achter het laadscherm nog rond.
      doel = { ...speler.stand() };
      aanvlucht = kiesAanvlucht(doel, vrij);
      toon(0, doel);
      kijker.richtLicht();
      kijker.las();
    },
    /** Het laadscherm gaat weg: nu mag je dalen. */
    daal: () => void (daalt = true),
    /** Sneller naar beneden. Geeft of dat nu iets doet. */
    haast(): boolean {
      if (doel) tempo = HAAST;
      return doel !== null;
    },
    /** Zet je meteen op de grond, bijvoorbeeld als je halverwege weggaat. */
    maakAf() {
      if (!doel) return;
      toon(1, doel);
      speler.verplaats(doel);
      kijker.richtLicht();
      kijker.las();
      doel = null;
    },
    /** Elk beeld, voordat je personage beweegt. */
    ververs(sec: number) {
      if (!doel) return;
      // De rest van de wereld gaat op een trage telefoon langzamer; hierop hoef je niet langer te wachten.
      const echt = Math.min(HAPERING_S, (nu() - vorig) / 1000);
      vorig = nu();
      if (daalt) tijd += Math.max(sec, echt) * tempo;
      const deel = Math.min(1, Math.max(0, tijd - HANG_S) / DAAL_S);
      toon(deel, doel);
      if (deel === 1 && speler.bezig() === 'lopen') doel = null;
    },
  };
}

export type Landing = ReturnType<typeof maakLanding>;
