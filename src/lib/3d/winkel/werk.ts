/** Werk in stukjes: bij elke `yield` mag het tot het volgende beeld wachten, zodat lopen nooit hapert. */
export type Werk<T> = Generator<void, T, void>;

/** Doet al het werk nu, in één keer. */
export function maakAf<T>(werk: Werk<T>): T {
  for (;;) {
    const stap = werk.next();
    if (stap.done) return stap.value;
  }
}

/** Werkt hoogstens ongeveer zo lang door. Geeft het resultaat, of null als er nog werk over is. */
export function werkEven<T>(werk: Werk<T>, ms: number): { klaar: T } | null {
  const tot = performance.now() + ms;
  do {
    const stap = werk.next();
    if (stap.done) return { klaar: stap.value };
  } while (performance.now() < tot);
  return null;
}
