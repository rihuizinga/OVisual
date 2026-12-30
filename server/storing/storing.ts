import type { Context } from 'hono';

const SOORTEN = ['fout', 'beeld weg', 'afgesloten'];
const HOOGSTENS_TEKENS = 2000;

/** Eén regel zonder vreemde tekens, zodat niemand nepregels in het logboek kan zetten. */
const veilig = (waarde: unknown, lang: number): string =>
  (typeof waarde === 'string' ? waarde : '').replace(/[^\p{L}\p{N} .,:;_#()'/+-]/gu, ' ').slice(0, lang);

/** Haalt uit een melding alleen wat we kennen. Null als het geen melding is. */
export function leesStoring(tekst: string) {
  if (tekst.length > HOOGSTENS_TEKENS) return null;
  let ruw: unknown;
  try {
    ruw = JSON.parse(tekst);
  } catch {
    return null;
  }
  if (typeof ruw !== 'object' || ruw === null) return null;
  const { soort, tekst: wat, sporen, toestel, versie, na } = ruw as Record<string, unknown>;
  if (!SOORTEN.includes(soort as string)) return null;
  return {
    soort: soort as string, tekst: veilig(wat, 160),
    sporen: (Array.isArray(sporen) ? sporen : []).slice(0, 5).map((spoor) => veilig(spoor, 80)),
    toestel: veilig(toestel, 40), versie: veilig(versie, 8), ...(Number.isFinite(na) && { na: Math.min(86_400, Math.max(0, Number(na))) }),
  };
}

/**
 * Een melding dat de app vastliep. Hij komt als één regel in het logboek van de server, zonder adres of wie het was. Verder bewaren we
 * niets, en opvragen kan alleen de eigenaar, in het dashboard van Render.
 */
export async function ontvangStoring(c: Context) {
  if (process.env.WEBSITE && c.req.header('origin') !== process.env.WEBSITE) return c.body(null, 403);
  if (Number(c.req.header('content-length') ?? 0) > HOOGSTENS_TEKENS * 2) return c.body(null, 413);
  const storing = leesStoring(await c.req.text());
  if (!storing) return c.body(null, 400);
  console.log(`STORING ${JSON.stringify(storing)}`);
  return c.body(null, 204);
}
