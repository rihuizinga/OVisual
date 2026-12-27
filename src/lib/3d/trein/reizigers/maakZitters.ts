import * as THREE from 'three';
import { maakToeval, type Toeval } from '@/lib/rekenen/toeval';
import type { Plaats } from '../../wereld/typen';
import type { Spoorbocht, TreinPlek } from '../vorm/spoorbocht';
import { magBewegen } from '@/lib/beweging';
import { maakBinnenkaart, maakStoelbeheer, type Binnenkaart, type Binnenruimte, type Stoelbeheer } from './binnenkaart';
import { maakConducteurdienst } from './controle/dienst';
import { maakFiguren, maakVasten, ZICHT_M, type Inzittende } from './figuren';
import { CONDUCTEURS } from '../../personage/conducteur';
import { garderobe, type Garderobe } from './garderobe';
import { kiesZitters } from './kiesZitters';
import { maakMeereizigers, type Instapper, type Meereizigers } from './meereizigers';
import type { Passagier } from './passagier';

export interface Zittersopzet {
  /** Van 0 (nacht) tot 1 (spits); een schatting. */
  drukte: number;
  /** Dezelfde trein heeft altijd dezelfde mensen. */
  zaad: number;
  /** Dragen ze een jas? */
  koud?: boolean;
}

/** Iemand die uit de trein gaat, met de plek en kijkrichting in de trein. */
export type Uitstapper = Pick<Instapper, 'wie' | 'uiterlijk' | 'plek' | 'hoek'>;

/** Vanaf deze drukte staan er ook mensen, en zo groot is dan hooguit de kans per plek bij een paal; een schatting. */
const [SPITS, STAAT_KANS] = [0.6, 0.35];
/** Staande mensen krijgen nummers na alle stoelen. */
const NA_DE_STOELEN = 900;

function zetStaanders(
  { zetNeer }: Meereizigers, { staplekken }: Binnenkaart, { drukte, zaad }: Zittersopzet, { kleren }: Garderobe, toeval: Toeval,
) {
  const kans = ((drukte - SPITS) / (1 - SPITS)) * STAAT_KANS;
  staplekken.forEach((plek, i) => {
    if (toeval() < kans) zetNeer((zaad % 1_000) * 1_000 + NA_DE_STOELEN + i, kleren[Math.floor(toeval() * kleren.length)]!, plek);
  });
}

/** Pas als er iemand loopt of staat, hoeven we te weten waar dat kan. */
function maakLoopdienst(bocht: Spoorbocht, ruimte: Binnenruimte, bezet: Stoelbeheer, opzet: Zittersopzet, kast: Garderobe) {
  let [kaart, lopers]: [Binnenkaart | null, Meereizigers | null] = [null, null];
  const zoekKaart = (): Binnenkaart => (kaart ??= maakBinnenkaart(ruimte, bezet));
  return {
    kaart: zoekKaart,
    er: () => lopers,
    maak(): Meereizigers {
      if (lopers) return lopers;
      lopers = maakMeereizigers(bocht, zoekKaart());
      if (opzet.drukte > SPITS) zetStaanders(lopers, zoekKaart(), opzet, kast, maakToeval(opzet.zaad + 1));
      return lopers;
    },
  };
}

type Figuren = ReturnType<typeof maakFiguren>;

/** Wie onderweg instapte, geeft de trein op een volgend station weer af. */
const maakUitstapdienst = (lopers: () => Meereizigers | null, figuren: () => Figuren | null, rustig: boolean) => ({
  /** Bijna bij het station: een paar mensen gaan bij de deur staan. */
  vraag: () => lopers()?.uitstap.vraag(rustig),
  /** Geeft iemand die bij de deur klaarstaat aan het station; vanaf dit beeld tekent de trein die niet meer. */
  neem(): Uitstapper | null {
    const mens = lopers()?.uitstap.neem();
    if (!mens) return null;
    figuren()?.laatLos(mens);
    const { passagier: { nummer, uiterlijk }, plek: { x, y, z }, hoek } = mens;
    return { wie: nummer, uiterlijk, plek: { langs: x, opzij: z, hoogte: y }, hoek };
  },
});

