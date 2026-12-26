import type { Bouwplaats } from '../../basis/bouwplaats';
import type { Deurwerk } from '../../bewegend/deuren';
import { hangWegwijzer } from '../../onderdelen/bewegwijzering';
import { balustrade } from '../../onderdelen/hek';
import { maakPandmaat, type Winkelpand } from '../../winkels/pand';
import { vakOm, type Halplan, type Vak } from '../halplan';
import type { Vlakvraag } from '../vlakvraag';

const STAP_M = 0.5;
/** Een pad naar buiten mag net naast de hal al een stukje gezakt zijn. */
const AFLOOP_M = 0.9;
/** Een smallere opening is geen ingang maar een kier tussen twee paden op de kaart. */
const MIN_BREED_M = 1.5;
/** Openingen die zo dicht bij elkaar liggen, krijgen samen één rij poortjes. */
const SAMEN_M = 12;
const DIEP_M = [7, 5.5, 4] as const;
/** Een rij poortjes is breder dan het pad: er is ook plaats voor kaartautomaten. */
const OPZIJ_M = 3.5;
const TUSSEN_M = 1;
const BREDE_POORT_M = 1.3;
const KAST_M = 0.2;
const MAX_POORTJES = 14;

/** De ingang van de hal: `v` en `u` liggen midden op de rand, `graden` kijkt naar buiten en `diep` is tot aan de poortjes. */
export type Ingang = Winkelpand;

export const raakt = (a: Vak, b: Vak) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
export const ruimer = ([v0, u0, v1, u1]: Vak, v: number, u = v): Vak => [v0 - v, u0 - u, v1 + v, u1 + u];

/** De vier randen van de hal, met de kant waar je dan naar buiten kijkt. */
const randen = ({ v, u }: Halplan) => [
  { graden: 270, op: (m: number, uit: number) => [v[0] - uit, m] as const, van: u[0], tot: u[1] },
  { graden: 90, op: (m: number, uit: number) => [v[1] + uit, m] as const, van: u[0], tot: u[1] },
  { graden: 0, op: (m: number, uit: number) => [m, u[0] - uit] as const, van: v[0], tot: v[1] },
  { graden: 180, op: (m: number, uit: number) => [m, u[1] + uit] as const, van: v[0], tot: v[1] },
];

/** Stukken van een rand waar buiten de hal een pad op dezelfde hoogte verdergaat. */
function openingen(plaats: Bouwplaats, vraag: Vlakvraag, hal: Halplan, { op, van, tot }: ReturnType<typeof randen>[number]) {
  const stukken: [number, number][] = [];
  for (let m = van + STAP_M / 2; m < tot; m += STAP_M) {
    if (!vraag.bij(plaats.stelsel.naarWereld(...op(m, 0.3)), hal.y, AFLOOP_M)) continue;
    const laatste = stukken.at(-1);
    if (laatste && m - laatste[1] < SAMEN_M) laatste[1] = m + STAP_M / 2;
    else stukken.push([m - STAP_M / 2, m + STAP_M / 2]);
  }
  return stukken.filter(([a, b]) => b - a >= MIN_BREED_M);
}

/** Het vak van een pand of ingang, langs de assen van het station. */
export const pandvak = (plaats: Bouwplaats, pand: Winkelpand, van = 0, tot = pand.diep): Vak =>
  vakOm(maakPandmaat(plaats, pand).vlak(van, tot, -pand.breed / 2, pand.breed / 2));

/** Zoekt waar je de hal in komt en hoeveel ruimte daar is tot de eerste trap of lift. */
export function zoekIngangen(plaats: Bouwplaats, vraag: Vlakvraag, hal: Halplan, bezet: readonly Vak[]): Ingang[] {
  return randen(hal).flatMap((rand) => openingen(plaats, vraag, hal, rand).flatMap(([a, b]): Ingang[] => {
    const [van, tot] = [Math.max(rand.van, a - OPZIJ_M), Math.min(rand.tot, b + OPZIJ_M)];
    const [v, u] = rand.op((van + tot) / 2, 0);
    const vast = { laag: 'boven', v, u, y: hal.y, graden: rand.graden, breed: tot - van, hoog: 3, vloer: 'hal' } as const;
    const maak = (diep: number): Ingang => ({ ...vast, diep });
    const past = DIEP_M.map(maak).find((ingang) => !bezet.some((vak) => raakt(pandvak(plaats, ingang, 0, ingang.diep + 2), vak)));
    return past ? [past] : [];
  }));
}

