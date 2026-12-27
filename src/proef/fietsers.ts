import { bouwFiets, FIETSSOORTEN, type Fietstype } from '@/lib/3d/fiets';
import { maakToeval } from '@/lib/3d/mensen/bezetting';
import { naastFiets } from '@/lib/3d/personage/beweging/fietsen';
import { willekeurigUiterlijk } from '@/lib/3d/personage/willekeurig';
import { toonRij, type Rol } from './hulp/rij';

const AFSTAND = 2.2;

/**
 * Elke fiets met iemand erop; de laatste twee staan stil en lopen ernaast.
 * In de console: `rijd({ snelheid, helling, stuur })` en `stap(wie, aanDeHand)`.
 */
export function toon(canvas: HTMLCanvasElement) {
  const toeval = maakToeval(Number(new URLSearchParams(location.search).get('stel') ?? 3) * 7919);
  const types = [...(Object.keys(FIETSSOORTEN) as Fietstype[]), 'stadsfiets', 'stadsfiets'] as Fietstype[];
  const fietsen = types.map((type) => bouwFiets(type, { geladen: true }));
  const stand = { snelheid: 4, helling: 0, stuur: 0, trapper: 0 };
  const zet = () =>
    fietsen.forEach((fiets, i) => {
      const x = (i - Math.floor((types.length - 1) / 2) + 1.5) * AFSTAND;
      const stil = i >= types.length - 2;
      fiets.zetStand({ ...stand, x, y: 0, z: 0, hoek: Math.PI, stijging: 0, gereden: 0, ...(stil && { snelheid: 0, helling: 0 }) });
    });
  zet();
  const rol = types.map((_, i): Rol => {
    const greep = fietsen[i]!.grepen();
    const aanDeHand = i === types.length - 1;
    return [willekeurigUiterlijk(toeval), { fiets: { greep, aanDeHand }, ...(aanDeHand && naastFiets(greep)) }];
  });
  const { groep } = toonRij(canvas, rol, AFSTAND);
  for (const fiets of fietsen) groep.add(fiets.groep);
  Object.assign(window, {
    /** Laat iemand op- of afstappen. */
    stap: (wie: number, aanDeHand: boolean) => (rol[wie]![1] = { ...rol[wie]![1], fiets: { greep: fietsen[wie]!.grepen(), aanDeHand } }),
    rijd(nieuw: Partial<typeof stand>) {
      Object.assign(stand, nieuw);
      zet();
      fietsen.forEach((fiets, i) => (rol[i]![1] = { ...rol[i]![1], fiets: { greep: fiets.grepen(), aanDeHand: i === types.length - 1 } }));
    },
  });
}
