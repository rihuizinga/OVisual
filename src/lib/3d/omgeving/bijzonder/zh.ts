import type { Bijzonder } from './typen';

/** Stations rond Delft. De vorm komt van het Kadaster; kleur en materiaal zijn geschat, niet gemeten. */
export const zh: Bijzonder = {
  panden: {
    '0518100000352766': {
      naam: 'Station Den Haag HS (1891)', muur: '#8c5040', muurmateriaal: 'baksteen', raam: 'statig', kozijn: 'wit', plint: 'muur',
      dak: '#59616b', dakmateriaal: 'lei', banden: true, herkomst: 'geschat',
    },
    '0599100100007430': {
      naam: 'Rotterdam Centraal, sporenkap', muur: '#8d979c', muurmateriaal: 'glasgevel', raam: 'glasgevel', kozijn: 'grijs',
      plint: 'muur', dak: '#a3a9ac', dakmateriaal: 'zink', herkomst: 'geschat',
    },
    '0599100100004981': {
      naam: 'Rotterdam Centraal, stationshal', muur: '#8d979c', muurmateriaal: 'glasgevel', raam: 'glasgevel', kozijn: 'grijs',
      plint: 'muur', dak: '#a3a9ac', dakmateriaal: 'zink', herkomst: 'geschat',
    },
    '0606100000021418': {
      naam: 'Station Schiedam Centrum', muur: '#76838a', muurmateriaal: 'glasgevel', raam: 'glasgevel', kozijn: 'grijs',
      plint: 'muur', dak: '#8a9195', dakmateriaal: 'zink', herkomst: 'geschat',
    },
  },
};
