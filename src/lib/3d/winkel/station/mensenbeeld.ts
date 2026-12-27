import { kiesOnderdelen, onderdeel } from '../../personage/onderdelen';
import { maakPersonages } from '../../personage/personages';
import type { Personagehouding } from '../../personage/beweging/hand/drager';
import { winkelUiterlijk } from '../../personage/werkkleding';
import { willekeurigUiterlijk } from '../../personage/willekeurig';
import type { Plaats } from '../../wereld/typen';
import type { Winkelmens } from '../mensen/winkelmensen';
import type { Werk } from '../werk';
import { maakHand, type Handkeuze } from './hand';
import { staatVoorHetBeeld } from './voorHetBeeld';

/** Wie er niet is of achter een muur loopt. Met `zichtbaar: 0` wordt die ook echt niet getekend. */
const VER_WEG = { x: 0, y: -500, z: 0, hoek: 0, gebaar: 'staan', snelheid: 0, zichtbaar: 0 } as const;

/** In een winkel staan veel mensen bij elkaar: vanaf een meter of zeven zijn ze eenvoudiger getekend. */
const DETAIL = 0.4;

interface Opzet {
  aantal: number;
  /** Kleur van het schort als hier personeel staat, en anders niets. */
  schort: (nummer: number) => string | null;
  toeval: () => number;
  /** Wie er op deze plek in de lijst nu te zien is. */
  wie: (nummer: number) => Winkelmens | null;
  /** Of je die kunt zien. Achter een muur lopen mensen wel door, maar we tekenen ze niet. */
  ziet: (nummer: number, mens: Winkelmens) => boolean;
  /** Wat diegene bij zich heeft. */
  draagt: (nummer: number) => Handkeuze;
}

/** Wie iets voor de scanner houdt strekt zijn arm. Met een tas aan de hand kan dat niet; dan wijst iemand naar het glas. */
function hoeStaat({ houding, scan }: Winkelmens, vast: Handkeuze): Personagehouding {
  if (!scan) return houding;
  return vast?.[0].startsWith('tas') ? { ...houding, gebaar: 'drukken', reik: scan } : { ...houding, scan };
}

/** Wie er werkt, draagt een schort in de kleur van de winkel; een klant heeft zijn eigen kleren aan. */
export const schortVan = (mens: Pick<Winkelmens, 'soort'> | undefined, tint: string) => (mens?.soort === 'personeel' ? tint : null);

/** Tekent personeel en klanten van alle winkels samen, met wat ze vasthouden. */
export function* maakMensenbeeld({ aantal, schort, toeval, wie, ziet, draagt }: Opzet) {
  const uiterlijken = Array.from({ length: aantal }, (_, i) => {
    const kleur = schort(i);
    return kleur ? winkelUiterlijk(toeval, kleur) : willekeurigUiterlijk(toeval);
  });
  // Kleren en haar worden bewaard. Zo zijn ze er al als we iedereen aankleden.
  for (const naam of new Set(uiterlijken.flatMap(kiesOnderdelen))) {
    yield;
    onderdeel(naam);
  }
  yield;
  const figuren = maakPersonages(uiterlijken, { detail: DETAIL, zuinig: true });
  const erWas = uiterlijken.map(() => true);
  const handen = uiterlijken.map((_, i) => maakHand(() => draagt(i)));
  const stappers: Winkelmens[] = [];
  yield;
  return {
    groep: figuren.groep,
    /** Bij wie er in dit beeld een voet neerkwam. */
    stappers: stappers as readonly Winkelmens[],
    ververs(sec: number, oog: Plaats, speler: Plaats) {
      let iemand = false;
      stappers.length = 0;
      erWas.forEach((was, i) => {
        const mens = wie(i);
        iemand ||= mens !== null;
        if (mens || was) {
          // Wie weg is laat alles meteen los.
          handen[i]!.ververs(mens ? sec : Infinity);
          figuren.houd(i, handen[i]!.ding());
          const toon = mens && ziet(i, mens) && !staatVoorHetBeeld(oog, speler, mens.houding);
          figuren.zet(i, toon ? hoeStaat(mens, draagt(i)) : VER_WEG, sec);
          if (toon && figuren.landt(i)) stappers.push(mens);
        }
        erWas[i] = mens !== null;
      });
      figuren.groep.visible = iemand;
      if (iemand) figuren.klaar(oog);
    },
    opruimen() {
      for (const hand of handen) hand.opruimen();
      figuren.opruimen();
    },
  };
}

export type Mensenbeeld = ReturnType<typeof maakMensenbeeld> extends Werk<infer T> ? T : never;
