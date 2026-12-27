import type { Winkelplekken } from '@/lib/winkel/mensen/stap';
import type { Winkelstaat } from '@/lib/winkel/winkelstaat';
import type { Plaats, Stand } from '../../wereld/typen';

/** Zo dichtbij sta je in de rij, en zo ver weg ben je er weer uit. */
const [ERBIJ_M, ERUIT_M] = [1.2, 2.4];
/** Vooraan staan zonder naar de toonbank te gaan houdt anderen op: na zoveel seconden mogen zij voor. */
const TREUZEL_SEC = 45;
/** Zo dichtbij heb je de kaart voor je. Lezen mag zo lang als je wilt. */
const KAART_M = 1.7;
/** Zo dicht bij de kassa staat er niemand anders meer bij, en zo ver van je plek in de rij kun je doorschuiven. */
const [AAN_KASSA_M, SCHUIF_M] = [0.6, 0.5];

/** Wat de toonbank van de rij moet weten. */
export interface Beurt {
  /** Hoeveel klanten er nog voor je zijn. */
  voorJe: () => number;
  /** Waar je in de rij hoort te staan; null als je aan de beurt bent. */
  wachtplek: () => Stand | null;
  /** Wat je in de rij kunt doen: aansluiten of een plek opschuiven. */
  inRij: () => 'aansluiten' | 'doorschuiven' | null;
  /** Mag je nu iets vragen aan de toonbank? Sta je nog niet in de rij, dan sluit je hiermee achteraan aan. */
  aanDeBeurt: () => boolean;
  /** Sta je nu op deze plek? */
  staOp: (plek: Stand) => boolean;
}

export const ALTIJD_AAN_DE_BEURT: Beurt = {
  voorJe: () => 0, wachtplek: () => null, inRij: () => null, aanDeBeurt: () => true, staOp: () => false,
};

const ver = (a: Plaats, b: Plaats) => Math.hypot(a.x - b.x, a.z - b.z);

/**
 * Geeft de speler een plek in de rij, net als iedere andere klant. Aan de toonbank sluit je `vanzelf` aan door erbij te gaan staan. Bij
 * de zelfscan loop je langs de rij naar de schappen: daar hoor je er pas bij als je dat kiest, en niet meer zonder iets om te betalen.
 */
export function maakBeurt({ kassa, rij }: Pick<Winkelplekken, 'kassa' | 'rij'>, staat: Winkelstaat, wie: string, vanzelf = true) {
  /** Klaar of te lang gewacht: eerst een stukje weglopen, of weer iets bestellen. */
  let [voorbij, stil] = [false, 0];
  let hier: Plaats | null = null;
  const voorJe = () => (staat.rij.plek(wie) ?? staat.rij.lengte()) + (staat.kassas.some((een) => een.vrij(wie)) ? 0 : 1);
  const wachtplek = () => (voorJe() === 0 ? null : rij[Math.min(staat.rij.plek(wie) ?? staat.rij.lengte(), rij.length - 1)] ?? null);
  const uit = () => {
    staat.rij.verlaat(wie);
    stil = 0;
  };
  return {
    voorJe, wachtplek,
    staOp: (plek) => hier !== null && ver(hier, plek) <= SCHUIF_M,
    inRij() {
      const plek = wachtplek();
      if (!plek) return null;
      if (staat.rij.plek(wie) === null) return 'aansluiten';
      return hier && ver(hier, plek) > SCHUIF_M ? 'doorschuiven' : null;
    },
    volg(ik: Plaats, sec: number) {
      hier = ik;
      const aanKassa = Math.min(...kassa.map((plek) => ver(plek, ik)));
      staat.versperd = kassa.findIndex((plek) => ver(plek, ik) < AAN_KASSA_M);
      const achteraan = rij[Math.max(0, staat.rij.lengte() - 1)];
      const inRij = staat.rij.plek(wie);
      const eigen = inRij === null ? achteraan : rij[inRij];
      const afstand = Math.min(aanKassa, eigen && staat.rij.lengte() > 0 ? ver(eigen, ik) : Infinity);
      if (afstand > ERUIT_M || (!vanzelf && staat.dingen(wie).length === 0)) {
        voorbij = false;
        return uit();
      }
      if (staat.kassas.some((een) => een.stand().wie === wie)) {
        voorbij = true;
        return uit();
      }
      if (vanzelf && inRij === null && !voorbij && afstand < ERBIJ_M) staat.rij.sluitAan(wie);
      stil = inRij === 0 && aanKassa > KAART_M && staat.kassas.some((een) => een.vrij(wie)) ? stil + sec : 0;
      if (stil <= TREUZEL_SEC) return;
      voorbij = true;
      uit();
    },
    aanDeBeurt(): boolean {
      stil = 0;
      return staat.rij.sluitAan(wie) === 0;
    },
  } satisfies Beurt & Record<string, unknown>;
}
