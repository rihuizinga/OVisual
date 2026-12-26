import type { Bouwplaats } from '../../basis/bouwplaats';
import type { Deurwerk } from '../../bewegend/deuren';
import { balustrade } from '../../onderdelen/hek';
import { bouwPoortrij } from '../../poortjes/rij';
import { maakPandmaat } from '../../winkels/pand';
import { snijPaden } from '../hal/snijPaden';
import type { Halplan } from '../halplan';
import { metTreden, trapvloer, type Kaarttrap } from '../trappen';
import type { Vlakvraag } from '../vlakvraag';
import type { Voorhal } from './voorhallen';

const OPSTAP_M = 3.2;
/** Zo ver ligt de bovenste tree voorbij de achtermuur, op het perron. */
const OP_PERRON_M = 0.5;
/** Twee smalle poortjes en een breed: samen net zo breed als de tunnel, met glas ernaast. */
const DOORGANGEN = [[-1.65, -0.65], [-0.65, 0.35], [0.35, 1.65]] as const;
const TUNNEL_M = 2.05;

/** De hal op straathoogte. Hij komt in de plaats van de voorlopige vloer waarmee we de samenhang bepaalden. */
export function maakVoorhal({ vloeren }: Bouwplaats, { hal: { v, u } }: Voorhal): Halplan {
  vloeren.splice(vloeren.findIndex(({ id }) => id === 'hal'), 1);
  return { y: 0, v, u };
}

/** Een paar treden van de hal naar het perron ernaast. Dat hoogteverschil is er bij ons; hoe het echt is weten we niet. */
export function legOpstap(plaats: Bouwplaats, { hal, opstapU: u }: Voorhal, perronY: number): Kaarttrap {
  const boven = hal.v[1] + OP_PERRON_M;
  const trap: Kaarttrap = {
    id: 'trap:opstap', punten: [[boven, u], [boven - OPSTAP_M, u]], loop: [[0, perronY], [OPSTAP_M, 0]], breed: 3, geschat: true,
  };
  plaats.vloeren.push(metTreden(trapvloer(trap, plaats.stelsel), trap, plaats.stelsel));
  return trap;
}

/** Poortjes in de tunnel, zodat je ook van de andere kant alleen met inchecken binnenkomt. */
export function zetTunnelpoort(plaats: Bouwplaats, deurwerk: Deurwerk, vraag: Vlakvraag, { tunnelpoort }: Voorhal) {
  if (!tunnelpoort) return;
  const { v, u } = tunnelpoort;
  const gang = vraag.op(plaats.stelsel.naarWereld(v, u)).find(({ soort }) => soort === 'gang');
  if (!gang) return;
  const y = gang.hoogte(...plaats.stelsel.naarWereld(v, u));
  const { op } = maakPandmaat(plaats, { ...tunnelpoort, y, laag: 'boven', breed: 0, diep: 0, hoog: 0, vloer: gang.id });
  const vloeren = bouwPoortrij(plaats, deurwerk, { ...tunnelpoort, id: 'poortje-tunnel', y, doorgangen: DOORGANGEN, vloer: gang.id });
  for (const vlak of vloeren) snijPaden(plaats, vraag, vlak, y);
  for (const kant of [-1, 1]) balustrade(plaats, [op(0, kant * 1.7), op(0, kant * TUNNEL_M)], y);
}
