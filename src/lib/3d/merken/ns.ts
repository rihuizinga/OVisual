import { LOGOS_AAN, type Merktekening } from './merk';

export const NS_BLAUW = '#003082';
export const NS_GEEL = '#ffc917';

/** Het teken is vijf balken hoog; alle maten zijn in balkdiktes. */
const [BREED, HOOG] = [12.8, 5];

/** Eén helft: een pijlpunt naar links en een spoor dat naar rechts een baan lager loopt. */
function halfTeken(ctx: CanvasRenderingContext2D) {
  ctx.beginPath();
  ctx.moveTo(2.5, 0.5);
  ctx.arcTo(5.8, 0.5, 7.8, 2.5, 1.05);
  ctx.arcTo(7.8, 2.5, 11.5, 2.5, 1.05);
  ctx.lineTo(11.5, 2.5);
  ctx.stroke();
  ctx.beginPath();
  for (const [x, y] of [
    [0, 2.5],
    [2.5, 0],
    [3.9, 0],
    [1.92, 2],
    [1.92, 3],
    [3.92, 5],
    [2.5, 5],
  ] as const)
    ctx.lineTo(x, y);
  ctx.fill();
}

/** NS-logo in één kleur, zo groot als past en in het midden. Zonder logo's staat er gewoon NS. */
export const nsLogo =
  (kleur: string = NS_BLAUW): Merktekening =>
  (ctx, breed, hoog) => {
    ctx.save();
    ctx.fillStyle = kleur;
    ctx.strokeStyle = kleur;
    if (LOGOS_AAN) {
      const maat = Math.min(breed / BREED, hoog / HOOG);
      ctx.translate(breed / 2, hoog / 2);
      ctx.scale(maat, maat);
      ctx.lineWidth = 1;
      // De andere helft is precies hetzelfde, een halve slag gedraaid.
      for (const draai of [0, Math.PI]) {
        ctx.save();
        ctx.rotate(draai);
        ctx.translate(-BREED / 2, -HOOG / 2);
        halfTeken(ctx);
        ctx.restore();
      }
    } else {
      ctx.font = `700 ${Math.min(hoog, breed * 0.7)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('NS', breed / 2, hoog * 0.54);
    }
    ctx.restore();
  };
