import type { Omroepgrapje } from '@/lib/gesprek';
import { OP_HET_STATION } from './station';
import { IN_DE_TREIN } from './trein';

/** Eigen teksten voor na de echte omroep, per plek de beste eerst. Wie ze afspeelt, zorgt dat er bij een storing geen klinkt. */
export const OMROEPGRAPJES: readonly Omroepgrapje[] = [...IN_DE_TREIN, ...OP_HET_STATION];
