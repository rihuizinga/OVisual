import { bijToilet } from './toilet';
import { SCHERM_M, schermhoogte, type Omtrek, type Treinplan } from './typen';

/** Verder dan dit van een scherm lees je de kleine regels niet; ertussenin hangt er dus nog een. */
const TUSSEN_M = 8;
/** Van het plafond tot het kastje, van het kastje tot de zijwand, en zo ver blijft het van het midden van het gangpad. */
const [ONDER_PLAFOND_M, VAN_WAND_M, VAN_GANG_M] = [0.02, 0.04, 0.3];

const opHoogte = (plafond: number, breed: number) => plafond - ONDER_PLAFOND_M - schermhoogte(breed) / 2;

/** Midden boven het gangpad. */
export function hangScherm(uit: Treinplan, langs: number, plafond: number, richting: 1 | -1) {
  const { breed } = SCHERM_M;
  uit.schermen.push({ langs, hoogte: opHoogte(plafond, breed), opzij: 0, richting, breed });
}

/** Extra schermen tussen de twee aan de uiteinden, zodat er altijd een dichtbij is. Niet waar het gangpad om een toilet heen loopt. */
export function hangTussenin(uit: Treinplan, [van, tot]: readonly [number, number], plafond: number) {
  const vakken = Math.ceil((tot - van) / TUSSEN_M);
  for (let i = 1; i < vakken; i++) {
    const langs = van + ((tot - van) * i) / vakken;
    if (![-1, 1].some((kant) => bijToilet(uit, kant as 1 | -1, langs - 0.5, langs + 0.5, uit.instap))) hangScherm(uit, langs, plafond, 1);
  }
}

interface Dekmaat {
  plafond: number;
  /** Bovenkant en diepte van het bagagerek langs de wand; dat mag niet voor het scherm zitten. */
  rek: { boven: number; diep: number };
}

/** Op een laag dek hangen ze boven de stoelen naast het gangpad: daar loopt niemand met zijn hoofd tegenaan. */
export function hangOpDek(uit: Treinplan, omtrek: Omtrek, [van, tot]: readonly [number, number], { plafond, rek }: Dekmaat) {
  const vakken = Math.max(1, Math.ceil((tot - van) / TUSSEN_M));
  for (let i = 0; i <= vakken; i++) {
    const langs = van + ((tot - van) * i) / vakken;
    const wand = Math.min(omtrek.breedte(langs, plafond - ONDER_PLAFOND_M), omtrek.breedte(langs, rek.boven) - rek.diep) - VAN_WAND_M;
    const breed = Math.min(SCHERM_M.breed, wand - VAN_GANG_M);
    uit.schermen.push({ langs, hoogte: opHoogte(plafond, breed), opzij: breed / 2 - wand, richting: i < vakken ? 1 : -1, breed });
  }
}
