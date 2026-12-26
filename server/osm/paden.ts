import type { Plattegrond } from '../../src/services/ov/types.ts';
import { maakProjectie, maakTerugprojectie } from '../../src/lib/3d/spoor/wereld.ts';
import { dichtstOpLijn, type Punt } from '../../src/lib/3d/spoor/spoorpad.ts';
import { maakHellingen, type Punt3 } from './hellingen.ts';
import { naarPad, opPerron, zoekBordessen, zoekLiften, naarLagenkaart, type Lagenkaart, type Pad, type Padbron } from './lagen.ts';
import type { Padnet } from './verdiepingen.ts';

export type Looppad = NonNullable<Plattegrond['paden']>[number];

interface Stuk {
  soort: Looppad['soort'];
  van: number;
  naar: number;
  punten: Punt3[];
}

const STRAAL_M = 250;
const BIJ_PERRON_M = 40;
/** Losse stukjes korter dan dit zeggen niets. */
const KLEIN_M = 40;
/** Zo dicht bij de rand hoort een trapuiteinde nog bij het perron: kaarten verschillen onderling zoveel. */
const PERRONRAND_M = 1.2;

const lengteVan = (punten: readonly Punt3[]) =>
  punten.reduce((som, [x, z], i) => (i ? som + Math.hypot(x - punten[i - 1]![0], z - punten[i - 1]![1]) : 0), 0);

const rond = (perron: Punt[]) => [...perron, perron[0]!];
const raaktPerron = ([x, z]: Punt3 | Punt, kaart: Lagenkaart, marge = PERRONRAND_M) =>
  opPerron([x, z], kaart) || kaart.perrons.some((perron) => dichtstOpLijn(rond(perron), [x, z]).afstand < marge);

function groepeerPerKnoop<T extends { van: number; naar: number }>(stukken: T[]): Map<number, T[]> {
  const uit = new Map<number, T[]>();
  for (const stuk of stukken) for (const id of new Set([stuk.van, stuk.naar])) uit.set(id, [...(uit.get(id) ?? []), stuk]);
  return uit;
}

/** Hoogte van elk trapuiteinde. Tussen twee trapdelen ligt een bordes, op de hoogte die past bij de lengtes. */
function traphoogtes(
  trappen: Pad[],
  bekend: (knoop: number) => number[],
  plekken: Map<number, Punt>,
  kaart: Lagenkaart,
): Map<number, number> {
  const perKnoop = groepeerPerKnoop(trappen);
  const uit = new Map<number, number>();
  for (const [id, lijst] of perKnoop) {
    const [eerste] = bekend(id);
    if (eerste !== undefined) uit.set(id, eerste);
    // Alleen een los uiteinde staat op het perron; een knoop halverwege is een bordes dat er toevallig boven hangt.
    else if (lijst.length === 1 && raaktPerron(plekken.get(id)!, kaart)) uit.set(id, kaart.perronniveau);
  }
  // Komen hier meer verdiepingen samen, dan hoort de trap bij de verdieping waar de andere kant niet op uitkomt.
  for (const id of perKnoop.keys()) {
    if (bekend(id).length < 2) continue;
    const overkant = trapeinden(id, perKnoop, (knoop) => knoop !== id && uit.has(knoop)).map(({ knoop }) => uit.get(knoop)!);
    const verschil = (niveau: number) => overkant.reduce((som, ander) => som + Math.abs(ander - niveau), 0);
    uit.set(id, [...bekend(id)].sort((a, b) => verschil(b) - verschil(a))[0]!);
  }
  const vast = new Set(uit.keys());
  for (const id of perKnoop.keys()) {
    if (vast.has(id)) continue;
    const einden = trapeinden(id, perKnoop, (knoop) => vast.has(knoop));
    if (einden.length < 2) continue;
    const gewicht = einden.reduce((som, { ver }) => som + 1 / ver, 0);
    uit.set(id, einden.reduce((som, { knoop, ver }) => som + uit.get(knoop)! / ver, 0) / gewicht);
  }
  return uit;
}

