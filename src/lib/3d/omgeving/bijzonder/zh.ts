import type { Bijzonder } from './typen';

/** Stations rond Delft. De vorm komt van het Kadaster; kleur en materiaal zijn geschat, niet gemeten. */
export const zh: Bijzonder = {
  panden: {
    '0518100000352766': { naam: 'Station Den Haag HS (1891)', weg: true, herkomst: 'bron' },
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
  // Den Haag Centraal: onder het kantoor loop je van het plein de hal in, en aan de andere kant de hoge hal. Omtrek: BAG; hoogte geschat.
  ingangen: [
    { bag: '0518100000271819', lat: 52.081632, lng: 4.323528, breed: 107, hoog: 4.4 },
    { bag: '0518100000271819', lat: 52.081443, lng: 4.323773, breed: 107, hoog: 4.4 },
  ],
};
