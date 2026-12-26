/** Gebouw waarvan iemand de kleur of het materiaal op de kaart heeft gezet (OpenStreetMap). Wat ontbreekt is null. */
export type Kaartpand = [
  lat: number, lng: number, grondvlak: number,
  gevelkleur: string | null, gevelmateriaal: string | null, dakkleur: string | null, dakmateriaal: string | null,
];
