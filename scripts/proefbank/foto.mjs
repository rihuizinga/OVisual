// Foto's van een plek op de proefbank, met het aantal tekenopdrachten en driehoeken.
// Gebruik: node scripts/proefbank/foto.mjs <map> DT hal,oost,perronnoord "&zon=18" 11000
// Vite (WEB_PORT 5321) en de server (PORT 3321) moeten draaien; start vite opnieuw na elke wijziging in een werkkopie.
import { createRequire } from 'node:module';
import { join } from 'node:path';
import process from 'node:process';

const { chromium } = createRequire(import.meta.url)('playwright');
const [map, code, plekken, extra = '', wacht = '11000'] = process.argv.slice(2);
const poort = process.env.WEB_PORT ?? '5321';

/** Telt één beeld; soms vallen er twee in de meting, dan is alles dubbel. */
const meet = `new Promise((klaar) => {
  const { info } = window.toneel.renderer;
  info.autoReset = false;
  info.reset();
  const kijk = () => info.render.calls > 0
    ? klaar(JSON.stringify({ calls: info.render.calls, tri: info.render.triangles }))
    : requestAnimationFrame(kijk);
  kijk();
})`;

const browser = await chromium.launch({
  proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: 'localhost' } : undefined,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
for (const plek of plekken.split(',')) {
  const pagina = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  pagina.on('pageerror', (fout) => process.stdout.write(`${plek} FOUT ${fout.message}\n`));
  await pagina.goto(`http://localhost:${poort}/proef.html?stuk=station&code=${code}&plek=${plek}${extra}`);
  await pagina.waitForTimeout(Number(wacht));
  process.stdout.write(`${plek} ${await pagina.evaluate(meet)}\n`);
  await pagina.screenshot({ path: join(map, `${code}-${plek}.png`), timeout: 90_000 });
  await pagina.close();
}
await browser.close();
