import { meldGekocht } from '@/lib/winkel/scherm';
import { maakDraagboek, type Draagboek } from '@/lib/winkel/draagsel';
import type { Dienst, Klank } from '@/lib/winkel/winkelstaat';
import type { Opeten } from '@/lib/winkel/opeten';
import type { Tas } from '@/lib/winkel/tas';
import type { Omstander, Poorten } from '../../navigatie';
import type { Stationswinkel } from '../../station/typen';
import type { Afval } from '../../wereld/afval/afval';
import type { Plaats } from '../../wereld/typen';
import { bouwWinkelRustig, IK, verVan } from '../bouwWinkel';
import type { Winkelsoort } from '../indeling/typen';
import { zoekRustig, type Wegennet } from '../mensen/wegzoeker';
import { maakWinkelmensen, type Winkelmens } from '../mensen/winkelmensen';
import { maakPlaatser, plaatsWinkel } from '../plaatsWinkel';
import type { Werk } from '../werk';
import { maakRolluik } from './rolluik';

export interface Dienstmoment {
  actie: Dienst;
  /** Id van de winkel. */
  winkel: string;
  /** Wie het zegt, en waar diegene staat. */
  van: string;
  plek: Plaats;
}

export interface Winkelnieuws {
  /** Eén zin voor de speler. */
  bijMelding?: (tekst: string) => void;
  /** Personeel zegt nu iets tegen de speler; kies de zin met `kiesDienstzin`. */
  bijDienst?: (moment: Dienstmoment) => void;
  bijKlank?: (klank: Klank, plek: Plaats) => void;
}

export interface Zaakopzet extends Winkelnieuws {
  navigatie: Wegennet;
  toeval: () => number;
  tas: Tas;
  afval: Afval;
  opeten: Opeten;
  /** Hoe druk het is: 1 is gewoon, 0 is alleen personeel. */
  drukte: number;
  /** Waar klanten in het station vandaan komen. */
  aanloop?: () => Plaats | null;
  poorten?: Poorten | undefined;
}

const BEZETTING: Record<Winkelsoort, { klanten: number; personeel: number }> = {
  supermarkt: { klanten: 5, personeel: 1 }, koffie: { klanten: 4, personeel: 2 }, bakker: { klanten: 3, personeel: 1 },
  kiosk: { klanten: 2, personeel: 1 }, snacks: { klanten: 2, personeel: 0 }, winkel: { klanten: 2, personeel: 1 },
  grill: { klanten: 3, personeel: 1 }, perronkiosk: { klanten: 2, personeel: 1 },
};
/** Hoeveel mensen er in een winkel kunnen zijn. */
export function bezetting({ soort }: Stationswinkel, drukte: number) {
  const { klanten, personeel } = BEZETTING[soort!];
  return { klanten: Math.round(klanten * drukte), personeel };
}

/** Bij meer winkels dan dit verdelen de klanten zich, anders staan er in een groot station meer mensen dan een telefoon aankan. */
const VOL_TOT = 8;
export const druktePerWinkel = (drukte: number, winkels: number) => drukte * Math.min(1, VOL_TOT / Math.max(1, winkels));

/** Binnen deze afstand leeft een winkel; pas iets verder weg staat hij weer stil. */
const [LEEFT_M, STIL_M] = [22, 26];
/** Zo ver voor de deur hoor je nog bij de winkel. */
const [DREMPEL_M, RIJ_M] = [0.45, 3.6];
const BIJ_POORT_M = 1.4;
/** Zo lang blijf je bij het poortje staan voordat iemand helpt; onderweg naar de kassa kom je er ook langs. */
const WACHT_BIJ_POORT_SEC = 1.2;
/** Seconden winkelen die al voorbij zijn als je aankomt, zodat een open winkel nooit leeg begint. */
const VOORAF_SEC = 40;
const VOORAF_STAP = 0.1;
const [GAAT_DICHT, UITGELATEN] = [
  'De winkel gaat dicht. Wat je hebt, mag je nog afrekenen.', 'De winkel is dicht. Het personeel legt je spullen terug en laat je eruit.',
];

