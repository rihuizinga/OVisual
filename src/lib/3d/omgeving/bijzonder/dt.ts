import { BINNENSTAD } from './binnenstad';
import { CAMPUS } from './campus/panden';
import { MARKTPANDEN } from './markt/gevels/huizen';
import { STATIONSBUURT } from './stationsbuurt';
import type { Bijzonder } from './typen';

/** Delft. De gebouwen zijn herkenbaar op kleur en materiaal, niet steen voor steen nagebouwd. */
export const dt: Bijzonder = {
  panden: {
    ...BINNENSTAD,
    ...MARKTPANDEN,
    ...STATIONSBUURT,
    ...CAMPUS,
    '0503100000029905': { naam: 'Oude station (1885)', weg: true, herkomst: 'bron' },
    '0503100000034152': {
      naam: 'Station en stadskantoor', muur: '#33545c', muurmateriaal: 'lensglas', raam: 'geen', kozijn: 'antraciet', plint: 'muur',
      dak: '#d3d6d5', dakmateriaal: 'trapdak', opPlein: true, herkomst: 'geschat',
    },
    '0503100000000209': { naam: 'Nieuwe Kerk', weg: true, herkomst: 'bron' },
    '0503100000014169': { naam: 'Stadhuis', weg: true, herkomst: 'bron' },
    '0503100000022523': { naam: 'Oude Kerk', weg: true, herkomst: 'bron' },
    // Geen kantoorramen: hoge spitse ramen in de kerk, en een bijna dichte stadspoort.
    '0503100000028802': {
      ...BINNENSTAD['0503100000028802'], naam: 'Maria van Jessekerk', muurmateriaal: 'baksteen', raam: 'kerk', plint: 'muur',
      herkomst: 'geschat',
    },
    '0503100000032633': { naam: 'Oostpoort', muurmateriaal: 'baksteen', raam: 'geen', plint: 'muur', herkomst: 'geschat' },
    '0503100000036823': { naam: 'Huis van Delft', weg: true, herkomst: 'bron' },
    '0503100000036715': { naam: 'Hotel The Social Hub', weg: true, herkomst: 'bron' },
    '0503100000036329': { naam: 'Kantoor Van Leeuwenhoekpark', weg: true, herkomst: 'bron' },
    '0503100000009501': {
      naam: 'Buitenwatersloot 3', muur: '#e4d9bd', muurmateriaal: 'stuc', raam: 'statig', kozijn: 'wit', plint: 'muur', herkomst: 'geschat',
    },
    // Ligt onder de straat en de gracht; het Kadaster geeft hem toch een dak boven de grond.
    '0503100000035276': { naam: 'Spoorsingelgarage', weg: true, herkomst: 'bron' },
    '0503100000009662': { naam: 'Molen de Roos', weg: true, herkomst: 'geschat' },
  },
  torens: [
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
