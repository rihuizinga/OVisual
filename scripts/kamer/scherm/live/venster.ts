import type { Paneel } from '../panelen.ts';

const uitklappers = (vak: Element) => [...vak.querySelectorAll('details')];
const naamVan = (deel: Element) => deel.querySelector('summary')?.firstChild?.textContent?.trim() ?? '';

/** Het paneel weet hoe het gemaakt is. Komt er nieuws, dan wordt de tekst vernieuwd zonder dat de lezer zijn plek kwijtraakt. */
export function maakVenster(venster: HTMLDialogElement) {
  const [kop, vak] = [venster.querySelector('h2')!, venster.querySelector<HTMLElement>('.inhoud')!];
  let maak: (() => Paneel) | undefined;
  let getoond = '';

  function vul(): void {
    const { kop: titel, inhoud } = maak!();
    if (titel + inhoud === getoond) return;
    getoond = titel + inhoud;
    kop.textContent = titel;
    vak.innerHTML = inhoud;
  }

  return {
    open(maker: () => Paneel): void {
      maak = maker;
      getoond = '';
      vul();
      if (!venster.open) venster.showModal();
      venster.scrollTop = 0;
    },
    ververs(): void {
      if (!venster.open || !maak) return;
      const [hoogte, open] = [
        venster.scrollTop,
        new Set(
          uitklappers(vak)
            .filter((deel) => deel.open)
            .map(naamVan),
        ),
      ];
      const actief = vak.contains(document.activeElement) ? naamVan(document.activeElement!.closest('details') ?? vak) : undefined;
      vul();
      for (const deel of uitklappers(vak)) deel.open = open.has(naamVan(deel));
      if (actief !== undefined && !vak.contains(document.activeElement))
        uitklappers(vak)
          .find((deel) => naamVan(deel) === actief)
          ?.querySelector('summary')
          ?.focus({ preventScroll: true });
      venster.scrollTop = hoogte;
    },
  };
}
