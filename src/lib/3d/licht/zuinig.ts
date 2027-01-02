import type * as THREE from 'three';

/** Een telefoon of tablet heeft weinig geheugen, en sluit de pagina als het op is. */
export const isZuinig = (): boolean => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

/** Hier staat tot wanneer we het rustig aan doen: sloot de telefoon de pagina een keer af, dan gebeurt dat anders zo weer. */
const [SLEUTEL, DAGEN] = ['ovisual.zuinig.tot', 14];

function isVoorzichtig(): boolean {
  try {
    return Number(localStorage.getItem(SLEUTEL) ?? 0) > Date.now();
  } catch {
    return false;
  }
}

let krap = false;
/** Het toestel heeft het beeld afgepakt: voortaan een minder scherp beeld, want dat kost het meeste geheugen. */
export function meldKrap() {
  krap = true;
  try {
    localStorage.setItem(SLEUTEL, String(Date.now() + DAGEN * 86_400_000));
  } catch {
    // Zonder opslag geldt het alleen voor nu.
  }
}
/** Beperk de belasting bij het laden en tekenen op een telefoon of na uitval. */
export const lichtProfiel = (): boolean => krap || isZuinig() || isVoorzichtig();

/** Hoeveel beeldpunten er hooguit in een schermpunt gaan. */
export const scherpst = (): number => (krap || isVoorzichtig() ? 1.25 : lichtProfiel() ? 1.5 : 2);

/**
 * Laat de tekening los zodra de grafische kaart hem heeft: anders staat hij twee keer in het geheugen. Alleen voor een vel
 * dat nooit meer verandert. Raakt de grafische kaart alles kwijt, dan bouwt het scherm de wereld toch opnieuw.
 */
export function laatTekeningLos(textuur: THREE.Texture<HTMLCanvasElement>): void {
  textuur.onUpdate = () => {
    textuur.onUpdate = null;
    const { image } = textuur;
    if (image.width > 1) image.width = image.height = 1;
  };
}
