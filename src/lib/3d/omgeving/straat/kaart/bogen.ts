import type { Punt } from '../../../spoor/spoorpad';
import { brugbreedte, type Brugrand } from './brugranden';
import { ligtOp, type Zoeker } from './zoekGrond';

/** Zonder overkant, of bij een heel brede brug, houdt het gewelf hier op; verder zie je toch niet. */
const GEWELF_M = 8;
/** Een brug met een knik in de rand is één boog. Zo dicht liggen de stukken tegen elkaar. */
const NAAD_M = 0.05;
/** Hier kijken we onder het dek naar een pijler, en zo breed is die. Aan elke kant ervan past nog een boog. */
const [ONDER_M, STAP_M, PIJLER_M, BOOG_M] = [0.6, 0.1, [0.2, 1.2], 2.5] as const;

export interface Brugboog extends Brugrand {
  /** Zo ver loopt het gewelf onder de brug door: tot halverwege de overkant. */
  gewelf: number;
  /** De hele boog is zo lang, en dit stuk begint zo ver vanaf zijn oever. */
  heel: number;
  begint: number;
}

const lang = ({ a, b }: Brugrand) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** Knipt een lange brug bij de pijler die op de kaart in het water onder het dek staat. */
export function knipOpPijler(rand: Brugrand, zoek: Zoeker): Brugrand[] {
  const { a, b, water } = rand;
  const lengte = lang(rand);
  if (lengte < 2 * BOOG_M) return [rand];
  const [rx, rz] = [(b[0] - a[0]) / lengte, (b[1] - a[1]) / lengte];
  const op = (s: number): Punt => [a[0] + rx * s, a[1] + rz * s];
  const nat = zoek.waterBij(op(lengte / 2), lengte);
  const isDroog = (s: number) => {
    const [x, z] = op(s);
    return !nat.some(({ ringen }) => ligtOp([x + rz * ONDER_M, z - rx * ONDER_M], ringen));
  };
  let van: number | null = null;
  for (let s = BOOG_M; s < lengte - BOOG_M + PIJLER_M[1]; s += STAP_M) {
    if (isDroog(s)) van ??= s;
    else if (van !== null) {
      const goed = van > BOOG_M && s - van >= PIJLER_M[0] && s - van <= PIJLER_M[1];
      if (goed) return [{ a, b: op(van - STAP_M / 2), water }, { a: op(s - STAP_M / 2), b, water }];
      van = null;
    }
  }
  return [rand];
}

/** Bij elk stuk brugrand de boog waar het bij hoort: na een knik loopt dezelfde boog gewoon door. */
export function zoekBogen(randen: readonly Brugrand[]): Brugboog[] {
  const raakt = (p: Punt, q: Punt) => Math.hypot(p[0] - q[0], p[1] - q[1]) < NAAD_M;
  /** Alle stukken die er aan één kant op volgen; een ronde brug mag niet eindeloos rondgaan. */
  function vervolg(rand: Brugrand, volgt: (een: Brugrand, ander: Brugrand) => boolean): number {
    let [ver, nu] = [0, rand];
    for (let i = 0; i < randen.length; i++) {
      const na = randen.find((ander) => ander !== rand && ander !== nu && volgt(nu, ander));
      if (!na) break;
      ver += lang(na);
      nu = na;
    }
    return ver;
  }
  return randen.map((rand) => {
    const begint = vervolg(rand, (een, ander) => raakt(ander.b, een.a));
    return {
      ...rand, begint, heel: begint + lang(rand) + vervolg(rand, (een, ander) => raakt(ander.a, een.b)),
      gewelf: Math.min(GEWELF_M, (brugbreedte(rand, randen) ?? 2 * GEWELF_M) / 2),
    };
  });
}
