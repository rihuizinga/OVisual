import { createElement, use, type ComponentType, type ReactElement } from 'react';

/** Een scherm ophalen mislukte: meestal geen bereik, soms een nieuwe versie van de app. */
export class LaadFout extends Error {}

const mislukt = new Set<() => void>();

/** Na een fout in beeld: haal wat niet lukte de volgende keer opnieuw op. */
export function vergeetMislukte() {
  mislukt.forEach((vergeet) => vergeet());
  mislukt.clear();
}

/**
 * Als `lazy` van React, maar een mislukte poging is niet voorgoed: `lazy` onthoudt de
 * fout tot je de pagina herlaadt. Met `alvast` staat het scherm klaar voor het nodig is.
 */
export function laadLater<Props extends object>(haal: () => Promise<ComponentType<Props>>) {
  let belofte: Promise<ComponentType<Props>> | null = null;
  const vergeet = () => {
    belofte = null;
  };
  function eenmalig() {
    belofte ??= haal().catch((oorzaak: unknown) => {
      mislukt.add(vergeet);
      throw new LaadFout('Scherm laden lukt niet', { cause: oorzaak });
    });
    return belofte;
  }

  const Later = (props: Props): ReactElement => createElement(use(eenmalig()), props);
  // Mislukt het klaarzetten, dan proberen we het gewoon opnieuw als iemand het scherm opent.
  const alvast = () => eenmalig().then(() => undefined, vergeet);
  return Object.assign(Later, { alvast });
}
