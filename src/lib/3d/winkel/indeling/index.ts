import { uitSchap, type Product } from '@/lib/winkel/producten';
import type { Zitplek } from '../../wereld/typen';
import { maakAf, type Werk } from '../werk';
import { heeftKaart } from './kiosk';
import { zetMeubels } from './meubels';
import { maakPui, puiHindernissen } from './pui';
import { maakVrij, zoekPlekken } from './plekken';
import { inWinkel, staVoor } from './stelsel';
import { isGezellig, type Indeling, type Meubel, type Vakplek, type Winkelmaat, type Winkelsoort } from './typen';
import { hangDeuren, maakVoorraadlijst, vulMeubel } from './vakken';
import { maakHindernissen, maakVloeren } from './vloer';

/** Kleiner past er geen winkel in. */
const KLEINST = { breed: 3, diep: 3 };
const KLEINER: Partial<Record<Winkelsoort, typeof KLEINST>> = { snacks: { breed: 1, diep: 0.8 }, perronkiosk: { breed: 2.7, diep: 3 } };
const STOEL_M = 0.56;

/** Twee stoelen per tafeltje, tegenover elkaar. */
const stoelen = (tafel: Meubel): Zitplek[] => [-1, 1].map((kant) => {
  const [x, z] = inWinkel(tafel, kant * STOEL_M, tafel.diep / 2);
  const hoek = tafel.hoek + Math.PI + ((kant < 0 ? 1 : -1) * Math.PI) / 2;
  return { id: `${tafel.id}-stoel-${kant < 0 ? 'links' : 'rechts'}`, x, y: 0, z, hoek };
});

export const KRUK_VOOR_M = 0.62;
/** Zo hoog zijn je voeten als je op een kruk zit, op de voetensteun. */
const VOETEN_M = 0.27;

/** Waar de krukken langs een bar staan, gemeten vanaf het midden. */
export function krukken({ breed }: Pick<Meubel, 'breed'>): number[] {
  const aantal = Math.max(1, Math.floor(breed / 0.72));
  return Array.from({ length: aantal }, (_, i) => ((i + 0.5) / aantal - 0.5) * breed);
}

/** Aan de bar kijk je naar buiten. */
const barkrukken = (bar: Meubel): Zitplek[] => krukken(bar).map((rechts, i) => {
  const { x, z, hoek } = staVoor(bar, rechts, KRUK_VOOR_M);
  return { id: `${bar.id}-kruk-${i}`, x, y: VOETEN_M, z, hoek };
});

const plaatsen = (meubel: Meubel) => (meubel.soort === 'tafel' ? stoelen(meubel) : meubel.soort === 'bar' ? barkrukken(meubel) : []);

function lichtlijnen({ breed, diep }: Winkelmaat): Indeling['lijnen'] {
  const [lang, dwars] = breed >= diep ? (['x', diep] as const) : (['z', breed] as const);
  const aantal = Math.max(1, Math.min(4, Math.round(dwars / 1.9)));
  const plek = (i: number) => ((i + 0.5) / aantal) * dwars;
  return { langs: lang, op: Array.from({ length: aantal }, (_, i) => (lang === 'x' ? -plek(i) : plek(i) - breed / 2)) };
}

/** Wat je aan de toonbank kunt bestellen, met waar de zaak om bekendstaat bovenaan. */
function maakKaart({ soort }: Winkelmaat, vakken: readonly Vakplek[]): Product[] {
  if (soort === 'grill') return uitSchap('grill');
  const [warm, brood] = [uitSchap('heet'), uitSchap('brood')];
  if (soort === 'perronkiosk') {
    // Op het ene bord passen zes regels: van alles wat. De flesjes achter de toonbank kun je er ook bij vragen.
    const flesjes = uitSchap('drinken').filter(({ id }) => vakken.some((vak) => vak.product === id));
    return [...warm.slice(0, 3), ...brood.slice(0, 3), ...flesjes, ...warm.slice(3), ...brood.slice(3)];
  }
  if (!isGezellig(soort)) return warm;
  return soort === 'bakker' ? [...brood, ...warm] : [...warm, ...brood];
}

/** Rekent uit wat waar staat. Zonder beeld, dus ook te testen en te gebruiken voor wie er alleen doorheen loopt. */
export const maakIndeling = (...vraag: Parameters<typeof maakIndelingRustig>): Indeling => maakAf(maakIndelingRustig(...vraag));

/** Hetzelfde in stukjes. */
export function* maakIndelingRustig(
  gevraagd: Winkelmaat, toeval: () => number, poorten = { ingang: () => true, uitgang: () => true },
): Werk<Indeling> {
  const minst = KLEINER[gevraagd.soort] ?? KLEINST;
  const maat = { ...gevraagd, breed: Math.max(minst.breed, gevraagd.breed), diep: Math.max(minst.diep, gevraagd.diep) };
  const { meubels, sluis } = zetMeubels(maat);
  const kies = maakVoorraadlijst(toeval);
  const gevuld = meubels.map((meubel) => hangDeuren(meubel, vulMeubel(meubel, kies)));
  yield;
  const pui = maakPui(maat, sluis);
  const hindernissen = [...maakHindernissen({ meubels, sluis }), ...puiHindernissen(maat, pui)];
  const vrij = maakVrij(maat, hindernissen);
  const vakken = gevuld.flatMap((een) => een.vakken).map((vak) => (vak.achterBalie ? vak : { ...vak, sta: vrij(vak.sta) }));
  const deuren = gevuld.flatMap((een) => een.deuren).map((deur) => ({ ...deur, sta: vrij(deur.sta) }));
  yield;
  const { zelfscan, ...plekken } = zoekPlekken({ maat, meubels, sluis, vakken, hindernissen });
  yield;
  return {
    ...maat, meubels, sluis, pui, vakken, deuren, zelfscan, plekken, hindernissen,
    kaart: heeftKaart(maat) ? maakKaart(maat, vakken).map(({ id }) => id) : [],
    lijnen: lichtlijnen(maat),
    zitplekken: meubels.flatMap(plaatsen),
    vloeren: maakVloeren(maat, sluis, poorten),
  };
}

export type { Indeling, Winkelmaat } from './typen';
