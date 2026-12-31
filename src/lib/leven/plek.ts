import type { Tas } from '../winkel/tas';

let hier = '';
let eigen: Tas | null = null;
export const rugzak = () => eigen;
export const speelplek = () => hier;
export function registreer(tas: Tas, plek: string) {
  eigen = tas;
  hier = plek;
}
