import type { Plek } from '../logica/indeling.ts';

const SNELHEID = 620;
const rustig = matchMedia('(prefers-reduced-motion: reduce)');

interface Loper {
  knoop: SVGGElement;
  nu: Plek;
  route: Plek[];
}

/** Laat figuren over hun route lopen. Wie minder beweging wil, ziet ze meteen op hun plek. */
export function maakLopers(naStap: () => void) {
  const lopers = new Map<string, Loper>();
  let vorige = 0;
  let bezig = false;

  const zet = ({ knoop, nu }: Loper) => knoop.setAttribute('transform', `translate(${nu.x.toFixed(1)} ${nu.y.toFixed(1)})`);

  function stap(loper: Loper, afstand: number): void {
    let over = afstand;
    while (over > 0 && loper.route.length > 0) {
      const doel = loper.route[0]!;
      const [dx, dy] = [doel.x - loper.nu.x, doel.y - loper.nu.y];
      const ver = Math.hypot(dx, dy);
      if (ver <= over) loper.route.shift();
      const deel = ver <= over ? 1 : over / ver;
      loper.nu = { x: loper.nu.x + dx * deel, y: loper.nu.y + dy * deel };
      over -= ver;
    }
    zet(loper);
    if (loper.route.length === 0) loper.knoop.classList.remove('loopt');
  }

  function beeld(tijd: number): void {
    const duur = Math.min(50, tijd - vorige) / 1000;
    vorige = tijd;
    const onderweg = [...lopers.values()].filter(({ route }) => route.length > 0);
    onderweg.forEach((loper) => stap(loper, SNELHEID * duur));
    naStap();
    bezig = onderweg.length > 0;
    if (bezig) requestAnimationFrame(beeld);
  }

  return {
    plek: (sleutel: string) => lopers.get(sleutel)?.nu,
    weg: (sleutel: string) => lopers.delete(sleutel),
    stuur(sleutel: string, knoop: SVGGElement, route: Plek[], meteen: boolean): void {
      const eerder = lopers.get(sleutel);
      const doel = route.at(-1)!;
      const loper: Loper = { knoop, nu: eerder?.nu ?? doel, route: [] };
      lopers.set(sleutel, loper);
      if (!eerder || meteen || rustig.matches) loper.nu = doel;
      else if (Math.hypot(doel.x - loper.nu.x, doel.y - loper.nu.y) > 2) loper.route = route.slice(1);
      zet(loper);
      knoop.classList.toggle('loopt', loper.route.length > 0);
      if (loper.route.length === 0 || bezig) return;
      bezig = true;
      vorige = performance.now();
      requestAnimationFrame(beeld);
    },
  };
}
