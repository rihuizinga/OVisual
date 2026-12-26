import type { Klanknaam, Voorraad } from '../klank/voorraad';
import { zetVast } from '../mix/richten';

/** Wat een klank nodig heeft om te bestaan. */
export interface Kist {
  ctx: BaseAudioContext;
  voorraad: Voorraad;
}

/** Hoe het er nu voor staat met een geluid dat doorloopt. */
export interface Klankstand {
  sec: number;
  nu: number;
  /** Betekenis verschilt per soort. */
  sterkte: number;
  /** Toonhoogte door naderen of weggaan; 1 is stil. */
  doppler: number;
}

/** Een geluid dat klinkt totdat je het stopt. */
export interface Speler {
  uit: AudioNode;
  zet: (stand: Klankstand) => void;
  stop: (nu: number) => void;
}

export interface Lus {
  volume: AudioParam;
  tempo: AudioParam;
  uit: AudioNode;
  stop: (nu: number) => void;
}

/** Speelt een lus vanaf een willekeurige plek, zodat twee roltrappen niet gelijk lopen. */
export function speelLus({ ctx, voorraad }: Kist, naam: Klanknaam, naar: AudioNode, volume = 0): Lus {
  const [bron, sterkte] = [ctx.createBufferSource(), ctx.createGain()];
  bron.buffer = voorraad.haal(naam);
  bron.loop = true;
  zetVast(sterkte.gain, volume);
  zetVast(bron.playbackRate, 1);
  bron.connect(sterkte).connect(naar);
  bron.start(0, Math.random() * bron.buffer.duration);
  bron.onended = () => sterkte.disconnect();
  return { volume: sterkte.gain, tempo: bron.playbackRate, uit: sterkte, stop: (nu) => bron.stop(nu) };
}

export interface Eenmalig {
  begin: number;
  volume?: number;
  tempo?: number;
}

/** Speelt een korte klank en ruimt zichzelf op. Geeft de duur in seconden. */
export function speelKort({ ctx, voorraad }: Kist, naam: Klanknaam, naar: AudioNode, { begin, volume = 1, tempo = 1 }: Eenmalig): number {
  const [bron, sterkte] = [ctx.createBufferSource(), ctx.createGain()];
  bron.buffer = voorraad.haal(naam);
  zetVast(bron.playbackRate, tempo);
  zetVast(sterkte.gain, volume);
  bron.connect(sterkte).connect(naar);
  bron.onended = () => sterkte.disconnect();
  bron.start(begin);
  return bron.buffer.duration / tempo;
}

/** Meerdere lussen door één uitgang. */
export function bundel(ctx: BaseAudioContext, lussen: (uit: GainNode) => Lus[], zet: (stand: Klankstand, lussen: Lus[]) => void): Speler {
  const uit = ctx.createGain();
  const alle = lussen(uit);
  return { uit, zet: (stand) => zet(stand, alle), stop: (nu) => alle.forEach((lus) => lus.stop(nu)) };
}
