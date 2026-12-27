import type { Punt } from '../../spoor/spoorpad';
import type { Winkelsoort } from '../../winkel/indeling/typen';
import type { Bouwplaats } from '../basis/bouwplaats';
import { DONKERSTAAL, licht, WIT } from '../onderdelen/verven';
import type { Stationswinkel } from '../typen';
import { tekenGevelnaam } from './gevelnaam';
import { richtZaakIn } from './inrichting';
import { hangLetterwand } from './letterwand';
import { zetSchuifpui } from './schuifpui';
import { isOpen } from './openingstijd';
import { maakPandmaat, type Pandmaat, type Winkelpand } from './pand';
import type { Rolluiken } from './rolluiken';
import type { Inrichting, Zaak } from './zaak';

/** Zonder bekende tijden houden we de gewone openingstijd van een stationswinkel aan. */
const GEWOON = [1, 2, 3, 4, 5, 6, 7].map((dag) => ({ dag, van: '07:00', tot: '20:00', volgendeDag: false }));
/** Effen wand per soort zaak, zodat een winkel niet in de hal overloopt. */
const WAND: Record<Inrichting, string> = {
  supermarkt: '#e6ecee',
  kiosk: '#ead9c0',
  koffie: '#4f6156',
  automatiek: '#e9d9a2',
  grill: '#6d4a3c',
  balie: '#dfe3ea',
  boeken: '#e8e0d2',
  bloemen: '#ccd8c4',
  winkel: '#e4e0da',
};
const LUIFEL_HOOG = 0.75;
const DORPEL_M = 0.45;
/** Zo ver ligt de getekende halvloer boven de looplijn; een winkelvloer komt daar net overheen. */
const OP_DE_VLOER = 0.032;
/** Ruimte voor de wanden aan weerszijden. */
const STIJLEN_M = 0.16;
/** Zaken die van binnen echt kunnen werken, met de naam die `bouwWinkel` ervoor heeft. */
const WINKELSOORT: Partial<Record<Inrichting, Winkelsoort>> = {
  supermarkt: 'supermarkt',
  kiosk: 'kiosk',
  koffie: 'koffie',
  automatiek: 'snacks',
  winkel: 'winkel',
};
/** Van alle zaken met een grill werkt alleen deze van binnen; een KFC of burgerzaak ziet er anders uit. */
const DONERZAAK = /^the d.ner company/i;
const winkelsoort = ({ naam, inrichting }: Zaak): Winkelsoort | null =>
  (DONERZAAK.test(naam) ? 'grill' : WINKELSOORT[inrichting] ?? null);

/** Wanden, stijlen en plafond, voor een zaak die een ander van binnen inricht. */
function casco(plaats: Bouwplaats, { breed, diep, hoog, y, letterwand }: Winkelpand, { blok, vlak }: Pandmaat, wand: string) {
  const [half, verf] = [breed / 2, { kleur: wand, ruw: 0.85 }];
  plaats.lak(blok([breed, hoog, 0.06], [diep + 0.04, 0, 0], verf));
  for (const kant of [-1, 1]) {
    plaats.hindernis(vlak(0, diep, kant * half - 0.08, kant * half + 0.08), y, y + hoog);
    plaats.lak(
      blok([0.05, hoog, diep], [diep / 2, 0, kant * (half - 0.03)], verf),
      blok([0.24, hoog, 0.24], [0, 0, kant * half], letterwand ? WIT : DONKERSTAAL),
    );
  }
  plaats.hindernis(vlak(diep, diep + 0.08, -half, half), y, y + hoog);
  plaats.vlak('beton').vlak(vlak(0, diep, -half, half), y + hoog + 0.02, [], 1.3);
}

