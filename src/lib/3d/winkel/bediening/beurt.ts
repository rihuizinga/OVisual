import type { Winkelplekken } from '@/lib/winkel/mensen/stap';
import type { Winkelstaat } from '@/lib/winkel/winkelstaat';
import type { Plaats } from '../../wereld/typen';

/** Zo dichtbij sta je in de rij, en zo ver weg ben je er weer uit. */
const [ERBIJ_M, ERUIT_M] = [1.2, 2.4];
/** Vooraan staan zonder iets te doen houdt anderen op: na zoveel seconden mogen zij voor. */
const TREUZEL_SEC = 20;

const ver = (a: Plaats, b: Plaats) => Math.hypot(a.x - b.x, a.z - b.z);

/** Geeft de speler een plek in de rij voor de toonbank, net als iedere andere klant. */
export function maakBeurt({ kassa, rij }: Pick<Winkelplekken, 'kassa' | 'rij'>, staat: Winkelstaat, wie: string) {
  /** Klaar of te lang gewacht: eerst een stukje weglopen, of weer iets bestellen. */
  let [voorbij, stil] = [false, 0];
  const uit = () => {
    staat.rij.verlaat(wie);
    stil = 0;
  };
  return {
    volg(ik: Plaats, sec: number) {
      const aanKassa = Math.min(...kassa.map((plek) => ver(plek, ik)));
      const achteraan = rij[Math.max(0, staat.rij.lengte() - 1)];
      const inRij = staat.rij.plek(wie);
      const eigen = inRij === null ? achteraan : rij[inRij];
      const afstand = Math.min(aanKassa, eigen && staat.rij.lengte() > 0 ? ver(eigen, ik) : Infinity);
      if (afstand > ERUIT_M) {
        voorbij = false;
        return uit();
      }
      if (staat.kassas.some((een) => een.stand().wie === wie)) {
        voorbij = true;
        return uit();
      }
      if (inRij === null && !voorbij && afstand < ERBIJ_M) staat.rij.sluitAan(wie);
      stil = inRij === 0 && staat.kassas.some((een) => een.vrij(wie)) ? stil + sec : 0;
      if (stil <= TREUZEL_SEC) return;
      voorbij = true;
      uit();
    },
    /** Mag je nu iets vragen aan de toonbank? Sta je nog niet in de rij, dan sluit je hiermee achteraan aan. */
    aanDeBeurt(): boolean {
      stil = 0;
      return staat.rij.sluitAan(wie) === 0;
    },
  };
}
