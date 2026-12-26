import type { Uiterlijk } from '../uiterlijk';

/** Hoe iemand van nature staat en loopt. Klein per onderdeel, maar samen herken je er iemand aan. */
export interface Aard {
  /** Lengte van de pas ten opzichte van gemiddeld: kort en vlug, of lang en rustig. */
  pas: number;
  /** Rug voorover (-) of juist rechtop (+), in radialen. Het hoofd blijft recht vooruit kijken. */
  rug: number;
  /** Schouders opgetrokken (+) of ontspannen (-), in meters. */
  schouders: number;
  /** Hoe ver de armen meezwaaien, hoe veerkrachtig de stap is, en hoeveel de heupen wiegen; 1 is gewoon. */
  zwaai: number;
  veer: number;
  wieg: number;
  /** Tenen naar buiten in radialen, en voeten verder uit elkaar in meters. */
  tenen: number;
  spoor: number;
  /** Hoe krom de ellebogen hangen, in radialen erbij. */
  elleboog: number;
  /** Hoe vrij de voeten zijn: 1 op een vlakke vloer, 0 op een trap. */
  vrij: number;
}

export const GEWOON: Aard = { pas: 1, rug: 0, schouders: 0, zwaai: 1, veer: 1, wieg: 1, tenen: 0, spoor: 0, elleboog: 0, vrij: 1 };

const nu: Aard = { ...GEWOON };
/** Op een trap zet iedereen zijn voeten netjes neer: hoe kleiner `w`, hoe gewoner. Geldt tot de volgende aanroep. */
export function matig(aard: Aard, w: number): Aard {
  nu.pas = 1 + (aard.pas - 1) * w;
  nu.rug = aard.rug;
  nu.schouders = aard.schouders;
  nu.zwaai = aard.zwaai;
  nu.veer = 1 + (aard.veer - 1) * w;
  nu.wieg = 1 + (aard.wieg - 1) * w;
  nu.tenen = aard.tenen * w;
  nu.spoor = aard.spoor * w;
  nu.elleboog = aard.elleboog;
  nu.vrij = w;
  return nu;
}

/** Bij hetzelfde getal hoort altijd dezelfde aard. */
export function maakAard(eigen: number): Aard {
  const deel = (nr: number) => {
    const x = Math.sin((eigen + 1.7) * (nr * 78.233 + 12.99)) * 43758.5453;
    return x - Math.floor(x);
  };
  const tussen = (nr: number, van: number, tot: number) => van + deel(nr) * (tot - van);
  return {
    pas: tussen(1, 0.93, 1.06),
    rug: tussen(2, -0.11, 0.05),
    schouders: tussen(3, -0.012, 0.012),
    zwaai: tussen(4, 0.55, 1.4),
    veer: tussen(5, 0.6, 1.5),
    wieg: tussen(6, 0.5, 1.7),
    tenen: tussen(7, -0.05, 0.17),
    spoor: tussen(8, -0.008, 0.022),
    elleboog: tussen(9, -0.08, 0.3),
    vrij: 1,
  };
}

const TEMPO: Record<Uiterlijk['lijf']['leeftijd'], number> = { kind: 1.15, tiener: 1.36, volwassen: 1.38, oud: 1.02 };

/**
 * Hoe hard iemand uit zichzelf wandelt, in meters per seconde. Lange benen gaan harder, een koffer of stok remt.
 * `haast` loopt van -1 (slenteren) naar 1 (doorstappen).
 */
export function looptempo({ lijf, accessoires }: Uiterlijk, haast = 0): number {
  const benen = Math.sqrt(lijf.lengte / (lijf.leeftijd === 'kind' ? 1.28 : 1.75));
  const last = (accessoires.koffer ? 0.93 : 1) * (accessoires.stok ? 0.85 : 1) * (1 - 0.12 * Math.max(0, lijf.bouw - 0.5));
  return TEMPO[lijf.leeftijd] * benen * last * (1 + 0.2 * haast);
}
