import type { Gebaar, Houding } from '../../wereld/typen';
import type { TreinPlek } from '../vorm/spoorbocht';
import type { Omrekenen, Vak } from './bijToilet';
import type { Cabine } from './cabine';
import type { Toiletstand } from './toiletstand';

export type Bezoeksoort = 'reiziger' | 'schoonmaker';

/** Een reiziger of schoonmaker die zelf het toilet gebruikt. De trein houdt de tijd bij; de wereld tekent wie het is. */
export interface Toiletbezoek {
  wie: string;
  /** Waar de bezoeker is en wat die doet. Achter slot is er van buiten niets te zien. */
  houding: () => Houding;
  /** Achter slot: dan hoeft de bezoeker niet getekend te worden. */
  verborgen: () => boolean;
  /** Pas waar als de bezoeker weer buiten in de gang staat; tot die tijd is het toilet niet vrij. */
  klaar: () => boolean;
  /** Ophouden, bijvoorbeeld als de bezoeker moet uitstappen. Wie binnen is loopt eerst naar buiten: wacht op `klaar`. */
  breekAf: () => void;
}

type Punt = readonly [langs: number, opzij: number];
/** Loop ergens heen, blijf even bezig, of wacht tot iets waar is. */
type Taak = { naar: Punt } | { bezig: number; gebaar: Gebaar; kijk: Punt } | { tot: () => boolean };

const LOOP_MS = 0.9;
/** Na zo lang wachten op een deur geeft iemand het op. */
const GEDULD_SEC = 90;

const knel = (getal: number, laag: number, hoog: number) => Math.min(hoog, Math.max(laag, getal));

function plekken({ deur, wand, was, begin, pot, tot, droger, bak }: Cabine, vak: Vak) {
  const inVak = (langs: number, opzij: number): Punt => [knel(langs, vak.van, vak.tot), knel(opzij, vak.links, vak.rechts)];
  const midden = (deur.van + deur.tot) / 2;
  return {
    gang: [midden, wand - 0.45] as Punt, drempel: inVak(midden, vak.links),
    bijWas: inVak(was + begin, vak.rechts), was: [was + begin, 2] as Punt, droger: [droger[0], 2] as Punt, bak: [bak[0], 2] as Punt,
    bijPot: inVak(vak.tot, pot.opzij), pot: [tot, pot.opzij] as Punt,
  };
}

type Plekken = ReturnType<typeof plekken>;

/** Handen wassen zoals het hoort: zeep, water, drogen. */
function* handenwassen(stand: Toiletstand, { bijWas, was, droger }: Plekken): Generator<Taak> {
  yield { naar: bijWas };
  stand.zeep();
  yield { bezig: 1, gebaar: 'handenwassen', kijk: was };
  stand.kraan();
  yield { bezig: 4.2, gebaar: 'handenwassen', kijk: was };
  stand.droog();
  yield { bezig: 4.2, gebaar: 'handenwassen', kijk: droger };
}

function* reiziger({ stand, duur, anderBinnen }: Opzet, bij: Plekken): Generator<Taak> {
  // Eerst uit de deuropening, anders gaat de deur niet dicht.
  yield { naar: bij.bijPot };
  yield { tot: () => {
    stand.sluit();
    return stand.deurDicht() || anderBinnen();
  } };
  // Glipte er iemand mee naar binnen, dan gaat de bezoeker beleefd weer weg.
  if (anderBinnen()) return stand.openVanBinnen();
  stand.zetSlot(true);
  yield { bezig: duur, gebaar: 'staan', kijk: bij.pot };
  stand.pakPapier();
  yield { bezig: 1.4, gebaar: 'pakken', kijk: bij.pot };
  stand.spoel();
  yield { bezig: 1, gebaar: 'drukken', kijk: bij.pot };
  yield* handenwassen(stand, bij);
  stand.openVanBinnen();
}

/** De deur blijft open, zodat iedereen ziet dat er wordt schoongemaakt. */
function* schoonmaker({ stand, duur }: Opzet, bij: Plekken): Generator<Taak> {
  yield { naar: bij.bijPot };
  yield { bezig: duur / 2, gebaar: 'schoonmaken', kijk: bij.pot };
  stand.spoel();
  yield { naar: bij.bijWas };
  yield { bezig: duur / 2, gebaar: 'schoonmaken', kijk: bij.was };
  stand.maakSchoon();
  yield { bezig: 1.5, gebaar: 'pakken', kijk: bij.bak };
}

