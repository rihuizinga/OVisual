import { zichtbaarHoog } from './spel/beeldvak';
import { luisterNaarToetsen } from './toetsen';

/** Wat je met vinger, muis of toetsen doet, los van wat de wereld ermee doet. */
export interface Stuur {
  /** Rechts en vooruit, elk van -1 tot 1, gezien vanuit de camera. */
  opzij: number;
  vooruit: number;
  /** Extra hard, bij vliegen en fietsen. Te voet ren je altijd. */
  rennen: boolean;
  /** Op de fiets: je koos op de snelheidsmeter voor harder. */
  hard?: boolean;
  /** Alleen bij handmatig fietsen, zodat routevolgers hun eigen bochtsnelheid houden. */
  zelfSturen?: boolean;
}

export interface Opzet {
  bijStuur: (stuur: Stuur) => void;
  /** Radialen: rechtsom en omlaag. */
  bijKijk: (hoek: number, helling: number) => void;
  bijZoom: (factor: number) => void;
  /** Korte tik, in schermdelen van -1 tot 1 zoals three.js ze wil. */
  bijTik: (x: number, y: number) => void;
  /** Waar de duim stuurt, om er een ring te tonen; null als hij los is. */
  bijDuim: (duim: { x: number; y: number; dx: number; dy: number; rent: boolean } | null) => void;
}

const TIK_PX = 9;
const TIK_MS = 350;
/** Een veeg over de volle breedte van een telefoon draait je iets meer dan een achtste slag. */
const RADIAAL_PER_PX = 0.0027;
export const DUIM_PX = 72;
/** Voorbij deze afstand vlieg je harder; daar staat dan een tweede ring. */
export const REN_PX = DUIM_PX * 1.25;
/** Onderste deel van het scherm: daar loopt je duim, erboven kijk je rond. */
export const LOOPDEEL = 0.55;

export const STIL: Stuur = { opzij: 0, vooruit: 0, rennen: false };

interface Vinger {
  soort: 'duim' | 'kijk';
  beginX: number;
  beginY: number;
  x: number;
  y: number;
  begon: number;
  bewogen: boolean;
}

export function stuurVan(dx: number, dy: number): Stuur {
  const ver = Math.hypot(dx, dy);
  if (ver < TIK_PX) return STIL;
  const kracht = Math.min(1, ver / DUIM_PX);
  return { opzij: (dx / ver) * kracht, vooruit: (-dy / ver) * kracht, rennen: ver > REN_PX };
}

/** Duim onderin loopt, slepen kijkt rond, knijpen of wiel zoomt en een tik loopt ergens heen. */
export function maakBediening(canvas: HTMLCanvasElement, { bijStuur, bijKijk, bijZoom, bijTik, bijDuim }: Opzet) {
  const vingers = new Map<number, Vinger>();
  const stop = new AbortController();
  const luister = <K extends keyof HTMLElementEventMap>(naam: K, doe: (event: HTMLElementEventMap[K]) => void) =>
    canvas.addEventListener(naam, doe, { signal: stop.signal, passive: false });

  function laatDuimLos() {
    bijDuim(null);
    bijStuur(STIL);
  }

  luister('pointerdown', (event) => {
    canvas.setPointerCapture(event.pointerId);
    const vak = canvas.getBoundingClientRect();
    const onderin = (event.clientY - vak.top) / zichtbaarHoog(canvas) > LOOPDEEL;
    const duim = event.pointerType !== 'mouse' && onderin && ![...vingers.values()].some(({ soort }) => soort === 'duim');
    const [x, y] = [event.clientX, event.clientY];
    vingers.set(event.pointerId, { soort: duim ? 'duim' : 'kijk', beginX: x, beginY: y, x, y, begon: event.timeStamp, bewogen: false });
    if (vingers.size === 2) laatDuimLos();
  });

  luister('pointermove', (event) => {
    const vinger = vingers.get(event.pointerId);
    if (!vinger) return;
    const [dx, dy] = [event.clientX - vinger.x, event.clientY - vinger.y];
    const ander = [...vingers.entries()].find(([id]) => id !== event.pointerId)?.[1];
    if (ander) {
      const [voor, na] = [
        Math.hypot(vinger.x - ander.x, vinger.y - ander.y), Math.hypot(event.clientX - ander.x, event.clientY - ander.y),
      ];
      if (voor > 0 && na > 0) bijZoom(voor / na);
    }
    [vinger.x, vinger.y] = [event.clientX, event.clientY];
    const [totX, totY] = [vinger.x - vinger.beginX, vinger.y - vinger.beginY];
    vinger.bewogen ||= Math.hypot(totX, totY) > TIK_PX || Boolean(ander);
    if (!vinger.bewogen || ander) return;
    if (vinger.soort === 'kijk') return bijKijk(dx * RADIAAL_PER_PX, dy * RADIAAL_PER_PX);
    const vak = canvas.getBoundingClientRect();
    const stuur = stuurVan(totX, totY);
    bijDuim({ x: vinger.beginX - vak.left, y: vinger.beginY - vak.top, dx: totX, dy: totY, rent: stuur.rennen });
    bijStuur(stuur);
  });

  function laatLos(event: PointerEvent) {
    const vinger = vingers.get(event.pointerId);
    if (!vinger) return;
    vingers.delete(event.pointerId);
    if (vinger.soort === 'duim') laatDuimLos();
    // De vinger die blijft staan mag niet als tik of ruk tellen.
    for (const over of vingers.values()) over.bewogen = true;
    if (vinger.bewogen || event.type === 'pointercancel' || event.timeStamp - vinger.begon > TIK_MS) return;
    const vak = canvas.getBoundingClientRect();
    bijTik(((event.clientX - vak.left) / vak.width) * 2 - 1, 1 - ((event.clientY - vak.top) / vak.height) * 2);
  }
  luister('pointerup', laatLos);
  luister('pointercancel', laatLos);
  luister('wheel', (event) => {
    event.preventDefault();
    bijZoom(Math.exp(Math.max(-60, Math.min(60, event.deltaY)) * 0.0022));
  });

  luisterNaarToetsen({ bijStuur, bijKijk, bijZoom }, stop.signal);

  return { opruimen: () => stop.abort() };
}