/** De speler nog binnen na sluitingstijd: betaald gaat het poortje vanzelf open, en anders helpt het personeel. */
function maakUitlater({ staat, plekken: { poort } }: ReturnType<typeof plaatsWinkel>, bijMelding?: (tekst: string) => void) {
  let [geholpen, sindsPoort] = [false, 0];
  return (ik: Plaats, sec: number) => {
    if (!poort || Math.hypot(ik.x - poort.x, ik.z - poort.z) > BIJ_POORT_M) return void ([geholpen, sindsPoort] = [false, 0]);
    sindsPoort += sec;
    if (staat.dingen(IK).length === 0) {
      if (!staat.poortOpen() && staat.scanBon(IK) !== 'open') staat.laatUit(IK);
    } else if (!geholpen && sindsPoort > WACHT_BIJ_POORT_SEC) {
      geholpen = true;
      staat.vraagHulp(IK);
      bijMelding?.(UITGELATEN);
    }
  };
}

/** De winkel zelf, op zijn plek in het station. */
function* zetWinkelNeer(winkelpand: Stationswinkel, opzet: Zaakopzet, draagboek: Draagboek, vanPersoneel: (actie: Dienst) => void) {
  const { id, naam, soort, tint, pand: { plek, ...maat } } = winkelpand;
  const { toeval, tas, afval, opeten, bijMelding, bijKlank } = opzet;
  const gebouwd = yield* bouwWinkelRustig({
    ...maat, soort: soort!, naam, tint, toeval, tasruimte: tas.ruimte,
    bijGekocht(wie, producten, bon) {
      draagboek.koop(wie, producten, bon);
      if (wie !== IK) return;
      tas.stop(...producten);
      bijMelding?.(meldGekocht(producten, bon));
    },
    bijBonnetje(wie) {
      if (wie !== IK) return;
      tas.houdAfval('bonnetje');
      opeten.neemAfval();
    },
    bijDienst: (actie, wie) => wie === IK && vanPersoneel(actie),
    ...(bijMelding && { bijMelding }),
    ...(bijKlank && { bijKlank: (klank, bron) => bijKlank(klank, plekVan(bron)) }),
  });
  const winkel = plaatsWinkel(gebouwd, plek, id, { afval, naWeggooien: opeten.neemAfval, suikeren: opeten.suikeren });
  yield;
  const bronnen = new Map(winkel.bedienbaar.map((ding) => [ding.id, ding.plek]));
  const schappen = new Map(winkel.ruimte.vakken.map((vak) => [vak.id, vak.sta]));
  const midden = winkel.plekken.kassa[0] ?? plek;
  const plekVan = (bron: string): Plaats => bronnen.get(`${id}-${bron}`)?.() ?? schappen.get(bron) ?? midden;
  return winkel;
}

/** Wie er van het personeel is, zegt iets tegen de speler. */
function laatZeggen(mensen: readonly Winkelmens[], winkel: string, actie: Dienst, bijDienst: Winkelnieuws['bijDienst']) {
  const wie = mensen.find(({ soort, aanwezig }) => soort === 'personeel' && aanwezig);
  if (!wie) return;
  const { x, y, z } = wie.houding;
  bijDienst?.({ actie, winkel, van: wie.id, plek: { x, y, z } });
}

/** Bij een luik hoort ook wie er in de rij staat erbij: zolang gaat het rolluik niet dicht. */
function maakIsBinnen({ soort, pand: { breed, diep } }: Stationswinkel) {
  const voor = soort === 'perronkiosk' ? RIJ_M : DREMPEL_M;
  return ({ x, y, z }: Plaats) => Math.abs(y) < 2 && Math.abs(x) < breed / 2 + 0.3 && z < voor && z > -diep - 0.3;
}