interface Opzet {
  wie: string;
  soort: Bezoeksoort;
  /** Hoe lang iemand op het toilet zit of schoonmaakt, in seconden. */
  duur: number;
  stand: Toiletstand;
  cabine: Cabine;
  vak: Vak;
  om: Omrekenen;
  /** Is er iemand anders binnen, of in de deuropening? */
  anderBinnen: () => boolean;
  anderInDeur: () => boolean;
}

/** Van slot, wachten tot niemand in de weg staat, en dan de gang op. */
function* naarBuiten({ stand, anderInDeur }: Opzet, bij: Plekken): Generator<Taak> {
  yield { tot: () => {
    stand.openVanBinnen();
    return stand.deurOpen() && !anderInDeur();
  } };
  yield { naar: bij.drempel };
  yield { naar: bij.gang };
}

/** Wacht in de gang tot het vrij is, gaat naar binnen, doet wat nodig is en loopt weer naar de gang. */
function* verloop(opzet: Opzet): Generator<Taak> {
  const { wie, soort, stand, cabine, vak, anderBinnen, anderInDeur } = opzet;
  const bij = plekken(cabine, vak);
  yield { tot: () => stand.neemIn(wie) };
  yield { tot: () => stand.deurOpen() && (anderBinnen() || !anderInDeur()) };
  if (!anderBinnen()) {
    yield { naar: bij.drempel };
    yield* soort === 'reiziger' ? reiziger(opzet, bij) : schoonmaker(opzet, bij);
    yield* naarBuiten(opzet, bij);
  }
  stand.verlaat(wie);
  if (!anderBinnen()) yield { tot: () => {
    stand.sluit();
    return !stand.wilOpen();
  } };
}

/** Houdt bij waar de bezoeker loopt en waar die mee bezig is. */
export function maakBezoek(opzet: Opzet) {
  const { wie, stand, cabine, vak, om } = opzet;
  const bij = plekken(cabine, vak);
  let taken = verloop(opzet);
  let taak = taken.next().value as Taak | undefined;
  let [langs, opzij]: Punt = bij.gang;
  let kijk: readonly [number, number] = [0, 1];
  let [sinds, loopt, gebaar]: [number, boolean, Gebaar] = [0, false, 'wachten'];

  function volgende() {
    sinds = 0;
    taak = taken.next().value as Taak | undefined;
    if (!taak) stand.verlaat(wie);
  }
  function breekAf() {
    if (!taak) return;
    // Wie binnen of in de deuropening is, houdt het toilet bezet tot die echt in de gang staat.
    taken = opzij > bij.gang[1] + 0.01 ? naarBuiten(opzet, bij) : (function* () {})();
    volgende();
  }
  /** Eén stap van de taak; waar als die af is. */
  function werk(nu: Taak, sec: number): boolean {
    loopt = false;
    if ('tot' in nu) {
      gebaar = 'wachten';
      return nu.tot();
    }
    if ('bezig' in nu) {
      gebaar = nu.gebaar;
      kijk = [nu.kijk[0] - langs, nu.kijk[1] - opzij];
      return sinds >= nu.bezig;
    }
    const [dl, dz] = [nu.naar[0] - langs, nu.naar[1] - opzij];
    const ver = Math.hypot(dl, dz);
    const deel = Math.min(1, (LOOP_MS * sec) / Math.max(ver, 1e-6));
    [langs, opzij] = [langs + dl * deel, opzij + dz * deel];
    if (ver < 0.01) return true;
    [kijk, loopt, gebaar] = [[dl, dz], true, 'lopen'];
    return deel === 1;
  }

  return {
    wie, breekAf,
    plek: (): TreinPlek => ({ langs, opzij, hoogte: cabine.vloer }),
    klaar: () => taak === undefined,
    verborgen: () => stand.opSlot() && opzij > cabine.wand,
    houding: (): Houding => ({
      ...om.plek({ langs, opzij, hoogte: cabine.vloer }), hoek: om.hoek(langs, kijk), gebaar, snelheid: loopt ? LOOP_MS : 0,
    }),
    stap(sec: number) {
      if (!taak) return;
      sinds += sec;
      if (werk(taak, sec)) volgende();
      else if ('tot' in taak && sinds > GEDULD_SEC) breekAf();
    },
  };
}

export type Bezoek = ReturnType<typeof maakBezoek>;
