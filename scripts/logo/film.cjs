/* eslint-disable @typescript-eslint/no-require-imports, no-undef -- los gereedschap; Playwright staat alleen op de bouwcomputer */
/**
 * Maakt een film van het logo uit precies dezelfde tekening als in de app: node scripts/logo/film.cjs logo.mp4
 * Met --proef komt er een blad met losse beelden. De camera en de bewegingsonscherpte bestaan alleen hier.
 */
const { chromium } = require('playwright');
const { createServer } = require('vite');
const { spawn } = require('node:child_process');
const { mkdtempSync, readFileSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');

const WORTEL = resolve(__dirname, '../..');
const [uit = 'logo.mp4', ...opties] = process.argv.slice(2);
const PROEF = opties.includes('--proef');
const MAAT = 1080;
const [FPS, SUB, STIL] = PROEF ? [6, 1, 0] : [60, 4, 1.3];

const zacht = (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2);
/** Eerst dicht op het oog, dan naar achteren terwijl de naam wordt geschreven. Tot het eind blijft hij heel licht bewegen. */
function camera(t, duur) {
  const p = zacht(Math.min(1, Math.max(0, (t - 1.3) / 1.7)));
  const drift = 1 + 0.02 * Math.min(1, t / (duur + STIL));
  const breed = (100 + (262 - 100) * p) / drift;
  return { x: 32 + (113 - 32) * p - breed / 2, y: 34.5 - breed / 2, breed };
}

async function maakBeelden() {
  const css = ['src/styles/variabelen.css', 'src/components/logo/Logo.module.css']
    .map((f) => readFileSync(join(WORTEL, f), 'utf8')).join('\n');
  const vite = await createServer({
    root: WORTEL, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, ws: false },
    css: { modules: { generateScopedName: '[local]' } },
  });
  const { createElement } = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const { logoBeeld, LOGO_DUUR } = await vite.ssrLoadModule('/src/components/logo/logoBeeld.ts');
  const { Tekening } = await vite.ssrLoadModule('/src/components/logo/Tekening.tsx');
  const beelden = [];
  for (let i = 0; i < (LOGO_DUUR + STIL) * FPS; i++) {
    for (let s = 0; s < SUB; s++) {
      // Vier momenten binnen de halve tijd dat de sluiter open staat.
      const t = (i + s / (2 * SUB)) / FPS;
      const { x, y, breed } = camera(t, LOGO_DUUR);
      beelden.push(renderToStaticMarkup(createElement(Tekening, { beeld: logoBeeld(t) }))
        .replace('viewBox="1 7 225 55"', `viewBox="${x} ${y} ${breed} ${breed}"`));
    }
  }
  await vite.close();
  const stijl = `${css}\nbody{margin:0;color:#fff;background:radial-gradient(circle at 50% 46%,#14276b,#0d1b4c 45%,#081236)}
    .logo svg{display:block;width:${MAAT}px;height:${MAAT}px}`;
  return { beelden, html: `<style>${stijl}</style><span class="logo"></span>` };
}

async function fotografeer({ beelden, html }, map) {
  const browser = await chromium.launch();
  let volgende = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    const page = await browser.newPage({ viewport: { width: MAAT, height: MAAT } });
    await page.setContent(html);
    while (volgende < beelden.length) {
      const i = volgende++;
      await page.evaluate((svg) => { document.querySelector('.logo').innerHTML = svg; }, beelden[i]);
      await page.screenshot({ path: join(map, `${String(i).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 97 });
    }
  }));
  await browser.close();
}

function monteer(map) {
  const beeld = PROEF
    ? ['-vf', 'scale=270:-1,tile=6x6', '-frames:v', '1']
    : ['-vf', `tmix=frames=${SUB},select='eq(mod(n,${SUB}),${SUB - 1})',setpts=N/${FPS}/TB,noise=alls=2:allf=t`, '-r', String(FPS),
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '15', '-pix_fmt', 'yuv420p', '-movflags', '+faststart'];
  return new Promise((klaar, mis) => {
    const bron = ['-framerate', String(FPS * SUB), '-i', join(map, '%05d.jpg')];
    spawn('ffmpeg', ['-y', '-loglevel', 'error', ...bron, ...beeld, uit], { stdio: 'inherit' })
      .on('close', (code) => (code ? mis(new Error(`ffmpeg stopte met ${code}`)) : klaar()));
  });
}

(async () => {
  const map = mkdtempSync(join(tmpdir(), 'logofilm-'));
  try {
    await fotografeer(await maakBeelden(), map);
    await monteer(map);
  } finally {
    rmSync(map, { recursive: true, force: true });
  }
})();
