import type { Plaats } from '../../wereld/typen';
import type { Kist } from '../bron/speler';
import type { Klanknaam } from '../klank/voorraad';
import type { Mengtafel } from '../mix/mengtafel';
import { plaats, type Oor } from '../mix/plaatsing';
import { maakStrook, type Strook } from '../mix/stroken';
import type { Orgelbron } from '../typen';
import { zettingVan } from './orgelstand';
import { AANSPRAAK_S, isPijp, pijptoon, pijpVan, type Register } from './pijp';
import type { Orgelnoot } from './zetting';

/** Vlakbij op volle sterkte, en zacht hoorbaar vanaf ongeveer zestig meter. */
const BEREIK = { dichtbij: 8, ver: 64 };
/** Zo ver vooruit zetten we noten klaar; een trage telefoon tekent soms maar een paar beelden per seconde. */
const [VOORUIT_S, TE_LAAT_S] = [0.4, 0.05];
/** Loopt de maat zo ver weg van de muziek, dan springt de muziek mee. */
const SCHEEF_S = 0.09;
/** Zo'n groot verschil is geen haperen, maar een ander moment in het wijsje. */
const SPRONG_S = 1;
const MAX_TONEN = 24;
/** Hoe snel een pijp dichtgaat, en hoe snel alles stil is als je weg bent. */
const [DICHT_S, STIL_S] = [0.025, 0.12];
/** Het orgel is ruim zes meter breed: de houten pijpen en de poppen staan zo ver van het midden. */
const [HALF_M, HOOG_M] = [3.2, 1.6];

type Kant = 'links' | 'midden' | 'rechts';
const KANTEN: Record<Kant, number> = { links: -HALF_M, midden: 0, rechts: HALF_M };
const MIX: Record<Register, { kant: Kant; volume: number }> = {
  zang: { kant: 'midden', volume: 0.85 }, tegen: { kant: 'rechts', volume: 0.66 }, hout: { kant: 'links', volume: 0.58 },
  bas: { kant: 'midden', volume: 0.85 }, trom: { kant: 'rechts', volume: 0.62 }, roffel: { kant: 'links', volume: 0.34 },
  bekken: { kant: 'rechts', volume: 0.26 }, belLinks: { kant: 'links', volume: 0.36 }, belRechts: { kant: 'rechts', volume: 0.36 },
  klok: { kant: 'midden', volume: 0.42 }, bakje: { kant: 'links', volume: 0.42 },
};

const klankVan = ({ register, toets }: Orgelnoot): Klanknaam =>
  `orgel/${register}/${isPijp(register) || register === 'klok' ? pijpVan(register, toets) : 0}`;
const BAKJE: Orgelnoot = { register: 'bakje', tel: 0, duur: 1, toets: 60, kracht: 0.8 };
/** Wanneer het bakje rammelt, in seconden na het laatste akkoord. */
const RAMMEL_S = [1.2, 2.6, 4.7];

interface Toon {
  bron: AudioBufferSourceNode;
  kracht: GainNode;
  tot: number;
}

/** Speelt losse pijpen en slagen precies op tijd, en zet ze ook weer uit. */
function maakPijpen({ ctx, voorraad }: Kist, naar: (kant: Kant) => AudioNode) {
  const tonen = new Set<Toon>();
  return {
    speel(noot: Orgelnoot, begin: number, duur: number) {
      const { register, toets, kracht: hard } = noot;
      let samen = 0;
      for (const { tot } of tonen) if (tot > begin) samen++;
      if (samen >= MAX_TONEN) return;
      const [bron, kracht] = [ctx.createBufferSource(), ctx.createGain()];
      const naam = klankVan(noot);
      bron.buffer = voorraad.haal(naam);
      const vast = isPijp(register) || register === 'klok';
      bron.playbackRate.value = vast ? 2 ** ((toets - pijptoon(register, pijpVan(register, toets))) / 12) : 1;
      kracht.gain.value = hard * MIX[register].volume;
      bron.connect(kracht).connect(naar(MIX[register].kant));
      bron.start(begin);
      const toon: Toon = { bron, kracht, tot: begin + duur };
      if (isPijp(register)) {
        [bron.loop, bron.loopStart, bron.loopEnd] = [true, AANSPRAAK_S, bron.buffer.duration];
        kracht.gain.setTargetAtTime(0, toon.tot, DICHT_S);
        bron.stop(toon.tot + DICHT_S * 7);
      }
      tonen.add(toon);
      bron.onended = () => {
        kracht.disconnect();
        tonen.delete(toon);
      };
    },
    stil(nu: number) {
      for (const { bron, kracht } of tonen) {
        kracht.gain.cancelScheduledValues(nu);
        kracht.gain.setTargetAtTime(0, nu, STIL_S / 5);
        bron.stop(nu + STIL_S);
      }
    },
    bezig: () => tonen.size,
  };
}

