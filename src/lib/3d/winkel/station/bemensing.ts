import { huiskleur } from '../../merken/winkels';
import type { Stationswinkel } from '../../station/typen';
import type { Plaats } from '../../wereld/typen';
import type { Winkelmens } from '../mensen/winkelmensen';
import { schortkleur } from '../vorm/stijl/stijl';
import { staatBuiten, winkelsInZicht } from './inZicht';
import { schortVan } from './mensenbeeld';
import { bezetting, druktePerWinkel, type Zaak } from './zaak';

/** Eén lijst met alle mensen van alle winkels samen: op elke plek hoort steeds iemand uit dezelfde winkel. */
export function maakBemensing(panden: readonly Stationswinkel[], zaken: ReadonlyMap<string, Zaak>, vol: number) {
  const drukte = druktePerWinkel(vol, panden.length);
  let inZicht = new Set(panden);
  const plaatsen = panden.flatMap((winkel) => {
    const { klanten, personeel } = bezetting(winkel, drukte);
    return Array.from({ length: klanten + personeel }, (_, nummer) => ({ winkel, nummer }));
  });
  const mensOp = (i: number) => zaken.get(plaatsen[i]!.winkel.id)?.mensen[plaatsen[i]!.nummer];
  const zaakVan = (i: number) => zaken.get(plaatsen[i]!.winkel.id);
  return {
    drukte,
    aantal: plaatsen.length,
    zaakVan,
    /** Wie er op deze plek in de lijst nu is. */
    wie(i: number): Winkelmens | null {
      const zaak = zaakVan(i);
      const mens = zaak?.leeft() && zaak.zichtbaar() ? mensOp(i) : undefined;
      return mens?.aanwezig ? mens : null;
    },
    /** Of je die kunt zien: achter de wanden van een winkel niet, tenzij iemand net buiten loopt. */
    ziet: (i: number, { houding }: Winkelmens) => inZicht.has(plaatsen[i]!.winkel) || staatBuiten(plaatsen[i]!.winkel.pand, houding),
    /** De winkels staan er al als de mensen komen, dus dan is bekend wie er werkt. */
    schort: (i: number) => schortVan(mensOp(i), schortkleur(plaatsen[i]!.winkel.soort, huiskleur(plaatsen[i]!.winkel))),
    kijk(oog: Plaats) {
      inZicht = winkelsInZicht(panden, oog);
    },
    isInZicht: (id: string) => [...inZicht].some((winkel) => winkel.id === id),
  };
}
