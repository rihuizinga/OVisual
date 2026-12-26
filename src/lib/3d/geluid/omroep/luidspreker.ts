import type { Mengtafel } from '../mix/mengtafel';
import type { Omroepplek } from './stationsomroep';

/** Een luidspreker aan het plafond geeft geen lage en geen hele hoge tonen. */
const [LAAG_HZ, HOOG_HZ] = [260, 5200];
const [VOLUME, BEGIN_S, AFBREEK_S] = [0.75, 0.03, 0.12];

export interface Omroepstuk {
  buffer: AudioBuffer;
  /** Seconden stilte erna. */
  rust: number;
}

/** Speelt stukjes van een omroep precies achter elkaar af, door alle luidsprekers tegelijk. */
export function maakLuidspreker(ctx: BaseAudioContext, tafel: Pick<Mengtafel, 'ingang'>) {
  function filter(type: BiquadFilterType, hz: number) {
    const deel = ctx.createBiquadFilter();
    deel.type = type;
    deel.frequency.value = hz;
    return deel;
  }

  return (zin: readonly Omroepstuk[], plek: Omroepplek, volume: number, klaar: () => void): (() => void) => {
    const [begin, uit] = [filter('highpass', LAAG_HZ), ctx.createGain()];
    uit.gain.value = VOLUME * volume;
    begin.connect(filter('lowpass', HOOG_HZ)).connect(uit).connect(tafel.ingang('omroepen', plek));
    let om = ctx.currentTime + BEGIN_S;
    const bronnen = zin.map(({ buffer, rust }) => {
      const bron = ctx.createBufferSource();
      bron.buffer = buffer;
      bron.connect(begin);
      bron.start(om);
      om += buffer.duration + rust;
      return bron;
    });
    const rondAf = () => {
      uit.disconnect();
      klaar();
    };
    bronnen.at(-1)!.onended = rondAf;
    return () => {
      uit.gain.setTargetAtTime(0, ctx.currentTime, AFBREEK_S / 4);
      bronnen.forEach((bron) => bron.stop(ctx.currentTime + AFBREEK_S));
    };
  };
}
