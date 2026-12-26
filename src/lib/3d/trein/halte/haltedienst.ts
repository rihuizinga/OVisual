/** Kruissnelheid bij een station, en hoe stevig een trein remt en optrekt; schattingen. */
const [TOP_MS, REM, TREK] = [22, 0.7, 0.6];
/** NS geeft alleen de vertrektijd. We laten de trein zo lang staan; een schatting. */
const STIL_S = 75;
/** Komt hij te laat, dan staat hij minstens zo lang: genoeg voor in- en uitstappen en de conducteur. */
const MIN_STIL_S = 45;
/** Zoveel seconden voor het stilstaan komt de trein in beeld. */
export const ROL_S = 34;
/** Vanaf hier is het vertrek begonnen; een nieuwe tijd van NS draait dat niet meer terug. */
const VAST_S = 32;
/** Zoveel seconden houden we over zolang de trein op iemand wacht: de deuren zijn dan open en de conducteur is binnen. */
const WACHT_S = 34;

/** Afstand tot stilstand (of vanaf stilstand) over `sec` seconden, met een gelijkmatige `versnelling` tot kruissnelheid. */
function afstand(sec: number, versnelling: number): number {
  const totTop = TOP_MS / versnelling;
  return sec < totTop ? (versnelling * sec * sec) / 2 : (TOP_MS * totTop) / 2 + (sec - totTop) * TOP_MS;
}

export type Fase = 'komt' | 'staat' | 'weg';

export interface Dienststand {
  fase: Fase;
  /** Plek ten opzichte van de stopplek, in meters: negatief is ervoor, positief erna. */
  langs: number;
  /** Seconden tot het vertrek, voor `vertrekstand`; 0 als hij alleen nog op de deuren wacht. */
  nog: number;
}

/** Wanneer een trein die op `vertrek` weggaat in beeld moet komen. */
export const inBeeldOm = (vertrek: number) => vertrek - (STIL_S + ROL_S) * 1000;

/**
 * Laat één trein aankomen, stilstaan en vertrekken. Tijden in milliseconden. `staatAl` is voor wie de wereld binnenkomt terwijl de trein
 * er volgens de tijd al hoort te staan; anders rijdt hij altijd zichtbaar binnen.
 */
export function maakHaltedienst(vertrek: number, nu: number, staatAl = false) {
  const gepland = vertrek - STIL_S * 1000;
  const alBinnen = staatAl && nu >= gepland;
  const aankomst = alBinnen ? nu : Math.max(gepland, nu + ROL_S * 1000);
  const eerst = alBinnen ? 0 : aankomst + MIN_STIL_S * 1000;
  let vertrektOm = Math.max(vertrek, eerst);
  let wegSinds: number | null = null;
  return {
    /**
     * `verwacht` is de nieuwste vertrektijd; `dicht` zegt of alle deuren dicht zijn. Met `wacht` vertrekt de trein niet: was de conducteur
     * al bezig, dan begint die ronde daarna opnieuw.
     */
    stap(moment: number, verwacht: number, dicht: boolean, wacht = false): Dienststand {
      if (wegSinds !== null) return { fase: 'weg', langs: afstand((moment - wegSinds) / 1000, TREK), nog: 0 };
      if (moment < aankomst) return { fase: 'komt', langs: -afstand((aankomst - moment) / 1000, REM), nog: Infinity };
      if (vertrektOm - moment > VAST_S * 1000) vertrektOm = Math.max(verwacht, eerst, moment + VAST_S * 1000);
      if (wacht) vertrektOm = Math.max(vertrektOm, moment + WACHT_S * 1000);
      const nog = Math.max(0, (vertrektOm - moment) / 1000);
      if (nog === 0 && dicht) wegSinds = moment;
      return { fase: 'staat', langs: 0, nog };
    },
  };
}
