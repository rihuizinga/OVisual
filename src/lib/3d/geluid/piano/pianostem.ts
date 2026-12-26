import type { Plaats } from '../../wereld/typen';
import type { Kist } from '../bron/speler';
import type { Klanknaam } from '../klank/voorraad';
import type { Mengtafel } from '../mix/mengtafel';
import { begrens, plaats, type Oor } from '../mix/plaatsing';
import { maakStrook } from '../mix/stroken';
import { hertz, snaarVan, toonVan } from './snaar';

const BEREIK = { dichtbij: 2.2, ver: 38 };
export const MAX_TONEN = 16;
/** Harder dan dit mag één toon niet: met tien vingers tegelijk moet het nog zuiver zijn. */
const VOLUME = 0.34;
/** Hoe vlug de demper een toon stopt. De hoogste snaren hebben geen demper, net als bij een echte piano. */
const [DEMP_S, KAP_S, ZONDER_DEMPER] = [0.075, 0.018, 90];

interface Toon {
  toets: number;
  bron: AudioBufferSourceNode;
  kracht: GainNode;
  /** Wanneer hij begint, en wanneer hij vanzelf stil is. */
  begin: number;
  tot: number;
  los: boolean;
}

export const pianoklank = (toets: number): Klanknaam => `piano/${snaarVan(toets)}`;

/** Laat een toon uitklinken en zet hem daarna echt uit. */
function demp(toon: Toon, wanneer: number, traag: number) {
  toon.los = true;
  const eind = wanneer + traag * 7;
  toon.kracht.gain.cancelScheduledValues(wanneer);
  toon.kracht.gain.setTargetAtTime(0, wanneer, traag);
  if (eind >= toon.tot) return;
  toon.tot = eind;
  toon.bron.stop(eind);
}

/** Eén aanslag. Zacht aangeslagen vilt geeft minder boventonen: het klinkt dan ronder, en niet alleen zachter. */
function slaAan({ ctx, voorraad }: Kist, toets: number, hard: number, begin: number, naar: AudioNode): Toon {
  const [bron, helder, kracht] = [ctx.createBufferSource(), ctx.createBiquadFilter(), ctx.createGain()];
  const tempo = 2 ** ((toets - toonVan(snaarVan(toets))) / 12);
  bron.buffer = voorraad.haal(pianoklank(toets));
  bron.playbackRate.value = tempo;
  helder.type = 'lowpass';
  helder.frequency.value = Math.min(ctx.sampleRate * 0.45, hertz(toets) * 1.5 + 500 + 9500 * hard ** 2);
  kracht.gain.value = VOLUME * hard ** 1.5;
  bron.connect(helder).connect(kracht).connect(naar);
  bron.start(begin);
  return { toets, bron, kracht, begin, tot: begin + bron.buffer.duration / tempo, los: false };
}

/** Speelt pianotonen op één plek in de wereld. Elke toon is zacht tot hard, meerdere tegelijk, en gaat altijd weer uit. */
export function maakPianostem(kist: Kist, tafel: Mengtafel) {
  const { ctx, voorraad } = kist;
  const strook = maakStrook(ctx);
  const tonen = new Set<Toon>();
  let [plek, geplaatst]: [Plaats | null, boolean] = [null, false];

  /** Is het vol, dan stopt eerst wat al losgelaten is, en anders wat het langst klinkt. */
  function maakPlaats(nu: number) {
    for (const toon of tonen) if (toon.tot < nu) tonen.delete(toon);
    const over = [...tonen].sort((a, b) => Number(b.los) - Number(a.los) || a.begin - b.begin);
    while (over.length >= MAX_TONEN) {
      const weg = over.shift()!;
      demp(weg, nu, KAP_S);
      tonen.delete(weg);
    }
  }

  function volg(oor: Oor, nu: number) {
    if (!plek) return;
    const hier = plaats(oor, plek, BEREIK);
    if (geplaatst) return strook.volg(hier, hier.volume, nu);
    strook.begin(hier, hier.volume, tafel.ingang('omgeving', 'station'));
    geplaatst = true;
  }

  return {
    /** `kracht` van 0 tot 1. Met `over` begint de toon zoveel seconden later: zo blijft een liedje precies in de maat. */
    aan(toets: number, kracht: number, waar: Plaats, oor: Oor, over = 0) {
      const nu = ctx.currentTime;
      if (plek !== waar) [plek, geplaatst] = [waar, false];
      if (plaats(oor, waar, BEREIK).volume <= 0) return;
      volg(oor, nu);
      const [begin, hard] = [nu + Math.max(0, over), begrens(kracht, 0.05, 1)];
      for (const toon of tonen) if (toon.toets === toets && !toon.los) demp(toon, begin, KAP_S);
      maakPlaats(nu);
      const toon = slaAan(kist, toets, hard, begin, strook.in);
      tonen.add(toon);
      toon.bron.onended = () => {
        toon.kracht.disconnect();
        tonen.delete(toon);
      };
    },
    uit(toets: number, over = 0) {
      const wanneer = ctx.currentTime + Math.max(0, over);
      for (const toon of tonen) if (toon.toets === toets && !toon.los) {
        if (toets < ZONDER_DEMPER) demp(toon, Math.max(wanneer, toon.begin), DEMP_S);
        else toon.los = true;
      }
    },
    /** Alles meteen stil, ook wat nog moest beginnen. */
    stil() {
      const nu = ctx.currentTime;
      for (const toon of tonen) demp(toon, nu, KAP_S);
    },
    /** Rekent deze tonen alvast uit, zodat de eerste aanslag niet te laat komt. */
    zetKlaar: (toetsen: readonly number[]) => void voorraad.heeft([...new Set(toetsen.map(pianoklank))]),
    ververs: (oor: Oor) => volg(oor, ctx.currentTime),
    /** Tonen die nog niet zijn losgelaten. */
    vast: () => [...tonen].filter(({ los }) => !los).map(({ toets }) => toets),
    bezig: () => tonen.size,
  };
}

export type Pianostem = ReturnType<typeof maakPianostem>;
