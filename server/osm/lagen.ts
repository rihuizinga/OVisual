import { ligtIn, type Projectie } from '../../src/lib/3d/spoor/wereld.ts';
import type { Coordinaat } from '../../src/services/ov/types.ts';
import type { Punt } from '../../src/lib/3d/spoor/spoorpad.ts';
import type { Lijnstuk } from './looppaden.ts';
import { kruisen } from './meetkunde.ts';
import type { Padnet } from './verdiepingen.ts';

export interface Pad {
  van: number;
  naar: number;
  niveau: number;
  geschat: boolean;
  lijn: Punt[];
  meters: number;
}

export interface Lagenkaart {
  perrons: Punt[][];
  treinsporen: Punt[][];
  perronniveau: number;
}

export interface Padbron {
  station: Coordinaat;
  perrons: [number, number][][];
  treinsporen: Coordinaat[][];
  perronniveau: number;
}

export const naarLagenkaart = ({ perrons, treinsporen, perronniveau }: Padbron, naar: Projectie): Lagenkaart => ({
  perrons: perrons.map((vlak) => vlak.map(naar)),
  treinsporen: treinsporen.map((lijn) => lijn.map(({ lat, lng }) => naar([lat, lng]))),
  perronniveau,
});

/** Paden die zonder trap en op dezelfde verdieping aan elkaar zitten. */
interface Groep {
  paden: Pad[];
  niveau: number;
  knopen: Set<number>;
}

export function naarPad({ van, naar, niveau, geschat = false, meters, punten }: Lijnstuk, { knopen }: Padnet, projectie: Projectie): Pad {
  const [begin, eind] = [knopen.get(van)!, knopen.get(naar)!];
  // Uiteinden precies op de knoop, zodat paden bij het samenkomen exact dezelfde plek hebben.
  const lijn = [begin, ...punten.slice(1, -1), eind].map(({ lat, lng }) => projectie([lat, lng]));
  return { van, naar, niveau: niveau ?? 0, geschat, meters, lijn };
}

export const opPerron = (punt: Punt, { perrons }: Pick<Lagenkaart, 'perrons'>) => perrons.some((perron) => ligtIn(punt, perron));

function maakGroepen(paden: Pad[]): Groep[] {
  const perPlek = new Map<string, Pad[]>();
  const sleutels = ({ van, naar, niveau }: Pad) => [`${van}/${niveau}`, `${naar}/${niveau}`];
  for (const pad of paden) for (const sleutel of sleutels(pad)) perPlek.set(sleutel, [...(perPlek.get(sleutel) ?? []), pad]);
  const over = new Set(paden);
  return paden.flatMap((begin) => {
    if (!over.delete(begin)) return [];
    const lijst = [begin];
    for (const pad of lijst) for (const s of sleutels(pad)) for (const buur of perPlek.get(s)!) if (over.delete(buur)) lijst.push(buur);
    return [{ paden: lijst, niveau: begin.niveau, knopen: new Set(lijst.flatMap(({ van, naar }) => [van, naar])) }];
  });
}

const totaal = ({ paden }: Groep) => paden.reduce((som, { meters }) => som + meters, 0);
const deeltKnoop = (a: Pad, b: Pad) => [a.van, a.naar].some((id) => id === b.van || id === b.naar);

/** Kan alles van deze twee groepen echt op één hoogte liggen? */
function botst(a: Groep, b: Groep, niveau: number, direct: number, trappen: Pad[], { treinsporen, perronniveau }: Lagenkaart): boolean {
  const tussen = trappen.filter(({ van, naar }) => (a.knopen.has(van) && b.knopen.has(naar)) || (b.knopen.has(van) && a.knopen.has(naar)));
  if (tussen.length > direct) return true;
  const alle = [...a.paden, ...b.paden];
  if (niveau === perronniveau && alle.some(({ lijn }) => treinsporen.some((spoor) => kruisen(lijn, spoor)))) return true;
  return a.paden.some((een) => b.paden.some((ander) => !deeltKnoop(een, ander) && kruisen(een.lijn, ander.lijn)));
}

