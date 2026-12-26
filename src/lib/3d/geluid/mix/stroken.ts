import type { Plaatsing } from './plaatsing';
import { plan, richt, zetVast } from './richten';

/** Eén mengstrook: volume, doffer op afstand, links of rechts. Stroken worden hergebruikt. */
export interface Strook {
  in: AudioNode;
  /** Meteen goed zetten, op een moment dat de strook stil is. */
  begin: (plaatsing: Plaatsing, volume: number, naar: AudioNode, wanneer?: number) => void;
  volg: (plaatsing: Plaatsing, volume: number, nu: number) => void;
  dicht: (nu: number) => void;
}

export function maakStrook(ctx: BaseAudioContext): Strook {
  const [volume, filter, kant] = [ctx.createGain(), ctx.createBiquadFilter(), ctx.createStereoPanner()];
  filter.type = 'lowpass';
  // Per blokje van 3 milliseconden bijstellen is genoeg, en scheelt ruim de helft van de rekentijd.
  filter.frequency.automationRate = 'k-rate';
  kant.pan.automationRate = 'k-rate';
  zetVast(volume.gain, 0);
  volume.connect(filter).connect(kant);
  let aangesloten: AudioNode | null = null;
  const helder = (hz: number) => Math.min(hz, ctx.sampleRate * 0.45);
  return {
    in: volume,
    begin(plaatsing, sterkte, naar, wanneer) {
      if (aangesloten !== naar) {
        kant.disconnect();
        kant.connect(naar);
        aangesloten = naar;
      }
      const moment = wanneer ?? ctx.currentTime;
      const waarden: [AudioParam, number][] = [
        [volume.gain, sterkte], [filter.frequency, helder(plaatsing.helderHz)], [kant.pan, plaatsing.pan],
      ];
      for (const [param, waarde] of waarden) {
        param.cancelScheduledValues(moment);
        plan(param, waarde, moment);
      }
    },
    volg(plaatsing, sterkte, nu) {
      richt(volume.gain, sterkte, nu, 0.07);
      richt(filter.frequency, helder(plaatsing.helderHz), nu, 0.07);
      richt(kant.pan, plaatsing.pan, nu, 0.07);
    },
    dicht: (nu) => richt(volume.gain, 0, nu, 0.05),
  };
}
