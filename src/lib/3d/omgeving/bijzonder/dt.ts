import type { Kleur } from '../pand/typen';
import type { Bijzonder } from './typen';

const BAKSTEEN: Kleur = [150, 122, 92];
const ZANDSTEEN: Kleur = [176, 164, 138];
const DONKER: Kleur = [96, 90, 80];
const LEI: Kleur = [82, 90, 98];

/** Delft. De gebouwen zijn herkenbaar op kleur en materiaal, niet steen voor steen nagebouwd. */
export const dt: Bijzonder = {
  panden: {
    '0503100000029905': {
      naam: 'Oude station (1885)', muur: '#8c6552', muurmateriaal: 'baksteen', raam: 'statig', kozijn: 'wit', plint: 'muur',
      dak: '#59616b', dakmateriaal: 'lei', banden: true, herkomst: 'geschat',
    },
    '0503100000034152': {
      naam: 'Station en stadskantoor', muur: '#8d9ba4', muurmateriaal: 'lensglas', raam: 'kantoor', kozijn: 'antraciet', plint: 'kantoor',
      dak: '#8f979c', dakmateriaal: 'trapdak', herkomst: 'geschat',
    },
    '0503100000000209': {
      naam: 'Nieuwe Kerk', muur: '#a48c6c', muurmateriaal: 'baksteen', raam: 'kerk', kozijn: 'grijs', plint: 'muur',
      dak: '#565e67', dakmateriaal: 'lei', herkomst: 'geschat',
    },
    '0503100000022523': {
      naam: 'Oude Kerk', muur: '#96755c', muurmateriaal: 'baksteen', raam: 'kerk', kozijn: 'grijs', plint: 'muur',
      dak: '#565e67', dakmateriaal: 'lei', herkomst: 'geschat',
    },
    '0503100000036823': { naam: 'Huis van Delft', weg: true, herkomst: 'bron' },
    '0503100000009501': {
      naam: 'De Bolk', muur: '#e4d9bd', muurmateriaal: 'stuc', raam: 'statig', kozijn: 'wit', plint: 'muur', herkomst: 'geschat',
    },
    '0503100000009662': { naam: 'Molen de Roos', weg: true, herkomst: 'geschat' },
  },
  torens: [
    {
      naam: 'Toren van de Nieuwe Kerk', lat: 52.01209, lng: 4.36018, hoek: 58,
      delen: [
        { zijden: 4, onder: 13, boven: 13, van: 0, tot: 34, kleur: BAKSTEEN, materiaal: 'baksteen', raam: 'kerk' },
        { zijden: 8, onder: 11, boven: 10.4, van: 34, tot: 58, kleur: ZANDSTEEN, materiaal: 'natuursteen', raam: 'kerk' },
        { zijden: 8, onder: 8.4, boven: 7.6, van: 58, tot: 76, kleur: DONKER, materiaal: 'natuursteen', raam: 'kerk' },
        { zijden: 8, onder: 8, boven: 0.3, van: 76, tot: 108.75, kleur: LEI, materiaal: 'lei' },
      ],
    },
    {
      naam: 'Toren van de Oude Kerk', lat: 52.01256, lng: 4.35541, hoek: -3,
      delen: [
        { zijden: 4, onder: 11, boven: 10.6, van: 0, tot: 48, kleur: BAKSTEEN, materiaal: 'baksteen', raam: 'kerk' },
        { zijden: 4, onder: 9.4, boven: 0.3, van: 48, tot: 75, kleur: BAKSTEEN, materiaal: 'baksteen' },
      ],
    },
    {
      naam: 'Molen de Roos', lat: 52.0139, lng: 4.35129, hoek: 20,
      delen: [
        { zijden: 4, onder: 12, boven: 12, van: 0, tot: 7.5, kleur: [140, 88, 68], materiaal: 'baksteen', raam: 'statig' },
        { zijden: 16, onder: 9.4, boven: 6.4, van: 7.5, tot: 22, kleur: [134, 84, 66], materiaal: 'baksteen' },
        { zijden: 8, onder: 13.4, boven: 13.4, van: 11.6, tot: 11.9, kleur: [150, 148, 136], materiaal: 'hout' },
        { zijden: 8, onder: 6.6, boven: 2.6, van: 22, tot: 26.4, kleur: [70, 78, 72], materiaal: 'hout' },
      ],
      wieken: { hoogte: 23.6, vlucht: 23.5 },
    },
  ],
};
