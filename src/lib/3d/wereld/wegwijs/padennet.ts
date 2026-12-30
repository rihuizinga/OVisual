import { klem } from '@/lib/rekenen/getal';
import type { Wegen } from '@/services/omgeving/zoekkaart';
import { maakRij } from '../../navigatie/rij';
import type { Punt } from '../../spoor/spoorpad';
import type { Projectie } from '../../spoor/wereld';

/** Een stuk weg tussen twee kruisingen. */
interface Stuk {
  punten: Punt[];
  van: number;
  naar: number;
  meters: number;
  trap: boolean;
}

interface Opweg {
  stuk: Stuk;
  /** Zoveel meter vanaf het begin van het stuk. */
  langs: number;
  plek: Punt;
}

const SCHAAL = 1e5;
/** Een trap is langzamer dan de straat. */
const TRAP_KOST = 1.3;

const ver = (a: Punt, b: Punt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const lengte = (punten: readonly Punt[]) => punten.slice(1).reduce((som, punt, i) => som + ver(punten[i]!, punt), 0);

function leesStukken({ wegen }: Wegen, naar: Projectie): Stuk[] {
  const nummers = new Map<string, number>();
  const knoop = (lat: number, lng: number) => {
    const sleutel = `${lat},${lng}`;
    if (!nummers.has(sleutel)) nummers.set(sleutel, nummers.size);
    return nummers.get(sleutel)!;
  };
  return wegen.map(([trap, a, b, ...stappen]) => {
    let [lat, lng] = [a!, b!];
    const begin = knoop(lat, lng);
    const punten = [naar([lat / SCHAAL, lng / SCHAAL])];
    for (let i = 0; i < stappen.length; i += 2) {
      [lat, lng] = [lat + stappen[i]!, lng + stappen[i + 1]!];
      punten.push(naar([lat / SCHAAL, lng / SCHAAL]));
    }
    return { punten, van: begin, naar: knoop(lat, lng), meters: lengte(punten), trap: trap === 1 };
  });
}

/** Welke stukken er bij elke kruising beginnen of eindigen. */
function perKnoop(stukken: readonly Stuk[]): Map<number, Stuk[]> {
  const uit = new Map<number, Stuk[]>();
  for (const stuk of stukken) for (const knoop of [stuk.van, stuk.naar]) uit.set(knoop, [...(uit.get(knoop) ?? []), stuk]);
  return uit;
}

/** Alleen het grootste geheel: op een los tuinpad kom je nergens. */
function houVast(stukken: readonly Stuk[]): Stuk[] {
  const [buren, gezien] = [perKnoop(stukken), new Set<number>()];
  let grootste = new Set<number>();
  for (const begin of buren.keys()) {
    if (gezien.has(begin)) continue;
    const [groep, wacht] = [new Set([begin]), [begin]];
    while (wacht.length > 0) {
      for (const { van, naar } of buren.get(wacht.pop()!)!) {
        for (const knoop of [van, naar].filter((buur) => !groep.has(buur))) {
          groep.add(knoop);
          wacht.push(knoop);
        }
      }
    }
    for (const knoop of groep) gezien.add(knoop);
    if (groep.size > grootste.size) grootste = groep;
  }
  return stukken.filter(({ van }) => grootste.has(van));
}

/** De plek op de weg die het dichtst bij dit punt ligt. */
function opDeWeg(stukken: readonly Stuk[], punt: Punt, zonderTrappen: boolean): Opweg | null {
  let [beste, dichtst]: [Opweg | null, number] = [null, Infinity];
  for (const stuk of stukken) {
    if (stuk.trap && zonderTrappen) continue;
    let op = 0;
    for (let i = 1; i < stuk.punten.length; i++) {
      const [a, b] = [stuk.punten[i - 1]!, stuk.punten[i]!];
      const [dx, dz, lang] = [b[0] - a[0], b[1] - a[1], ver(a, b)];
      const deel = lang ? klem(((punt[0] - a[0]) * dx + (punt[1] - a[1]) * dz) / lang ** 2) : 0;
      const plek: Punt = [a[0] + dx * deel, a[1] + dz * deel];
      const nu = ver(plek, punt);
      if (nu < dichtst) [beste, dichtst] = [{ stuk, langs: op + deel * lang, plek }, nu];
      op += lang;
    }
  }
  return beste;
}

/** Het deel van een stuk weg tussen twee plekken erop, in de goede richting. */
function deelVan({ punten }: Stuk, van: number, tot: number): Punt[] {
  const [laag, hoog] = [Math.min(van, tot), Math.max(van, tot)];
  const uit: Punt[] = [];
  let op = 0;
  for (let i = 1; i < punten.length; i++) {
    const [a, b] = [punten[i - 1]!, punten[i]!];
    const lang = ver(a, b);
    const bij = (meters: number): Punt => [a[0] + ((b[0] - a[0]) * (meters - op)) / lang, a[1] + ((b[1] - a[1]) * (meters - op)) / lang];
    if (lang && op + lang >= laag && op <= hoog) {
      if (uit.length === 0) uit.push(bij(Math.max(laag, op)));
      uit.push(bij(Math.min(hoog, op + lang)));
    }
    op += lang;
  }
  return van <= tot ? uit : uit.reverse();
}

const kost = ({ meters, trap }: Stuk) => meters * (trap ? TRAP_KOST : 1);

/** De kortste reeks stukken van het ene stuk naar het andere (Dijkstra). */
function zoekKnopen(buren: Map<number, Stuk[]>, van: Opweg, naar: Opweg, zonderTrappen: boolean) {
  const [meters, via, rij] = [new Map<number, number>(), new Map<number, Stuk>(), maakRij<number>()];
  const meld = (knoop: number, nu: number, stuk: Stuk | null) => {
    if (nu >= (meters.get(knoop) ?? Infinity)) return;
    meters.set(knoop, nu);
    if (stuk) via.set(knoop, stuk);
    rij.voegToe(knoop, nu);
  };
  meld(van.stuk.van, van.langs, null);
  meld(van.stuk.naar, van.stuk.meters - van.langs, null);
  const klaar = new Set<number>();
  let [beste, eind] = [Infinity, -1];
  while (!rij.leeg()) {
    const knoop = rij.neem();
    if (klaar.has(knoop)) continue;
    klaar.add(knoop);
    const nu = meters.get(knoop)!;
    if (nu >= beste) break;
    if (knoop === naar.stuk.van && nu + naar.langs < beste) [beste, eind] = [nu + naar.langs, knoop];
    if (knoop === naar.stuk.naar && nu + naar.stuk.meters - naar.langs < beste) [beste, eind] = [nu + naar.stuk.meters - naar.langs, knoop];
    for (const stuk of buren.get(knoop)!) {
      if (!stuk.trap || !zonderTrappen) meld(stuk.van === knoop ? stuk.naar : stuk.van, nu + kost(stuk), stuk);
    }
  }
  return eind < 0 ? null : { eind, via, beste };
}

/** Zoekt de weg over alle straten van de stad, ook waar die nog niet geladen zijn. */
export function maakPadennet(wegen: Wegen, naar: Projectie) {
  const stukken = houVast(leesStukken(wegen, naar));
  const buren = perKnoop(stukken);
  return {
    /** De weg over het midden van de straat; begint en eindigt op de straat het dichtst bij beide plekken. */
    zoek(begin: Punt, doel: Punt, zonderTrappen = false): Punt[] | null {
      const [van, tot] = [opDeWeg(stukken, begin, zonderTrappen), opDeWeg(stukken, doel, zonderTrappen)];
      if (!van || !tot) return null;
      const weg = zoekKnopen(buren, van, tot, zonderTrappen);
      const rechtstreeks = van.stuk === tot.stuk ? Math.abs(van.langs - tot.langs) : Infinity;
      if (rechtstreeks <= (weg?.beste ?? Infinity) && van.stuk === tot.stuk) return deelVan(van.stuk, van.langs, tot.langs);
      if (!weg) return null;
      let knoop = weg.eind;
      const delen = [deelVan(tot.stuk, knoop === tot.stuk.van ? 0 : tot.stuk.meters, tot.langs)];
      for (let stuk = weg.via.get(knoop); stuk; stuk = weg.via.get(knoop)) {
        delen.unshift(stuk.naar === knoop ? stuk.punten : [...stuk.punten].reverse());
        knoop = stuk.naar === knoop ? stuk.van : stuk.naar;
      }
      delen.unshift(deelVan(van.stuk, van.langs, knoop === van.stuk.van ? 0 : van.stuk.meters));
      return delen.flat().filter((punt, i, alle) => i === 0 || ver(punt, alle[i - 1]!) > 0.05);
    },
  };
}

export type Padennet = ReturnType<typeof maakPadennet>;
