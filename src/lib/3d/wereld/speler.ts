import type { Drukte, Lift, Poorten } from '../navigatie';
import { maakMeeschuif, schuifStoel, type Meeschuif } from './meeschuif';
import { maakBenen } from './benen';
import type { Stuur } from './bediening';
import type { Stuurwijze } from './roer';
import type { Gebaar, Houding, Loopwensen, Navigatie, Plaats, Stand, Zitplek } from './typen';
import { vlieg } from './vlieg';
import { vlieghoogte } from './zoom';

export type Bezigheid = 'lopen' | 'vliegen' | 'zitten';

export interface Spelerwereld {
  navigatie: Navigatie;
  /** Waar je hier veilig kunt neerkomen; null als er niets bekend is, dan blijf je zweven. */
  landing: (plek: Plaats) => Plaats | null;
  /** Zo laag kun je hier blijven zweven. */
  zweefhoogte: number;
  /** Staat hier een gebouw? Vliegend ga je eroverheen. Weten we het niet, dan houd je gewoon je hoogte. */
  dicht?: (x: number, y: number, z: number) => boolean;
  liften?: readonly Lift[];
  /** Mensen om je heen, om niet doorheen te lopen. */
  drukte?: Drukte;
  /** Regelt inchecken op een route. */
  poorten?: Poorten;
  /** Mag je hier zelf naartoe stappen? Nee bij een poortje dat voor een ander openstaat. */
  magStap?: (van: Plaats, naar: Plaats) => boolean;
}

function gebaarBij(bezig: Bezigheid, snelheid: number): Gebaar {
  if (bezig !== 'lopen') return bezig;
  return snelheid > 2.4 ? 'rennen' : snelheid > 0.1 ? 'lopen' : 'staan';
}

/** Jouw personage: loopt over vloeren, volgt een route, vliegt en zit. Weet niets van beeld of camera. */
export function maakSpeler(begin: Stand) {
  const benen = maakBenen(begin);
  let bezig: Bezigheid = 'lopen';
  let stoel: Zitplek | null = null;
  /** Waar je opstaat. */
  let naast: Plaats | null = null;

  return {
    stand: (): Stand => benen.stand(),
    bezig: () => bezig,
    route: benen.route,
    onderweg: benen.onderweg,
    isLoper: benen.isLoper,
    /** Zit je in een rolstoel? */
    rijdt: benen.rijdt,
    stuurwijze: (): Stuurwijze => (bezig === 'vliegen' ? 'lucht' : benen.rijdt() ? 'stoel' : 'voet'),
    zetRolstoel: benen.zetRolstoel,
    stop: benen.stop,
    volg(nieuw: readonly Plaats[], wensen?: Loopwensen) {
      if (bezig === 'lopen') benen.volg(nieuw, wensen);
    },
    /** Draait in stilstand vloeiend naar iets toe; de camera draait mee. */
    kijkNaar: benen.kijkNaar,
    /** Draait meteen een stukje, zoals met een veeg. Op een route kijk je alleen even opzij. */
    draai(hoek: number) {
      if (bezig === 'lopen') benen.draai(hoek);
    },
    verplaats(nieuw: Stand) {
      benen.zet(nieuw);
      [stoel, bezig] = [null, bezig === 'vliegen' ? 'vliegen' : 'lopen'];
    },
    gaZitten(plek: Zitplek) {
      naast = { ...benen.stand() };
      benen.zet(benen.stand());
      [stoel, bezig] = [plek, 'zitten'];
    },
    /** Staat op naast de stoel; zonder plek waar je vandaan kwam. */
    staOp(waar: Plaats | null = naast) {
      if (!stoel || !waar) return;
      benen.zet({ x: waar.x, y: waar.y, z: waar.z, hoek: benen.stand().hoek });
      [stoel, bezig] = [null, 'lopen'];
    },
    /** De trein neemt je mee, zittend, lopend of staand: je staat nu op `plaats` en bent `draai` gedraaid. */
    gaMee(plaats: Plaats, draai: number): Meeschuif {
      const mee = maakMeeschuif(benen.stand(), plaats, draai);
      stoel = stoel && schuifStoel(stoel, mee);
      naast = naast && mee({ x: naast.x, y: naast.y, z: naast.z });
      benen.schuif(mee, draai);
      return mee;
    },
    stoel: () => stoel,
    ververs(sec: number, stuur: Stuur, kijkhoek: number, zoom: number, wereld: Spelerwereld): Houding {
      const hoogte = vlieghoogte(zoom);
      if (hoogte > 0 && bezig !== 'vliegen') [bezig, stoel] = ['vliegen', null];
      if (bezig === 'vliegen') {
        const na = vlieg(benen.stand(), { sec, stuur, kijkhoek, hoogte }, wereld);
        benen.zet(na.stand, na.snelheid);
        if (na.geland) bezig = 'lopen';
      } else if (bezig === 'lopen') benen.loop(sec, stuur, kijkhoek, wereld);
      if (stoel) benen.zet({ x: stoel.x, y: stoel.y, z: stoel.z, hoek: stoel.hoek });
      const houding: Houding = { ...benen.stand(), gebaar: gebaarBij(bezig, benen.snelheid()), snelheid: benen.snelheid() };
      if (bezig === 'lopen' && benen.koers() !== undefined) houding.koers = benen.koers()!;
      if (stoel?.zitvlak) houding.zitvlak = stoel.zitvlak;
      return houding;
    },
  };
}

export type Speler = ReturnType<typeof maakSpeler>;
