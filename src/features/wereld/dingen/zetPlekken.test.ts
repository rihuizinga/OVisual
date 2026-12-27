import { expect, test } from 'vitest';
import { LOOPDEEL } from '@/lib/3d/wereld/bediening';
import { zetPlekken } from './zetPlekken';

const [BREED, HOOG] = [390, 800];

function maak() {
  const ruimte = document.createElement('div');
  ruimte.innerHTML = '<div><i data-stip hidden></i><i data-stip hidden></i><div data-kaart data-altijd></div></div>';
  const maat = (el: Element, maten: Record<string, number>) =>
    Object.entries(maten).forEach(([naam, value]) => Object.defineProperty(el, naam, { value }));
  maat(ruimte, { clientWidth: BREED, clientHeight: HOOG });
  const vak = ruimte.firstElementChild as HTMLElement;
  const kaart = vak.querySelector<HTMLElement>('[data-kaart]')!;
  maat(kaart, { offsetWidth: 160, offsetHeight: 90 });
  const plek = (el: HTMLElement) => el.style.getPropertyValue('translate').split(' ').map(parseFloat) as [number, number];
  const stippen = [...vak.querySelectorAll<HTMLElement>('[data-stip]')];
  return { vak, stippen, plek, echt: kaart, kaart: () => plek(kaart), steel: () => kaart.style.getPropertyValue('--steel') };
}

test('de knoppen staan boven het ding, met een steeltje ernaartoe', () => {
  const { vak, kaart, steel, echt } = maak();
  echt.toggleAttribute('data-altijd', false);
  zetPlekken(vak, { ding: { x: 0.5, y: 0.4 }, rondom: [] });
  expect(kaart()).toEqual([115, 208]);
  expect(steel()).toBe('22px');
  // Zit je, dan is er geen ding om naar te wijzen; en zonder plek hangen de knoppen laag, niet voor het raam.
  echt.toggleAttribute('data-altijd', true);
  zetPlekken(vak, { ding: { x: 0.5, y: 0.4 }, rondom: [] });
  expect(steel()).toBe('0px');
  zetPlekken(vak, { ding: null, rondom: [] });
  expect(kaart()[1]).toBeGreaterThan(0.7 * HOOG);
});

test('waar het ding ook staat, de knoppen blijven in beeld en buiten het deel waar je duim loopt; zit je, dan mag het lager', () => {
  const { vak, kaart, echt } = maak();
  for (const zit of [true, false]) for (const ding of [{ x: 0, y: 0 }, { x: 1, y: 0.99 }, { x: 0.5, y: 0.7 }]) {
    echt.toggleAttribute('data-altijd', zit);
    zetPlekken(vak, { ding, rondom: [] });
    const [x, y] = kaart();
    expect(x).toBeGreaterThanOrEqual(0);
    expect(x + 160).toBeLessThanOrEqual(BREED);
    expect(y).toBeGreaterThan(60);
    expect(y + 90).toBeLessThan((zit ? 0.92 : LOOPDEEL) * HOOG);
  }
});

test('spreekt iemand je aan, dan hangen de knoppen lager, onder het gezicht', () => {
  const { vak, kaart, echt } = maak();
  echt.removeAttribute('data-altijd');
  echt.toggleAttribute('data-laag', true);
  zetPlekken(vak, { ding: { x: 0.5, y: 0.7 }, rondom: [] });
  expect(kaart()).toEqual([115, 448]);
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
  for (const naam of ['data-kaart', 'data-altijd']) tweede.toggleAttribute(naam, true);
  Object.defineProperty(tweede, 'offsetHeight', { value: 60 });
  Object.defineProperty(tweede, 'offsetWidth', { value: 120 });
  for (const ding of [null, { x: 0.2, y: 0.2 }, { x: 0.5, y: 0.95 }]) {
    for (const erbij of [null, { x: 0.5, y: 0.1 }, { x: 0.4, y: 0.9 }]) {
      zetPlekken(vak, { ding, erbij, rondom: [] });
      expect(plek(tweede)[1]).toBeGreaterThanOrEqual(kaart()[1] + 90 + 8);
      expect(plek(tweede)[1] + 60).toBeLessThan(0.92 * HOOG);
    }
  }
});

test('de knoppen komen naast je hoofd en nooit ervoor, waar het ding ook staat', () => {
  const { vak, kaart, echt } = maak();
  echt.removeAttribute('data-altijd');
  const ik = { x: 0.5, boven: 0.3, onder: 0.4 };
  for (const x of [0.05, 0.3, 0.5, 0.52, 0.7, 0.95]) {
    zetPlekken(vak, { ding: { x, y: 0.42 }, rondom: [], ik });
    const breed = Math.min(160, parseFloat(echt.style.getPropertyValue('--breedst')) || Infinity);
    const [links] = kaart();
    expect(links + breed <= 195 - 36 || links >= 195 + 36, `ding op ${x}: ${links}`).toBe(true);
    expect(links).toBeGreaterThanOrEqual(12);
    expect(links + breed).toBeLessThanOrEqual(BREED - 12);
  }
});

