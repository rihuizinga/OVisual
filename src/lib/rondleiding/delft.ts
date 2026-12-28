import type { Rondleiding } from './typen';

/** Door de geschiedenis van Delft. De verhalen staan in `src/gesprekken/verhalen/rondleiding`, de bronnen in `docs/rondleiding.md`. */
export const DELFT: Rondleiding = {
  station: 'DT',
  naam: 'Geschiedenis van Delft',
  begin: 'gids-begin',
  vanaf: { plek: [52.011519, 4.359205], kijk: [52.012103, 4.360329] },
  waar: 'op de Markt',
  haltes: [
    { id: 'oude-delft', naam: 'de Oude Delft', verhaal: 'gids-oude-delft', plek: [52.011083, 4.356323], kijk: [52.01125, 4.35648] },
    { id: 'prinsenhof', naam: 'het Prinsenhof', verhaal: 'gids-prinsenhof', plek: [52.012216, 4.355595], kijk: [52.012263, 4.354693] },
    { id: 'oude-kerk', naam: 'de Oude Kerk', verhaal: 'gids-oude-kerk', plek: [52.012354, 4.355747], kijk: [52.012579, 4.355834] },
    { id: 'stadhuis', naam: 'het stadhuis', verhaal: 'gids-stadhuis', plek: [52.011489, 4.35912], kijk: [52.011489, 4.358493] },
    { id: 'nieuwe-kerk', naam: 'de Nieuwe Kerk', verhaal: 'gids-nieuwe-kerk', plek: [52.011833, 4.359817], kijk: [52.012103, 4.360329] },
  ],
};
