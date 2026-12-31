import { useEffect, useRef } from 'react';
import type { Wereld } from '@/lib/3d/wereld/spel/maakWereld';
import { zoekkaart } from '@/services/omgeving/zoekkaart';
import { VASTE_PUNTEN, STAD, zoekpunt, type Kaartpunt } from '@/features/vliegen/kaart/punten';
import { pictogram } from '@/features/vliegen/kaart/Puntteken';
import styles from '../Wereld.module.css';

const klem = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
const geel = '#ffcc33', blauw = '#0d1b4c';
type Vak = { links: number; top: number; breed: number };

function plaats(vrij: Vak[], x: number, y: number, breed: number, w: number, h: number) {
  const basis = klem(y - 58, 68, h - 85);
  for (let i = 0; i < h / 16; i++) {
    const top = basis + Math.ceil(i / 2) * (i % 2 ? 32 : -32);
    if (top < 68 || top > h - 85) continue;
    for (const schuif of [0, -.55, .55, -1.1, 1.1]) {
      const links = klem(x + breed * (schuif - .5), 5, w - breed - 5);
      if (links < 126 && top < 186) continue;
      if (vrij.every(v => Math.abs(v.top - top) >= 31 || links > v.links + v.breed + 4 || links + breed + 4 < v.links))
        return { links, top, breed };
    }
  }
  return null;
}

function lijn(c: CanvasRenderingContext2D, x: number, y: number, vak: Vak | null) {
  if (vak) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(klem(x, vak.links + 13, vak.links + vak.breed - 13), vak.top);
    c.strokeStyle = blauw;
    c.lineWidth = 3;
    c.stroke();
    c.strokeStyle = '#fff';
    c.lineWidth = 1.5;
    c.stroke();
  }
  c.fillStyle = geel;
  c.strokeStyle = blauw;
  c.lineWidth = 1.5;
  c.beginPath();
  c.arc(x, y, vak ? 4 : 2.5, 0, Math.PI * 2);
  c.fill();
  c.stroke();
}

function label(c: CanvasRenderingContext2D, { links, top, breed }: Vak, p: Kaartpunt) {
  c.fillStyle = blauw;
  c.strokeStyle = '#fff';
  c.lineWidth = 1.3;
  c.beginPath();
  c.roundRect(links, top - 13, breed, 26, 13);
  c.fill();
  c.stroke();
  c.fillStyle = '#fff';
  c.fillText(p.kort, links + 29, top, breed - 37);
  c.fillStyle = geel;
  c.beginPath();
  c.arc(links + 14, top, 10.5, 0, Math.PI * 2);
  c.fill();
  c.save();
  c.translate(links + 5, top - 9);
  c.scale(.75, .75);
  c.strokeStyle = blauw;
  c.lineWidth = 2.2;
  c.stroke(new Path2D(pictogram(p.id, p.soort)));
  c.restore();
}

let extra: Promise<Kaartpunt[]> | undefined;
function overige() {
  return extra ??= zoekkaart.plekken(STAD.code).then(data => data.map(zoekpunt).filter(p =>
    !VASTE_PUNTEN.some(v => v.plek.lat === p.plek.lat && v.plek.lng === p.plek.lng && v.soort === p.soort)
  )).catch(() => { extra = undefined; return []; });
}

export function Luchtlabels({ wereld }: { wereld: Pick<Wereld, 'luchtbeeld'> }) {
  const doek = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = doek.current!;
    const pen = canvas.getContext('2d');
    if (!pen || !wereld.luchtbeeld) return;
    let plekken = VASTE_PUNTEN;
    void overige().then(meer => { plekken = [...VASTE_PUNTEN, ...meer]; });
    let id = 0, tijd = -100;
    const breedtes = new Map<string, number>();
    let laatste = '';
    function teken(nu: number) {
      id = requestAnimationFrame(teken);
      if (nu - tijd < 32) return;
      tijd = nu;
      const w = canvas.clientWidth, h = canvas.clientHeight;
      const px = Math.min(2, window.devicePixelRatio || 1);
      const punten = wereld.luchtbeeld(plekken);
      const sleutel = [w, h, px, ...punten.map(p => p.index + ':' + Math.round(p.x * w) + '/' + Math.round(p.y * h))].join(',');
      if (sleutel === laatste || !w || !h) return;
      laatste = sleutel;
      if (canvas.width !== Math.round(w * px) || canvas.height !== Math.round(h * px)) {
        canvas.width = Math.round(w * px);
        canvas.height = Math.round(h * px);
      }
      const c = pen!;
      c.setTransform(px, 0, 0, px, 0, 0);
      c.clearRect(0, 0, w, h);
      c.font = 'bold 12px system-ui';
      c.textBaseline = 'middle';
      const vrij: Vak[] = [];
      const vast = (i: number) => Number(i < VASTE_PUNTEN.length);
      // Richt het midden op een stip om die naam ook in een drukke straat te lezen.
      const midden = (p: typeof punten[number]) => ((p.x - .5) * w) ** 2 + ((p.y - .5) * h) ** 2;
      const focus = punten.reduce<typeof punten[number] | null>((beste, p) =>
        midden(p) < (beste ? midden(beste) : 42 ** 2) ? p : beste, null);
      punten.sort((a, b) => Number(b === focus) - Number(a === focus)
        || vast(b.index) - vast(a.index) || a.afstand - b.afstand);
      const namen: (() => void)[] = [];
      let vol = 0;
      for (const p of punten) {
        const plek = plekken[p.index]!;
        const x = p.x * w, y = p.y * h;
        if (vol >= 5 && !vast(p.index)) {
          lijn(c, x, y, null);
          continue;
        }
        let maat = breedtes.get(plek.kort);
        if (maat === undefined) {
          maat = c.measureText(plek.kort).width + 38;
          breedtes.set(plek.kort, maat);
        }
        const vak = plaats(vrij, x, y, Math.min(maat, w * .47, 235), w, h);
        if (vak) {
          vrij.push(vak);
          namen.push(() => label(c, vak, plek));
        } else vol++;
        lijn(c, x, y, vak);
      }
      for (const naam of namen) naam();
    }
    id = requestAnimationFrame(teken);
    return () => cancelAnimationFrame(id);
  }, [wereld]);
  return <canvas className={styles.beeld} ref={doek} style={{ pointerEvents: 'none' }} aria-hidden="true" />;
}
