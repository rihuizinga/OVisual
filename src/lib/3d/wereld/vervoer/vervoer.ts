import type { Luisteraars } from '../bouw/luisteraars';
import { BEGIN_M, OPSTIJG_M, zoomBij } from '../zoom';
import type { Acties } from '../spel/acties';
import type { Wereldbouw } from '../spel/bouwWereld';

/** Hoe je vooruitkomt. */
export type Vervoer = 'lopen' | 'fiets' | 'auto' | 'bezem';

/** Zo hoog stijg je op met de bezem: boven de huizen uit. */
const BEZEM_M = 22;
/** Landen duurt even; dan kijken we zo vaak of je er al bent, en zo lang wachten we hooguit. */
const [KIJK_MS, LANDEN_MS] = [150, 9000];
const EERST_UIT = 'Stap eerst uit. Dan kun je wisselen.';
const ROLSTOEL = 'In een rolstoel gaat dat niet. Vliegen kan wel.';
const GEEN_FIETS = 'Hier kan geen fiets komen. Ga eerst naar buiten.';
const GEEN_AUTO = 'Hier past geen auto. Ga eerst naar een straat.';

type Bouw = Pick<Wereldbouw, 'speler' | 'kijker' | 'fiets' | 'auto' | 'halte' | 'bussen' | 'boot' | 'zitten'>;

/** Wisselen tussen lopen, fietsen, autorijden en vliegen. Je fiets en je auto komen vanzelf naar je toe. */
export function maakVervoer(
  { speler, kijker, fiets, auto, halte, bussen, boot, zitten }: Bouw, acties: Pick<Acties, 'zoom' | 'wandeling'>,
  bijBericht: Luisteraars['bijBericht'],
) {
  let vraag = 0;
  const vliegt = () => speler.bezig() === 'vliegen';
  const nu = (): Vervoer => (auto.rijdt() ? 'auto' : fiets.heeft() ? 'fiets' : vliegt() ? 'bezem' : 'lopen');

  /** Uit de auto, van de fiets of terug naar de grond. Geeft false als dat hier niet lukt; waarom staat dan al in beeld. */
  async function stapAf(nog: () => boolean): Promise<boolean> {
    if (auto.rijdt()) auto.stapUit();
    if (fiets.heeft()) fiets.zetNeer();
    if (vliegt()) kijker.zetZoom(BEGIN_M);
    for (let ms = 0; nu() !== 'lopen' && ms < LANDEN_MS && nog(); ms += KIJK_MS) await new Promise((klaar) => setTimeout(klaar, KIJK_MS));
    return nog() && nu() === 'lopen';
  }

  function stijgOp() {
    if (kijker.zoom() < BEGIN_M) kijker.zetZoom(BEGIN_M);
    acties.zoom(zoomBij(BEZEM_M) / Math.min(OPSTIJG_M, kijker.zoom()));
  }

  return {
    nu,
    async kies(soort: Vervoer) {
      const nummer = ++vraag;
      if (soort === nu()) return;
      if (halte.binnen() || halte.rit() || bussen?.binnen() || boot?.binnen()) return bijBericht(EERST_UIT);
      if (speler.rijdt() && (soort === 'fiets' || soort === 'auto')) return bijBericht(ROLSTOEL);
      acties.wandeling.stop();
      fiets.tocht.stop();
      if (speler.bezig() === 'zitten') zitten.staOp();
      if (!await stapAf(() => nummer === vraag)) return;
      if (soort === 'bezem') stijgOp();
      if (soort === 'fiets' && !fiets.haal()) bijBericht(GEEN_FIETS);
      if (soort === 'auto' && !auto.haal(speler.stand())) bijBericht(GEEN_AUTO);
    },
  };
}