/** Knopen die je vanaf hier alleen over trappen bereikt en waarvan de hoogte vaststaat, met de afstand. */
function trapeinden(begin: number, perKnoop: Map<number, Pad[]>, isVast: (knoop: number) => boolean): { knoop: number; ver: number }[] {
  const ver = new Map([[begin, 0]]);
  const rij = [begin];
  const einden: { knoop: number; ver: number }[] = [];
  for (const hier of rij) {
    if (isVast(hier)) {
      einden.push({ knoop: hier, ver: Math.max(0.1, ver.get(hier)!) });
      continue;
    }
    for (const { van, naar, meters } of perKnoop.get(hier)!) {
      const buur = van === hier ? naar : van;
      if (ver.has(buur)) continue;
      ver.set(buur, ver.get(hier)! + meters);
      rij.push(buur);
    }
  }
  return einden;
}

/** Plakt paden aan elkaar waar niets anders aansluit: dat scheelt de helft van het bericht. */
function rijgAaneen(stukken: Stuk[]): Stuk[] {
  const perKnoop = groepeerPerKnoop(stukken);
  const over = new Set(stukken);
  const vast = (stuk: Stuk, id: number): Stuk => {
    for (;;) {
      const volgend: Stuk | undefined = perKnoop.get(id)!.find((buur) => over.has(buur));
      if (perKnoop.get(id)!.length !== 2 || !volgend || volgend.soort !== stuk.soort || volgend.van === volgend.naar) return stuk;
      over.delete(volgend);
      const vooruit = volgend.van === id;
      stuk = { ...stuk, naar: vooruit ? volgend.naar : volgend.van };
      stuk.punten = [...stuk.punten, ...(vooruit ? volgend.punten : [...volgend.punten].reverse()).slice(1)];
      id = stuk.naar;
    }
  };
  const keer = ({ soort, van, naar, punten }: Stuk): Stuk => ({ soort, van: naar, naar: van, punten: [...punten].reverse() });
  return stukken.flatMap((stuk) => {
    if (!over.delete(stuk)) return [];
    if (stuk.soort === 'lift' || stuk.van === stuk.naar) return [stuk];
    const vooruit = keer(vast(stuk, stuk.naar));
    return [vast(vooruit, vooruit.naar)];
  });
}

/** Laat punten weg die nauwelijks van de rechte lijn afwijken (Douglas-Peucker, ook in de hoogte). */
function vereenvoudig(punten: Punt3[]): Punt3[] {
  if (punten.length < 3) return punten;
  const [a, b] = [punten[0]!, punten.at(-1)!];
  const kwadraat = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1;
  let [verst, ver] = [0, 0.15];
  punten.forEach((p, i) => {
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / kwadraat));
    const naast = Math.hypot(a[0] + (b[0] - a[0]) * t - p[0], a[1] + (b[1] - a[1]) * t - p[1], (a[2] + (b[2] - a[2]) * t - p[2]) * 6);
    if (naast > ver) [verst, ver] = [i, naast];
  });
  return verst === 0 ? [a, b] : [...vereenvoudig(punten.slice(0, verst + 1)).slice(0, -1), ...vereenvoudig(punten.slice(verst))];
}

/** Wat ver weg ligt, of een los eindje is dat nergens op uitkomt, hoeft de app niet te weten. */
function alleenNuttig(stukken: Stuk[], kaart: Lagenkaart): Stuk[] {
  const isDichtbij = (punt: Punt3) => Math.hypot(punt[0], punt[1]) < STRAAL_M || raaktPerron(punt, kaart, BIJ_PERRON_M);
  const dichtbij = stukken.filter(({ punten }) => punten.some(isDichtbij));
  const perKnoop = groepeerPerKnoop(dichtbij);
  const over = new Set(dichtbij);
  return dichtbij.flatMap((begin) => {
    if (!over.delete(begin)) return [];
    const eiland = [begin];
    for (const { van, naar } of eiland) {
      for (const buur of [...perKnoop.get(van)!, ...perKnoop.get(naar)!]) if (over.delete(buur)) eiland.push(buur);
    }
    const meters = eiland.reduce((som, { punten }) => som + lengteVan(punten), 0);
    return meters >= KLEIN_M || eiland.some(({ punten }) => punten.some((punt) => raaktPerron(punt, kaart))) ? eiland : [];
  });
}

