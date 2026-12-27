import { kleur } from '../bouwer';
import { KAST_M, type Kookplek } from './kast';

const [STAAL, ZWART, PASTA, GLOEI] = [kleur('#c3c8cb'), kleur('#1d1e20'), kleur('#efd68c'), kleur('#ff6a2a', 1.6)];
const SAUZEN = [kleur('#c93a26'), kleur('#6f9e3c'), kleur('#f0dca4')];
const LAMP = kleur('#ffe2ae', 1.4);

/** Kookplaat met een grote pan pasta en drie pannetjes saus. */
export function bouwFornuis({ bouw, gloed, breed, vrij }: Kookplek) {
  bouw.doos({ op: [0, KAST_M, 0.26], maat: [breed - 0.1, 0.02, 0.38], kleur: ZWART, zonder: ['onder'] });
  const pan = (x: number, z: number, straal: number, hoog: number, inhoud: typeof PASTA) => {
    gloed.buis([x, KAST_M + 0.02, z], straal * 1.12, 0.003, GLOEI, 18);
    bouw.buis([x, KAST_M + 0.023, z], straal, hoog, STAAL, 18);
    bouw.buis([x, KAST_M + 0.023 + hoog, z], straal * 0.9, 0.003, inhoud, 18);
  };
  const groot = -breed * 0.26;
  pan(groot, 0.25, 0.14, 0.2, PASTA);
  for (const kant of [-1, 1]) {
    bouw.doos({ op: [groot + kant * 0.165, KAST_M + 0.17, 0.25], maat: [0.05, 0.014, 0.07], kleur: ZWART });
  }
  SAUZEN.forEach((saus, i) => {
    const x = breed * (0.02 + i * 0.17);
    pan(x, i % 2 ? 0.2 : 0.3, 0.068, 0.07, saus);
    bouw.doos({ op: [x, KAST_M + 0.075, (i % 2 ? 0.2 : 0.3) + 0.12], maat: [0.022, 0.014, 0.12], kleur: ZWART });
  });
  gloed.doos({ op: [0, KAST_M + vrij - 0.02, 0.28], maat: [breed - 0.14, 0.02, 0.1], kleur: LAMP, zonder: ['boven'] });
}
