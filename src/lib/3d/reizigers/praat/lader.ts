import type { Gesprek, LosseZin, Marktkraam, Uitwisseling } from '@/lib/gesprek';
import type { Botszinnen } from './gesprekken';
import type { Stadszinnen } from './straat';

export type Kreten = Readonly<Record<Marktkraam, readonly string[]>>;

/** Waar de teksten vandaan komen; we laden ze pas als je iemand tegenkomt. */
export interface Tekstbron {
  laadGesprekken: () => Promise<readonly Gesprek[]>;
  laadUitwisselingen: () => Promise<readonly Uitwisseling[]>;
  laadLosseZinnen: () => Promise<readonly LosseZin[]>;
  laadBotszinnen: () => Promise<Botszinnen>;
  laadStadszinnen: () => Promise<Stadszinnen>;
  laadMarktkreten: () => Promise<Kreten>;
}

/** Laadt alles één keer; lukt dat niet, dan mag het later nog een keer. */
export function maakLader(bron: Tekstbron) {
  let kort: { uitwisselingen: readonly Uitwisseling[]; losseZinnen: readonly LosseZin[]; botszinnen: Botszinnen } | null = null;
  let kortBezig = false;
  let lang: Promise<readonly Gesprek[]> | null = null;
  let [kreten, kretenBezig]: [Kreten | null, boolean] = [null, false];
  return {
    kort() {
      if (!kort && !kortBezig) {
        kortBezig = true;
        void Promise.all([bron.laadUitwisselingen(), bron.laadLosseZinnen(), bron.laadBotszinnen()])
          .then(([uitwisselingen, losseZinnen, botszinnen]) => void (kort = { uitwisselingen, losseZinnen, botszinnen }))
          // Zonder deze zinnen is het alleen wat stiller; na een nieuwe start proberen we het weer.
          .catch(() => {});
      }
      return kort;
    },
    /** Alleen nodig op de markt. */
    kreten() {
      if (!kreten && !kretenBezig) {
        kretenBezig = true;
        bron.laadMarktkreten().then((geladen) => void (kreten = geladen)).catch(() => {});
      }
      return kreten;
    },
    lang: () => (lang ??= bron.laadGesprekken().catch((fout: unknown) => {
      lang = null;
      throw fout;
    })),
  };
}
export type Lader = ReturnType<typeof maakLader>;
