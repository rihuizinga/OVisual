import { meldSessie } from './geluidssessie';
import type { Instellingen } from './instellingen';
import { maakRekenaar } from './klank/werk/rekenaar';
import { maakMotor, type Klankwereld, type Motor } from './motor/motor';
import { maakPolsslag } from './polsslag';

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

/** Eén geluidskaart met alles eraan. Null als dit toestel geen geluid kan maken; de rest van de wereld werkt dan gewoon door. */
function bouwKaart(maakContext: () => AudioContext, wereld: Klankwereld, bijStand: () => void) {
  try {
    const [ctx, rekenaar] = [maakContext(), maakRekenaar()];
    const motor: Motor = maakMotor(ctx, wereld, rekenaar);
    ctx.addEventListener?.('statechange', bijStand);
    return {
      ctx, motor,
      sluit() {
        ctx.removeEventListener?.('statechange', bijStand);
        rekenaar?.stop();
        if (ctx.state !== 'closed') void ctx.close().catch(() => {});
      },
    };
  } catch {
    return null;
  }
}

/** Zet de geluidskaart aan na een gebaar, en echt uit als er niets te horen valt. */
export function maakGeluidskaart({ maakContext = maakStandaardContext, instellingen, wereld, omroep, zwijg }: Kaartkeuzes) {
  let kaart: ReturnType<typeof bouwKaart> = null;
  let rusttijd: ReturnType<typeof setTimeout> | undefined;
  const pols = maakPolsslag();
  const magKlinken = () => !instellingen.stand().stil && !document.hidden;

  function stemAf() {
    clearTimeout(rusttijd);
    if (!magKlinken()) {
      zwijg();
      // Een toets die je vasthield, mag straks niet doorklinken als je terugkomt.
      kaart?.motor.piano.stil();
    }
    if (!kaart || kaart.ctx.state === 'closed') return;
    const { ctx, motor } = kaart;
    if (magKlinken() && ctx.state !== 'running') void ctx.resume().catch(() => {});
    motor.zetVolumes(instellingen.stand().volumes, !magKlinken(), omroep());
    // Eerst zacht uit, dan pas stil: anders hoor je een tik.
    if (!magKlinken()) rusttijd = setTimeout(() => void ctx.suspend().catch(() => {}), UITDOOF_MS);
  }
  /** Pakt de telefoon het geluid af, zoals bij een gesprek, dan zetten we het weer aan zodra dat mag. */
  const pakTerug = () => void (magKlinken() && kaart?.ctx.state !== 'running' && stemAf());

  function start() {
    if (!magKlinken()) return;
    if (kaart) {
      pols.voel(kaart.ctx);
      if (pols.isDood(kaart.ctx)) {
        kaart.sluit();
        kaart = null;
      } else if (kaart.ctx.state === 'running') return;
    }
    if (!kaart) {
      meldSessie(true);
      kaart = bouwKaart(maakContext, wereld, pakTerug);
      pols.opnieuw();
    }
    stemAf();
  }
  const bijZicht = () => void [pols.opnieuw(), stemAf()];

  GEBAREN.forEach((gebaar) => window.addEventListener(gebaar, start, { passive: true }));
  document.addEventListener('visibilitychange', bijZicht);
  const vergeet = instellingen.volg(() => {
    if (kaart) meldSessie(!instellingen.stand().stil);
    bijZicht();
  });

  return {
    start,
    /** De motor als er nu iets te horen valt, anders null. */
    motor() {
      if (kaart) pols.voel(kaart.ctx);
      return magKlinken() ? kaart?.motor ?? null : null;
    },
    actief: () => magKlinken() && kaart?.ctx.state === 'running',
    opruimen() {
      GEBAREN.forEach((gebaar) => window.removeEventListener(gebaar, start));
      document.removeEventListener('visibilitychange', bijZicht);
      vergeet();
      clearTimeout(rusttijd);
      if (kaart) meldSessie(false);
      kaart?.sluit();
      kaart = null;
    },
  };
}
