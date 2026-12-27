import type { Toeval } from '@/lib/rekenen/toeval';
import type { RustigeNavigatie } from '../../navigatie';
import type { Stationsplek, Stationswereld } from '../../station/typen';
import type { Navigatie, Plaats } from '../../wereld/typen';
import { kiesGewogen } from './meten';
import { BUITEN, GEMEENTE, type Gebied } from '../typen';

/** Een trap of roltrap, in de richting waarin je hem mag nemen. */
interface Verbinding {
  van: Gebied;
  naar: Gebied;
  begin: Stationsplek;
  eind: Stationsplek;
  roltrap: boolean;
}

/** Iedereen houdt rechts; op een roltrap is er minder ruimte. */
const RECHTS_M = { trap: 0.45, roltrap: 0.2 };
/** Wie recht voor een trap begint, stapt niet per ongeluk op die ernaast. */
const AANLOOP_M = 0.7;
const [MEESTE_TRAPPEN, ROLTRAP_VOORKEUR] = [3, 2.2];
/** Alleen verder zoeken als er genoeg gangbare wegen zijn, scheelt een verre omweg. */
const OMWEG_MACHT = 3;

/** De meesten nemen de trap of roltrap; de lift is voor wie hem nodig heeft. */
const ZONDER_LIFT = { zonderTrappen: false, zonderLiften: true, metKaart: true };

const ver = (a: Plaats, b: Plaats) => Math.hypot(a.x - b.x, a.z - b.z);

/** Wie op een trein wacht, gaat niet in de publiekshal van de gemeente zitten: de trap daarheen telt niet mee. */
const NIET_VOOR_REIZIGERS: readonly Gebied[] = ['bordes-gemeente'];

/** Alle trappen en roltrappen, met op een roltrap alleen de kant op waarin hij draait. */
function leesVerbindingen({ plekken, vloeren }: Pick<Stationswereld, 'plekken' | 'vloeren'>): Verbinding[] {
  const trappen = plekken.filter(({ soort, eind, vloer }) =>
    (soort === 'trap' || soort === 'roltrap') && eind === 'boven' && !NIET_VOOR_REIZIGERS.includes(vloer));
  return trappen.flatMap((boven) => {
    const naam = boven.id.replace(/-boven$/, '');
    const onder = plekken.find(({ id }) => id === `${naam}-onder`);
    if (!onder) return [];
    const stroom = vloeren.find(({ id }) => id === naam)?.stroom;
    const omlaag = stroom ? stroom[0] * (onder.x - boven.x) + stroom[1] * (onder.z - boven.z) : 0;
    const kant = (begin: Stationsplek, eind: Stationsplek): Verbinding =>
      ({ van: begin.vloer, naar: eind.vloer, begin, eind, roltrap: boven.soort === 'roltrap' });
    return [...(omlaag >= 0 ? [kant(boven, onder)] : []), ...(omlaag <= 0 ? [kant(onder, boven)] : [])];
  });
}

/** Alle manieren om van het ene deel van het station in het andere te komen, zonder twee keer op dezelfde vloer te zijn. */
function zoekKetens(lijst: readonly Verbinding[], van: Gebied, naar: Gebied, al: readonly Verbinding[] = []): Verbinding[][] {
  if (van === naar) return [[...al]];
  if (al.length === MEESTE_TRAPPEN) return [];
  return lijst
    .filter((een) => een.van === van && !al.some((eerder) => eerder.van === een.naar))
    .flatMap((een) => zoekKetens(lijst, een.naar, naar, [...al, een]));
}

/** Drie punten: recht voor de trap, en dan het begin en het eind, rechts van het midden. */
function opTrap({ begin, eind, roltrap }: Verbinding): Plaats[] {
  const lang = ver(begin, eind) || 1;
  const opzij = roltrap ? RECHTS_M.roltrap : RECHTS_M.trap;
  const [rx, rz] = [(-(eind.z - begin.z) / lang) * opzij, ((eind.x - begin.x) / lang) * opzij];
  const rechts = ({ x, y, z }: Plaats) => ({ x: x + rx, y, z: z + rz });
  const ervoor = { x: begin.x - ((eind.x - begin.x) / lang) * AANLOOP_M, y: begin.y, z: begin.z - ((eind.z - begin.z) / lang) * AANLOOP_M };
  return [rechts(ervoor), rechts(begin), rechts(eind)];
}

