import { lijn } from './pictogrammen';

type Stift = CanvasRenderingContext2D;

export type Pijlrichting = 'links' | 'rechts' | 'rechtdoor' | 'omlaag' | 'linksomhoog' | 'rechtsomhoog' | 'linksomlaag' | 'rechtsomlaag';

const GRADEN: Record<Pijlrichting, number> = {
  rechtdoor: 0,
  rechtsomhoog: 45,
  rechts: 90,
  rechtsomlaag: 135,
  omlaag: 180,
  linksomlaag: 225,
  links: 270,
  linksomhoog: 315,
};

export function tekenPijl(stift: Stift, richting: Pijlrichting, [x, y, maat]: [number, number, number], kleur = '#ffffff') {
  stift.save();
  stift.translate(x + maat / 2, y + maat / 2);
  stift.rotate((GRADEN[richting] * Math.PI) / 180);
  stift.scale(maat / 100, maat / 100);
  stift.strokeStyle = kleur;
  stift.lineJoin = 'miter';
  lijn(stift, 13, [
    [0, 40],
    [0, -34],
  ]);
  lijn(stift, 13, [
    [-31, -4],
    [0, -36],
    [31, -4],
  ]);
  stift.restore();
}