/** Plinten en lampen van een zaak die we zelf inrichten. */
function aankleding(plaats: Bouwplaats, { breed, diep, hoog }: Winkelpand, { blok }: Pandmaat) {
  const plint = { kleur: '#3b3f42', ruw: 0.6 };
  plaats.lak(blok([breed, 0.12, 0.08], [diep, 0, 0], plint));
  for (const kant of [-1, 1]) plaats.lak(blok([0.07, 0.12, diep], [diep / 2, 0, kant * (breed / 2 - 0.03)], plint));
  const lijnen = Math.max(1, Math.round(breed / 2.4));
  for (let i = 0; i < lijnen; i++) {
    plaats.lak(blok([0.12, 0.05, diep - 1], [diep / 2, hoog - 0.06, (i - (lijnen - 1) / 2) * (breed / lijnen)], licht('#fff0d2', 1)));
  }
}

/** Glas aan weerszijden van een brede open doorgang. */
function glaspui(plaats: Bouwplaats, { breed, hoog, y }: Winkelpand, { op, blok, vlak }: Pandmaat) {
  const [half, doorgang] = [breed / 2, Math.min(breed * 0.3, 2.5)];
  for (const [a, b] of [
    [-half, -doorgang],
    [doorgang, half],
  ] as const) {
    plaats.vlak('glas').wand([op(0, a), op(0, b)], y, y + hoog - 0.1, { onder: 1 });
    plaats.lak(
      blok([0.07, hoog, 0.1], [0, 0, a === -half ? b : a], DONKERSTAAL),
      blok([b - a, 0.08, 0.1], [0, 0, (a + b) / 2], DONKERSTAAL),
    );
    plaats.hindernis(vlak(-0.08, 0.08, a, b), y, y + hoog);
  }
}

/** Luifel met de naam. Zonder zaak blijft die leeg: we verzinnen geen winkels. */
function luifel(plaats: Bouwplaats, pand: Winkelpand, { op, blok }: Pandmaat, zaak: Zaak | null) {
  const { breed, hoog, y, graden, laag } = pand;
  plaats.lak(
    blok([breed - 0.2, LUIFEL_HOOG, 0.2], [0, hoog - 0.1, 0], { kleur: zaak?.vlak ?? '#4a5055', ruw: 0.45 }),
    blok([breed - 0.4, 0.03, 0.04], [-0.12, hoog - 0.13, 0], licht('#ffe4b5', 1)),
  );
  if (!zaak) return;
  const [x, z] = op(-0.116, 0);
  // De hele luifel krijgt hetzelfde licht als de naam, zodat die er niet als een sticker op zit.
  const effen = plaats.borden.beeld(`effen ${zaak.vlak}`, 16, 16, (stift) => {
    stift.fillStyle = zaak.vlak;
    stift.fillRect(0, 0, 16, 16);
  });
  const [ex, ez] = op(-0.108, 0);
  plaats.borden.hang(laag, effen, [breed - 0.24, LUIFEL_HOOG - 0.06], { x: ex, y: y + hoog + 0.275, z: ez, graden });
  const lang = Math.min(breed - 0.5, 4);
  const px = Math.round((lang / 0.62) * 96);
  const beeld = plaats.borden.beeld(`gevel ${zaak.naam} ${px}`, px, 96, (stift) => tekenGevelnaam(stift, zaak, px, 96));
  plaats.borden.hang(laag, beeld, [lang, 0.62], { x, y: y + hoog + 0.275, z, graden });
}

/** De vloer waar een pand op staat moet hier open blijven; de winkel legt er zijn eigen vloer. */
export function pandgat(plaats: Bouwplaats, pand: Winkelpand): Punt[] {
  return maakPandmaat(plaats, pand).vlak(-0.02, pand.diep + 0.1, -pand.breed / 2, pand.breed / 2);
}

/** Onthoudt het antwoord een minuut: openingstijden veranderen niet per beeld. */
function perMinuut(vraag: (nu: Date) => boolean): () => boolean {
  let [minuut, antwoord] = [-1, false];
  return () => {
    const nu = new Date();
    const deze = Math.floor(nu.getTime() / 60_000);
    if (deze !== minuut) [minuut, antwoord] = [deze, vraag(nu)];
    return antwoord;
  };
}

/** Of een zaak nu open is; zonder bekende tijden geldt de gewone openingstijd van een stationswinkel. */
export const maakOpen = (uren: Zaak['uren']) => perMinuut((nu) => isOpen(uren.length > 0 ? uren : GEWOON, nu) === true);