/** Eén echte winkel in een station: open en dicht op zijn eigen tijden, met mensen erin zolang jij in de buurt bent. */
export function* maakZaak(winkel: Stationswinkel, opzet: Zaakopzet) {
  const { id, naam, open, pand } = winkel;
  const { naarBinnen } = maakPlaatser(pand.plek);
  const bijKlank: Winkelnieuws['bijKlank'] = (klank, plek) => begonnen && opzet.bijKlank?.(klank, plek);
  const draagboek: Draagboek = maakDraagboek(() => binnen.staat);
  const binnen: ReturnType<typeof plaatsWinkel> = yield* zetWinkelNeer(winkel, { ...opzet, bijKlank }, draagboek, zeg);
  const mensen = maakWinkelmensen({ ...opzet, ...bezetting(winkel, opzet.drukte), ruimte: binnen.ruimte, naam: id, open });
  const laatUit = maakUitlater(binnen, opzet.bijMelding);
  // Wat er gebeurt voordat je er was (`begonnen`), hoor je niet.
  let [begonnen, klantBinnen, jijBinnen, leeft, wasOpen] = [false, false, false, false, open()];

  function zeg(actie: Dienst) {
    laatZeggen(mensen.mensen, id, actie, opzet.bijDienst);
  }

  /** Zolang er nog iemand binnen is, kan die er ook na sluitingstijd uit. */
  winkel.nogBinnen = () => jijBinnen || klantBinnen;
  const omhoog = () => open() || jijBinnen || klantBinnen;
  const rolluik = maakRolluik(pand, opzet.navigatie, { omhoog, pui: binnen.indeling.pui });
  const isBinnen = maakIsBinnen(winkel);

  function volgTijd(sec: number) {
    const nu = open();
    if (wasOpen && !nu && jijBinnen) opzet.bijMelding?.(GAAT_DICHT);
    wasOpen = nu;
    rolluik.volg(sec);
  }

  function volgAfstand(ver: number) {
    const was = leeft;
    leeft = ver < (leeft ? STIL_M : LEEFT_M);
    if (!leeft && (was || !open())) mensen.stuurWeg(open() ? 'bijPoortje' : 'iedereen');
    return was || leeft;
  }

  return {
    id, naam, tint: winkel.tint, open, binnen, draagboek, mensen: mensen.mensen,
    vloeren: binnen.vloeren,
    ver: (ik: Plaats) => verVan(pand, naarBinnen(ik)),
    leeft: () => leeft, omhoog,
    /** Achter een dicht rolluik is niets te zien, en ook niemand meer aan het werk. */
    zichtbaar: () => !rolluik.beneden(),
    /** Laat de winkel vast een tijdje draaien; doe dit nadat de vloeren in de navigatie staan. */
    *begin(): Werk<void> {
      yield* zoekRustig(opzet.navigatie, binnen.plekken.buiten, binnen.plekken.binnen);
      for (let sec = 0; open() && sec < VOORAF_SEC; sec += VOORAF_STAP) {
        mensen.stap(VOORAF_STAP);
        binnen.staat.tik(VOORAF_STAP);
        yield;
      }
      begonnen = true;
      mensen.gaRustig();
    },
    ververs(sec: number, ik: Plaats, anderen: readonly Omstander[]) {
      jijBinnen = isBinnen(naarBinnen(ik));
      klantBinnen = mensen.plekken('klant').some((plek) => isBinnen(naarBinnen(plek)));
      volgTijd(sec);
      if (!volgAfstand(verVan(pand, naarBinnen(ik)))) return;
      if (!rolluik.beneden()) mensen.stap(sec, anderen);
      for (const { id: wie, aanwezig } of mensen.mensen) if (!aanwezig) draagboek.vergeet(wie);
      if (jijBinnen && !open()) laatUit(ik, sec);
      binnen.ververs(sec, ik, mensen.plekken());
    },
    opruimen() {
      rolluik.opruimen();
      binnen.opruimen();
    },
  };
}

export type Zaak = ReturnType<typeof maakZaak> extends Werk<infer T> ? T : never;
