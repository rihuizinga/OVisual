import * as THREE from 'three';
import { doos, voegSamen, zacht, type Verf } from '../basis/vormen';
import { licht, STAAL } from '../onderdelen/verven';
import { doe, type Opstelling, type Voorwerp } from './opstelling';

const DEUR: Verf = { kleur: '#2c5aa8', ruw: 0.4, metaal: 0.2 };
/** Het derde vak van onderen, rechts van het scherm: op handhoogte. */
const VAK = { x: 0.5, y: 0.96, breed: 0.48, hoog: 0.5 };
const OPEN_S = 0.6;

/** Eén kluisje dat van jou kan zijn: open, tas erin, op slot, en later weer open. */
export function maakKluisje({ id, groep, deel, plek, sta, klink }: Opstelling): Voorwerp {
  let [open, tas, stand] = [false, false, 0];
  const { x, y, breed, hoog } = VAK;
  const donker = deel(doos([breed - 0.03, hoog - 0.03, 0.014], [x, y + 0.015, 0.331], { kleur: '#101316', ruw: 0.9 }));
  const bagage = deel(
    voegSamen([
      zacht([0.3, 0.32, 0.02], [x, y + 0.03, 0.343], { kleur: '#a33b2c', ruw: 0.8 }, 0.01),
      doos([0.14, 0.03, 0.02], [x, y + 0.36, 0.343], { kleur: '#6e261c', ruw: 0.8 }),
    ]),
  );
  const slot = deel(doos([0.06, 0.03, 0.006], [x + 0.18, y + 0.29, 0.338], licht('#ff5a3c', 1)));
  const deur = deel(
    voegSamen([
      zacht([breed, hoog, 0.03], [breed / 2, 0, 0], DEUR, 0.012),
      doos([0.05, 0.05, 0.02], [breed - 0.06, 0.2, 0.026], STAAL),
    ]),
  );
  deur.position.set(x - breed / 2, y, 0.335);
  groep.add(deur);

  const toon = () => {
    donker.visible = deur.visible = open || stand > 0;
    bagage.visible = tas && donker.visible;
    slot.visible = tas && !donker.visible;
  };
  const zetOpen = (naar: boolean) => {
    open = naar;
    klink('kluis');
    toon();
  };
  const zetTas = (naar: boolean) => {
    tas = naar;
    toon();
  };
  const [maakOpen, maakDicht, opSlot] = [
    doe('open', 'Kluisje openen', 'drukken', () => zetOpen(true)),
    doe('dicht', 'Kluisje sluiten', 'drukken', () => zetOpen(false)),
    doe('slot', 'Kluisje op slot', 'drukken', () => zetOpen(false)),
  ];
  const erin = doe('erin', 'Tas erin zetten', 'pakken', () => zetTas(true));
  const eruit = doe('eruit', 'Tas pakken', 'pakken', () => zetTas(false));
  return {
    bedienbaar: {
      id,
      naam: 'Kluisje',
      plek: () => plek([x, y + hoog / 2, 0.34]),
      sta: () => sta(1.05, x),
      bereik: 1.4,
      handelingen: () => (!open ? [maakOpen] : tas ? [opSlot, eruit] : [erin, maakDicht]),
    },
    ververs(sec) {
      const nieuw = THREE.MathUtils.clamp(stand + (open ? sec : -sec) / OPEN_S, 0, 1);
      if (nieuw === stand) return;
      stand = nieuw;
      deur.rotation.y = -1.9 * stand ** 2 * (3 - 2 * stand);
      if (stand === 0) toon();
    },
  };
}
