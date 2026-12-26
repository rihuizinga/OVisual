import { minutenTussen } from '@/lib/nederlandseTijd';
import type { Etappe } from '@/services/ov/types';

export interface Reisdeel {
  rit: Etappe;
  /** De rit waar je uit komt, of null bij de eerste. */
  vorige: Etappe | null;
  /** Het stuk lopen naar deze rit toe. */
  loop: Etappe | null;
}

export const isLopen = ({ soort }: Etappe) => soort === 'lopen';

/** Verdeelt de reis in ritten, elk met het lopen dat eraan voorafgaat, en het lopen aan het eind. */
export function deelIn(etappes: Etappe[]): { delen: Reisdeel[]; slot: Etappe | null } {
  const delen: Reisdeel[] = [];
  let loop: Etappe | null = null;
  for (const etappe of etappes) {
    if (isLopen(etappe)) {
      loop = etappe;
      continue;
    }
    delen.push({ rit: etappe, vorige: delen.at(-1)?.rit ?? null, loop });
    loop = null;
  }
  return { delen, slot: loop };
}

export const loopminuten = ({ vertrek, aankomst }: Etappe) => Math.max(1, minutenTussen(vertrek.verwacht, aankomst.verwacht));

/** Bijvoorbeeld "Loop 4 min (250 m)". */
export function looptijd(loop: Etappe): string {
  const meters = loop.meters && ` (${Math.max(10, Math.round(loop.meters / 10) * 10)} m)`;
  return `Loop ${loopminuten(loop)} min${meters || ''}`;
}
