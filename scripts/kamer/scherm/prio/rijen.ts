import type { Regel } from '../../logica/prio.ts';
import { type Handen, maak, maakRegel, type Regeldeel } from './regel.ts';

/** De lijst op het scherm. Een regel blijft hetzelfde element, zodat het toetsenbord zijn plek houdt. */
export function maakRijen(handen: Handen) {
  const vak = maak('ol');
  const delen = new Map<string, Regeldeel>();

  function teken(regels: Regel[], magWijzigen: boolean): void {
    const actief = vak.contains(document.activeElement) ? (document.activeElement as HTMLElement) : null;
    const blijft = new Set(regels.map(({ id }) => id));
    for (const [id, { li }] of delen) {
      if (blijft.has(id)) continue;
      li.remove();
      delen.delete(id);
    }
    regels.forEach((regel, i) => {
      if (!delen.has(regel.id)) delen.set(regel.id, maakRegel(regel.id, handen));
      const { li, zet } = delen.get(regel.id)!;
      zet(regel, i, regels.length, magWijzigen);
      if (vak.children[i] !== li) vak.insertBefore(li, vak.children[i] ?? null);
    });
    if (actief?.isConnected && document.activeElement !== actief) actief.focus({ preventScroll: true });
    vak.hidden = regels.length === 0;
  }
  return { vak, teken, deel: (id: string) => delen.get(id) };
}