interface Paar {
  a: Groep;
  b: Groep;
  direct: number;
}

/** Groepen die een knoop delen waar geen lift is. */
function zoekParen(groepen: Set<Groep>, vrij: (knoop: number) => boolean): Paar[] {
  const perKnoop = new Map<number, Groep[]>();
  for (const groep of groepen) for (const id of groep.knopen) if (vrij(id)) perKnoop.set(id, [...(perKnoop.get(id) ?? []), groep]);
  const nummer = new Map([...groepen].map((groep, i) => [groep, i]));
  const paren = new Map<string, Paar>();
  for (const lijst of perKnoop.values()) {
    lijst.forEach((a, i) => lijst.slice(i + 1).forEach((b) => {
      const sleutel = `${nummer.get(a)}/${nummer.get(b)}`;
      const paar = paren.get(sleutel) ?? { a, b, direct: 0 };
      paar.direct++;
      paren.set(sleutel, paar);
    }));
  }
  const verschil = ({ a, b }: Paar) => Math.abs(a.niveau - b.niveau);
  return [...paren.values()].sort((p, q) => verschil(p) - verschil(q));
}

/**
 * Knopen waar een pad op perronhoogte zonder trap aan een andere verdieping vastzit: een lift.
 * Alleen als de kaart die perronhoogte zelf noemt; een afgeleide verdieping is daarvoor te onzeker.
 */
export function zoekLiften(paden: Pad[], plekken: Map<number, Punt>, kaart: Lagenkaart): Set<number> {
  const knopenVan = (lijst: Pad[]) => new Set(lijst.flatMap(({ van, naar }) => [van, naar]));
  const opHoogte = knopenVan(paden.filter(({ niveau, geschat }) => niveau === kaart.perronniveau && !geschat));
  const elders = knopenVan(paden.filter(({ niveau }) => niveau !== kaart.perronniveau));
  return new Set([...opHoogte].filter((id) => elders.has(id) && opPerron(plekken.get(id)!, kaart)));
}

/** Zo'n klein stukje neemt de verdieping van zijn grote buur over. */
const KLEIN_M = 25;

/** Op welke verdieping deze twee samen passen, of null als ze echt boven elkaar liggen. */
function gedeeldNiveau({ a, b, direct }: Paar, trappen: Pad[], kaart: Lagenkaart): number | null {
  const [klein, groot] = totaal(a) < totaal(b) ? [a, b] : [b, a];
  const straat = a.niveau === 0 || b.niveau === 0;
  const kansen = straat ? [0, ...(totaal(klein) < KLEIN_M ? [groot.niveau] : [])] : [groot.niveau];
  return kansen.find((niveau) => !botst(a, b, niveau, direct, trappen, kaart)) ?? null;
}

/**
 * De verdieping in OpenStreetMap is vaak een tekenlaag: een doorgang onder een viaduct heet "-1" maar ligt gelijk met de straat.
 * Zitten twee lagen zonder trap of lift aan elkaar en kruisen ze niets, dan is het één vloer.
 */
export function voegLagenSamen(paden: Pad[], trappen: Pad[], plekken: Map<number, Punt>, kaart: Lagenkaart): void {
  const groepen = new Set(maakGroepen(paden));
  const liften = zoekLiften(paden, plekken, kaart);
  // Een botsing blijft een botsing: groter worden helpt niet.
  const botsingen = new Map<Groep, Set<Groep>>();
  const onthoud = (a: Groep, b: Groep) => {
    for (const [p, q] of [[a, b], [b, a]] as const) botsingen.set(p, (botsingen.get(p) ?? new Set()).add(q));
  };
  const samen = (paar: Paar): boolean => {
    const { a, b } = paar;
    if (botsingen.get(a)?.has(b)) return false;
    const niveau = gedeeldNiveau(paar, trappen, kaart);
    if (niveau === null) {
      onthoud(a, b);
      return false;
    }
    for (const ander of botsingen.get(b) ?? []) onthoud(a, ander);
    groepen.delete(b);
    a.paden.push(...b.paden);
    a.niveau = niveau;
    for (const id of b.knopen) a.knopen.add(id);
    return true;
  };
  while (zoekParen(groepen, (id) => !liften.has(id)).some(samen));
  for (const groep of groepen) {
    for (const pad of groep.paden) {
      pad.geschat ||= pad.niveau !== groep.niveau;
      pad.niveau = groep.niveau;
    }
  }
}

