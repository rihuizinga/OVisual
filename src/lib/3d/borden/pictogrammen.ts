type Stift = CanvasRenderingContext2D;

export type Pictogram =
  | 'trein'
  | 'bus'
  | 'tram'
  | 'fiets'
  | 'lift'
  | 'trap'
  | 'roltrap'
  | 'uitgang'
  | 'taxi'
  | 'info'
  | 'kaartje'
  | 'inchecken'
  | 'sos'
  | 'camera'
  | 'nietroken'
  | 'glas'
  | 'papier'
  | 'restafval';

/** Rechte balken: x, y, breed, hoog, ronding, in een vak van 100 bij 100. */
type Balk = readonly [number, number, number, number, number?];

const balken = (stift: Stift, lijst: readonly Balk[]) => {
  for (const [x, y, b, h, r = 0] of lijst) {
    stift.beginPath();
    stift.roundRect(x, y, b, h, r);
    stift.fill();
  }
};
export const lijn = (stift: Stift, dikte: number, punten: readonly (readonly [number, number])[]) => {
  stift.lineWidth = dikte;
  stift.beginPath();
  for (const [x, y] of punten) stift.lineTo(x, y);
  stift.stroke();
};
const rond = (stift: Stift, x: number, y: number, r: number, vol = true) => {
  stift.beginPath();
  stift.arc(x, y, r, 0, Math.PI * 2);
  if (vol) stift.fill();
  else stift.stroke();
};

/** Uitsparing in de achtergrondkleur. */
function gat(stift: Stift, achter: string, teken: () => void) {
  const voor = stift.fillStyle;
  stift.fillStyle = stift.strokeStyle = achter;
  teken();
  stift.fillStyle = stift.strokeStyle = voor;
}

function voertuig(stift: Stift, achter: string, soort: 'trein' | 'bus' | 'tram') {
  balken(stift, [[22, soort === 'tram' ? 22 : 14, 56, 62, 10]]);
  gat(stift, achter, () => {
    balken(stift, [[30, soort === 'tram' ? 32 : 24, 40, 22, 4]]);
    rond(stift, 34, 64, 4.5);
    rond(stift, 66, 64, 4.5);
  });
  if (soort === 'bus')
    balken(stift, [
      [28, 74, 11, 13, 3],
      [61, 74, 11, 13, 3],
    ]);
  else
    for (const kant of [-1, 1]) {
      lijn(stift, 6, [
        [50 + kant * 16, 78],
        [50 + kant * 28, 92],
      ]);
    }
  if (soort === 'tram')
    lijn(stift, 5, [
      [50, 22],
      [36, 12],
      [64, 6],
    ]);
}

function treden(stift: Stift) {
  lijn(stift, 7, [
    [14, 84],
    [32, 84],
    [32, 66],
    [50, 66],
    [50, 48],
    [68, 48],
    [68, 30],
    [88, 30],
  ]);
}

function mens(stift: Stift, x: number, y: number, maat = 1) {
  rond(stift, x, y, 7 * maat);
  balken(stift, [[x - 8 * maat, y + 9 * maat, 16 * maat, 34 * maat, 5 * maat]]);
}

