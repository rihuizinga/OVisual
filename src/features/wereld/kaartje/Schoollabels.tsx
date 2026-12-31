import { useEffect, useRef } from 'react';
import type { Wereld } from '@/lib/3d/wereld/spel/maakWereld';
import { highlights, kiesLabels, type Vak } from './highlights';
import type { Kaartpunt } from '@/features/vliegen/kaart/punten';
import { pictogram } from '@/features/vliegen/kaart/Puntteken';
import styles from '../Wereld.module.css';

const klem = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
const geel = '#ffcc33', blauw = '#0d1b4c';
function lijn(c: CanvasRenderingContext2D, vak: Vak) {
  const { x, y } = vak;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(klem(x, vak.links + 13, vak.links + vak.breed - 13), vak.top);
  c.strokeStyle = blauw;
  c.lineWidth = 3;
  c.stroke();
  c.strokeStyle = '#fff';
  c.lineWidth = 1.5;
  c.stroke();
  c.fillStyle = geel;
  c.strokeStyle = blauw;
  c.lineWidth = 1.5;
  c.beginPath();
  c.arc(x, y, 4, 0, Math.PI * 2);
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

export function Luchtlabels({ wereld }: { wereld: Pick<Wereld, 'luchtbeeld' | 'vliegNaar'> }) {
  const knoppen = useRef<(HTMLButtonElement | null)[]>([]);
  const doek = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = doek.current!;
    const pen = canvas.getContext('2d');
    if (!pen || !wereld.luchtbeeld) return;
    let id = 0, tijd = -100;
    const breedtes = new Map<string, number>();
    let laatste = '';
    function teken(nu: number) {
      id = requestAnimationFrame(teken);
      if (nu - tijd < 32) return;
      tijd = nu;
      const w = canvas.clientWidth, h = canvas.clientHeight;
      const px = Math.min(2, window.devicePixelRatio || 1);
      const punten = wereld.luchtbeeld(highlights);
      const sleutel = [w, h, px, ...punten.map(p => p.index + ':' + Math.round(Math.sqrt(p.afstand)) + ':' + Math.round(p.x * w) + '/' + Math.round(p.y * h))].join(',');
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
      const vakken = kiesLabels(punten, w, h, i => {
        const naam = highlights[i]!.kort;
        let maat = breedtes.get(naam);
        if (maat === undefined) {
          maat = c.measureText(naam).width + 38;
          breedtes.set(naam, maat);
        }
        return maat;
      });
      for (const vak of vakken) lijn(c, vak);
      for (const vak of vakken) label(c, vak, highlights[vak.index]!);
      knoppen.current.forEach((knop, i) => {
        if (!knop) return;
        const vak = vakken.find(v => v.index === i);
        knop.hidden = !vak;
        if (!vak) return;
        knop.style.width = vak.breed + 'px';
        knop.style.transform = 'translate(' + vak.links + 'px,' + (vak.top - 22) + 'px)';
      });
    }
    id = requestAnimationFrame(teken);
    return () => cancelAnimationFrame(id);
  }, [wereld]);
  return (
    <div className={styles.beeld} style={{ pointerEvents: 'none' }}>
      <canvas ref={doek} aria-hidden="true" />
      {highlights.map((plek, i) => (
        <button type="button" key={plek.id} className={styles.vlieglabel} hidden
          ref={knop => { knoppen.current[i] = knop; }}
          aria-label={'Vlieg naar ' + plek.naam}
          onClick={e => { e.stopPropagation(); wereld.vliegNaar(plek.plek); }} />
      ))}
    </div>
  );
}