/** Iedereen in de trein: op een vaste stoel, staand, en wie onderweg instapt. Alleen wie dichtbij is wordt getekend. */
export function maakZitters(bocht: Spoorbocht, ruimte: Binnenruimte, opzet: Zittersopzet) {
  const { drukte, zaad, koud = false } = opzet;
  const zitters = kiesZitters(ruimte.stoelen, drukte, maakToeval(zaad));
  const bezet = maakStoelbeheer(zitters.map(({ stoel }) => stoel));
  const kast = garderobe(koud);
  const [groep, rustig] = [new THREE.Group(), !magBewegen()];
  let vasten: readonly Inzittende[] = [];
  let figuren: Figuren | null = null;
  const lopers = maakLoopdienst(bocht, ruimte, bezet, opzet, kast);
  let tijd = 0;
  const mensen = () => [...vasten, ...(lopers.er()?.mensen ?? []), ...conducteur.mensen()];

  const nummer = zaad % CONDUCTEURS;
  const conducteur = maakConducteurdienst({ bocht, kaart: lopers.kaart, nummer, uiterlijk: () => kast.conducteurs[nummer]!, groep });

  /** Waar iemand in beeld komt; null zolang de kleren nog gemaakt worden. */
  function klaar() {
    if (!figuren) {
      if (!kast.isKlaar()) return null;
      vasten = maakVasten(bocht, ruimte.stoelen, zitters, kast.kleren, zaad);
      figuren = maakFiguren(bocht, mensen, [...kast.kleren, ...kast.conducteurs]);
      return null;
    }
    if (!figuren.groep.parent) {
      if (!figuren.pas()) return null;
      groep.add(figuren.groep);
    }
    return figuren;
  }

  return {
    groep,
    bezet,
    /** De conducteur, zolang hij in de trein is. */
    conducteur: conducteur.wereld,
    /** Loopt er nog iemand naar een stoel? Dan is het gangpad vol. */
    loopt: () => lopers.er()?.loopt() ?? false,
    /** Iedereen die je hier ziet zitten of staan. */
    passagiers: (): Passagier[] => (figuren?.groep.parent && groep.visible ? figuren.passagiers() : []),
    /**
     * Neemt iemand over die op het station is ingestapt; vanaf dit beeld tekent de trein die. `anderen` zijn de stoelen van wie nog volgt.
     * Null als dat nu niet kan, of als iemand te ver weg is om hier te tekenen; met `altijd` telt die afstand niet.
     */
    neemMee(wie: Instapper, ik: Plaats, anderen: readonly TreinPlek[], altijd = false): Passagier | null {
      if (!figuren?.groep.parent) return null;
      const speler = bocht.naarTrein(ik);
      if (!altijd && Math.abs(speler.langs - wie.plek.langs) > ZICHT_M) return null;
      const mens = lopers.maak().neemMee(wie, speler, anderen);
      figuren.zetNu(mens, ik);
      return mens.passagier;
    },
    uitstap: maakUitstapdienst(lopers.er, () => figuren, rustig),
    /** Elk beeld. `ik` is waar de speler is, in de wereld. */
    ververs(sec: number, ik: Plaats) {
      const beeld = klaar();
      if (!beeld) return;
      const hier = bocht.naarTrein(ik);
      groep.visible = hier.langs > -ZICHT_M && hier.langs < bocht.lengte + ZICHT_M && Math.abs(hier.opzij) < ZICHT_M;
      if (!groep.visible) return;
      if (drukte > SPITS) lopers.maak();
      tijd += sec;
      lopers.er()?.ververs(sec, hier);
      conducteur.ververs(sec, beeld.getekend(), hier, rustig);
      beeld.ververs(sec, tijd, ik);
    },
    opruimen: () => figuren?.opruimen(),
  };
}

export type Zitters = ReturnType<typeof maakZitters>;
