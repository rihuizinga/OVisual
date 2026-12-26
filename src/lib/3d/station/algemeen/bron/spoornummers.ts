import { zelfdeSpoor } from '@/lib/spoor';
import { dichtstOpLijn, maakPadzoeker, maakSpoorpad, type Punt } from '../../../spoor/spoorpad';
import type { Stopplek } from '../meetKaart';

/** Van het hart van een spoor tot de rand van het perron ernaast is het ongeveer 1,7 meter; het volgende spoor ligt ruim verder. */
const LANGS_M = 3;
const STAP_M = 5;
/** Zo ver van het bordje geldt het nummer nog. Verderop heet hetzelfde spoor misschien anders. */
const BEREIK_M = 250;
/** Zo veel meter spoor moet er langs een perron liggen. Bij een kortere rand staat het perron met zijn kop naar het spoor. */
const MINSTENS_M = 15;
const OP_SPOOR_M = 1;
/** Ligt een spoor nergens langs een perron, dan telt het dichtste perron bij het bordje. */
const BIJ_BORD_M = 5;

const ringVan = (vlak: readonly Punt[]): Punt[] => [...vlak, vlak[0]!];

/** Loopt een spoor af rond zijn bordje. Ligt er op dezelfde lijn een ander bordje dichterbij, dan geldt daar dat nummer. */
function loopAf(lijnen: readonly (readonly Punt[])[], { nummer, plek }: Stopplek, stopplekken: readonly Stopplek[]): Punt[] {
  const pad = maakSpoorpad(lijnen, plek);
  if (!pad) return [];
  const anderen = stopplekken.filter((ander) => !zelfdeSpoor(ander.nummer, nummer)).map((ander) => dichtstOpLijn(pad.punten, ander.plek))
    .filter(({ afstand }) => afstand < OP_SPOOR_M).map(({ langs }) => langs);
  const plekOp = maakPadzoeker(pad.punten);
  const punten: Punt[] = [];
  for (let ver = -BEREIK_M; ver <= BEREIK_M; ver += STAP_M) {
    const langs = pad.stop + ver;
    if (langs < 0 || langs > pad.lengte || anderen.some((ander) => Math.abs(ander - langs) < Math.abs(ver))) continue;
    const { x, z } = plekOp(langs);
    punten.push([x, z]);
  }
  return punten;
}

/** Welke sporen langs elk perron liggen. Het bordje geeft het nummer, het spoor zelf bepaalt bij welk perron dat hoort. */
export function verdeelSporen(
  vlakken: readonly (readonly Punt[])[], stopplekken: readonly Stopplek[], lijnen: readonly (readonly Punt[])[],
): string[][] {
  const ringen = vlakken.map(ringVan);
  const sporen = vlakken.map((): string[] => []);
  const geef = (i: number, nummer: string) => {
    if (!sporen[i]!.some((ander) => zelfdeSpoor(ander, nummer))) sporen[i]!.push(nummer);
  };
  const nergens = stopplekken.filter((stopplek) => {
    const punten = loopAf(lijnen, stopplek, stopplekken);
    const langs = ringen.map((ring) => punten.filter((punt) => dichtstOpLijn(ring, punt).afstand < LANGS_M).length * STAP_M);
    langs.forEach((meters, i) => {
      if (meters >= MINSTENS_M) geef(i, stopplek.nummer);
    });
    return !langs.some((meters) => meters >= MINSTENS_M);
  });
  for (const { nummer, plek } of nergens) {
    if (sporen.some((lijst) => lijst.some((ander) => zelfdeSpoor(ander, nummer)))) continue;
    const [dichtst] = ringen.map((ring, i) => ({ i, ver: dichtstOpLijn(ring, plek).afstand })).toSorted((a, b) => a.ver - b.ver);
    if (dichtst && dichtst.ver < BIJ_BORD_M) geef(dichtst.i, nummer);
  }
  return sporen.map((lijst) => lijst.toSorted((a, b) => a.localeCompare(b, 'nl', { numeric: true })));
}
