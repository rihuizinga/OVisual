import { BETAALTIJD_SEC } from '../kassa';
import { drukOp, nogTeScannen, rekenAfBijPersoneel } from '../scherm';
import { BALIE } from '../winkelstaat';
import type { Scanglas, Winkelruimte, Winkelstap } from './stap';
import type { Stand } from '../../3d/wereld/typen';

type Fase = 'begin' | 'zoek' | 'kijk' | 'pak' | 'rij' | 'kassa' | 'bereiding' | 'poort' | 'uit' | 'weg';

/** Iemand die boodschappen doet. Bewaar dit per persoon; `volgendeWinkelstap` werkt het bij. */
export interface Klant {
  id: string;
  toeval: () => number;
  fase: Fase;
  /** Vakken waar deze klant nog iets uit wil. */
  wil: string[];
  /** Welke kassa, als die gereserveerd is. */
  kassa: number;
  /** Hoe vaak achter elkaar gewacht; na een tijdje kiest iedereen iets anders. */
  geduld: number;
  /** Heeft het volgende product al vast, om te scannen. */
  heeftVast: boolean;
}

const MEEST_GEDULD = 14;
/** Zo snel is je hand bij de scanner, en zo lang duurt het daarna tot je arm weer zakt. */
const [PIEP_NA_SEC, ARM_ZAKT_SEC] = [0.45, 0.8];

export const maakKlant = (id: string, toeval: () => number = Math.random): Klant =>
  ({ id, toeval, fase: 'begin', wil: [], kassa: 0, geduld: 0, heeftVast: false });

const kies = <T>(lijst: readonly T[], toeval: () => number): T | undefined => lijst[Math.floor(toeval() * lijst.length)];
const tussen = (klant: Klant, van: number, tot: number) => van + klant.toeval() * (tot - van);

function wacht(klant: Klant, naam: string, duur: number): Winkelstap {
  klant.geduld++;
  return { naam, doel: null, gebaar: 'wachten', duur };
}

function begin(klant: Klant, { vakken, kaart, staat, plekken }: Winkelruimte): Winkelstap {
  const aantal = vakken.length === 0 || (kaart.length > 0 && klant.toeval() < 0.7) ? 0 : 1 + Math.floor(klant.toeval() * 3);
  klant.wil = Array.from({ length: aantal }, () => kies(vakken, klant.toeval)!.id);
  klant.fase = 'zoek';
  return {
    naam: 'binnenkomen', doel: plekken.binnen, gebaar: 'kijken', duur: tussen(klant, 0.4, 1.5),
    doe: () => aantal > 2 && staat.pakMandje(klant.id),
  };
}

/** De winkel gaat dicht: wat je hebt mag je nog afrekenen, daarna ga je weg. Geeft terug of de lopende stap vervalt. */
export function rondAf(klant: Klant, { staat }: Winkelruimte): boolean {
  if (!['begin', 'zoek', 'kijk', 'pak'].includes(klant.fase)) return false;
  klant.wil = [];
  klant.fase = staat.dingen(klant.id).length > 0 ? 'rij' : 'uit';
  return true;
}

/** Is iets op, dan maar iets anders. */
function zoek(klant: Klant, winkel: Winkelruimte): Winkelstap {
  const { staat, vakken, kaart } = winkel;
  staat.plaatsen.los(klant.id);
  const eerste = klant.wil[0];
  if (eerste === undefined || klant.geduld > MEEST_GEDULD) {
    klant.geduld = 0;
    klant.wil = [];
    const heeftIets = staat.dingen(klant.id).length > 0;
    klant.fase = heeftIets || kaart.length > 0 ? 'rij' : 'uit';
    return volgendeWinkelstap(klant, winkel);
  }
  if (staat.voorraad.aantal(eerste) === 0) {
    const anders = kies(vakken.filter(({ id }) => staat.voorraad.aantal(id) > 0), klant.toeval);
    klant.wil = [...(anders ? [anders.id] : []), ...klant.wil.slice(1)];
    return wacht(klant, 'twijfelen', tussen(klant, 0.8, 1.6));
  }
  const { sta } = vakken.find(({ id }) => id === eerste)!;
  if (!staat.plaatsen.claim(klant.id, sta)) {
    klant.wil = [...klant.wil.slice(1), eerste];
    return wacht(klant, 'even wachten', tussen(klant, 0.8, 1.8));
  }
  klant.fase = 'kijk';
  return { naam: 'kiezen', doel: sta, gebaar: 'kijken', duur: tussen(klant, 1.5, 6) };
}

