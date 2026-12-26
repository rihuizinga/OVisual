import { randomBytes, timingSafeEqual } from 'node:crypto';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { Inzage } from './bron/inzage.ts';
import { maakPagina, type Scherm } from './pagina.ts';
import type { Stand } from './typen.ts';
import type { Verzoeken } from './verzoeken.ts';

const MAX_LIJF = 4096;

interface Opties {
  poort: number;
  eerste: Stand;
  scherm: Scherm;
  inzage: Inzage;
  acties: Record<string, () => boolean>;
  verzoeken: Verzoeken;
}

const VEILIG = {
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'no-referrer',
  'cross-origin-resource-policy': 'same-origin',
};

function antwoord(uit: ServerResponse, code: number, inhoud: unknown, soort = 'application/json'): void {
  uit.writeHead(code, { ...VEILIG, 'content-type': `${soort}; charset=utf-8` });
  uit.end(typeof inhoud === 'string' ? inhoud : JSON.stringify(inhoud));
}

async function lijf(vraag: IncomingMessage): Promise<Record<string, unknown>> {
  let tekst = '';
  for await (const deel of vraag) {
    tekst += String(deel);
    if (tekst.length > MAX_LIJF) throw new Error('te groot');
  }
  return tekst ? (JSON.parse(tekst) as Record<string, unknown>) : {};
}

const magErin = (adressen: Set<string>, { headers: { host, origin } }: IncomingMessage) =>
  adressen.has(host ?? '') && (origin === undefined || adressen.has(origin.replace(/^http:\/\//, '')));

function bekijk(inzage: Inzage, uit: ServerResponse, { pathname, searchParams }: URL): void {
  const [pad, agent] = [searchParams.get('pad') ?? '', searchParams.get('agent') ?? undefined];
  const tekst = pathname === '/bron' ? inzage.bron(pad, agent) : inzage.verschil(pad, agent);
  antwoord(uit, tekst === undefined ? 404 : 200, tekst ?? 'Dit bestand is hier niet te bekijken.', 'text/plain');
}

/**
 * De voordeur van de kamer. Luistert alleen op deze computer en alleen naar eigen adressen, zodat een
 * vreemde website er niet bij kan. Code bekijken en iets starten kan alleen met de sleutel van deze start.
 */
export function maakBalie({ poort, eerste, scherm, inzage, acties, verzoeken }: Opties) {
  const sleutel = randomBytes(24).toString('base64url');
  const adressen = new Set([`127.0.0.1:${poort}`, `localhost:${poort}`]);
  const kijkers = new Set<ServerResponse>();
  let stand = eerste;
  let kern = '';

  function heeftSleutel({ headers }: IncomingMessage): boolean {
    const [gegeven, echt] = [Buffer.from(String(headers['x-sleutel'] ?? '')), Buffer.from(sleutel)];
    return gegeven.length === echt.length && timingSafeEqual(gegeven, echt);
  }
  const meld = (bericht: object) => kijkers.forEach((kijker) => kijker.write(`data: ${JSON.stringify(bericht)}\n\n`));

  function stroom(vraag: IncomingMessage, uit: ServerResponse): void {
    uit.writeHead(200, { ...VEILIG, 'content-type': 'text/event-stream' });
    uit.write('retry: 2000\n\n');
    kijkers.add(uit);
    vraag.on('close', () => kijkers.delete(uit));
  }

  async function doe(vraag: IncomingMessage, uit: ServerResponse, naam: string): Promise<void> {
    if (naam === 'verzoek') {
      const verzoek = verzoeken.leg((await lijf(vraag)).tekst);
      return antwoord(uit, verzoek ? 200 : 400, verzoek ?? { fout: 'Schrijf een kort verzoek.' });
    }
    if (!Object.hasOwn(acties, naam)) return antwoord(uit, 404, { fout: 'Onbekende actie' });
    antwoord(uit, acties[naam]!() ? 202 : 409, {});
  }

  async function ontvang(vraag: IncomingMessage, uit: ServerResponse): Promise<void> {
    if (!magErin(adressen, vraag)) return antwoord(uit, 403, { fout: 'Alleen vanaf deze computer' });
    const adres = new URL(vraag.url ?? '/', `http://127.0.0.1:${poort}`);
    const { pathname } = adres;
    if (vraag.method === 'GET' && pathname === '/') return antwoord(uit, 200, maakPagina(scherm, stand), 'text/html');
    if (vraag.method === 'GET' && pathname === '/stand') return antwoord(uit, 200, stand);
    if (vraag.method === 'GET' && pathname === '/stroom') return stroom(vraag, uit);
    if (!heeftSleutel(vraag)) return antwoord(uit, 401, { fout: 'Open de kamer met het adres uit de terminal' });
    if (vraag.method === 'GET' && (pathname === '/bron' || pathname === '/verschil')) return bekijk(inzage, uit, adres);
    if (vraag.method === 'GET' && pathname === '/verzoeken') return antwoord(uit, 200, verzoeken.lees());
    if (vraag.method === 'POST' && pathname.startsWith('/actie/')) return doe(vraag, uit, pathname.slice(7));
    antwoord(uit, 404, { fout: 'Bestaat niet' });
  }

  const server = createServer((vraag, uit) => {
    ontvang(vraag, uit).catch(() => (uit.headersSent ? uit.end() : antwoord(uit, 400, { fout: 'Onleesbaar verzoek' })));
  });
  return {
    sleutel,
    server,
    meld,
    stand: () => stand,
    kijkers: () => kijkers.size,
    /** Meldt alleen als er echt iets veranderd is. */
    ververs(nieuw: Stand): void {
      stand = nieuw;
      const nieuweKern = JSON.stringify({ ...nieuw, gemaakt: '' });
      if (nieuweKern !== kern) meld({ ververs: true });
      kern = nieuweKern;
    },
    open: () => server.listen(poort, '127.0.0.1', () => console.log(`Huiskamer: http://127.0.0.1:${poort}/#${sleutel}`)),
  };
}
