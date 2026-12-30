import type { Standplaats } from '../neerzetten';

/**
 * Bordjes bij bekende plekken in Delft. De bordjes zelf en hun plek zijn bedacht: op vrije stoep volgens de BGT, met de plek
 * erachter als je leest. De feiten zijn nagezocht; wat bronnen verschillend vertellen, staat er niet op.
 */
export interface Infobord extends Standplaats {
  id: string;
  /** Zoals je het in een zin zegt: "Infobord over ...". */
  naam: string;
  /** In hoofdletters op het bord zelf. */
  kop: string;
  tekst: string;
}

export const BORD_HOOG = 1;
/** Zo ver leunt het paneel achterover, en zo groot is het, in meters. */
export const LEUNT = 0.9;
export const PANEEL = { breed: 0.72, hoog: 0.44 } as const;

const bord = (id: string, naam: string, kop: string, lat: number, lng: number, KIJKT_NAAR: number, tekst: string): Infobord =>
  ({ id, naam, kop, PLEK: { lat, lng }, KIJKT_NAAR, tekst });

export const INFOBORDEN: readonly Infobord[] = [
  bord('hugo', 'Hugo de Groot', 'HUGO DE GROOT', 52.0119905, 4.359727, 238.3,
    'Hugo de Groot, rechtsgeleerde. Geboren in Delft in 1583. Hij ontsnapte in een boekenkist uit Slot Loevestein.'),
  bord('nieuwekerk', 'de Nieuwe Kerk', 'NIEUWE KERK', 52.0120942, 4.360033, 238.3,
    'Nieuwe Kerk. De toren is bijna 109 meter hoog, de op één na hoogste kerktoren van Nederland. Willem van Oranje ligt hier begraven.'),
  bord('stadhuis', 'het stadhuis', 'STADHUIS', 52.0115611, 4.3586074, 59.6,
    'Stadhuis. Na de brand van 1618 opnieuw gebouwd door Hendrick de Keyser. De toren, De Steen, is veel ouder en bleef staan.'),
  bord('waag', 'de Waag', 'DE WAAG', 52.0113199, 4.358116, 67.3,
    'De Waag. Hier werden vroeger goederen gewogen. De voorgevel is uit 1770.'),
  bord('oudekerk', 'de Oude Kerk', 'OUDE KERK', 52.0125513, 4.3553014, 260.7,
    'Oude Kerk. De toren is 75 meter hoog en staat bijna twee meter scheef. De schilder Johannes Vermeer ligt hier begraven.'),
  bord('prinsenhof', 'het Prinsenhof', 'PRINSENHOF', 52.0121074, 4.3546028, 117,
    'Prinsenhof. Eerst een klooster, later het huis van Willem van Oranje. Hij werd hier op 10 juli 1584 doodgeschoten.'),
  bord('oostpoort', 'de Oostpoort', 'OOSTPOORT', 52.0108057, 4.368516, 225,
    'Oostpoort. Gebouwd rond 1400. De enige stadspoort van Delft die nog bestaat.'),
  bord('roos', 'molen De Roos', 'MOLEN DE ROOS', 52.0139255, 4.3514989, 101,
    'Molen De Roos. De laatste molen van de vijftien op de stadswallen van Delft. Er wordt nog steeds graan gemalen.'),
  bord('jesse', 'de Maria van Jessekerk', 'MARIA VAN JESSE', 52.0112854, 4.3612340, 136,
    'Maria van Jessekerk. Klaar in 1882. De twee torens lijken op die van de Oude Kerk en de Nieuwe Kerk.'),
  bord('hart', 'Het Blauwe Hart', 'HET BLAUWE HART', 52.0119007, 4.3606559, 53,
    'Het Blauwe Hart. Kunstwerk van Marcel Smink uit 1998, van blauw glas en staal. Als het donker is, brandt er licht in.'),
];