/** Het looppadennet met een verdieping per punt, zodat de app er vloeren van kan maken. Wat onzeker is, blijft weg. */
export function maakPaden(net: Padnet, bron: Padbron): Looppad[] {
  const naar = maakProjectie(bron.station);
  const kaart = naarLagenkaart(bron, naar);
  const plekken = new Map([...net.knopen].map(([id, { lat, lng }]) => [id, naar([lat, lng])]));
  const [allePaden, echteTrappen] = [false, true].map((isTrap) =>
    net.lijnstukken.filter(({ trap }) => trap === isTrap).map((stuk) => naarPad(stuk, net, naar))) as [Pad[], Pad[]];
  const bordessen = zoekBordessen(allePaden, echteTrappen);
  const [paden, trappen] = [allePaden.filter((pad) => !bordessen.has(pad)), [...echteTrappen, ...bordessen]];

  const perKnoop = groepeerPerKnoop(paden);
  const niveausBij = (id: number) => [...new Set((perKnoop.get(id) ?? []).map(({ niveau }) => niveau))];
  const overgangen = [...perKnoop.keys()].filter((id) => niveausBij(id).length > 1);
  const liften = zoekLiften(paden, plekken, kaart);
  const hellingen = maakHellingen(paden, overgangen.filter((id) => !liften.has(id)), kaart);
  const hoogtes = traphoogtes(trappen, niveausBij, plekken, kaart);
  // Een trap die nergens op een pad uitkomt, zou van perron naar perron lopen: daarvan weten we niet waar hij heen gaat.
  const perTrap = groepeerPerKnoop(trappen);
  const ergensHeen = trappen.filter(({ van }) => trapeinden(van, perTrap, (id) => perKnoop.has(id)).length > 0);

  const stukken: Stuk[] = [
    ...paden.map((pad): Stuk => ({
      soort: 'pad', van: pad.van, naar: pad.naar, punten: hellingen.get(pad) ?? pad.lijn.map(([x, z]): Punt3 => [x, z, pad.niveau]),
    })),
    ...ergensHeen.flatMap(({ van, naar: tot, lijn }): Stuk[] => {
      const [begin, eind] = [hoogtes.get(van), hoogtes.get(tot)];
      return begin === undefined || eind === undefined ? [] : [{ soort: 'trap', van, naar: tot, punten: langsLijn(lijn, begin, eind) }];
    }),
    ...[...liften].map((id): Stuk => {
      const [x, z] = plekken.get(id)!;
      return { soort: 'lift', van: id, naar: id, punten: niveausBij(id).sort((a, b) => a - b).map((niveau): Punt3 => [x, z, niveau]) };
    }),
  ];
  const terug = maakTerugprojectie(bron.station);
  const zes = (getal: number) => Math.round(getal * 1e6) / 1e6;
  return rijgAaneen(alleenNuttig(stukken, kaart)).map(({ soort, punten }) => ({
    soort,
    punten: (soort === 'lift' ? punten : vereenvoudig(punten)).map(([x, z, niveau]) => {
      const { lat, lng } = terug([x, z]);
      return [zes(lat), zes(lng), Math.round(niveau * 100) / 100];
    }),
  }));
}

function langsLijn(lijn: Punt[], begin: number, eind: number): Punt3[] {
  const vlak = lijn.map(([x, z]): Punt3 => [x, z, 0]);
  const lengte = lengteVan(vlak) || 1;
  return vlak.map(([x, z], i): Punt3 => [x, z, begin + ((eind - begin) * lengteVan(vlak.slice(0, i + 1))) / lengte]);
}
