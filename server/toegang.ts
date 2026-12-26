import type { MiddlewareHandler } from 'hono';
import { cors } from 'hono/cors';

/** Alleen onze eigen website mag de server vanuit een browser gebruiken. */
export const alleenEigenSite = (): MiddlewareHandler =>
  cors({ origin: (herkomst) => (herkomst === process.env.WEBSITE ? herkomst : null), allowMethods: ['GET'], maxAge: 86_400 });

/** Remt alle bezoekers samen af; adressen van bezoekers bewaren we niet. */
export function begrens(maxPerMinuut: number): MiddlewareHandler {
  let minuut = 0;
  let aantal = 0;

  return async (c, volgende) => {
    const nu = Math.floor(Date.now() / 60_000);
    if (nu !== minuut) [minuut, aantal] = [nu, 0];
    if (++aantal > maxPerMinuut) return c.json({ fout: 'Het is te druk, probeer het zo opnieuw' }, 429, { 'Retry-After': '60' });
    await volgende();
  };
}
