import { expect, test } from 'vitest';
import { LOOPDEEL } from '@/lib/3d/wereld/bediening';
import { zetPlekken } from './zetPlekken';

const [BREED, HOOG] = [390, 800];

function maak() {
  const ruimte = document.createElement('div');
  ruimte.innerHTML = '<div><i data-stip hidden></i><i data-stip hidden></i><div data-kaart></div></div>';
  const maat = (el: Element, maten: Record<string, number>) =>
    Object.entries(maten).forEach(([naam, value]) => Object.defineProperty(el, naam, { value }));
  maat(ruimte, { clientWidth: BREED, clientHeight: HOOG });
  const vak = ruimte.firstElementChild as HTMLElement;
  const kaart = vak.querySelector<HTMLElement>('[data-kaart]')!;
  maat(kaart, { offsetWidth: 160, offsetHeight: 90 });
  const plek = (el: HTMLElement) => el.style.getPropertyValue('translate').split(' ').map(parseFloat) as [number, number];
  const stippen = [...vak.querySelectorAll<HTMLElement>('[data-stip]')];
  return { vak, stippen, plek, kaart: () => plek(kaart), steel: () => kaart.style.getPropertyValue('--steel') };
}

test('de knoppen staan boven het ding, met een steeltje ernaartoe', () => {
  const { vak, kaart, steel } = maak();
  zetPlekken(vak, { ding: { x: 0.5, y: 0.4 }, rondom: [] });
  expect(kaart()).toEqual([115, 208]);
  expect(steel()).toBe('22px');
});

test('waar het ding ook staat, de knoppen blijven in beeld en buiten het deel waar je duim loopt', () => {
  const { vak, kaart } = maak();
  for (const ding of [null, { x: 0, y: 0 }, { x: 1, y: 0.99 }, { x: 0.5, y: 0.7 }]) {
    zetPlekken(vak, { ding, rondom: [] });
    const [x, y] = kaart();
    expect(x).toBeGreaterThanOrEqual(0);
    expect(x + 160).toBeLessThanOrEqual(BREED);
    expect(y).toBeGreaterThan(60);
    expect(y + 90).toBeLessThan(LOOPDEEL * HOOG);
  }
});

test('elk ding dichtbij krijgt een stip, en een stip zonder ding is weg', () => {
  const { vak, stippen, plek } = maak();
  zetPlekken(vak, { ding: null, rondom: [{ x: 0.1, y: 0.5 }] });
  expect(stippen.map(({ hidden }) => hidden)).toEqual([false, true]);
  expect(plek(stippen[0]!)).toEqual([39, 400]);
});

test('zit je naast iemand, dan staat opstaan onder de knop van je buur, en bedekken ze elkaar nooit', () => {
  const { vak, kaart, plek } = maak();
  const tweede = vak.appendChild(document.createElement('div'));
  tweede.toggleAttribute('data-kaart', true);
  Object.defineProperty(tweede, 'offsetHeight', { value: 60 });
  Object.defineProperty(tweede, 'offsetWidth', { value: 120 });
  for (const ding of [null, { x: 0.2, y: 0.2 }, { x: 0.5, y: 0.95 }]) {
    for (const opstaan of [null, { x: 0.5, y: 0.1 }, { x: 0.4, y: 0.9 }]) {
      zetPlekken(vak, { ding, opstaan, rondom: [] });
      expect(plek(tweede)[1]).toBeGreaterThanOrEqual(kaart()[1] + 90 + 8);
      expect(plek(tweede)[1] + 60).toBeLessThan(LOOPDEEL * HOOG);
    }
  }
});
