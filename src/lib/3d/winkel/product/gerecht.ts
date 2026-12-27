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

/** Van alles door elkaar, met groen erbij. */
const salade: Inhoud = ({ stift, b, h, product: { tint: [kleur] } }) => {
  const kleuren = [kleur, '#6aa84f', meng(kleur, 0.35), '#d9483b', '#f3e3b0'];
  for (let i = 0; i < 90; i++) bol(stift, kleuren[i % 5]!, ((i * 37) % 100) * b * 0.01, ((i * 61) % 100) * h * 0.01, h * 0.12, h * 0.07, i);
};

/** Wat er in een bakje zit. */
export function tekenGerecht(doek: Doek) {
  const { id } = doek.product;
  const inhoud = id.startsWith('friet') ? friet : id === 'uienringen' ? ringen : salade;
  inhoud(doek, strooi(id));
}