function openen(klant: Klant, winkel: Winkelruimte): Winkelstap {
  const { deur } = winkel.vakken.find(({ id }) => id === klant.wil[0])!;
  klant.fase = 'pak';
  if (!deur) return volgendeWinkelstap(klant, winkel);
  return { naam: 'deur openen', doel: null, gebaar: 'drukken', duur: 0.8, doe: () => winkel.staat.openDeur(deur) };
}

function pakken(klant: Klant, { staat }: Winkelruimte): Winkelstap {
  const vak = klant.wil[0]!;
  return {
    naam: 'pakken', doel: null, gebaar: 'pakken', duur: tussen(klant, 0.9, 1.6),
    doe() {
      const hoe = staat.pak(klant.id, vak);
      klant.geduld = hoe === 'gepakt' ? 0 : klant.geduld + 1;
      if (hoe === 'deur dicht') klant.fase = 'kijk';
      else [klant.fase, klant.wil] = ['zoek', klant.wil.slice(1)];
    },
  };
}

function inDeRij(klant: Klant, winkel: Winkelruimte): Winkelstap {
  const { staat, plekken } = winkel;
  const plek = staat.rij.sluitAan(klant.id);
  if (plek === null) {
    if (klant.geduld < MEEST_GEDULD) return wacht(klant, 'drukke kassa', tussen(klant, 2, 5));
    // Te druk: netjes terugleggen en gaan.
    klant.fase = 'uit';
    return { naam: 'terugleggen', doel: null, gebaar: 'pakken', duur: 2, doe: () => void staat.help(klant.id) };
  }
  const vrij = plek === 0 ? staat.kassas.findIndex((kassa, i) => i !== staat.versperd && kassa.vrij(klant.id)) : -1;
  if (vrij >= 0 && staat.kassas[vrij]!.reserveer(klant.id)) {
    staat.rij.verlaat(klant.id);
    [klant.fase, klant.kassa] = ['kassa', vrij];
    return volgendeWinkelstap(klant, winkel);
  }
  return { naam: 'in de rij', doel: plekken.rij[plek] ?? null, gebaar: 'wachten', duur: 0.8 };
}

/** Eerst iets pakken, en het dan voor de scanner houden. */
function scannen(klant: Klant, doel: Stand | null, glas: Scanglas | undefined, piep: () => void): Winkelstap {
  klant.heeftVast = !klant.heeftVast;
  if (klant.heeftVast) return { naam: 'scannen', doel, gebaar: 'pakken', duur: tussen(klant, 0.6, 1.6) };
  return { naam: 'scannen', doel, gebaar: 'staan', duur: PIEP_NA_SEC, scan: glas ?? null, doe: piep, daarna: ARM_ZAKT_SEC };
}

