import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { extname, join } from 'node:path';
import { bijTrein, expect, OPNAME, openReis, test as basis, vangVerkeer, zet3dUit } from './spelen';

/**
 * Wat merkt iemand met een open pagina van een nieuwe uitgave? Hier draait de echte website, mét `sw.js`.
 * De tweede uitgave is dezelfde app met andere bestandsnamen; de oude namen geven dan 404.
 */
const SOORT: Record<string, string> = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.woff2': 'font/woff2' };
const SCHERMEN = /assets\/(livekaart|plattegrond|station3d|meerijden)-/;
let uitgave = 'een';
/** Slecht bereik: de schermen konden niet vooraf geladen worden. */
let slechtBereik = true;

function maakTweede(een: string, twee: string) {
  cpSync(een, twee, { recursive: true });
  const nieuw = (tekst: string) => tekst.replace(/([\w-]+-[\w-]{8})\.(js|css)\b/g, '$1b.$2');
  for (const naam of readdirSync(twee, { recursive: true, encoding: 'utf8' })) {
    const pad = join(twee, naam);
    if (/\.(js|css|html)$/.test(naam) && statSync(pad).isFile()) writeFileSync(pad, nieuw(readFileSync(pad, 'utf8')));
  }
  for (const naam of readdirSync(join(twee, 'assets'))) renameSync(join(twee, 'assets', naam), join(twee, 'assets', nieuw(naam)));
}

const test = basis.extend<object, { site: string }>({
  // Playwright leest de eerste parameter; die moet een (leeg) object zijn.
  // eslint-disable-next-line no-empty-pattern
  site: [async ({}, gebruik) => {
    const map = join(process.env.E2E_UIT ?? join(__dirname, '../dist/e2e'), 'uitgaven');
    execFileSync('npx', ['vite', 'build', '--outDir', join(map, 'een'), '--emptyOutDir'], { cwd: join(__dirname, '..'), stdio: 'ignore' });
    rmSync(join(map, 'twee'), { recursive: true, force: true });
    maakTweede(join(map, 'een'), join(map, 'twee'));
    const server: Server = createServer((vraag, antwoord) => {
      const pad = new URL(vraag.url!, 'http://x').pathname;
      const bestand = join(map, uitgave, pad === '/' ? 'index.html' : pad);
      if (!existsSync(bestand) || (slechtBereik && SCHERMEN.test(pad))) return void antwoord.writeHead(404).end();
      antwoord.writeHead(200, { 'Content-Type': SOORT[extname(bestand)] ?? 'application/octet-stream' }).end(readFileSync(bestand));
    });
    await new Promise<void>((klaar) => server.listen(0, klaar));
    await gebruik(`http://localhost:${(server.address() as { port: number }).port}/`);
    server.close();
  }, { scope: 'worker' }],
});

test('een nieuwe uitgave tijdens je reis: één keer herladen, met reis en scherm', async ({ page, site }) => {
  await vangVerkeer(page);
  await zet3dUit(page);
  await page.clock.install({ time: OPNAME });
  await page.goto(site);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await openReis(page);

  uitgave = 'twee';
  slechtBereik = false;
  // De nieuwe werker neemt het over en gooit de bestanden van de oude uitgave weg.
  await page.evaluate(async () => {
    const overgenomen = new Promise((klaar) => navigator.serviceWorker.addEventListener('controllerchange', klaar));
    await (await navigator.serviceWorker.ready).update();
    await overgenomen;
  });
  const oudeKaart = page.waitForResponse((antwoord) => SCHERMEN.test(antwoord.url()) && antwoord.status() === 404);
  let geladen = 0;
  page.on('load', () => { geladen += 1; });
  await bijTrein(page, 'Volg op kaart');
  await oudeKaart;
  await expect(page.getByRole('region', { name: 'Kaart van je reis' })).toBeVisible();
  await page.goBack();
  await expect(page.getByText('Vertrek van spoor 1')).toBeVisible();
  await page.clock.runFor(60_000);
  expect(geladen).toBe(1);
});
