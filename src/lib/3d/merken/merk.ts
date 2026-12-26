/**
 * Logo's van echte winkels en vervoerders, zoals ze in de echte wereld op die plek hangen.
 * Ze zijn van hun eigenaren en vallen niet onder de licentie van deze code.
 * Vraagt een eigenaar om verwijdering, zet dit dan op false: overal komt de gewone naam ervoor in de plaats.
 */
export const LOGOS_AAN = true;

/** Tekent een logo passend in een vak van `breed` bij `hoog`; zelf getekend, geen gekopieerd bestand. */
export type Merktekening = (ctx: CanvasRenderingContext2D, breed: number, hoog: number) => void;
