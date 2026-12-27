import type { Aard } from '@/lib/gesprek';
import type { Toeval } from '@/lib/rekenen/toeval';
import type { Omstander } from '../../navigatie';
import type { Reiziger } from '../typen';
import { maakBotsen } from './botsen';
import type { Botszinnen } from './gesprekken';
import type { Wolkjes } from './wolkje';

export interface Stadszinnen {
  /** Je loopt tegen iemand aan. */
  bots: readonly string[];
  /** Je loopt rustig langs iemand heen. */
  voorbij: readonly string[];
}

const [LANGS_M, KANS] = [2, 0.5];
/** Zo lang is het daarna stil. */
const STIL_S = { minst: 20, extra: 30 };

const AARDEN = ['vriendelijk', 'verlegen', 'kortaf', 'uitbundig', 'dromerig', 'nuchter', 'grappig'] as const satisfies readonly Aard[];
const voorIedereen = (zinnen: readonly string[]) => Object.fromEntries(AARDEN.map((aard) => [aard, zinnen])) as Botszinnen;

/** Wat mensen op straat zeggen als je langs ze loopt of tegen ze aan botst. */
export function maakStraatpraat(wolkjes: Wolkjes, toeval: Toeval, laad: () => Promise<Stadszinnen>) {
  const botsen = maakBotsen(wolkjes, toeval);
  let zinnen: { bots: Botszinnen; voorbij: readonly string[] } | null = null;
  let [gevraagd, stil] = [false, STIL_S.minst / 2];

  function haal() {
    if (gevraagd) return;
    gevraagd = true;
    // Zonder deze zinnen is het alleen wat stiller.
    laad().then(({ bots, voorbij }) => void (zinnen = { bots: voorIedereen(bots), voorbij })).catch(() => {});
  }

  function groet(mensen: readonly Reiziger[], { plek: { x, y, z } }: Omstander, voorbij: readonly string[]) {
    const r = mensen.find(({ houding, uiterlijk, aandacht }) => !aandacht && uiterlijk.lijf.leeftijd !== 'kind'
      && Math.hypot(houding.x - x, houding.z - z) < LANGS_M && Math.abs(houding.y - y) < 1);
    if (!r) return;
    stil = STIL_S.minst + toeval() * STIL_S.extra;
    if (toeval() < KANS) wolkjes.zeg(r, voorbij[Math.floor(toeval() * voorbij.length)]!, false);
  }

  return (sec: number, mensen: readonly Reiziger[], speler: Omstander) => {
    if (mensen.length === 0) return;
    haal();
    if (!zinnen) return;
    botsen(sec, mensen, speler, zinnen.bots);
    if ((stil -= sec) <= 0 && !wolkjes.bezig()) groet(mensen, speler, zinnen.voorbij);
  };
}
