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

/** Zo ver kijken we langs de weg vooruit om een bocht af te snijden. */
const KNIP_M = 24;

interface Opzet {
  /** Kun je hier in een rechte lijn heen lopen? Dan gaan we niet langs elke hoek van de kaart. */
  recht?: (van: Plaats, naar: Plaats) => boolean;
  zoek: (van: Plaats, naar: Plaats) => Promise<Tocht | null>;
  /** Zo ver naast de weg zoeken we een nieuwe. */
  naast?: number;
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

/** Haalt vanaf `van` de slingers uit de weg: van elk punt recht naar het verste punt waar je zo heen kunt lopen. */
function trekRecht(lijn: Lijn, van: number, recht: NonNullable<Opzet['recht']>) {
  const punten = lijn.punten.slice(0, van + 1);
  for (let hier = van; hier < lijn.punten.length - 1;) {
    let verste = hier + 1;
    const af = (i: number) => lijn.meters[i]! - lijn.meters[hier]!;
    for (let i = hier + 2; i < lijn.punten.length && af(i) <= KNIP_M; i++) {
      if (recht(lijn.punten[hier]!, lijn.punten[i]!)) verste = i;
    }
    punten.push(lijn.punten[verste]!);
    hier = verste;
  }
  const meters = lijn.meters.slice(0, van + 1);
  for (let i = van + 1; i < punten.length; i++) meters.push((meters[i - 1] ?? 0) + (i > 0 ? plat(punten[i - 1]!, punten[i]!) : 0));
  Object.assign(lijn, { punten, meters });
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

/** De weg vanaf je voeten: recht naar het verste punt waar je zo heen kunt, en dan verder over de lijn. */
function snijAf({ punten, meters }: Lijn, op: number, ik: Plaats, recht: NonNullable<Opzet['recht']>) {
  let verste = -1;
  for (let i = plekOp({ punten, meters }, op).volgende; i < punten.length && meters[i]! - op <= KNIP_M; i++) {
    if (recht(ik, punten[i]!)) verste = i;
  }
  if (verste < 0) return { punten, meters, op };
  // Geteld vanaf de vaste lijn, zodat de pijlen op hun plek op straat blijven.
  const begin = meters[verste]! - plat(ik, punten[verste]!);
  return { punten: [ik, ...punten.slice(verste)], meters: [begin, ...meters.slice(verste)], op: begin };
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
export function maakRoutewijzer({ zoek, recht = () => false, naast: naastM = NAAST_M }: Opzet) {
  const { vraag, zoekt, vergeet: vergeetVraag } = maakVrager();
  let [lijn, doel]: [Lijn | null, Plaats | null] = [null, null];
  let [op, wacht] = [0, 0];
  /** De weg vanaf waar je nu echt staat, dus niet vanaf de stoep ernaast. */
  let nu: ReturnType<typeof snijAf> | null = null;

  function begin(ik: Plaats, naar: Plaats) {
    vraag(() => zoek(ik, naar), (tocht) => {
      wacht = tocht ? OPNIEUW_S : NIETS_S;
      lijn = null;
      if (!tocht) return;
      lijn = { punten: [], meters: [], verder: null, rest: [] };
      plak(lijn, { ...tocht, route: [ik, ...tocht.route] });
      trekRecht(lijn, 0, recht);
      op = 0;
    });
  }
  function haalVerder(van: Lijn) {
    const { verder } = van;
    van.verder = null;
    vraag(verder!, (tocht) => {
      if (!tocht) return void ([lijn, wacht] = [null, OPNIEUW_S]);
      plak(van, tocht);
      // Ook de knik waar twee stukken aan elkaar zitten.
      trekRecht(van, Math.min(plekOp(van, op).volgende, van.punten.length - 1), recht);
    });
  }
  function vergeet() {
    vergeetVraag();
    [lijn, doel, wacht, nu] = [null, null, 0, null];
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
        const { op: hier, naast } = meet(lijn, ik, op);
        op = hier;
        nu = snijAf(lijn, op, ik, recht);
        if (naast > naastM && !zoekt() && wacht <= 0) return begin(ik, naar);
        if (lijn.verder && !zoekt() && lijn.meters.at(-1)! - op < VERDER_M) haalVerder(lijn);
      } else {
        nu = null;
        if (!zoekt() && wacht <= 0) begin(ik, naar);
      }
    },
    /** De precieze weg vanaf het begin, en hoe ver je daarop bent. */
    nu: (): { lijn: Pick<Lijn, 'punten' | 'meters'> | null; op: number } => ({ lijn: nu, op: nu?.op ?? 0 }),
    /** Zoveel meter verder op de weg; null als er nog geen weg is. */
    verderop: (meters: number): Plaats | null => nu && plekOp(nu, nu.op + meters).plek,
    /** Wat er nog voor je ligt, tot aan het doel: het eerste stuk precies, daarna de grote lijn. */
    vooruit(): Pick<Plaats, 'x' | 'z'>[] {
      if (!lijn || !nu) return [];
      const { plek, volgende } = plekOp(nu, nu.op);
      return [plek, ...nu.punten.slice(volgende), ...lijn.rest.map(([x, z]) => ({ x, z }))];
    },
  };
}

export type Routewijzer = ReturnType<typeof maakRoutewijzer>;
