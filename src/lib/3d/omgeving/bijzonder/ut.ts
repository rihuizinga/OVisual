import type { Kleur } from '../pand/typen';
import type { Bijzonder } from './typen';

const BAKSTEEN: Kleur = [150, 124, 98];
const ZANDSTEEN: Kleur = [184, 172, 146];
const LEI: Kleur = [82, 90, 98];

/** Utrecht. Plek, stand en breedte van de Domtoren komen uit de omtrek in de BAG, de hoogten van de delen zijn geschat. */
export const ut: Bijzonder = {
  // De vorm van het Kadaster is een dichte doos met een punt erop; drie huizen ertegenaan kregen deels de hoogte van de toren.
  panden: {
    '0344100000039864': { naam: 'Domtoren', weg: true, herkomst: 'geschat' },
    '0344100000005581': { naam: 'Huis tegen de Domtoren', hoogstens: 13, herkomst: 'geschat' },
    '0344100000051237': { naam: 'Aanbouw tegen de Domtoren', hoogstens: 5, herkomst: 'geschat' },
    '0344100000039778': { naam: 'Huis naast de Domtoren', hoogstens: 14, herkomst: 'geschat' },
  },
  torens: [
    {
      naam: 'Domtoren', lat: 52.090653, lng: 5.121308, hoek: -18.5,
      delen: [
        { zijden: 4, onder: 18.6, boven: 18.2, van: 0, tot: 38, kleur: BAKSTEEN, materiaal: 'baksteen', raam: 'kerk' },
        { zijden: 4, onder: 3.4, boven: 2.6, van: 0, tot: 40, kleur: ZANDSTEEN, materiaal: 'natuursteen', hoekpunten: 17.2 },
        { zijden: 4, onder: 19.4, boven: 19.4, van: 37.4, tot: 38.8, kleur: ZANDSTEEN, materiaal: 'natuursteen' },
        { zijden: 4, onder: 15.8, boven: 15.4, van: 38.8, tot: 68, kleur: BAKSTEEN, materiaal: 'baksteen', raam: 'kerk' },
        { zijden: 4, onder: 2.8, boven: 2.2, van: 38.8, tot: 70, kleur: ZANDSTEEN, materiaal: 'natuursteen', hoekpunten: 14.6 },
        { zijden: 4, onder: 16.6, boven: 16.6, van: 67.4, tot: 68.8, kleur: ZANDSTEEN, materiaal: 'natuursteen' },
        { zijden: 4, onder: 2, boven: 0.2, van: 70, tot: 76, kleur: ZANDSTEEN, materiaal: 'natuursteen', hoekpunten: 14.6 },
        { zijden: 8, onder: 12, boven: 11.4, van: 68.8, tot: 96, kleur: ZANDSTEEN, materiaal: 'natuursteen', raam: 'kerk' },
        { zijden: 8, onder: 12.4, boven: 12.4, van: 95.4, tot: 97, kleur: ZANDSTEEN, materiaal: 'natuursteen' },
        { zijden: 8, onder: 10.4, boven: 0.3, van: 97, tot: 112.3, kleur: LEI, materiaal: 'lei' },
      ],
    },
  ],
};
