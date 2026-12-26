import * as THREE from 'three';
import type { Punt } from '../../spoor/spoorpad';
import { ligtBinnen } from '../basis/vlakzoeker';
import type { Vloer } from '../../wereld/typen';
import type { Bouwplaats } from '../basis/bouwplaats';
import { lengteas } from '../vorm';
import type { Kaartperron, Stationskaart } from './meetKaart';
import type { Genomen } from './neemVloeren';
import type { Kaarttrap } from './trappen';
import type { Vlakvraag } from './vlakvraag';

const WACHT_M = 25;
/** Zo ver kijken we rond het station naar een straat waar je binnenkomt. */
const INGANG_M = 160;
const VOOR_TRAP_M = 0.9;

const graden = (van: Punt, naar: Punt) => THREE.MathUtils.radToDeg(Math.atan2(naar[0] - van[0], -(naar[1] - van[1])));

/** Plekken op de middellijn van het perron waar niets in de weg ligt. */
function wachtplekken(plaats: Bouwplaats, { id, vloer, sporen }: Kaartperron) {
  const vlak = vloer.vlak.map(plaats.stelsel.naarLokaal);
  const { midden, richting, half } = lengteas(vlak);
  const gaten = (vloer.gaten ?? []).map((gat) => gat.map(plaats.stelsel.naarLokaal));
  const aantal = Math.floor(half / WACHT_M);
  for (let i = -aantal; i <= aantal; i++) {
    const [v, u]: Punt = [midden[0] + richting[0] * i * WACHT_M, midden[1] + richting[1] * i * WACHT_M];
    if (!ligtBinnen([v, u], vlak) || gaten.some((gat) => ligtBinnen([v, u], gat))) continue;
    const y = vloer.hoogte(...plaats.stelsel.naarWereld(v, u));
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

/** Vaste plekken voor reizigers: wachten op elk perron, voor en na elke trap, en waar je van de straat komt. */
export function zetPlekken(plaats: Bouwplaats, vraag: Vlakvraag, kaart: Stationskaart, { trappen, bereikbaar }: Genomen) {
  for (const perron of kaart.perrons) if (!perron.klein) wachtplekken(plaats, perron);
  for (const trap of trappen) trapplekken(plaats, vraag, kaart, trap);
  const straten = plaats.vloeren
    .filter((vloer) => bereikbaar.has(vloer.id) && isBuiten(vloer))
    .map((vloer) => ({ vloer, plek: lengteas(vloer.vlak).midden }))
    .filter(({ plek }) => Math.hypot(...plek) < INGANG_M)
    .toSorted((a, b) => rang(a) - rang(b));
  // Aan elke kant van de sporen de dichtstbijzijnde straat.
  for (const kant of [-1, 1]) {
    const straat = straten.find(({ plek }) => plaats.stelsel.naarLokaal(plek)[0] * kant > 0);
    if (!straat) continue;
    const [v, u] = plaats.stelsel.naarLokaal(straat.plek);
    const y = straat.vloer.hoogte(...straat.plek);
    plaats.plek({ id: `ingang-${kant < 0 ? 'a' : 'b'}`, soort: 'ingang', v, u, y, graden: kant > 0 ? 270 : 90, vloer: straat.vloer.id });
  }
}
