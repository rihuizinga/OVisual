import type { Pandkenmerken } from '../../pand/typen';

/** Campus van de TU Delft. EWI houdt zijn laagbouw uit het Kadaster; de hoogbouw bouwen we zelf, dus daar kapt die af. */
export const CAMPUS: Pandkenmerken = {
  '0503100000030264': {
    naam: 'EWI, laagbouw', muur: '#46586a', muurmateriaal: 'glasgevel', raam: 'glasgevel', kozijn: 'grijs', plint: 'kantoor',
    hoogstens: 18, herkomst: 'geschat',
  },
  '0503100000032799': { naam: 'Bibliotheek TU Delft', weg: true, herkomst: 'bron' },
  '0503100000036037': { naam: 'SW2, hoogbouw', weg: true, herkomst: 'bron' },
  '0503100000024960': {
    naam: 'SW2, laagbouw', muur: '#dcdedc', muurmateriaal: 'stuc', raam: 'stroken', kozijn: 'antraciet', plint: 'kantoor',
    herkomst: 'geschat',
  },
};
