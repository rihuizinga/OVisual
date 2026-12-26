import { afstandM } from '../../src/lib/afstand.ts';
import type { Coordinaat } from '../../src/services/ov/types.ts';

const TUSSEN_PUNTEN_M = 20;

/** Leest een lijn in het compacte formaat van Google, met `precisie` cijfers achter de komma. */
export function leesPolylijn(tekst: string, precisie: number): Coordinaat[] {
  const punten: Coordinaat[] = [];
  const stand = [0, 0];
  let plek = 0;
  while (plek < tekst.length) {
    for (const as of [0, 1]) {
      let [waarde, schuif] = [0, 0];
      let deel: number;
      do {
        deel = tekst.charCodeAt(plek++) - 63;
        waarde += (deel & 31) * 2 ** schuif;
        schuif += 5;
      } while (deel >= 32 && plek < tekst.length);
      stand[as]! += waarde % 2 ? -(waarde + 1) / 2 : waarde / 2;
    }
    punten.push({ lat: stand[0]! / 10 ** precisie, lng: stand[1]! / 10 ** precisie });
  }
  return punten;
}

/** Laat punten weg die vlak op elkaar volgen; op de kaart zie je dat niet. */
export function dunUit(punten: Coordinaat[]): Coordinaat[] {
  let vorige: Coordinaat | null = null;
  return punten
    .filter((punt, i) => {
      if (vorige && i < punten.length - 1 && afstandM(vorige, punt) < TUSSEN_PUNTEN_M) return false;
      vorige = punt;
      return true;
    })
    .map(({ lat, lng }) => ({ lat: Number(lat.toFixed(5)), lng: Number(lng.toFixed(5)) }));
}
