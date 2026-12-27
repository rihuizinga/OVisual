import { klem, vloeiend } from '@/lib/rekenen/getal';
import type { Personagehouding } from '../hand/drager';
import type { Pose } from '../pose';
import { maakPaalhand } from './paal';
import { maakTafelhanden } from './tafel';
import { dommelHouding, houdBoek, leesHouding, legOpLeuning, raamHouding, slaapt, type Tijdverdrijf } from './tijdverdrijf';
import { maakWieger } from './wiegen';

/** Zo lang duurt het om ergens mee te beginnen of te stoppen. */
const WISSEL_S = 0.8;
const SOORTEN = ['lezen', 'raam', 'dommelen'] as const satisfies readonly Tijdverdrijf['wat'][];
const [LEZEN, RAAM, DOMMELEN] = [0, 1, 2];

/** Wat mensen in de trein doen: lezen, naar buiten kijken, dommelen, een paal vasthouden en meewiegen. */
export function maakOnderweg() {
  const [paal, wieger, tafel] = [maakPaalhand(), maakWieger(), maakTafelhanden()];
  const vrij = { links: 0, rechts: 0 };
  let praat = 0;
  /** Wie praat, tilt om de beurt een hand op. */
  const tilt = (hand: -1 | 1) => 0.07 * praat * Math.max(0, Math.sin(tijd * 1.7 + hand * 1.3)) ** 2;
  const sterk = [0, 0, 0];
  let kant: -1 | 1 = 1;
  let [tijd, eigen] = [0, 0];
  const deel = (soort: number) => vloeiend(sterk[soort]!);
  return {
    volg(h: Personagehouding, sec: number, schaal: number, zit: number, rechtsVol: boolean, meteen: boolean) {
      const wat = h.doet && h.gebaar === 'zitten' && zit > 0.95 ? h.doet.wat : null;
      if (h.doet?.raam) kant = h.doet.raam;
      for (let i = 0; i < SOORTEN.length; i++) {
        const doel = SOORTEN[i] === wat ? 1 : 0;
        sterk[i] = meteen ? doel : klem(sterk[i]! + (doel ? sec : -sec) / WISSEL_S);
      }
      tafel.volg(h.tafel, zit, sec, meteen);
      paal.volg(h, sec, schaal, rechtsVol, meteen);
      wieger.volg(h, sec);
    },
    /** Hoe ver iemand hiermee bezig is: dan blijven telefoon en beker weg. */
    bezig: () => Math.max(sterk[0]!, sterk[1]!, sterk[2]!),
    leest: () => sterk[LEZEN]!,
    /** Voordat het skelet staat. */
    buig(p: Pose, nu: number, wie: number, zit: number) {
      [tijd, eigen] = [nu, wie];
      if (sterk[LEZEN]! > 0) leesHouding(p, deel(LEZEN), nu, wie);
      if (sterk[RAAM]! > 0) raamHouding(p, deel(RAAM), nu, wie, kant);
      if (sterk[DOMMELEN]! > 0) dommelHouding(p, deel(DOMMELEN), nu, wie, kant);
      wieger.zet(p, nu, wie, zit, paal.uit());
    },
    /** Legt handen op tafel, als `rechts` vrij is; `praten` is hoe ver iemand praat. Pas nadat het skelet staat. */
    legOpTafel(p: Pose, h: Personagehouding, schaal: number, rechts: number, praten: number) {
      praat = praten;
      vrij.links = 1 - deel(LEZEN);
      vrij.rechts = Math.min(vrij.links, rechts);
      tafel.zet(p, h, schaal, vrij, tilt);
    },
    /** Pas nadat het skelet staat. */
    zet(p: Pose, h: Personagehouding, schaal: number, zitting: number) {
      if (sterk[LEZEN]! > 0) houdBoek(p, h, schaal, zitting, deel(LEZEN), tijd, eigen, Math.max(tafel.ligt(-1), tafel.ligt(1)));
      if (sterk[RAAM]! > 0) legOpLeuning(p, schaal, deel(RAAM) * (1 - tafel.ligt(kant)), kant);
      paal.zet(p, h, schaal);
    },
    /** Wie slaapt heeft de ogen dicht en de mond een beetje open. */
    gezicht(uit: Float32Array, begin: number) {
      if (sterk[DOMMELEN]! === 0) return;
      const diep = deel(DOMMELEN) * klem(slaapt(tijd, eigen) * 5 + 0.25);
      uit[begin]! *= 1 - diep;
      uit[begin + 1] = Math.max(uit[begin + 1]!, 0.1 * diep * slaapt(tijd, eigen));
    },
  };
}
