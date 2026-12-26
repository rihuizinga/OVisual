import type { Opzet, Stuur } from './bediening';

type Doelen = Pick<Opzet, 'bijStuur' | 'bijKijk' | 'bijZoom' | 'bijAchter'>;

const TOETSEN: Record<string, [opzij: number, vooruit: number]> = {
  w: [0, 1], arrowup: [0, 1], s: [0, -1], arrowdown: [0, -1], a: [-1, 0], arrowleft: [-1, 0], d: [1, 0], arrowright: [1, 0],
};

export function stuurVanToetsen(toetsen: ReadonlySet<string>): Stuur {
  let [opzij, vooruit] = [0, 0];
  for (const toets of toetsen) {
    const [dx, dy] = TOETSEN[toets] ?? [0, 0];
    opzij += dx;
    vooruit += dy;
  }
  const ver = Math.max(1, Math.hypot(opzij, vooruit));
  return { opzij: opzij / ver, vooruit: vooruit / ver, rennen: toetsen.has('shift') };
}

/** Pijltjes of WASD lopen, met Shift rennen, Q en E draaien, C zet de camera achter je, plus en min zoomen. */
export function luisterNaarToetsen(canvas: HTMLElement, { bijStuur, bijKijk, bijZoom, bijAchter }: Doelen, signal: AbortSignal) {
  const toetsen = new Set<string>();
  canvas.addEventListener('keydown', (event) => {
    const toets = event.key.toLowerCase();
    if (toets === '+' || toets === '=') return bijZoom(0.85);
    if (toets === '-') return bijZoom(1.18);
    if (toets === 'q' || toets === 'e') return bijKijk(toets === 'q' ? -0.12 : 0.12, 0);
    if (toets === 'c') return bijAchter?.();
    if (!TOETSEN[toets] && toets !== 'shift') return;
    event.preventDefault();
    toetsen.add(toets);
    bijStuur(stuurVanToetsen(toetsen));
  }, { signal });
  canvas.addEventListener('keyup', (event) => {
    if (toetsen.delete(event.key.toLowerCase())) bijStuur(stuurVanToetsen(toetsen));
  }, { signal });
  canvas.addEventListener('blur', () => {
    toetsen.clear();
    bijStuur(stuurVanToetsen(toetsen));
  }, { signal });
}
