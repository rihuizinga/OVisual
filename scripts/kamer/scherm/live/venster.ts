import type { Paneel } from '../panelen.ts';
import { maak } from '../prio/regel.ts';

const naamVan = (deel: Element) => deel.querySelector('summary')?.firstChild?.textContent?.trim() ?? '';

/** Het paneel weet hoe het gemaakt is. Komt er nieuws, dan wordt de tekst vernieuwd zonder dat de lezer zijn plek kwijtraakt. */
export function maakVenster(venster: HTMLDialogElement) {
  const [kop, vak] = [venster.querySelector('h2')!, venster.querySelector<HTMLElement>('.inhoud')!];
  const [boven, midden, onder] = [maak('div'), maak('div'), maak('div')];
  const uitklappers = () => [boven, onder].flatMap((deel) => [...deel.querySelectorAll('details')]);
  const getoond = new Map<HTMLElement, string>();
  let maker: (() => Paneel) | undefined;
  vak.replaceChildren(boven, midden, onder);

  /** Alleen een deel met andere tekst wordt vervangen. Het midden leeft zelf en wordt nooit opnieuw gemaakt. */
  function vul(): void {
    const paneel = maker!();
    kop.textContent = paneel.kop;
    for (const [deel, tekst] of [[boven, paneel.inhoud] as const, [onder, paneel.onder ?? ''] as const]) {
      if (getoond.get(deel) === tekst) continue;
      getoond.set(deel, tekst);
      deel.innerHTML = tekst;
    }
    if (midden.firstElementChild !== (paneel.midden ?? null)) midden.replaceChildren(...(paneel.midden ? [paneel.midden] : []));
  }

  return {
    open(nieuw: () => Paneel): void {
      maker = nieuw;
      getoond.clear();
      vul();
      if (!venster.open) venster.showModal();
      venster.scrollTop = 0;
    },
    ververs(): void {
      if (!venster.open || !maker) return;
      const [hoogte, open] = [
        venster.scrollTop,
        new Set(
          uitklappers()
            .filter((deel) => deel.open)
            .map(naamVan),
        ),
      ];
      const actief =
        boven.contains(document.activeElement) || onder.contains(document.activeElement)
          ? naamVan(document.activeElement!.closest('details') ?? vak)
          : undefined;
      vul();
      for (const deel of uitklappers()) deel.open = open.has(naamVan(deel));
      if (actief !== undefined && !vak.contains(document.activeElement))
        uitklappers()
          .find((deel) => naamVan(deel) === actief)
          ?.querySelector('summary')
          ?.focus({ preventScroll: true });
      venster.scrollTop = hoogte;
    },
  };
}