/** Eén poortje: twee klapdeurtjes en een eigen vloer, zodat een reiziger er precies tussendoor loopt. */
function zetPoortje(plaats: Bouwplaats, deurwerk: Deurwerk, ingang: Ingang, id: string, [a, b]: readonly [number, number]) {
  const maat = maakPandmaat(plaats, ingang);
  const { diep, y, graden } = ingang;
  for (const kant of [-1, 1] as const) {
    const [v, u] = maat.op(diep, kant > 0 ? a + KAST_M / 2 : b - KAST_M / 2);
    deurwerk.voeg('boven', {
      v, u, y: y + 0.22, graden: graden + 180, soort: 'klap', kant, bereik: 1.15,
      maat: [(b - a - KAST_M) / 2 - 0.04, 0.92],
    });
  }
  const vlak = maat.vlak(diep - 1.1, diep + 1.1, a + KAST_M / 2, b - KAST_M / 2);
  plaats.vloer({ id, soort: 'deur', laag: 'steen', vlak, hoogte: () => y });
  const [v, u] = maat.op(diep + 1.6, (a + b) / 2);
  plaats.plek({ id, soort: 'poortje', v, u, y, graden, vloer: 'hal' });
  return vlak;
}

function meubels(plaats: Bouwplaats, ingang: Ingang, nummer: number) {
  const { zet, op } = maakPandmaat(plaats, ingang);
  const { breed, diep, y, graden } = ingang;
  [1.2, 2.3].forEach((d, i) => {
    zet('kaartautomaat', d, breed / 2 - 0.45, 270);
    const [v, u] = op(d, breed / 2 - 1.7);
    plaats.plek({ id: `automaat-${nummer}-${i}`, soort: 'kaartautomaat', v, u, y, graden: graden + 90, vloer: 'hal' });
  });
  zet('infozuil', 1.4, -breed / 2 + 0.5, 90);
  if (diep > 5) zet('afvaleiland', 3, -breed / 2 + 0.6, 90);
}

/**
 * Zet bij elke ingang een rij poortjes met glas ernaast. Dat er poortjes zijn weten we van dit soort stations;
 * waar ze precies staan is een schatting. Geeft de vloeren van de poortjes terug: daar moet de halvloer open.
 */
export function bouwIngang(plaats: Bouwplaats, deurwerk: Deurwerk, ingang: Ingang, nummer: number) {
  const { breed, diep, y, graden } = ingang;
  const { op, zet } = maakPandmaat(plaats, ingang);
  const aantal = Math.max(1, Math.min(MAX_POORTJES, Math.floor((breed - 1 - BREDE_POORT_M) / TUSSEN_M)));
  const begin = -(aantal * TUSSEN_M + BREDE_POORT_M) / 2;
  const doorgangen = Array.from({ length: aantal + 1 }, (_, i) => {
    const a = begin + i * TUSSEN_M;
    return [a, a + (i === aantal ? BREDE_POORT_M : TUSSEN_M)] as const;
  });
  for (const opzij of [begin, ...doorgangen.map(([, eind]) => eind)]) zet('poortkast', diep, opzij);
  const vloeren = doorgangen.map((doorgang, i) => zetPoortje(plaats, deurwerk, ingang, `poortje-${nummer}-${i + 1}`, doorgang));
  const half = breed / 2;
  balustrade(plaats, [op(0, -half), op(diep, -half), op(diep, begin - 0.1)], y);
  balustrade(plaats, [op(0, half), op(diep, half), op(diep, -begin + 0.1)], y);
  meubels(plaats, ingang, nummer);
  const [v, u] = op(diep + 1.3, 0);
  const bord = Math.min(6, 2 * -begin + 0.6);
  hangWegwijzer(plaats, { laag: 'boven', v, y: y + 2.9, u, graden, voet: y }, bord,
    [{ beeld: 'trein' }, { tekst: 'Treinen', sub: 'Trains' }, { ruimte: true }, { pijl: 'rechtdoor' }],
    [{ pijl: 'rechtdoor' }, { beeld: 'uitgang' }, { tekst: 'Uitgang', sub: 'Exit' }, { ruimte: true }]);
  plaats.geluid('poortje', v, y + 1, u, 14);
  return vloeren;
}