function afrekenen(klant: Klant, winkel: Winkelruimte): Winkelstap {
  const { staat, plekken, zelfscan, kaart } = winkel;
  const kassa = staat.kassas[klant.kassa]!;
  const doel = plekken.kassa[klant.kassa] ?? null;
  const druk = (knop: string) => () => void drukOp(staat, kassa, klant.id, knop);
  const { fase, wie } = kassa.stand();
  const geldig = () => kassa.stand().wie === klant.id;
  if (wie !== klant.id) {
    // Te lang getreuzeld of weggestuurd: opnieuw aansluiten.
    klant.fase = 'rij';
    return volgendeWinkelstap(klant, winkel);
  }
  if (fase === 'bon') {
    klant.fase = staat.bereiding.wacht(klant.id) || staat.bereiding.voor(klant.id).length > 0 ? 'bereiding' : 'poort';
    return { naam: 'bonnetje pakken', doel, gebaar: 'pakken', duur: 0.8, doe: () => void staat.pakBon(klant.id) };
  }
  if (fase === 'betalen') return { naam: 'betalen', doel, gebaar: 'telefoon', duur: BETAALTIJD_SEC / 2 };
  if (!zelfscan && fase === 'welkom') {
    return {
      naam: 'bestellen', doel, geldig, gebaar: 'praten', duur: tussen(klant, 2, 4.5),
      doe() {
        if (staat.dingen(klant.id).length === 0 && kaart.length > 0) staat.neemAan(klant.id, kies(kaart, klant.toeval)!, BALIE);
        if (!rekenAfBijPersoneel(staat, kassa, klant.id)) klant.fase = 'uit';
      },
    };
  }
  switch (fase) {
    case 'welkom':
      return { naam: 'beginnen', doel, gebaar: 'drukken', duur: 1, doe: druk('begin'), geldig };
    case 'scannen':
      return nogTeScannen(staat, kassa, klant.id).length > 0
        ? scannen(klant, doel, plekken.scanners.kassa[klant.kassa], druk('scan'))
        : { naam: 'verder', doel, gebaar: 'drukken', duur: 0.8, doe: druk('verder') };
    case 'tasje':
      return { naam: 'tasje', doel, gebaar: 'drukken', duur: 1, doe: druk(klant.toeval() < 0.15 ? 'tas-ja' : 'tas-nee') };
    case 'betaalkeuze':
      return { naam: 'betalen', doel, gebaar: 'telefoon', duur: 1.2, doe: druk(klant.toeval() < 0.5 ? 'pas' : 'telefoon') };
  }
}

/** Wachten op koffie of een warm broodje, en het dan pakken. */
function wachtOpBalie(klant: Klant, { staat, plekken }: Winkelruimte): Winkelstap {
  const klaar = staat.bereiding.voor(klant.id)[0];
  if (klaar) {
    return {
      naam: 'ophalen', doel: plekken.ophalen, gebaar: 'pakken', duur: 1,
      doe: () => void staat.haalOp(klant.id, klaar.id),
    };
  }
  if (!staat.bereiding.wacht(klant.id)) {
    klant.fase = 'poort';
    return { naam: 'klaar', doel: null, gebaar: 'staan', duur: 0.2 };
  }
  const plek = plekken.wacht.find((stand) => staat.plaatsen.claim(klant.id, stand)) ?? null;
  return { naam: 'wachten op bestelling', doel: plek, gebaar: 'wachten', duur: 1.5 };
}

function naarBuiten(klant: Klant, { staat, plekken }: Winkelruimte): Winkelstap {
  const { poort } = plekken;
  staat.plaatsen.los(klant.id);
  if (klant.fase === 'poort' && poort) {
    klant.fase = 'uit';
    const doe = () => void (staat.pakBon(klant.id), staat.scanBon(klant.id));
    return {
      naam: 'bonnetje scannen', doel: poort, gebaar: 'staan', duur: PIEP_NA_SEC, scan: plekken.scanners.poort, doe, daarna: ARM_ZAKT_SEC,
    };
  }
  klant.fase = 'weg';
  return { naam: 'naar buiten', doel: plekken.buiten, gebaar: 'lopen', duur: 0, doe: () => void staat.vertrek(klant.id), klaar: true };
}

/**
 * Wat deze klant nu gaat doen. Vraag de volgende stap pas nadat iemand er is, `duur` voorbij is en `doe` is aangeroepen.
 * Haal je iemand eerder weg, roep dan `staat.vertrek(id)` aan.
 */
export function volgendeWinkelstap(klant: Klant, winkel: Winkelruimte): Winkelstap {
  switch (klant.fase) {
    case 'begin': return begin(klant, winkel);
    case 'zoek': return zoek(klant, winkel);
    case 'kijk': return openen(klant, winkel);
    case 'pak': return pakken(klant, winkel);
    case 'rij': return inDeRij(klant, winkel);
    case 'kassa': return afrekenen(klant, winkel);
    case 'bereiding': return wachtOpBalie(klant, winkel);
    default:
      if (klant.fase === 'uit' && winkel.plekken.poort && !winkel.staat.poortOpen()) klant.fase = 'poort';
      return naarBuiten(klant, winkel);
  }
}
