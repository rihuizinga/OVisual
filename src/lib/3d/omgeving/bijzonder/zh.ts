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
  // Den Haag HS: drie deuren aan het plein, met de breedte uit de BGT, en één opening naar de sporen.
  // De hoogte en de plek van die laatste zijn geschat.
  ingangen: [
    { bag: '0518100000352766', lat: 52.070210, lng: 4.322247, breed: 2.9, hoog: 3.6 },
    { bag: '0518100000352766', lat: 52.070191, lng: 4.322204, breed: 2.8, hoog: 3.6 },
    { bag: '0518100000352766', lat: 52.070171, lng: 4.322159, breed: 2.9, hoog: 3.6 },
    { bag: '0518100000352766', lat: 52.069974, lng: 4.322142, breed: 3.5, hoog: 3.6 },
  ],
};
