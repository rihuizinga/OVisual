import type { Instellingen } from './instellingen';
import { maakRekenaar, type Rekenaar } from './klank/werk/rekenaar';
import { maakMotor, type Klankwereld, type Motor } from './motor/motor';

/** Browsers staan geluid pas toe na een tik of toets. */
const GEBAREN = ['pointerup', 'keydown', 'touchend'] as const;
const UITDOOF_MS = 250;

/**
 * Half zo snel als gewoon: dat halveert de rekentijd, en boven 12 kHz zit er in onze klanken niets.
 * De browser zet het zelf om naar wat de luidspreker wil.
 */
export const RATE = 24_000;

function maakStandaardContext(): AudioContext {
  try {
    return new AudioContext({ sampleRate: RATE });
  } catch {
    return new AudioContext();
  }
}

interface Kaartkeuzes {
  maakContext?: () => AudioContext;
  instellingen: Instellingen;
  wereld: Klankwereld;
  /** Er klinkt nu een omroep, dus de rest mag zachter. */
  omroep: () => boolean;
  /** Geluid gaat uit: ook de stem van het apparaat moet zwijgen. */
  zwijg: () => void;
}

/** Zet de geluidskaart aan na een gebaar, en echt uit als er niets te horen valt. */
export function maakGeluidskaart({ maakContext = maakStandaardContext, instellingen, wereld, omroep, zwijg }: Kaartkeuzes) {
  let ctx: AudioContext | null = null;
  let motor: Motor | null = null;
  let rekenaar: Rekenaar | null = null;
  let rusttijd: ReturnType<typeof setTimeout> | undefined;

  const magKlinken = () => !instellingen.stand().stil && !document.hidden;

  function stemAf() {
    clearTimeout(rusttijd);
    if (!magKlinken()) {
      zwijg();
      // Een toets die je vasthield, mag straks niet doorklinken als je terugkomt.
      motor?.piano.stil();
    }
    if (!ctx || !motor || ctx.state === 'closed') return;
    if (magKlinken() && ctx.state !== 'running') void ctx.resume().catch(() => {});
    motor.zetVolumes(instellingen.stand().volumes, !magKlinken(), omroep());
    // Eerst zacht uit, dan pas stil: anders hoor je een tik.
    if (!magKlinken()) rusttijd = setTimeout(() => void ctx?.suspend().catch(() => {}), UITDOOF_MS);
  }

  function start() {
    if (ctx?.state === 'running') return;
    if (!ctx) {
      try {
        ctx = maakContext();
        rekenaar = maakRekenaar();
        motor = maakMotor(ctx, wereld, rekenaar);
      } catch {
        // Geen geluid op dit apparaat; de rest van de wereld werkt gewoon door.
        ctx = null;
        return;
      }
    }
    stemAf();
  }

  GEBAREN.forEach((gebaar) => window.addEventListener(gebaar, start, { passive: true }));
  document.addEventListener('visibilitychange', stemAf);
  const vergeet = instellingen.volg(stemAf);

  return {
    start,
    /** De motor als er nu iets te horen valt, anders null. */
    motor: () => (magKlinken() ? motor : null),
    actief: () => magKlinken() && ctx?.state === 'running',
    opruimen() {
      GEBAREN.forEach((gebaar) => window.removeEventListener(gebaar, start));
      document.removeEventListener('visibilitychange', stemAf);
      vergeet();
      clearTimeout(rusttijd);
      rekenaar?.stop();
      void ctx?.close().catch(() => {});
      [ctx, motor] = [null, null];
    },
  };
}