test('naast het midden wisselen de knoppen niet steeds van kant', () => {
  const { vak, echt } = maak();
  echt.removeAttribute('data-altijd');
  const ik = { x: 0.5, boven: 0.3, onder: 0.4 };
  zetPlekken(vak, { ding: { x: 0.3, y: 0.42 }, rondom: [], ik });
  zetPlekken(vak, { ding: { x: 0.52, y: 0.42 }, rondom: [], ik });
  expect(echt.dataset.kant).toBe('links');
});

test('een knop zweeft niet bij iets dat je niet ziet, behalve bij wat altijd in beeld blijft', () => {
  const { vak, echt } = maak();
  zetPlekken(vak, { ding: null, rondom: [] });
  expect(echt.hasAttribute('data-op-plek')).toBe(true);
  echt.removeAttribute('data-altijd');
  zetPlekken(vak, { ding: null, rondom: [] });
  expect(echt.hasAttribute('data-op-plek')).toBe(false);
});

test('is het beeld hoger dan het scherm, dan staat een stip nog steeds op zijn ding', () => {
  const { vak, stippen, plek } = maak();
  const canvas = vak.parentElement!.appendChild(document.createElement('canvas'));
  Object.defineProperty(canvas, 'clientWidth', { value: BREED });
  Object.defineProperty(canvas, 'clientHeight', { value: 900 });
  zetPlekken(vak, { ding: null, rondom: [{ x: 0.1, y: 0.5 }] });
  expect(plek(stippen[0]!)).toEqual([39, 450]);
});

test('spreekt de omroeper, dan blijven alle knoppen onder die tekst', () => {
  const { vak, kaart } = maak();
  const maat = (el: Element, maten: Record<string, number>) =>
    Object.entries(maten).forEach(([naam, value]) => Object.defineProperty(el, naam, { value, configurable: true }));
  const strook = document.createElement('div');
  strook.toggleAttribute('data-berichten', true);
  const omroep = strook.appendChild(document.createElement('p'));
  vak.parentElement!.append(strook);
  maat(strook, { offsetTop: 104, offsetHeight: 120 });
  maat(omroep, { offsetHeight: 120 });
  zetPlekken(vak, { ding: { x: 0.5, y: 0.2 }, rondom: [] });
  expect(kaart()[1]).toBeGreaterThanOrEqual(224);
  maat(omroep, { offsetHeight: 0 });
  zetPlekken(vak, { ding: { x: 0.5, y: 0.2 }, rondom: [] });
  expect(kaart()[1]).toBe(72);
});

test('zit je op een bank, dan hangt Sta op naast je lijf, onder je hoofd en zonder lijn eroverheen', () => {
  const { vak, kaart, steel, echt } = maak();
  const ik = { x: 0.5, boven: 0.5, onder: 0.56 };
  zetPlekken(vak, { ding: { x: 0.5, y: 0.78 }, rondom: [], ik });
  const [links, boven] = kaart();
  expect(links).toBeGreaterThan(BREED / 2 + 0.06 * HOOG * 0.45);
  expect(boven).toBeGreaterThanOrEqual(Math.floor(0.56 * HOOG));
  expect(boven + 90).toBeLessThan(0.92 * HOOG);
  expect(steel()).toBe('0px');
  expect(echt.hasAttribute('data-op-plek')).toBe(true);
});

test('na een tik blijft er geen knop hangen bij iemand die je niet ziet', () => {
  const { vak, echt } = maak();
  document.body.append(vak.parentElement!);
  echt.removeAttribute('data-altijd');
  const knop = echt.appendChild(document.createElement('button'));
  // Een knop houdt na een tik de aandacht; alleen met een toetsenbord zie je waar je bent.
  const zoek = echt.querySelector.bind(echt);
  let toets = false;
  echt.querySelector = ((wat: string) => (wat === ':focus-visible' ? (toets ? knop : null) : zoek(wat))) as typeof echt.querySelector;
  knop.focus();
  zetPlekken(vak, { ding: null, rondom: [] });
  expect(echt.hasAttribute('data-op-plek')).toBe(false);
  toets = true;
  zetPlekken(vak, { ding: null, rondom: [] });
  expect(echt.hasAttribute('data-op-plek')).toBe(true);
  vak.parentElement!.remove();
});
