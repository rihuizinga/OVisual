import { DELFT } from './delft';
import type { Rondleiding } from './typen';

export { geefAanwijzing, type Aanwijzing } from './aanwijzing';
export { bewaarVoortgang, leesVoortgang } from './voortgang';
export * from './typen';

const ALLE: readonly Rondleiding[] = [DELFT];

/** De rondleiding die bij dit station begint; null als die er niet is. */
export const rondleidingBij = (code: string | undefined) => ALLE.find(({ station }) => station === code) ?? null;