const TEKENAARS: Record<Pictogram, (stift: Stift, achter: string) => void> = {
  trein: (s, a) => voertuig(s, a, 'trein'),
  bus: (s, a) => voertuig(s, a, 'bus'),
  tram: (s, a) => voertuig(s, a, 'tram'),
  fiets(s) {
    s.lineWidth = 6;
    rond(s, 27, 64, 17, false);
    rond(s, 74, 64, 17, false);
    lijn(s, 6, [
      [27, 64],
      [42, 38],
      [66, 38],
      [50, 64],
      [27, 64],
    ]);
    lijn(s, 6, [
      [74, 64],
      [62, 28],
      [72, 26],
    ]);
    lijn(s, 6, [
      [50, 64],
      [38, 30],
      [32, 30],
    ]);
  },
  lift(s, a) {
    balken(s, [[16, 26, 68, 62, 5]]);
    gat(s, a, () => {
      mens(s, 34, 42, 0.85);
      mens(s, 66, 42, 0.85);
    });
    s.beginPath();
    for (const [x, y] of [
      [30, 20],
      [40, 8],
      [50, 20],
    ] as const)
      s.lineTo(x, y);
    s.fill();
    s.beginPath();
    for (const [x, y] of [
      [52, 8],
      [62, 20],
      [72, 8],
    ] as const)
      s.lineTo(x, y);
    s.fill();
  },
  trap(s) {
    treden(s);
    mens(s, 40, 14, 0.8);
  },
  roltrap(s) {
    lijn(s, 9, [
      [10, 84],
      [28, 84],
      [72, 36],
      [92, 36],
    ]);
    mens(s, 46, 14, 0.85);
  },
  uitgang(s, a) {
    balken(s, [[14, 14, 48, 72, 4]]);
    gat(s, a, () => balken(s, [[24, 24, 28, 52]]));
    lijn(s, 9, [
      [36, 50],
      [88, 50],
    ]);
    lijn(s, 9, [
      [72, 32],
      [90, 50],
      [72, 68],
    ]);
  },
  taxi(s, a) {
    balken(s, [
      [12, 46, 76, 26, 8],
      [26, 28, 48, 24, 9],
      [40, 18, 20, 10, 3],
    ]);
    gat(s, a, () =>
      balken(s, [
        [33, 34, 15, 13],
        [52, 34, 15, 13],
      ]),
    );
    rond(s, 28, 74, 9);
    rond(s, 72, 74, 9);
  },
  info(s) {
    rond(s, 50, 22, 9);
    balken(s, [
      [42, 38, 16, 46],
      [34, 38, 16, 9],
      [32, 78, 36, 9],
    ]);
  },
  kaartje(s, a) {
    balken(s, [[12, 28, 76, 46, 7]]);
    gat(s, a, () => {
      balken(s, [
        [22, 40, 34, 6],
        [22, 54, 24, 6],
      ]);
      rond(s, 74, 51, 7);
    });
  },
  inchecken(s, a) {
    balken(s, [[26, 12, 48, 32, 6]]);
    gat(s, a, () => balken(s, [[26, 20, 48, 6]]));
    lijn(s, 6, [
      [34, 56],
      [50, 64],
      [66, 56],
    ]);
    lijn(s, 6, [
      [26, 70],
      [50, 82],
      [74, 70],
    ]);
  },
  sos(s) {
    s.font = '800 40px "Open Sans", "Noto Sans", sans-serif';
    s.textAlign = 'center';
    s.textBaseline = 'middle';
    s.fillText('SOS', 50, 53);
  },
  camera(s) {
    balken(s, [
      [16, 32, 52, 30, 5],
      [36, 62, 10, 22],
    ]);
    lijn(s, 9, [
      [70, 40],
      [86, 34],
      [86, 60],
      [70, 54],
    ]);
  },
  nietroken(s) {
    balken(s, [
      [20, 48, 50, 10],
      [74, 48, 8, 10],
    ]);
    s.strokeStyle = '#d5202c';
    s.lineWidth = 8;
    rond(s, 50, 50, 38, false);
    lijn(s, 8, [
      [24, 24],
      [76, 76],
    ]);
  },
  glas: (s) =>
    balken(s, [
      [38, 14, 24, 14, 3],
      [30, 34, 40, 54, 8],
    ]),
  papier(s, a) {
    balken(s, [[24, 14, 52, 72, 3]]);
    gat(s, a, () =>
      balken(s, [
        [32, 26, 36, 5],
        [32, 40, 36, 5],
        [32, 54, 24, 5],
      ]),
    );
  },
  restafval: (s) =>
    balken(s, [
      [24, 22, 52, 8, 3],
      [40, 14, 20, 8, 2],
      [30, 36, 40, 50, 5],
    ]),
};

/** Tekent een pictogram in een vierkant vak; `achter` is de kleur van de uitsparingen. */
export function tekenPictogram(
  stift: Stift,
  soort: Pictogram,
  [x, y, maat]: [number, number, number],
  voor = '#ffffff',
  achter = '#0b3b91',
) {
  stift.save();
  stift.translate(x, y);
  stift.scale(maat / 100, maat / 100);
  stift.fillStyle = stift.strokeStyle = voor;
  stift.lineJoin = stift.lineCap = 'round';
  TEKENAARS[soort](stift, achter);
  stift.restore();
}
