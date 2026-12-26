import type { Kleur } from '../pand/typen';
import type { Bijzonder } from './typen';

const BAKSTEEN: Kleur = [146, 118, 92];
const ZANDSTEEN: Kleur = [178, 168, 146];
const LEI: Kleur = [82, 90, 98];
const KOPERGROEN: Kleur = [112, 140, 124];

/** Losse torens in andere steden. Plek, stand en breedte komen uit de BAG, de totale hoogte is bekend, de rest is geschat. */
export const torens: Bijzonder = {
  panden: {
    '0307100000333887': { naam: 'Onze-Lieve-Vrouwetoren, Amersfoort', weg: true, herkomst: 'geschat' },
    '0014100010924795': { naam: 'Martinitoren, Groningen', weg: true, herkomst: 'geschat' },
  },
  torens: [
    {
      naam: 'Onze-Lieve-Vrouwetoren', lat: 52.155174, lng: 5.387204, hoek: -25.3,
      delen: [
        { zijden: 4, onder: 13.6, boven: 13.2, van: 0, tot: 27, kleur: BAKSTEEN, materiaal: 'baksteen', raam: 'kerk' },
        { zijden: 4, onder: 3, boven: 2.4, van: 0, tot: 28, kleur: ZANDSTEEN, materiaal: 'natuursteen', hoekpunten: 13.4 },
        { zijden: 4, onder: 14.2, boven: 14.2, van: 26.6, tot: 27.8, kleur: ZANDSTEEN, materiaal: 'natuursteen' },
        { zijden: 4, onder: 12.4, boven: 12, van: 27.8, tot: 52, kleur: BAKSTEEN, materiaal: 'baksteen', raam: 'kerk' },
        { zijden: 4, onder: 2.4, boven: 1.8, van: 27.8, tot: 53.5, kleur: ZANDSTEEN, materiaal: 'natuursteen', hoekpunten: 11.8 },
        { zijden: 4, onder: 13, boven: 13, van: 51.4, tot: 52.6, kleur: ZANDSTEEN, materiaal: 'natuursteen' },
        { zijden: 8, onder: 9.6, boven: 9.2, van: 52.6, tot: 73, kleur: ZANDSTEEN, materiaal: 'natuursteen', raam: 'kerk' },
        { zijden: 8, onder: 6.4, boven: 8, van: 73, tot: 77, kleur: LEI, materiaal: 'lei' },
        { zijden: 8, onder: 8, boven: 2.4, van: 77, tot: 84, kleur: LEI, materiaal: 'lei' },
        { zijden: 8, onder: 3, boven: 3, van: 84, tot: 88, kleur: LEI, materiaal: 'lei' },
        { zijden: 8, onder: 3.6, boven: 0.2, van: 88, tot: 98.3, kleur: LEI, materiaal: 'lei' },
      ],
    },
    {
      naam: 'Martinitoren', lat: 53.219382, lng: 6.56821, hoek: -19.4,
      delen: [
        { zijden: 4, onder: 15.4, boven: 15, van: 0, tot: 26, kleur: ZANDSTEEN, materiaal: 'natuursteen', raam: 'kerk' },
        { zijden: 4, onder: 15.8, boven: 15.8, van: 25.4, tot: 26.6, kleur: ZANDSTEEN, materiaal: 'natuursteen' },
        { zijden: 4, onder: 13.8, boven: 13.4, van: 26.6, tot: 47, kleur: ZANDSTEEN, materiaal: 'natuursteen', raam: 'kerk' },
        { zijden: 4, onder: 14.4, boven: 14.4, van: 46.4, tot: 47.8, kleur: ZANDSTEEN, materiaal: 'natuursteen' },
        { zijden: 8, onder: 10.4, boven: 9.8, van: 47.8, tot: 66, kleur: ZANDSTEEN, materiaal: 'natuursteen', raam: 'kerk' },
        { zijden: 8, onder: 10.4, boven: 10.4, van: 65.4, tot: 66.6, kleur: ZANDSTEEN, materiaal: 'natuursteen' },
        { zijden: 8, onder: 8.6, boven: 5, van: 66.6, tot: 74, kleur: LEI, materiaal: 'lei' },
        { zijden: 8, onder: 5, boven: 4.8, van: 74, tot: 82, kleur: KOPERGROEN, materiaal: 'metaal' },
        { zijden: 8, onder: 5.6, boven: 0.2, van: 82, tot: 96.8, kleur: KOPERGROEN, materiaal: 'metaal' },
      ],
    },
  ],
};
