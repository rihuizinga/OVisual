import { schrijf } from '../vorm/vel';
import { bol, meng, strooi, vak, type Doek } from './pen';

type Inhoud = (doek: Doek, los: () => number) => void;

const friet: Inhoud = ({ stift, b, h, product: { tint: [kleur] } }, los) => {
  for (let i = 0; i < 70; i++) {
    stift.save();
    stift.translate(los() * b, los() * h * 0.7);
    stift.rotate((los() - 0.5) * 0.9);
    vak(stift, meng(kleur, los() * 0.5 - 0.25), -b * 0.012, 0, b * 0.024, h * 0.6, 0.1);
    stift.restore();
  }
};

const ringen: Inhoud = ({ stift, b, h, product: { tint: [kleur] } }, los) => {
  for (let i = 0; i < 34; i++) {
    const [x, y] = [los() * b, los() * h];
    stift.strokeStyle = meng(kleur, los() * 0.45 - 0.25);
    stift.lineWidth = h * 0.09;
    stift.beginPath();
    stift.ellipse(x, y, h * 0.24, h * 0.17, los() * 3, 0, Math.PI * 2);
    stift.stroke();
  }
};

const ramen: Inhoud = ({ stift, b, h, product: { tint: [kleur] } }, los) => {
  stift.lineWidth = h * 0.05;
  for (let i = 0; i < 40; i++) {
    const [x, y] = [los() * b, los() * h];
    stift.strokeStyle = meng(kleur, los() * 0.4 - 0.1);
    stift.beginPath();
    stift.moveTo(x - b * 0.15, y);
    stift.bezierCurveTo(x - b * 0.05, y - h * 0.3, x + b * 0.05, y + h * 0.3, x + b * 0.15, y);
    stift.stroke();
  }
  for (const x of [0.1, 0.62, 0.9]) {
    bol(stift, '#ffffff', b * x, h * 0.3, h * 0.2, h * 0.16);
    bol(stift, '#f29b2e', b * x, h * 0.3, h * 0.1);
  }
};

/** Losse stukken op witte rijst. */
const opRijst: Inhoud = ({ stift, b, h, product: { tint: [kleur] } }, los) => {
  vak(stift, '#f7f2e4', 0, 0, b, h);
  for (let i = 0; i < 120; i++) bol(stift, '#e6dcc3', los() * b, los() * h, h * 0.035, h * 0.018, los() * 3);
  for (let i = 0; i < 14; i++) bol(stift, meng(kleur, los() * 0.4 - 0.15), los() * b, los() * h * 0.6, h * 0.15, h * 0.09, los() * 3);
  for (let i = 0; i < 16; i++) bol(stift, '#4d9145', los() * b, los() * h * 0.6, h * 0.05, h * 0.03, los() * 3);
};

/** Halve maantjes of boontjes: allemaal dezelfde vorm. */
const stukjes: Inhoud = ({ stift, b, h, product: { tint: [kleur] } }, los) => {
  for (let i = 0; i < 46; i++) {
    const [x, y, draai] = [los() * b, los() * h, (los() - 0.5) * 1.4];
    bol(stift, meng(kleur, -0.35), x, y + h * 0.03, h * 0.2, h * 0.1, draai);
    bol(stift, meng(kleur, los() * 0.25), x, y, h * 0.19, h * 0.09, draai);
  }
};

/** Van alles door elkaar, met groen erbij. */
const salade: Inhoud = ({ stift, b, h, product: { tint: [kleur] } }) => {
  const kleuren = [kleur, '#6aa84f', meng(kleur, 0.35), '#d9483b', '#f3e3b0'];
  for (let i = 0; i < 90; i++) bol(stift, kleuren[i % 5]!, ((i * 37) % 100) * b * 0.01, ((i * 61) % 100) * h * 0.01, h * 0.12, h * 0.07, i);
};

/** Sliertjes of buisjes pasta, met saus en kaas. */
const pasta: Inhoud = ({ stift, b, h, product: { tint: [saus] } }, los) => {
  vak(stift, meng(saus, -0.15), 0, 0, b, h);
  for (let i = 0; i < 60; i++) {
    stift.save();
    stift.translate(los() * b, los() * h);
    stift.rotate(los() * 3);
    vak(stift, meng('#efd68c', los() * 0.3 - 0.15), -h * 0.14, -h * 0.045, h * 0.28, h * 0.09, h * 0.03);
    stift.restore();
  }
  for (let i = 0; i < 40; i++) {
    bol(stift, i % 4 ? meng(saus, los() * 0.2) : '#fffbe8', los() * b, los() * h, h * 0.07, h * 0.045, los() * 3);
  }
};

/** Laagjes cake en room, met cacao erop. */
const laagjes: Inhoud = ({ stift, b, h, product: { tint: [cacao] } }) => {
  ['#b98a5a', '#fbf3df', '#a87848', '#fbf3df', cacao].forEach((kleur, i) => vak(stift, kleur, 0, h * (0.8 - i * 0.2), b, h * 0.2));
};

const GERECHTEN: Record<string, Inhoud> = {
  uienringen: ringen, ramen, 'rijst-kip': opRijst, 'rijst-zalm': opRijst, gyoza: stukjes, edamame: stukjes, tiramisu: laagjes,
};

/** Wat er in een bakje zit. */
export function tekenGerecht(doek: Doek) {
  const { id } = doek.product;
  const inhoud = GERECHTEN[id] ?? (id.startsWith('friet') ? friet : id.startsWith('pasta-') ? pasta : salade);
  inhoud(doek, strooi(id));
}

/** Platte zwarte doos met een doorzichtig deksel: rolletjes op een rij, met links de naam. */
export function tekenSushi({ stift, b, h, product: { tint: [vulling, vlak], naam, merk } }: Doek) {
  vak(stift, vlak, 0, 0, b, h);
  vak(stift, '#ffffff', 0, h * 0.06, b * 0.42, h * 0.88);
  schrijf(stift, merk, [b * 0.02, h * 0.12, b * 0.38, h * 0.36], { kleur: '#c8561a', dikte: 800 });
  schrijf(stift, naam, [b * 0.02, h * 0.52, b * 0.38, h * 0.32], { kleur: '#1d1b22', dikte: 700 });
  for (let i = 0; i < 4; i++) {
    const x = b * (0.5 + i * 0.145);
    bol(stift, '#fbf8ef', x, h * 0.52, h * 0.27, h * 0.3);
    bol(stift, vulling, x, h * 0.5, h * 0.13, h * 0.15);
  }
  vak(stift, 'rgba(255,255,255,0.25)', b * 0.42, 0, b * 0.58, h * 0.14);
}

/** Roze glazuur, gele room en bladerdeeg eronder. */
export function tekenTompouce({ stift, b, h, product: { tint: [room, glazuur] } }: Doek) {
  vak(stift, '#c98f4c', 0, 0, b, h);
  for (let i = 0; i < 6; i++) vak(stift, i % 2 ? '#dba965' : '#b57a3a', 0, h * (0.82 + i * 0.03), b, h * 0.03);
  vak(stift, room, 0, h * 0.3, b, h * 0.52);
  vak(stift, meng(room, 0.4), 0, h * 0.34, b, h * 0.08);
  vak(stift, '#c98f4c', 0, h * 0.22, b, h * 0.09);
  vak(stift, glazuur, 0, 0, b, h * 0.24);
  vak(stift, meng(glazuur, 0.4), 0, h * 0.04, b, h * 0.05);
}
