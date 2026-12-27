import type { Merktekening } from './merk';

/**
 * Rood is het logo van nu. Levensmiddelenkrant, 25 augustus 2015: het oranje logo is vervangen door "een strakke, rode variant".
 * Distrifood over de vernieuwing van 2026: "Alleen het logo is behouden". De vorm komt van een foto van de Kiosk in Delft.
 */
export const KIOSKROOD = '#e23218';
const LETTER = '"Atkinson Hyperlegible Next Variable", "Arial Black", Arial, sans-serif';
/** Breedte van het ballonnetje, in keren de hoogte. */
const LANG = 3.3;

/** Rode tekstballon met een dikke witte rand, een donkere buitenlijn en een punt linksonder. */
export const kioskballon: Merktekening = (ctx, b, h) => {
  const ballon = (rand: number, kleur: string) => {
    const [x, y, breed, hoog] = [rand, rand, b - 2 * rand, h * 0.76 - 2 * rand];
    ctx.fillStyle = kleur;
    ctx.beginPath();
    ctx.roundRect(x, y, breed, hoog, h * 0.16 - rand);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(b * 0.2 + rand, y + hoog - 1);
    ctx.lineTo(b * 0.2 + rand, h * 0.98 - rand * 2.4);
    ctx.lineTo(b * 0.2 + h * 0.3 - rand * 1.4, y + hoog - 1);
    ctx.fill();
  };
  ballon(0, '#2a2523');
  ballon(h * 0.014, '#ffffff');
  ballon(h * 0.085, KIOSKROOD);
  Object.assign(ctx, { fillStyle: '#ffffff', textAlign: 'center', textBaseline: 'middle', font: `800 ${h * 0.5}px ${LETTER}` });
  ctx.fillText('Kiosk', b / 2, h * 0.4, b - 8);
};

/** Hetzelfde ballonnetje midden op een luifel van elke breedte. */
export const kioskOpLuifel: Merktekening = (ctx, b, h) => {
  const hoog = Math.min(h * 0.92, b / LANG);
  ctx.save();
  ctx.translate((b - hoog * LANG) / 2, (h - hoog) / 2);
  kioskballon(ctx, hoog * LANG, hoog);
  ctx.restore();
};
