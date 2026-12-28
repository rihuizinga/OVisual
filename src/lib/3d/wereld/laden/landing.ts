import { magBewegen } from '@/lib/beweging';
import { kortsteDraai, vloeiend } from '@/lib/rekenen/getal';
import type { Kijker } from '../spel/kijker';
import type { Speler } from '../speler';
import type { Plaats, Stand } from '../typen';
import { HELLING } from '../meekijken';
import { BEGIN_M, vlieghoogte } from '../zoom';

/** Zo ver uitgezoomd begin je: hoog genoeg om de wijk te herkennen die je net op de kaart zag. */
const HOOG_M = 420;
/** Zo lang duurt het dalen, en zo lang hang je eerst stil terwijl het laadscherm vervaagt. */
const [DAAL_S, HANG_S] = [6.5, 0.6];
/** Tik je onderweg, dan gaat het zoveel keer zo snel. */
const HAAST = 5;
/** Boven kijk je recht omlaag, zoals op de kaart. */
const OMLAAG = 1.3;
/** Op dit deel van de landing kijk je de goede kant op; pas daarna raken je voeten de grond. */
const GEDRAAID = 0.6;

export interface Landingsbeeld {
  zoom: number;
  hoek: number;
  helling: number;
}

/** Het beeld tijdens de landing: `deel` loopt van 0 (hoog, noord boven) naar 1 (achter je personage, met `hoek` als kijkrichting). */
export function landingsbeeld(deel: number, hoek: number): Landingsbeeld {
  const [zacht, gedraaid] = [vloeiend(deel), vloeiend(Math.min(1, deel / GEDRAAID))];
  return {
    // Elke tel hetzelfde deel dichterbij: zo lijkt de grond rustig te groeien en rem je vanzelf vlak boven de stoep.
    zoom: HOOG_M * (BEGIN_M / HOOG_M) ** zacht,
    hoek: hoek - kortsteDraai(hoek) * (1 - gedraaid),
    helling: HELLING + (OMLAAG - HELLING) * (1 - zacht),
  };
}

/** Laat je de eerste keer uit de lucht komen en precies op je beginplek landen. */
export function maakLanding(
  { kijker, speler }: { kijker: Kijker; speler: Pick<Speler, 'stand' | 'verplaats' | 'bezig'> }, mag = magBewegen,
) {
  let doel: Stand | null = null;
  let [geweest, daalt, tijd, tempo] = [false, false, 0, 1];

  function toon(deel: number, { hoek }: Stand) {
    const beeld = landingsbeeld(deel, hoek);
    kijker.zetZoom(beeld.zoom);
    Object.assign(kijker.kijk, { hoek: beeld.hoek, helling: beeld.helling });
  }

  return {
    /** Je bent nog onderweg naar beneden, of hangt klaar achter het laadscherm. */
    bezig: () => doel !== null,
    /** Hier kom je neer; null als je niet aan het landen bent. */
    doel: (): Plaats | null => doel,
    /** Hangt je hoog boven de plek waar je nu staat. Dat gebeurt één keer, en niet als je toestel om weinig beweging vraagt. */
    hang() {
      if (geweest || !mag()) return;
      geweest = true;
      // Niet de blik van de camera: die draait achter het laadscherm nog rond.
      doel = { ...speler.stand() };
      toon(0, doel);
      speler.verplaats({ ...doel, y: doel.y + vlieghoogte(HOOG_M) });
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
      if (daalt) tijd += sec * tempo;
      const deel = Math.min(1, Math.max(0, tijd - HANG_S) / DAAL_S);
      toon(deel, doel);
      if (deel === 1 && speler.bezig() === 'lopen') doel = null;
    },
  };
}

export type Landing = ReturnType<typeof maakLanding>;
