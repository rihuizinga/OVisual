import { afstandKm } from '../../src/lib/afstand.ts';
import type { Coordinaat, Loopstap, Looproute } from '../../src/services/ov/types.ts';
import type { Lijnstuk } from './looppaden.ts';
import { binnen, kruist } from './meetkunde.ts';
import type { Padnet } from './verdiepingen.ts';

export interface Halteplek extends Coordinaat {
  niveau: number;
  /** Omtrek van het perron als [lat, lng]. */
  perron: [number, number][];
}

const TRAP_FACTOR = 1.5;
const TRAP_EXTRA_M = 8;
const LIFT_EXTRA_M = 60;
const RAND_GRAAD = 0.00003;

const meters = (a: Coordinaat, b: Coordinaat) => afstandKm(a, b) * 1000;
const gelijk = (a: number, b: number) => Math.abs(a - b) < 0.5;

function opPerron(plek: Coordinaat, vlak: [number, number][]): boolean {
  return [[0, 0], [RAND_GRAAD, 0], [-RAND_GRAAD, 0], [0, RAND_GRAAD], [0, -RAND_GRAAD]].some(([a, b]) =>
    binnen({ lat: plek.lat + a!, lng: plek.lng + b! }, vlak),
  );
}

interface Stap {
  vorige: number;
  stuk: Lijnstuk;
}

/** Kortste weg van perron naar perron over de looppaden (Dijkstra). */
export function zoekLooproute(
  net: Padnet,
  van: Halteplek,
  naar: Halteplek,
  zonderTrappen: boolean,
  sporen: Coordinaat[][],
): Looproute | null {
  if (van.perron === naar.perron) {
    const afstand = Math.round(meters(van, naar));
    return { meters: afstand, stappen: [{ soort: 'lopen', richting: null, meters: afstand, punten: [van, naar].map(punt) }] };
  }
  const buren = new Map<number, Lijnstuk[]>();
  for (const stuk of net.lijnstukken) {
    if (stuk.trap ? zonderTrappen : loopOverSpoor(stuk, van.niveau, sporen)) continue;
    for (const id of [stuk.van, stuk.naar]) buren.set(id, [...(buren.get(id) ?? []), stuk]);
  }
  const bereikbaar = (plek: Halteplek) =>
    [...net.knopen].filter(([, knoop]) => gelijk(knoop.niveau, plek.niveau) && opPerron(knoop, plek.perron)).map(([id]) => id);
  const [begin, eind] = [bereikbaar(van), new Set(bereikbaar(naar))];

  const kosten = new Map(begin.map((id) => [id, meters(van, net.knopen.get(id)!)]));
  const niveaus = new Map(begin.map((id) => [id, van.niveau]));
  const via = new Map<number, Stap>();
  const open = new Set(begin);
  let beste: { id: number; kosten: number } | null = null;
  while (open.size > 0) {
    let id = -1;
    for (const kandidaat of open) if (id < 0 || kosten.get(kandidaat)! < kosten.get(id)!) id = kandidaat;
    open.delete(id);
    const tot = kosten.get(id)!;
    if (beste && tot >= beste.kosten) break;
    if (eind.has(id) && gelijk(niveaus.get(id)!, naar.niveau)) {
      const totaal = tot + meters(net.knopen.get(id)!, naar);
      if (!beste || totaal < beste.kosten) beste = { id, kosten: totaal };
    }
    for (const stuk of buren.get(id) ?? []) {
      const volgende = stuk.van === id ? stuk.naar : stuk.van;
      const lift = !stuk.trap && !gelijk(stuk.niveau!, niveaus.get(id)!);
      const extra = stuk.trap ? stuk.meters * (TRAP_FACTOR - 1) + TRAP_EXTRA_M : lift ? LIFT_EXTRA_M : 0;
      const nieuw = tot + stuk.meters + extra;
      if (nieuw >= (kosten.get(volgende) ?? Infinity)) continue;
      kosten.set(volgende, nieuw);
      niveaus.set(volgende, stuk.trap ? net.knopen.get(volgende)!.niveau : stuk.niveau!);
      via.set(volgende, { vorige: id, stuk });
      open.add(volgende);
    }
  }
  return beste && beschrijf(net, van, naar, beste.id, via);
}

/** Gelijkvloers over het spoor lopen kan niet: dan ontbreekt er een verdieping in de kaart. */
function loopOverSpoor({ niveau, punten }: Lijnstuk, perronniveau: number, sporen: Coordinaat[][]): boolean {
  return gelijk(niveau!, perronniveau) && sporen.some((spoor) => kruist(punten, spoor));
}

const punt = ({ lat, lng, niveau }: Coordinaat & { niveau: number }) => ({ lat, lng, niveau });

function richting(van: number, naar: number): Loopstap['richting'] {
  if (gelijk(van, naar)) return null;
  return naar > van ? 'omhoog' : 'omlaag';
}

function beschrijf(net: Padnet, van: Halteplek, naar: Halteplek, laatste: number, via: Map<number, Stap>): Looproute {
  const keten: { stuk: Lijnstuk; vorige: number; id: number }[] = [];
  let id = laatste;
  for (let stap = via.get(id); stap; stap = via.get(id)) {
    keten.unshift({ id, ...stap });
    id = stap.vorige;
  }
  const stappen: Loopstap[] = [{ soort: 'lopen', richting: null, meters: 0, punten: [punt(van)] }];
  let niveau = van.niveau;

  /** Plakt punten aan de lopende stap, of begint een nieuwe als het soort verandert. */
  function voegToe(soort: Loopstap['soort'], lengte: number, plekken: Coordinaat[], tot: number) {
    const begin = niveau;
    const punten = plekken.map(({ lat, lng }, i) => ({
      lat,
      lng,
      niveau: begin + ((tot - begin) * i) / Math.max(1, plekken.length - 1),
    }));
    const huidig = stappen.at(-1)!;
    if (huidig.soort === soort) {
      huidig.meters += lengte;
      huidig.punten.push(...punten);
    } else {
      stappen.push({ soort, richting: null, meters: lengte, punten });
    }
    niveau = tot;
  }

  const eerste = net.knopen.get(id)!;
  voegToe('lopen', meters(van, eerste), [eerste], van.niveau);
  for (const { stuk, vorige, id: volgende } of keten) {
    const lijn = stuk.van === vorige ? stuk.punten : [...stuk.punten].reverse();
    if (stuk.trap) {
      voegToe('trap', stuk.meters, lijn, net.knopen.get(volgende)!.niveau);
    } else {
      if (!gelijk(stuk.niveau!, niveau)) voegToe('lift', 0, [lijn[0]!, lijn[0]!], stuk.niveau!);
      voegToe('lopen', stuk.meters, lijn, stuk.niveau!);
    }
  }
  const slot = net.knopen.get(laatste)!;
  voegToe('lopen', meters(slot, naar), [slot, naar], naar.niveau);
  const klaar = stappen.map((stap): Loopstap => ({
    ...stap,
    meters: Math.round(stap.meters),
    richting: stap.soort === 'lopen' ? null : richting(stap.punten[0]!.niveau, stap.punten.at(-1)!.niveau),
  }));
  return { meters: klaar.reduce((som, stap) => som + stap.meters, 0), stappen: klaar };
}