/** Doet klussen na elkaar. */
function maakEenVoorEen() {
  const klussen: (() => Promise<void>)[] = [];
  let bezig = false;
  async function werk() {
    bezig = true;
    for (let klus = klussen.shift(); klus; klus = klussen.shift()) await klus();
    bezig = false;
  }
  return (klus: () => Promise<void>) => {
    klussen.push(klus);
    if (!bezig) void werk();
  };
}

/** Zegt op welk deel van het station een plek ligt. */
function maakGebiedzoeker(vloeren: readonly (readonly [Gebied, number])[], navigatie: Navigatie) {
  return (plek: Plaats): Gebied | null => {
    const vloer = navigatie.vloerBij(plek);
    if (!vloer) return null;
    if (vloer.soort === 'straat') return BUITEN;
    if (vloer.id === GEMEENTE || vloeren.some(([id]) => id === vloer.id)) return vloer.id;
    return vloeren.find(([, y]) => Math.abs(y - plek.y) < 1)?.[0] ?? null;
  };
}

/** Zoekt wegen voor reizigers, één tegelijk, zodat de vraag van de speler nooit achter een hele rij aansluit. */
export function maakWegwijzer(station: Pick<Stationswereld, 'plekken' | 'vloeren'>, navigatie: RustigeNavigatie, toeval: Toeval) {
  const verbindingen = leesVerbindingen(station);
  const vloeren = [...new Map(verbindingen.flatMap(({ begin, eind }) => [begin, eind]).map((plek) => [plek.vloer, plek.y])).entries()];
  const ketens = new Map<string, Verbinding[][]>();
  const [rij, gebiedVan] = [maakEenVoorEen(), maakGebiedzoeker(vloeren, navigatie)];

  function kiesKeten(van: Plaats, naar: Plaats): Verbinding[] {
    // Buiten en de hal liggen aan elkaar: daar hoeft geen trap tussen.
    const binnen = (plek: Plaats) => {
      const gebied = gebiedVan(plek);
      return gebied === BUITEN ? (vloeren.find(([, y]) => Math.abs(y - plek.y) < 1)?.[0] ?? BUITEN) : gebied;
    };
    const [begin, eind] = [binnen(van), binnen(naar)];
    if (!begin || !eind || begin === eind) return [];
    const sleutel = `${begin}>${eind}`;
    const keuzes = ketens.get(sleutel) ?? zoekKetens(verbindingen, begin, eind);
    ketens.set(sleutel, keuzes);
    const lengte = (keten: readonly Verbinding[]) => {
      const punten = [van, ...keten.flatMap((een) => [een.begin, een.eind]), naar];
      return punten.slice(1).reduce((som, punt, i) => som + ver(punt, punten[i]!), 0);
    };
    const gewicht = (keten: readonly Verbinding[]) =>
      keten.reduce((w, { roltrap }) => w * (roltrap ? ROLTRAP_VOORKEUR : 1), 1) / lengte(keten) ** OMWEG_MACHT;
    return kiesGewogen(keuzes, gewicht, toeval) ?? [];
  }

  async function zoek(van: Plaats, naar: Plaats, metLift: boolean): Promise<Plaats[] | null> {
    if (metLift) return navigatie.vraagRoute(van, naar, { zonderTrappen: true, metKaart: true });
    const route: Plaats[] = [van];
    for (const [ervoor, begin, eind] of kiesKeten(van, naar).map(opTrap)) {
      const stuk = await navigatie.vraagRoute(route.at(-1)!, ervoor!, ZONDER_LIFT);
      if (!stuk) return navigatie.vraagRoute(van, naar, { metKaart: true });
      route.push(...stuk.slice(1), begin!, eind!);
    }
    const laatste = await navigatie.vraagRoute(route.at(-1)!, naar, ZONDER_LIFT);
    return laatste && [...route, ...laatste.slice(1)];
  }

  return {
    gebiedVan,
    vraag(van: Plaats, naar: Plaats, metLift: boolean, klaar: (route: Plaats[] | null) => void) {
      rij(async () => klaar(await zoek(van, naar, metLift).catch(() => null)));
    },
  };
}

export type Wegwijzer = ReturnType<typeof maakWegwijzer>;
