import { terrein } from './terrein';
import { reparatie, school, waar } from './route';
import type { Punt } from './bouw';

const schaal = 32;
const kleuren: Record<string, string> = { hout: '#c99562', baksteen: '#7f4e3b', glas: '#8eaeba', licht: '#fffbed' };

export function overzicht(canvas: HTMLCanvasElement, techniek: boolean) {
  const laag = document.createElement('canvas');
  laag.width = 31 * schaal;
  laag.height = (techniek ? 35 : 77) * schaal;
  const boven = techniek ? -11 : -53.5;
  const c = laag.getContext('2d')!;
  c.scale(schaal, schaal);
  c.translate(15.5, -boven);
  const vormen: { hoogte: number; verf: () => void }[] = [];
  const grenzen = terrein(techniek, {
    tekst() {},
    blok(x, y, z, w, h, d, kleur, vast, ry = 0) {
      if (y - h / 2 > 1.95 || y + h / 2 < -.04 || kleur === 'licht') return;
      const muur = h > 2 && vast;
      vormen.push({ hoogte: y + h / 2, verf() {
        c.save();
        c.translate(x, z);
        c.rotate(-ry);
        c.fillStyle = muur ? '#283c50' : kleuren[kleur] ?? kleur;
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
    const links = w / 2 - Math.sign(p.x) * Math.max(0, Math.abs(p.x) * s - w * .29);
    const top = Math.min(h * .64, Math.max(h * .29, h * .46 + Math.max(0, p.z - 14) * s - Math.max(0, boven + 7 - p.z) * s)) - p.z * s;
    ctx.setTransform(px, 0, 0, px, 0, 0);
    ctx.fillStyle = '#173447';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(laag, links - 15.5 * s, top + boven * s, 31 * s, laag.height * s / schaal);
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