/** Links en rechts van het midden, gezien door wie voor het orgel staat. */
export function plekOpFront({ x, y, z }: Plaats, hoek: number, opzij: number): Plaats {
  return { x: x - Math.cos(hoek) * opzij, y: y + HOOG_M, z: z - Math.sin(hoek) * opzij };
}

/** Eén draaiorgel. Het volgt de maat van het orgel zelf, zodat je hoort wat de poppen doen. */
export function maakOrgelstem(kist: Kist, tafel: Mengtafel, { plek, hoek = 0, speelt, maat, wijsje }: Orgelbron) {
  const { ctx, voorraad } = kist;
  const stroken: Record<Kant, Strook> = { links: maakStrook(ctx), midden: maakStrook(ctx), rechts: maakStrook(ctx) };
  const pijpen = maakPijpen(kist, (kant) => stroken[kant].in);
  const midden = () => (typeof plek === 'function' ? plek() : plek);
  let [open, speelde, nr] = [false, false, -1];
  /** Tijd op de geluidskaart waarop tel nul viel, en tot welke tel alles klaarstaat. */
  let [nul, tot] = [0, 0];
  let vorige = -1;

  function volg(oor: Oor, nu: number): boolean {
    let hoorbaar = false;
    for (const kant of Object.keys(KANTEN) as Kant[]) {
      const hier = plaats(oor, plekOpFront(midden(), hoek, KANTEN[kant]), BEREIK);
      hoorbaar ||= hier.volume > 0;
      if (open) stroken[kant].volg(hier, hier.volume, nu);
      else stroken[kant].begin(hier, hier.volume, tafel.ingang('omgeving', 'lucht'));
    }
    open = true;
    return hoorbaar;
  }

  function zwijg(nu: number) {
    if (speelde) pijpen.stil(nu);
    speelde = false;
  }

  function zetKlaar(nu: number) {
    const [tel, begint] = [maat(), !speelde];
    if (begint) nr = wijsje?.() ?? nr + 1;
    const { noten, tempo } = zettingVan(nr);
    const sec = 60 / tempo;
    const scheef = Math.abs(nu - tel * sec - nul);
    // Een beeld komt nooit precies op tijd; kleine verschillen tellen niet, anders hobbelt de muziek.
    if (begint || scheef > SCHEEF_S) nul = nu - tel * sec;
    if (!begint && scheef > SPRONG_S) pijpen.stil(nu);
    // Wat al klaarstond, komt niet nog een keer.
    if (begint || scheef > SPRONG_S) tot = tel - TE_LAAT_S / sec;
    const grens = (nu + VOORUIT_S - nul) / sec;
    for (const noot of noten) {
      if (noot.tel >= tot && noot.tel < grens) pijpen.speel(noot, Math.max(nu, nul + noot.tel * sec), noot.duur * sec);
    }
    [tot, speelde] = [Math.max(tot, grens), true];
  }

  return {
    ververs(oor: Oor) {
      const nu = ctx.currentTime;
      // Staat het geluid uit, dan staat deze klok stil. Dan zetten we niets klaar, anders komt straks alles tegelijk.
      if (nu === vorige) return;
      vorige = nu;
      if (!volg(oor, nu)) return zwijg(nu);
      if (!speelt()) {
        // Het slotakkoord mag uitklinken; daarna gaat de bak rond.
        if (speelde) RAMMEL_S.forEach((over) => pijpen.speel(BAKJE, nu + over, 1));
        speelde = false;
        return;
      }
      if (voorraad.heeft(orgelklanken())) zetKlaar(nu);
    },
    opruimen: () => pijpen.stil(ctx.currentTime),
    bezig: pijpen.bezig,
  };
}

/** Houdt de orgels in de wereld bij: een orgel dat weg is, zwijgt meteen. */
export function maakOrgelstemmen(kist: Kist, tafel: Mengtafel, orgels: ReadonlySet<Orgelbron>) {
  const stemmen = new Map<Orgelbron, ReturnType<typeof maakOrgelstem>>();
  return (oor: Oor) => {
    for (const [bron, stem] of stemmen) if (!orgels.has(bron)) {
      stem.opruimen();
      stemmen.delete(bron);
    }
    for (const bron of orgels) {
      const stem = stemmen.get(bron) ?? maakOrgelstem(kist, tafel, bron);
      stemmen.set(bron, stem);
      stem.ververs(oor);
    }
  };
}

let namen: readonly Klanknaam[] | null = null;
/** Alle pijpen en slagen die in een van de wijsjes voorkomen. */
export function orgelklanken(): readonly Klanknaam[] {
  namen ??= [...new Set([BAKJE, ...[0, 1, 2, 3].flatMap((nr) => zettingVan(nr).noten)].map(klankVan))];
  return namen;
}
