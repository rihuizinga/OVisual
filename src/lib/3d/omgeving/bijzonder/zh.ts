import type { Bijzonder } from './typen';

/** Stations rond Delft. De vorm komt van het Kadaster; kleur en materiaal zijn geschat, niet gemeten. */
export const zh: Bijzonder = {
  panden: {
    '0518100000352766': { naam: 'Station Den Haag HS (1891)', weg: true, herkomst: 'bron' },
    '0599100100007430': { naam: 'Rotterdam Centraal, sporenkap', weg: true, herkomst: 'bron' },
    // Ouder deel van het station, onder de zuidrand van de kap.
    '0599100000700024': { naam: 'Rotterdam Centraal, onder de kap', weg: true, herkomst: 'bron' },
    // Vermoedelijk het metrostation onder de hal: het Kadaster trekt het omhoog tot in het dak.
    '0599100000677221': { naam: 'Rotterdam Centraal, metro', weg: true, herkomst: 'bron' },
    '0599100100004981': { naam: 'Rotterdam Centraal, stationshal', weg: true, herkomst: 'bron' },
    '0606100000021418': {
      naam: 'Station Schiedam Centrum', muur: '#76838a', muurmateriaal: 'glasgevel', raam: 'glasgevel', kozijn: 'grijs',
      plint: 'muur', dak: '#8a9195', dakmateriaal: 'zink', herkomst: 'geschat',
    },
  },
};
