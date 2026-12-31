import type { Vak } from './werk';
export const HUIZEN = {
  'Studentenkamer': 'TU-wijk · Eet thuis voor € 2',
  'Grachtenhuis': 'Oude Delft · Verdien € 15 per thuisdienst',
  'Appartement': 'Hof van Delft · Extra energie na het slapen',
} as const;
export type Huis = keyof typeof HUIZEN;
export const huizen = Object.keys(HUIZEN) as Huis[];
export const maanden = ['januari', 'februari', 'maart', 'april', 'mei', 'juni',
  'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
export const dagen = (maand: number) => new Date(2000, maand, 0).getDate();

export function beginDag() {
  return {
    spanning: 0, buit: 0, gepakt: 0, misdaden: 0, uitslag: '',
    vak: null as Vak | null, ervaring: {} as Partial<Record<Vak, number>>,
    huis: null as Huis | null, dag: 0, maand: 0, gevierd: 0, cent: 5000,
    honger: 20, energie: 90, fit: 0, extra: 0, laatste: 'Startgeld +€ 50',
  };
}
export type Dag = ReturnType<typeof beginDag>;
const grens = (n: number) => Math.min(100, Math.max(0, n));
export const euro = (cent: number) => (cent / 100).toLocaleString('nl-NL', { style: 'currency', currency: 'EUR' });
export function boekGeld(d: Dag, cent: number, reden: string): Dag {
  return { ...d, cent: d.cent + cent, laatste: reden + (cent >= 0 ? ' +' : ' −') + euro(Math.abs(cent)) };
}

export function speel(d: Dag, sec: number, meters: number, zit: boolean): Dag {
  const inzet = meters * (1 - d.fit / 200);
  return {
    ...d, spanning: grens(d.spanning - sec / 6), honger: grens(d.honger + sec / 15 + meters / 130),
    energie: grens(d.energie + (zit ? sec / 3 : -sec / 22) - inzet / 90),
    fit: grens(d.fit + meters / 55), extra: grens(d.extra - meters / 200),
  };
}

export function eet(d: Dag, portie: number): Dag {
  const over = Math.max(0, portie - d.honger);
  return { ...d, honger: grens(d.honger - portie), extra: grens(d.extra + over * 0.4) };
}

export function jarig(d: Dag, nu: Date) {
  const laatsteDag = new Date(nu.getFullYear(), d.maand, 0).getDate();
  return d.maand === nu.getMonth() + 1 && Math.min(d.dag, laatsteDag) === nu.getDate();
}
export function vier(d: Dag, nu: Date) {
  if (!jarig(d, nu) || d.gevierd >= nu.getFullYear()) return d;
  return boekGeld({ ...d, gevierd: nu.getFullYear() }, 2500, 'Verjaardagscadeau');
}

export function thuis(d: Dag) {
  const prijs = d.huis === 'Studentenkamer' ? 200 : 400;
  const loon = d.huis === 'Grachtenhuis' ? 1500 : 1200;
  return {
    prijs, loon,
    eten: d.cent >= prijs ? boekGeld(eet(d, 40), -prijs, 'Maaltijd') : null,
    slapen: { ...d, energie: d.huis === 'Appartement' ? 100 : 90, honger: grens(d.honger + 12) },
    werken: d.energie >= 25 && d.honger < 85
      ? boekGeld({ ...d, energie: d.energie - 25, honger: grens(d.honger + 20) }, loon, 'Thuiswerk') : null,
    ontbijt: d.honger >= 85 && d.cent < prijs ? eet(d, 35) : null,
  };
}
