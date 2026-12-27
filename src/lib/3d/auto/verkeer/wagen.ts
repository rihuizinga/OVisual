import { MATEN } from '../model/maten';
import type { Autosoort, Geparkeerd } from '../typen';
import { maakPad } from './pad';
import { verschil, type Stuk } from './rijnet';
import type { Voertuig } from './zicht';

const [OPTREKKEN_MS2, REMMEN_MS2] = [1.7, 7];
const VERING = 9;

export interface Uiterlijk { id: string; soort: Autosoort; kleur: string; kenteken: number }
type Hoogte = (x: number, z: number) => number;

/** Een auto die zelf een route rijdt. `langs` is hoe ver zijn voorbumper is. */
export function maakWagen(uiterlijk: Uiterlijk, begin: Stuk, vanaf: number, hoogte: Hoogte) {
  const { lang, breed, wielbasis } = MATEN[uiterlijk.soort];
  const pad = maakPad(begin);
  const over = (lang - wielbasis) / 2;
  let [langs, snelheid, gereden, stil] = [vanaf, begin.top * 0.8, 0, 0];
  let remt = false;
  const auto: Geparkeerd = { ...uiterlijk, x: 0, y: 0, z: 0, hoek: 0, helling: 0, rit: { stuur: 0, gereden: 0 } };

  /** Beide assen staan op de route; zo snijdt de achterkant een bocht af zoals in het echt. */
  function zet(zacht: number) {
    const [voor, achter] = [pad.plekOp(langs - over), pad.plekOp(langs - over - wielbasis)];
    const hoek = Math.atan2(voor.x - achter.x, achter.z - voor.z);
    const [hoogVoor, hoogAchter] = [hoogte(voor.x, voor.z), hoogte(achter.x, achter.z)];
    const [y, helling] = [(hoogVoor + hoogAchter) / 2, Math.atan2(hoogVoor - hoogAchter, wielbasis)];
    Object.assign(auto, {
      x: (voor.x + achter.x) / 2, z: (voor.z + achter.z) / 2, hoek,
      y: auto.y + (y - auto.y) * zacht, helling: auto.helling + (helling - auto.helling) * zacht,
      rit: { stuur: Math.max(-0.6, Math.min(0.6, verschil(voor.hoek, hoek))), gereden, licht: true, remt },
    });
  }
  zet(1);

  return {
    id: uiterlijk.id, soort: uiterlijk.soort, pad, lang, halfBreed: breed / 2, auto,
    langs: () => langs,
    snelheid: () => snelheid,
    /** Hoe lang hij al stilstaat, in seconden. */
    stil: () => stil,
    voertuig: (): Voertuig => ({
      x: auto.x, z: auto.z, hoek: auto.hoek, langs: [Math.sin(auto.hoek), -Math.cos(auto.hoek)],
      halfLang: lang / 2, halfBreed: breed / 2, snelheid,
    }),
    rijd(sec: number, top: number) {
      const eerst = snelheid;
      snelheid = Math.max(0, Math.max(Math.min(snelheid + OPTREKKEN_MS2 * sec, top), snelheid - REMMEN_MS2 * sec));
      if (snelheid < 0.05 && top < 0.3) snelheid = 0;
      remt = snelheid === 0 || (snelheid < eerst - 0.6 * sec);
      const weg = snelheid * sec;
      langs += weg;
      gereden += weg;
      stil = snelheid < 0.1 ? stil + sec : 0;
      pad.vergeetTot(langs - lang - 4);
      zet(1 - Math.exp(-sec * VERING));
    },
  };
}
export type Wagen = ReturnType<typeof maakWagen>;
