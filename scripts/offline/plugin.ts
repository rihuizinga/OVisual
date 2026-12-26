import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';

const lees = (naam: string) => readFileSync(new URL(naam, import.meta.url), 'utf8');

/** Wat de app nodig heeft om te openen: het begin, de opmaak en het gewone lettertype. Kaarten en 3D volgen zodra je ze gebruikt. */
export function kiesBestanden(paden: string[], begin: string[]): string[] {
  return paden.filter((pad) => begin.includes(pad) || /latin-wght-normal.*\.woff2$/.test(pad)).sort();
}

export function maakWerker(aan: boolean, bestanden: string[], inhoud: string): string {
  if (!aan) return lees('uit.js');
  const code = lees('aan.js').replace("['__BESTANDEN__']", JSON.stringify(bestanden));
  const versie = createHash('sha256').update(code).update(inhoud).digest('hex').slice(0, 12);
  return code.replace('__VERSIE__', versie);
}

/** Zet `sw.js` naast de website. Het adres blijft altijd gelijk: alleen zo bereikt de uitknop elke telefoon. */
export function offline(aan: boolean): Plugin {
  return {
    name: 'ovisual-offline',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundel) {
      const begin = Object.values(bundel).flatMap((deel) => {
        if (deel.type !== 'chunk' || !deel.isEntry) return [];
        return [deel.fileName, ...deel.imports, ...(deel.viteMetadata?.importedCss ?? [])];
      });
      const bestanden = kiesBestanden(Object.keys(bundel), begin);
      const pagina = bundel['index.html'];
      const inhoud = pagina?.type === 'asset' ? String(pagina.source) : '';
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: maakWerker(aan, bestanden, inhoud) });
    },
  };
}
