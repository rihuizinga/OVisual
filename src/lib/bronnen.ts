/** Namen zoals de makers ze vermeld willen hebben. */
export const BRON = {
  ns: 'NS',
  transitous: 'Transitous',
  osm: '© OpenStreetMap-bijdragers',
  /** Winkels en pakketpunten. */
  overture: 'Overture Maps Foundation (CDLA-Permissive 2.0)',
  /** DHL-punten, van DHL zelf. */
  dhl: 'DHL eCommerce',
  kadaster: 'Kadaster (CC BY 4.0)',
  luchtfoto: 'Beeldmateriaal.nl (CC BY 4.0)',
  borden: 'Nationaal Dataportaal Wegverkeer',
  /** Nationaal Wegenbestand: vrij te gebruiken (CC0), we noemen het toch. */
  wegen: 'Rijkswaterstaat, Nationaal Wegenbestand (CC0)',
  hoogte: 'Actueel Hoogtebestand Nederland (CC0)',
  cbs: 'CBS (CC BY 4.0)',
  monumenten: 'Rijksdienst voor het Cultureel Erfgoed, Rijksmonumentenregister',
  /** Foto's waarvan we vorm, maat en kleur afkijken; de foto's zelf staan niet in de app. */
  straatfotos: 'Mapillary (CC BY-SA 4.0)',
  weer: 'Open-Meteo (CC BY 4.0)',
  /** Toon dit met `UITLEG_STEMMEN` op elk scherm waar opnames uit `public/stemmen` klinken. */
  stemmen: 'Stemmen gemaakt met Piper, stem nl_BE-rdh, dataset r-dh/dutch-vl-tts (CC0 1.0)',
} as const;

export const UITLEG_STEMMEN =
  'De stemmen zijn door de computer gemaakt. Het zijn geen echte medewerkers of reizigers, en ze zijn niet van NS.';
