import type { Plaats } from '../../wereld/typen';
import { LUSSEN } from '../bron/lussen';
import type { Kist, Speler } from '../bron/speler';
import { maakTreinspeler, TREIN_BEREIK, TREIN_NODIG } from '../bron/trein';
import { afstandTot, dichtstbij, doppler, getalOf, OVERAL, plaats, type Oor, type Plaatsing } from '../mix/plaatsing';
import { kiesStemmen, MAX_LUSSEN } from '../mix/stemmen';
import { maakStrook, type Strook } from '../mix/stroken';
import type { Lusbron, Plek, Treinbron, Zone } from '../typen';

type Bron = Lusbron | Treinbron;
const UITLOOP_S = 0.35;
const TREIN_LUID = 0.85;
const TREIN_ZONE: Zone = 'station';

const waarde = (x: number | (() => number)) => Math.max(0, getalOf(typeof x === 'function' ? x() : x));
export const plekVan = (plek: Plek): Plaats => (typeof plek === 'function' ? plek() : plek);

interface Klinkend {
  speler: Speler;
  strook: Strook;
  afstand: number;
}

interface Rustend {
  strook: Strook;
  vanaf: number;
  /** Wat hier het laatst klonk; pas los te maken als het uitgedoofd is. */
  oud: AudioNode | null;
}

export interface Meting {
  bron: Bron;
  volume: number;
  belang: number;
  groep?: { naam: string; hoogstens: number };
  plaatsing: Plaatsing;
  sterkte: number;
  /** Afstand tot het midden, voor de toonhoogte van iets dat rijdt. */
  afstand: number;
}

export function meetTrein(bron: Treinbron, oor: Oor): Meting {
  const [kop, staart] = [bron.kop(), bron.staart()];
  const plaatsing = plaats(oor, dichtstbij(oor, kop, staart), TREIN_BEREIK);
  const sterkte = Math.abs(getalOf(bron.snelheid()));
  const luid = TREIN_LUID * getalOf(bron.doorlaat?.() ?? 1);
  const midden = { x: (kop.x + staart.x) / 2, y: (kop.y + staart.y) / 2, z: (kop.z + staart.z) / 2 };
  return { bron, sterkte, plaatsing, volume: plaatsing.volume * luid, belang: 1.5, afstand: afstandTot(oor, midden) };
}

export function meetLus(bron: Lusbron, oor: Oor): Meting {
  const recept = LUSSEN[bron.soort];
  const plek = bron.plek && plekVan(bron.plek);
  const plaatsing = plek ? plaats(oor, plek, recept.bereik) : OVERAL;
  const sterkte = waarde(bron.sterkte);
  const groep = recept.hoogstens ? { naam: bron.soort, hoogstens: recept.hoogstens } : undefined;
  const volume = plaatsing.volume * recept.luid(sterkte) * waarde(bron.volume ?? 1);
  return { bron, sterkte, plaatsing, volume, belang: recept.belang, groep, afstand: plek ? afstandTot(oor, plek) : 0 };
}

const isTrein = (bron: Bron): bron is Treinbron => 'familie' in bron;

/** Doorlopende geluiden: kiest wat je hoort en laat de rest zwijgen zonder rekentijd te kosten. */
export function maakDoorlopend(kist: Kist, naar: (zone: Zone) => AudioNode) {
  const klinkend = new Map<Bron, Klinkend>();
  const vrij: Rustend[] = Array.from({ length: MAX_LUSSEN }, () => ({ strook: maakStrook(kist.ctx), vanaf: 0, oud: null }));

  function begin({ bron, plaatsing, afstand }: Meting, nu: number): Klinkend | null {
    const nodig = isTrein(bron) ? TREIN_NODIG : LUSSEN[bron.soort].nodig;
    const plek = vrij.findIndex(({ vanaf }) => vanaf <= nu);
    if (!kist.voorraad.heeft(nodig) || plek < 0) return null;
    const { strook, oud } = vrij.splice(plek, 1)[0]!;
    oud?.disconnect();
    const speler = isTrein(bron) ? maakTreinspeler(kist, bron.familie) : LUSSEN[bron.soort].maak(kist, bron);
    speler.uit.connect(strook.in);
    strook.begin(plaatsing, 0, naar(isTrein(bron) ? TREIN_ZONE : (bron.zone ?? LUSSEN[bron.soort].zone)));
    const nieuw = { speler, strook, afstand };
    klinkend.set(bron, nieuw);
    return nieuw;
  }

  function stop(bron: Bron, { speler, strook }: Klinkend, nu: number) {
    strook.dicht(nu);
    speler.stop(nu + UITLOOP_S);
    vrij.push({ strook, vanaf: nu + UITLOOP_S + 0.02, oud: speler.uit });
    klinkend.delete(bron);
  }

  return {
    ververs(sec: number, metingen: Meting[], nu: number) {
      const keuze = kiesStemmen(metingen, (bron) => klinkend.has(bron));
      for (const [bron, stem] of klinkend) if (!keuze.has(bron)) stop(bron, stem, nu);
      for (const meting of metingen) {
        if (!keuze.has(meting.bron)) continue;
        const stem = klinkend.get(meting.bron) ?? begin(meting, nu);
        if (!stem) continue;
        const toon = isTrein(meting.bron) || LUSSEN[meting.bron.soort].rijdt ? doppler(meting.afstand, stem.afstand, sec) : 1;
        stem.afstand = meting.afstand;
        stem.speler.zet({ sec, nu, sterkte: meting.sterkte, doppler: toon });
        stem.strook.volg(meting.plaatsing, meting.volume, nu);
      }
    },
    bezig: () => klinkend.size,
  };
}
