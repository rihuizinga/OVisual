import * as THREE from 'three';
import type { Punt } from '../../spoor/spoorpad';
import type { Vloer } from '../../wereld/typen';
import type { Bouwplaats } from '../basis/bouwplaats';
import { lengteas } from '../vorm';
import type { Kaartperron, Stationskaart } from './meetKaart';
import type { Genomen } from './neemVloeren';
import type { Kaarttrap } from './trappen';
import type { Vlakvraag } from './vlakvraag';

const WACHT_M = 25;
/** Zoveel vrije vloer heeft iemand die wacht om zich heen. */
const RUIM_M = 0.9;
/** Zo ver kijken we rond het station naar een straat waar je binnenkomt. */
const INGANG_M = 160;
const VOOR_TRAP_M = 0.9;

const graden = (van: Punt, naar: Punt) => THREE.MathUtils.radToDeg(Math.atan2(naar[0] - van[0], -(naar[1] - van[1])));

/** Staat er rondom vloer, zonder trap vlak boven of onder je? */
export function isRuim(vraag: Vlakvraag, [x, z]: Punt, y: number): boolean {
  return Array.from({ length: 8 }, (_, i) => (i / 8) * Math.PI * 2).every((hoek) => {
    const punt: Punt = [x + Math.cos(hoek) * RUIM_M, z + Math.sin(hoek) * RUIM_M];
    const trap = vraag.op(punt).some((vloer) => vloer.soort === 'trap' && Math.abs(vloer.hoogte(...punt) - y) < 2.2);
    return vraag.bij(punt, y) !== null && !trap;
  });
}

/** Plekken op de middellijn van het perron waar niets in de weg ligt. */
function wachtplekken(plaats: Bouwplaats, vraag: Vlakvraag, { id, vloer, sporen }: Kaartperron) {
  const vlak = vloer.vlak.map(plaats.stelsel.naarLokaal);
  const { midden, richting, half } = lengteas(vlak);
  const aantal = Math.floor(half / WACHT_M);
  for (let i = -aantal; i <= aantal; i++) {
    const [v, u]: Punt = [midden[0] + richting[0] * i * WACHT_M, midden[1] + richting[1] * i * WACHT_M];
    const plek = plaats.stelsel.naarWereld(v, u);
    const y = vloer.hoogte(...plek);
    if (!vraag.op(plek).some((hier) => hier.id === id) || !isRuim(vraag, plek, y)) continue;
    plaats.plek({ id: `wacht-${id}-${i}`, soort: 'wachtplek', v, u, y, graden: i % 2 === 0 ? 90 : 270, sporen, vloer: id });
  }
}

function trapplekken(plaats: Bouwplaats, vraag: Vlakvraag, kaart: Stationskaart, { id, punten, loop, geschat }: Kaarttrap) {
  const einden = [
    { eind: 'boven', rand: punten[0]!, binnen: punten[1]!, y: loop[0]![1] },
    { eind: 'onder', rand: punten.at(-1)!, binnen: punten.at(-2)!, y: loop.at(-1)![1] },
  ] as const;
  for (const { eind, rand, binnen, y } of einden) {
    const ver = Math.hypot(rand[0] - binnen[0], rand[1] - binnen[1]);
    const op = (k: number) => rand[k]! + ((rand[k]! - binnen[k]!) / ver) * VOOR_TRAP_M;
    const [v, u] = [op(0), op(1)];
    const vloer = vraag.bij(plaats.stelsel.naarWereld(v, u), y);
    if (!vloer) continue;
    const sporen = kaart.perrons.find((perron) => perron.id === vloer.id)?.sporen ?? [];
    plaats.plek({
      id: `${id}-${eind}`, soort: 'trap', eind, v, u, y: vloer.hoogte(...plaats.stelsel.naarWereld(v, u)), sporen, vloer: vloer.id,
      graden: graden([v, u], rand), ...(geschat && { geschat }),
    });
  }
}

/** Een echte straat gaat voor een pad naast het spoor. */
const rang = ({ vloer, plek }: { vloer: Vloer; plek: Punt }) => Math.hypot(...plek) + (vloer.soort === 'straat' ? 0 : INGANG_M);

/** Straat, of een pad op straathoogte dat vlak langs het perron loopt. */
const isBuiten = ({ soort, vlak, hoogte }: Vloer) => soort === 'straat'
  || (soort === 'gang' && vlak.every((punt) => Math.abs(hoogte(...punt)) < 0.05));

/** Straten waar je van een perron naartoe kunt, de beste eerst. */
function vindStraten(plaats: Bouwplaats, bereikbaar: ReadonlySet<string>) {
  return plaats.vloeren
    .filter((vloer) => bereikbaar.has(vloer.id) && isBuiten(vloer))
    .map((vloer) => ({ vloer, plek: lengteas(vloer.vlak).midden }))
    .filter(({ plek }) => Math.hypot(...plek) < INGANG_M)
    .toSorted((a, b) => rang(a) - rang(b));
}

/** Aan elke kant van de sporen de dichtstbijzijnde straat. */
function vindIngangen(plaats: Bouwplaats, bereikbaar: ReadonlySet<string>) {
  const straten = vindStraten(plaats, bereikbaar);
  return ([-1, 1] as const).flatMap((kant) => {
    const straat = straten.find(({ plek }) => plaats.stelsel.naarLokaal(plek)[0] * kant > 0);
    return straat ? [{ kant, ...straat }] : [];
  });
}

/** Alle vloeren waar je zonder trap of lift van een ingang komt. */
export function vindBuiten(plaats: Bouwplaats, { bereikbaar, gelijkvloers }: Genomen): Set<string> {
  const ingangen = vindIngangen(plaats, bereikbaar).map(({ vloer }) => vloer.id);
  return new Set(gelijkvloers.filter((groep) => ingangen.some((id) => groep.has(id))).flatMap((groep) => [...groep]));
}

/** Waarom je hier nog niet kunt rondlopen, of null als het wel kan. Een station dat doodloopt laten we liever niet zien. */
export function looptDood(plaats: Bouwplaats, { perrons }: Stationskaart, { los, bereikbaar }: Genomen): string | null {
  const echt = perrons.filter(({ klein }) => !klein);
  if (los.length > 0 && echt.length - los.length < 2) return 'De kaart kent geen weg tussen de perrons.';
  return vindStraten(plaats, bereikbaar).length === 0 ? 'De kaart kent geen weg van de perrons naar buiten.' : null;
}

/** Vaste plekken voor reizigers: wachten op elk perron, voor en na elke trap, en waar je van de straat komt. */
export function zetPlekken(
  plaats: Bouwplaats,
  vraag: Vlakvraag,
  kaart: Stationskaart,
  { trappen, bereikbaar, los }: Genomen,
  ingericht: ReadonlySet<string>,
) {
  for (const perron of kaart.perrons) {
    if (!perron.klein && !los.includes(perron.id) && !ingericht.has(perron.id)) wachtplekken(plaats, vraag, perron);
  }
  for (const trap of trappen) trapplekken(plaats, vraag, kaart, trap);
  for (const { kant, vloer, plek } of vindIngangen(plaats, bereikbaar)) {
    const [v, u] = plaats.stelsel.naarLokaal(plek);
    const y = vloer.hoogte(...plek);
    plaats.plek({ id: `ingang-${kant < 0 ? 'a' : 'b'}`, soort: 'ingang', v, u, y, graden: kant > 0 ? 270 : 90, vloer: vloer.id });
  }
}
