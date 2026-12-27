import { maakSpoorruimte } from '../../navigatie/vloeren/spoorruimte';
import type { Stationsplaats } from '../plaats/stationsplaats';
import type { Plaats } from '../typen';

/** Zover moet je minstens een kant op kunnen, en zover blijf je van het hart van een spoor. */
const [RUIM_M, SPOOR_M, STAP_M] = [4, 2.5, 0.25];
const [VOET_M, HOOFD_M] = [0.5, 1.7];

/** Hoe ver je vanaf `begin` in een rechte lijn komt. */
function loopt({ navigatie }: Stationsplaats, begin: Plaats, hoek: number): number {
  let plek = begin;
  for (let ver = 0; ver < RUIM_M; ver += STAP_M) plek = navigatie.stap(plek, Math.sin(hoek) * STAP_M, Math.cos(hoek) * STAP_M);
  return Math.hypot(plek.x - begin.x, plek.z - begin.z);
}

/** Wat er mis is als je hier zou beginnen; leeg als je er goed staat. */
export function keurPlek(station: Stationsplaats, plek: Plaats): string[] {
  const { navigatie, ruimte, wereld } = station;
  const { x, y, z } = plek;
  const fouten: string[] = [];
  const vloer = navigatie.vloerBij(plek);
  if (!vloer) return ['geen grond'];
  if (Math.abs(vloer.hoogte(x, z) - y) > 0.5) fouten.push('niet op de grond');
  for (let hoog = VOET_M; hoog <= HOOFD_M; hoog += 0.4) if (ruimte.dicht(x, y + hoog, z)) return [...fouten, 'in een muur'];
  if (Math.abs(y - wereld.basis) < SPOOR_M && maakSpoorruimte(wereld.sporen).tot(x, z) < SPOOR_M) fouten.push('op het spoor');
  const kanten = Array.from({ length: 16 }, (_, i) => loopt(station, plek, (i * Math.PI) / 8));
  if (Math.max(...kanten) < RUIM_M * 0.9) fouten.push('je kunt geen kant op');
  return fouten;
}
