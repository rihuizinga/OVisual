import { createHmac, randomBytes } from 'node:crypto';
import type { Context, MiddlewareHandler } from 'hono';
import { cors } from 'hono/cors';

/** Alleen onze eigen website mag de server vanuit een browser gebruiken. */
export const alleenEigenSite = (): MiddlewareHandler =>
  cors({ origin: (herkomst) => (herkomst === process.env.WEBSITE ? herkomst : null), allowMethods: ['GET'], maxAge: 86_400 });

const TE_DRUK = { fout: 'Het is te druk, probeer het zo opnieuw' };
const GEHEIM = randomBytes(32);

/** Onherleidbaar kenmerk van een bezoeker; de sleutel bestaat alleen zolang de server draait. */
function kenmerk(c: Context): string {
  const adres = c.req.header('cf-connecting-ip') ?? c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ?? '';
  return createHmac('sha256', GEHEIM).update(adres).digest('base64');
}

/** Remt alle bezoekers samen en ieder apart. Adressen bewaren we niet, kenmerken hoogstens een minuut. */
export function begrens(samenPerMinuut: number, eenPerMinuut = samenPerMinuut): MiddlewareHandler {
  let minuut = 0;
  let aantal = 0;
  const perBezoeker = new Map<string, number>();

  return async (c, volgende) => {
    const nu = Math.floor(Date.now() / 60_000);
    if (nu !== minuut) {
      [minuut, aantal] = [nu, 0];
      perBezoeker.clear();
    }
    const wie = kenmerk(c);
    const eigen = (perBezoeker.get(wie) ?? 0) + 1;
    // Wie zelf over de grens gaat, telt niet mee voor de rest.
    if (eigen > eenPerMinuut || ++aantal > samenPerMinuut) return c.json(TE_DRUK, 429, { 'Retry-After': '60' });
    perBezoeker.set(wie, eigen);
    await volgende();
  };
}
