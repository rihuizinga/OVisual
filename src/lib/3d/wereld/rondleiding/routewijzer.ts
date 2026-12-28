import type { Punt } from '../../spoor/spoorpad';
import type { Tocht } from '../plaats/verreweg';
import type { Plaats } from '../typen';

/** Zo ver naast de weg zoeken we een nieuwe. */
const NAAST_M = 8;
/** Is er nog zoveel van het precieze stuk over, dan vragen we het volgende. */
const VERDER_M = 60;
/** Zo ver kijken we langs de lijn terug en vooruit om te zien waar je bent. */
const [TERUG_M, VOORUIT_M] = [15, 45];
/** Vonden we niets, of liep je er net naast, dan wachten we even voor we weer zoeken. */
const [OPNIEUW_S, NIETS_S] = [1, 6];

interface Opzet {
  zoek: (van: Plaats, naar: Plaats) => Promise<Tocht | null>;
}

interface Lijn {
  punten: Plaats[];
  /** Hoeveel meter elk punt van het begin ligt. */
  meters: number[];
  verder: Tocht['verder'];
  rest: readonly Punt[];
}

const plat = (a: Pick<Plaats, 'x' | 'z'>, b: Pick<Plaats, 'x' | 'z'>) => Math.hypot(a.x - b.x, a.z - b.z);

function plak(lijn: Lijn, { route, verder, rest = [] }: Tocht) {
  for (const punt of route) {
    const vorige = lijn.punten.at(-1);
    const stuk = vorige ? plat(vorige, punt) : 0;
    if (vorige && stuk < 0.05 && Math.abs(vorige.y - punt.y) < 0.05) continue;
    lijn.meters.push((lijn.meters.at(-1) ?? 0) + stuk);
    lijn.punten.push(punt);
  }
  Object.assign(lijn, { verder, rest });
}

/** De plek op zoveel meter van het begin. */
export function plekOp({ punten, meters }: Pick<Lijn, 'punten' | 'meters'>, op: number): { plek: Plaats; volgende: number } {
  const volgende = meters.findIndex((meter) => meter > op);
  if (volgende <= 0) return { plek: volgende === 0 ? punten[0]! : punten.at(-1)!, volgende: volgende === 0 ? 0 : punten.length };
  const [a, b] = [punten[volgende - 1]!, punten[volgende]!];
  const deel = (op - meters[volgende - 1]!) / (meters[volgende]! - meters[volgende - 1]!);
  return { plek: { x: a.x + (b.x - a.x) * deel, y: a.y + (b.y - a.y) * deel, z: a.z + (b.z - a.z) * deel }, volgende };
}

/** Waar je op de lijn bent, en hoe ver ernaast. */
function meet({ punten, meters }: Lijn, ik: Plaats, was: number): { op: number; naast: number } {
  let beste = { op: was, naast: Infinity };
  for (let i = 1; i < punten.length; i++) {
    if (meters[i]! < was - TERUG_M || meters[i - 1]! > was + VOORUIT_M) continue;
    const [a, b, lang] = [punten[i - 1]!, punten[i]!, meters[i]! - meters[i - 1]!];
    const langs = lang ? ((ik.x - a.x) * (b.x - a.x) + (ik.z - a.z) * (b.z - a.z)) / lang : 0;
    const stuk = Math.min(lang, Math.max(0, langs));
    const deel = lang ? stuk / lang : 0;
    const naast = plat(ik, { x: a.x + (b.x - a.x) * deel, z: a.z + (b.z - a.z) * deel });
    if (naast < beste.naast) beste = { op: meters[i - 1]! + stuk, naast };
  }
  return beste;
}

/** Eén zoektocht tegelijk; komt er een nieuwe, dan telt de vorige niet meer. */
function maakVrager() {
  let [beurt, zoekt] = [0, false];
  return {
    zoekt: () => zoekt,
    vergeet: () => void [beurt++, (zoekt = false)],
    vraag(ophalen: () => Promise<Tocht | null>, bij: (tocht: Tocht | null) => void) {
      const mijn = ++beurt;
      zoekt = true;
      const klaar = (tocht: Tocht | null) => {
        if (mijn !== beurt) return;
        zoekt = false;
        bij(tocht);
      };
      ophalen().then(klaar, () => klaar(null));
    },
  };
}

/** Houdt de weg van jou naar één doel bij, ook als je zelf een andere straat in loopt. Verzint nooit een weg: alleen wat gevonden is. */
export function maakRoutewijzer({ zoek }: Opzet) {
  const { vraag, zoekt, vergeet: vergeetVraag } = maakVrager();
  let [lijn, doel]: [Lijn | null, Plaats | null] = [null, null];
  let [op, wacht] = [0, 0];

  function begin(ik: Plaats, naar: Plaats) {
    vraag(() => zoek(ik, naar), (tocht) => {
      wacht = tocht ? OPNIEUW_S : NIETS_S;
      lijn = null;
      if (!tocht) return;
      lijn = { punten: [], meters: [], verder: null, rest: [] };
      plak(lijn, { ...tocht, route: [ik, ...tocht.route] });
      op = 0;
    });
  }
  function haalVerder(nu: Lijn) {
    const { verder } = nu;
    nu.verder = null;
    vraag(verder!, (tocht) => {
      if (tocht) plak(nu, tocht);
      else [lijn, wacht] = [null, OPNIEUW_S];
    });
  }
  function vergeet() {
    vergeetVraag();
    [lijn, doel, wacht] = [null, null, 0];
  }

  return {
    vergeet,
    /** Elk beeld dat je loopt. */
    ververs(sec: number, ik: Plaats, naar: Plaats) {
      if (doel !== naar) {
        vergeet();
        doel = naar;
      }
      wacht -= sec;
      if (lijn) {
        const nu = meet(lijn, ik, op);
        op = nu.op;
        if (nu.naast > NAAST_M && !zoekt() && wacht <= 0) return begin(ik, naar);
        if (lijn.verder && !zoekt() && lijn.meters.at(-1)! - op < VERDER_M) haalVerder(lijn);
      } else if (!zoekt() && wacht <= 0) begin(ik, naar);
    },
    /** De precieze weg vanaf het begin, en hoe ver je daarop bent. */
    nu: () => ({ lijn, op }),
    /** Wat er nog voor je ligt, tot aan het doel: het eerste stuk precies, daarna de grote lijn. */
    vooruit(): Pick<Plaats, 'x' | 'z'>[] {
      if (!lijn) return [];
      const { plek, volgende } = plekOp(lijn, op);
      return [plek, ...lijn.punten.slice(volgende), ...lijn.rest.map(([x, z]) => ({ x, z }))];
    },
  };
}

export type Routewijzer = ReturnType<typeof maakRoutewijzer>;
