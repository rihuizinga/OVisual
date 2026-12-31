import { useEffect, useRef } from 'react';
import type { Wereld } from '@/lib/3d/wereld/spel/maakWereld';
import styles from '../Wereld.module.css';

const klem = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

/** Eén transparante laag boven de stad. De lijn eindigt altijd op het geprojecteerde dak. */
export function Schoollabels({ wereld }: { wereld: Pick<Wereld, 'scholen'> }) {
  const doek = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = doek.current!;
    const pen = canvas.getContext('2d');
    if (!pen || !wereld.scholen) return;
    let id = 0;
    let laatste = '';
    function teken() {
      id = requestAnimationFrame(teken);
      const punten = wereld.scholen();
      const w = canvas.clientWidth, h = canvas.clientHeight;
      const px = Math.min(2, window.devicePixelRatio || 1);
      const sleutel = [w, h, px, ...punten.map(p => p.letter + Math.round(p.x * w) + '/' + Math.round(p.y * h))].join(',');
      if (sleutel === laatste || !w || !h) return;
      laatste = sleutel;
      if (canvas.width !== Math.round(w * px) || canvas.height !== Math.round(h * px)) {
        canvas.width = Math.round(w * px);
        canvas.height = Math.round(h * px);
      }
      const c = pen!;
      c.setTransform(px, 0, 0, px, 0, 0);
      c.clearRect(0, 0, w, h);
      c.font = 'bold 13px system-ui';
      c.textBaseline = 'middle';
      const vrij: { x: number; y: number; b: number }[] = [];
      for (const p of punten.sort((a, b) => a.y - b.y)) {
        const x = p.x * w, y = p.y * h;
        const b = c.measureText(p.naam).width + 44;
        const l = klem(x - b / 2, 6, w - b - 6);
        const min = l < 126 ? Math.min(h * .42, 196) : 90;
        const max = Math.max(min + 46, h - 102);
        let top = klem(y - 88, min, max);
        if (Math.abs(top - y) < 34) top = klem(y + 68, min, max);
        for (const a of vrij) {
          if (l < a.x + a.b + 6 && l + b + 6 > a.x && Math.abs(top - a.y) < 41)
            top = a.y + 44 <= max ? a.y + 44 : a.y - 44;
        }
        vrij.push({ x: l, y: top, b });
        const kleur = p.letter === 'W' ? '#006770' : '#663889';
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(klem(x, l + 15, l + b - 15), top);
        c.strokeStyle = '#122644';
        c.lineWidth = 4;
        c.stroke();
        c.strokeStyle = '#fff';
        c.lineWidth = 2;
        c.stroke();
        c.fillStyle = kleur;
        c.beginPath();
        c.arc(x, y, 5, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.beginPath();
        c.roundRect(l, top - 16, b, 32, 16);
        c.fill();
        c.stroke();
        c.fillStyle = '#fff';
        c.fillText(p.naam, l + 33, top);
        c.beginPath();
        c.arc(l + 16, top, 11, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = kleur;
        c.fillText(p.letter, l + 16 - c.measureText(p.letter).width / 2, top);
      }
    }
    teken();
    return () => cancelAnimationFrame(id);
  }, [wereld]);
  return <canvas className={styles.beeld} ref={doek} style={{ pointerEvents: 'none' }} aria-hidden="true" />;
}
