import { boekGeld } from '../leven/dag';
import { veranderDag, hap } from '../leven/opslag';
import { product } from './producten';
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
const bewaardeTas = () => maakTas(lees(), (tas) => {
  try {
    localStorage.setItem(TAS_SLEUTEL, JSON.stringify(schrijfTas(tas)));
  } catch {
    // Zonder opslag onthouden we de tas alleen voor nu.
  }
});

export function maakEigenTas(): Tas {
  const tas = bewaardeTas();
  return {
    ...tas,
    stop(...ids) {
      tas.stop(...ids);
      const totaal = ids.reduce((som, id) => som + product(id).prijs, 0);
      if (totaal) veranderDag((d) => boekGeld(d, -totaal, 'Boodschappen'));
    },
    neemHap(id) {
      const ding = tas.inhoud().dingen.find((item) => item.id === id);
      const uitkomst = tas.neemHap(id);
      if (ding && uitkomst) {
        const artikel = product(ding.product);
        hap(artikel.manier === 'eten', artikel.happen);
      }
      return uitkomst;
    },
  };
}
