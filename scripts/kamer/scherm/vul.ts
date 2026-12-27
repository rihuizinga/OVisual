const inhoud = new WeakMap<Element, string>();

/** Tekent alleen opnieuw wat echt veranderd is, en houdt de aandacht van het toetsenbord op zijn plek. */
export function vul(knoop: Element, tekening: string): void {
  if (inhoud.get(knoop) === tekening) return;
  const actief = knoop.contains(document.activeElement) ? document.activeElement : null;
  const nummer = actief ? [...knoop.querySelectorAll('[tabindex]')].indexOf(actief) : -1;
  knoop.innerHTML = tekening;
  inhoud.set(knoop, tekening);
  knoop.querySelectorAll<SVGElement>('[tabindex]')[nummer]?.focus({ preventScroll: true });
}
