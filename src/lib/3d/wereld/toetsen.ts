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

/** In een tekstvak, keuzelijst of schuifje horen de pijltjes bij dat ding zelf. */
const EIGEN_PIJLTJES =
  'input:not([type="checkbox"]), textarea, select, [contenteditable], [role="slider"], [role="listbox"], [role="menu"]';

/** Zijn de toetsen nu voor de wereld? Niet als er een venster open is, en niet bij toetsen van de browser zelf. */
function isVoorWereld({ target, ctrlKey, metaKey, altKey }: KeyboardEvent): boolean {
  if (ctrlKey || metaKey || altKey || document.querySelector('dialog[open]')) return false;
  return !(target instanceof Element && target.closest(EIGEN_PIJLTJES));
}

/** Overal op het scherm, ook na een klik op een knop. Pijltjes of WASD lopen, met Shift rennen, Q en E draaien,
 * C zet de camera achter je, plus en min zoomen. */
export function luisterNaarToetsen({ bijStuur, bijKijk, bijZoom, bijAchter }: Doelen, signal: AbortSignal) {
  const toetsen = new Set<string>();
  document.addEventListener('keydown', (event) => {
    if (!isVoorWereld(event)) return;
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
  // Loslaten telt altijd, ook als er net een venster openging.
  document.addEventListener('keyup', (event) => {
    if (toetsen.delete(event.key.toLowerCase())) bijStuur(stuurVanToetsen(toetsen));
  }, { signal });
  window.addEventListener('blur', () => {
    toetsen.clear();
    bijStuur(stuurVanToetsen(toetsen));
  }, { signal });
}