/** De vrije ruimte in wereldmaten; `plek` past direct in `plaatsWinkel`. */
function binnenmaat({ stelsel }: Bouwplaats, { breed, diep, hoog, y, graden }: Winkelpand, { op }: Pandmaat): Stationswinkel['pand'] {
  const [x, z] = stelsel.naarWereld(...op(0, 0));
  const plek = { x, y: y + OP_DE_VLOER, z, hoek: stelsel.hoek(((graden + 180) * Math.PI) / 180) };
  return { plek, breed: breed - STIJLEN_M, diep, hoog };
}

/** Onze eigen, eenvoudige inrichting: glas, spullen en een vloer die dichtgaat met het rolluik. */
function richtZelfIn(plaats: Bouwplaats, pand: Winkelpand, maat: Pandmaat, zaak: Zaak, { id, open }: Stationswinkel) {
  const { breed, diep, hoog, y } = pand;
  if (zaak.inrichting === 'automatiek') plaats.hindernis(maat.vlak(0.4, diep, -breed / 2, breed / 2), y, y + hoog);
  else if (!pand.pui) glaspui(plaats, pand, maat);
  richtZaakIn(plaats, pand, maat, zaak);
  const half = breed / 2 - 0.12;
  plaats.vloer({ id, soort: 'hal', laag: 'tegel', vlak: maat.vlak(-DORPEL_M, diep, -half, half), hoogte: () => y, open });
}

export interface Pandkeuze {
  rolluiken: Rolluiken;
  /** Zegt van welke zaken een ander de binnenkant neerzet; die krijgen hier alleen wanden, plafond, luifel, naam en rolluik. */
  eigenInrichting?: ((winkel: Stationswinkel) => boolean) | undefined;
}

/** Bouwt een zaak met echte openingstijden: dicht is het rolluik beneden en kun je er niet in. */
export function bouwPand(plaats: Bouwplaats, pand: Winkelpand, zaak: Zaak | null, { rolluiken, eigenInrichting }: Pandkeuze) {
  plaats.laag = pand.laag;
  const maat = maakPandmaat(plaats, pand);
  const { breed, y, graden, vloer } = pand;
  const open = zaak ? maakOpen(zaak.uren) : () => false;
  casco(plaats, pand, maat, zaak ? WAND[zaak.inrichting] : '#8d9092');
  if (pand.letterwand) hangLetterwand(plaats, pand, maat, zaak, pand.letterwand);
  else luifel(plaats, pand, maat, zaak);
  if (pand.pui && zaak) zetSchuifpui(plaats, pand, maat);
  if (!zaak) {
    rolluiken.voeg(pand, open);
    aankleding(plaats, pand, maat);
    plaats.hindernis(maat.vlak(-0.1, 0.1, -breed / 2, breed / 2), y, y + pand.hoog);
    return;
  }
  const { naam, geschat, inrichting } = zaak;
  const winkel: Stationswinkel = {
    id: `winkel-${zaak.id}`, naam, geschat, tijdGeschat: zaak.uren.length === 0, open,
    soort: winkelsoort(zaak), tint: zaak.vlak, pand: binnenmaat(plaats, pand, maat),
  };
  rolluiken.voeg(pand, () => open() || Boolean(winkel.nogBinnen?.()));
  const leeg = eigenInrichting?.(winkel) ?? false;
  if (!leeg) {
    aankleding(plaats, pand, maat);
    richtZelfIn(plaats, pand, maat, zaak, winkel);
  }
  // Van een lege zaak kennen we de vloer niet: wie erheen wil, gaat voor de deur staan.
  const buiten = leeg || inrichting === 'automatiek';
  const [v, u] = maat.op(buiten ? -0.9 : 1.1, 0);
  plaats.plek({ id: winkel.id, soort: 'winkel', v, u, y, graden: graden + 180, naam, geschat, vloer: buiten ? vloer : winkel.id });
  plaats.geluid('winkel', v, y + 1, u, 14);
  plaats.winkels.push(winkel);
}
