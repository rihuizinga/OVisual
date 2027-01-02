import { terrein } from './terrein';
import { OMTREK, reparatie, school, waar } from './route';
import type { Punt } from './bouw';

/** Beeldpunten per meter; meer past niet in één plaatje op een telefoon. */
const schaal = 20;
const kleuren: Record<string, string> = { hout: '#c99562', baksteen: '#7f4e3b', geelsteen: '#b89a62', glas: '#8eaeba', licht: '#fffbed',
  klinker: '#a5796a', gras: '#7d9255', tegel: '#9b9690', stoep: '#a9a296', leisteen: '#55585a', parket: '#c99562' };

/** Alles wat je van boven ziet, met hoe hoog het ligt: het laagste wordt eerst getekend. */
function verzamel(c: CanvasRenderingContext2D, techniek: boolean) {
  const vormen: { hoogte: number; verf: () => void }[] = [];
  const grenzen = terrein(techniek, {
    tekst() {}, vorm() {}, ruimte() {}, fiets() {},
    boom(x, z) {
      vormen.push({ hoogte: 9, verf() {
        c.fillStyle = '#5f7a3ccc';
        c.beginPath();
        c.arc(x, z, 1.8, 0, Math.PI * 2);
        c.fill();
      } });
    },
    blok(x, y, z, w, h, d, kleur, vast, ry = 0) {
      if (y - h / 2 > 1.95 || y + h / 2 < -.04 || /^(licht|schaduw|plafond)/.test(kleur)) return;
      const muur = h > 2 && vast;
      vormen.push({ hoogte: y + h / 2, verf() {
        c.save();
        c.translate(x, z);
        c.rotate(-ry);
        c.fillStyle = muur ? '#283c50' : kleuren[kleur] ?? kleur.slice(Math.max(0, kleur.indexOf('#')));
        c.fillRect(-w / 2, -d / 2, w, d);
        if (vast && !muur) {
          c.lineWidth = .045;
          c.strokeStyle = '#1f304755';
          c.strokeRect(-w / 2, -d / 2, w, d);
        }
        c.restore();
      } });
    },
  });
  return { vormen, grenzen };
}

export function overzicht(canvas: HTMLCanvasElement, techniek: boolean) {
  const laag = document.createElement('canvas');
  const { x1, z1, x2, z2 } = OMTREK[techniek ? 'K' : 'W'];
  laag.width = (x2 - x1) * schaal;
  laag.height = (z2 - z1) * schaal;
  const c = laag.getContext('2d')!;
  c.scale(schaal, schaal);
  c.translate(-x1, -z1);
  const { vormen, grenzen } = verzamel(c, techniek);
  vormen.sort((a, b) => a.hoogte - b.hoogte).forEach(v => v.verf());
  const ctx = canvas.getContext('2d')!;
  const plekken = techniek ? reparatie : school;
  function teken(p: Punt) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const px = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * px) || canvas.height !== Math.round(h * px)) {
      canvas.width = Math.round(w * px);
      canvas.height = Math.round(h * px);
    }
    const s = Math.max(17, Math.min(48, w / 32, h / 19));
    const [links, top] = [w / 2 - p.x * s, h * 0.46 - p.z * s];
    ctx.setTransform(px, 0, 0, px, 0, 0);
    ctx.fillStyle = '#173447';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(laag, links + x1 * s, top + z1 * s, (x2 - x1) * s, (z2 - z1) * s);
    ctx.font = 'bold 13px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const hier = waar(p, techniek);
    for (const punt of plekken) {
      const x = links + punt.x * s, y = top + punt.z * s;
      const breed = ctx.measureText(punt.naam).width + 20;
      ctx.fillStyle = punt.naam === hier.naam ? '#005568' : '#10293de8';
      ctx.beginPath();
      ctx.roundRect(x - breed / 2, y - 40, breed, 24, 9);
      ctx.fill();
      ctx.fillStyle = 'white';
      ctx.fillText(punt.naam, x, y - 28);
      if (waar(punt, techniek).actie) {
        ctx.fillStyle = '#ffdb50';
        ctx.strokeStyle = '#483714';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, 7, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();
      }
    }
    const x = links + p.x * s, y = top + p.z * s;
    ctx.fillStyle = '#007b90';
    ctx.strokeStyle = 'white';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  return { grenzen, teken };
}
