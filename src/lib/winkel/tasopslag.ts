import { leesTas, maakTas, schrijfTas, type Tas, type Tasinhoud } from './tas';

export const TAS_SLEUTEL = 'ovisual.tas';

function lees(): Tasinhoud {
  try {
    return leesTas(JSON.parse(localStorage.getItem(TAS_SLEUTEL) ?? 'null'));
  } catch {
    return leesTas(null);
  }
}

/** Je eigen tas, alleen op dit toestel bewaard. */
export const maakEigenTas = (): Tas => maakTas(lees(), (tas) => {
  try {
    localStorage.setItem(TAS_SLEUTEL, JSON.stringify(schrijfTas(tas)));
  } catch {
    // Zonder opslag onthouden we de tas alleen voor nu.
  }
});
