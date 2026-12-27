import { expect, vi } from 'vitest';
import { maakDrukte } from '../../navigatie';
import type { Rijdendefiets } from '../klank/straat';
import { leesDelft } from '../plaats/delftseStraat';
import { bouwStationsplaats } from '../plaats/stationsplaats';
import { maakSpeler } from '../speler';
import type { Bedienbaar, Plaats } from '../typen';
import { maakMeefietsen } from './meefietsen';
import { maakOndergrond } from './ondergrond';

export const SEC = 1 / 20;
const HUUR = [{ soort: 'OV-fiets', naam: 'OV-fiets' }] as unknown as Parameters<typeof bouwStationsplaats>[0]['voorzieningen'];


export async function maakDelft() {
  localStorage.clear();
  const { plattegrond, ...kaart } = await leesDelft();
  const station = bouwStationsplaats({ code: 'DT', naam: 'Delft', plattegrond, voorzieningen: HUUR });
  const speler = maakSpeler(station.begin);
  station.straat.leg(kaart);
  for (let i = 0; i < 1500; i++) {
    station.straat.ververs(speler);
    await Promise.resolve();
  }
  let zoom = 5;
  const kijker = { zoom: () => zoom, zetZoom: (nieuw: number) => void (zoom = nieuw) };
  const geluid = vi.fn();
  const gevolgd = new Map<string | number, () => Rijdendefiets | null>();
  const volgFiets = (wie: string | number, stand: () => Rijdendefiets | null) => {
    gevolgd.set(wie, stand);
    return () => void gevolgd.delete(wie);
  };
  const oor = { aan: true };
  const fiets = maakMeefietsen({
    code: 'DT', station, speler, kijker, klank: { fiets: geluid, volgFiets }, hoorbaar: () => oor.aan, drukte: maakDrukte(),
  });
  const grond = maakOndergrond({ navigatie: station.navigatie, stalling: station.wereld.stalling! });
  return { station, speler, kijker, fiets, geluid, gevolgd, oor, grond };
}
export type Delft = Awaited<ReturnType<typeof maakDelft>>;

export const keuzes = ({ fiets }: Delft) => fiets.dingen(() => []).flatMap((ding) => ding.handelingen());
export function doe(delft: Delft, id: string) {
  const keuze = keuzes(delft).find((een) => een.id === id);
  if (!keuze) throw new Error(`${id} kan niet; wel: ${keuzes(delft).map((een) => een.id).join()}`);
  keuze.doe();
}

/** Stuurt met de fiets naar een plek, en kijkt bij elke stap of alles mag. */
export function stuurNaar(delft: Delft, doel: Plaats, dichtbij: number, seconden: number) {
  const { fiets, speler, grond } = delft;
  for (let t = 0; t < seconden; t += SEC) {
    const voor = speler.stand();
    if (Math.hypot(doel.x - voor.x, doel.z - voor.z) < dichtbij) return true;
    const wens = Math.atan2(doel.x - voor.x, voor.z - doel.z) - voor.hoek;
    const over = Math.atan2(Math.sin(wens), Math.cos(wens));
    const na = fiets.ververs(SEC, { opzij: Math.max(-1, Math.min(1, over * 2)), vooruit: Math.abs(over) > 1 ? 0.3 : 1, rennen: false }, 0)!;
    expect(Math.hypot(na.x - voor.x, na.z - voor.z)).toBeLessThan(1.2);
    if (na.gebaar === 'fietsen') expect(grond.rijdbaar(na), `${na.x} ${na.z}`).not.toBeNull();
  }
  return false;
}

export function langs(delft: Delft, doel: Plaats): boolean {
  const { station: { navigatie }, speler } = delft;
  const route = navigatie.route(speler.stand(), doel);
  if (!route) throw new Error('geen weg');
  return route.every((punt, i) => stuurNaar(delft, punt, i === route.length - 1 ? 2.5 : 1, 60));
}

export const huurding = ({ fiets }: Delft): Bedienbaar => fiets.dingen(() => []).find(({ id }) => id === 'huurfietsen')!;

/** Een rechte rijbaan van minstens 20 meter, niet te ver van de helling. */
export function zoekWeg({ grond, station }: Delft): { van: Plaats; hoek: number } {
  const helling = station.wereld.plekken.find(({ id }) => id === 'stalling-boven')!;
  const rijdt = (x: number, z: number) => grond.netjes({ x, y: 0, z })?.soort === 'straat';
  for (let ver = 5; ver < 150; ver += 3) for (let kant = 0; kant < 6.28; kant += 0.15) {
    const [x, z] = [helling.x + Math.sin(kant) * ver, helling.z - Math.cos(kant) * ver];
    for (let hoek = 0; hoek < 6.28; hoek += 0.2) {
      const meters = Array.from({ length: 41 }, (_, i) => i / 2);
      const vrij = [-0.6, 0, 0.6].every((opzij) => meters.every((m) =>
        rijdt(x + Math.sin(hoek) * m + Math.cos(hoek) * opzij, z - Math.cos(hoek) * m + Math.sin(hoek) * opzij)));
      if (vrij && station.navigatie.route(helling, { x, y: -0.08, z })) return { van: { x, y: -0.08, z }, hoek };
    }
  }
  throw new Error('geen rijbaan gevonden');
}