/** Hetzelfde net, met tekenlagen die één vloer zijn op dezelfde verdieping. */
export function metEchteLagen(net: Padnet, projectie: Projectie, kaart: Lagenkaart): Padnet {
  const paren = net.lijnstukken.map((stuk) => ({ stuk, pad: naarPad(stuk, net, projectie) }));
  const [paden, trappen] = [true, false].map((vlak) => paren.filter(({ stuk }) => stuk.trap !== vlak).map(({ pad }) => pad));
  voegLagenSamen(paden!, trappen!, new Map([...net.knopen].map(([id, { lat, lng }]) => [id, projectie([lat, lng])])), kaart);
  const knopen = new Map(net.knopen);
  const gezet = new Set<number>();
  for (const { stuk, pad } of paren) {
    if (stuk.trap) continue;
    for (const id of [pad.van, pad.naar]) {
      if (gezet.has(id)) continue;
      gezet.add(id);
      knopen.set(id, { ...knopen.get(id)!, niveau: pad.niveau });
    }
  }
  return { knopen, lijnstukken: paren.map(({ stuk, pad }) => (stuk.trap ? stuk : { ...stuk, niveau: pad.niveau, geschat: pad.geschat })) };
}

/**
 * De BGT telt lagen en geen verdiepingen: perrons op "-2" liggen vaak één trap onder de straat. Komt er op geen enkele verdieping
 * daartussen een trap van het perron uit, dan tellen we die verdiepingen niet mee.
 */
export function zonderLegeLagen({ knopen, lijnstukken }: Padnet, perronniveau: number): { net: Padnet; perronniveau: number } {
  const [trappen, paden] = [lijnstukken.filter(({ trap }) => trap), lijnstukken.filter(({ trap }) => !trap)];
  const bordessen = zoekBordessen(paden, trappen);
  const metPad = new Set(paden.filter((pad) => !bordessen.has(pad)).flatMap(({ van, naar }) => [van, naar]));
  const ertussen = (id: number) => metPad.has(id) && knopen.get(id)!.niveau < 0 && knopen.get(id)!.niveau > perronniveau;
  const opPerronhoogte = (id: number) => knopen.get(id)!.niveau === perronniveau;
  const gebruikt = trappen.some(({ van, naar }) => (ertussen(van) && opPerronhoogte(naar)) || (ertussen(naar) && opPerronhoogte(van)));
  if (perronniveau > -2 || gebruikt) return { net: { knopen, lijnstukken }, perronniveau };
  const nieuw = (niveau: number) => (niveau >= 0 ? niveau : niveau >= perronniveau ? -1 : niveau - perronniveau - 1);
  return {
    perronniveau: -1,
    net: {
      knopen: new Map([...knopen].map(([id, knoop]) => [id, { ...knoop, niveau: nieuw(knoop.niveau) }])),
      lijnstukken: lijnstukken.map((stuk) => ({ ...stuk, niveau: stuk.niveau === null ? null : nieuw(stuk.niveau) })),
    },
  };
}

const BORDES_M = 6;

/** Een paar meter pad met alleen trappen eraan is een bordes: de hoogte ligt tussen die van de trappen in. */
export function zoekBordessen<T extends Pick<Pad, 'van' | 'naar' | 'meters'>>(paden: T[], trappen: Pick<Pad, 'van' | 'naar'>[]): Set<T> {
  const aanTrap = new Set(trappen.flatMap(({ van, naar }) => [van, naar]));
  const aantal = new Map<number, number>();
  for (const { van, naar } of paden) for (const id of [van, naar]) aantal.set(id, (aantal.get(id) ?? 0) + 1);
  return new Set(paden.filter(({ van, naar, meters }) =>
    meters < BORDES_M && [van, naar].every((id) => aanTrap.has(id) && aantal.get(id) === 1)));
}
