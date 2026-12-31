import * as THREE from 'three';
import type { Coordinaat, Weer } from '@/services/ov/types';
import { maakPersonages, type Personages } from '../../../../personage/personages';
import { garderobe } from '../../../../trein/reizigers/garderobe';
import type { Plaats, Zitplek } from '../../../../wereld/typen';
import { dakhoogte, KEGEL } from '../maten';
import { maakKantine, type Verkoop } from './kantine';
import { campusplek } from './lopen';
import { Maaksel } from '../maaksel';
import { helder, picknickweer } from './zon';
import { bouwKleden, RONDJE } from './picknick';
import { maakSchuifdeur } from './schuifdeur';
import { verdeelPlekken } from './plaatsen';

const SNELHEID = 2.8;
const baan = RONDJE.map(([x, z], i) => {
  const [a, b] = RONDJE[(i + 1) % RONDJE.length]!;
  return { x, z, dx: a - x, dz: b - z, lang: Math.hypot(a - x, b - z) };
});
const lengte = baan.reduce((som, stuk) => som + stuk.lang, 0);

function hardloper(langs: number) {
  for (const { x, z, dx, dz, lang } of baan) {
    if (langs < lang) {
      const [a, b] = [x + dx * langs / lang, z + dz * langs / lang];
      return { x: a, y: dakhoogte([a, b]), z: b, hoek: Math.atan2(dx, -dz) };
    }
    langs -= lang;
  }
  return { x: baan[0]!.x, z: baan[0]!.z, y: dakhoogte(RONDJE[0]!), hoek: 0 };
}

function zetStudenten(mensen: Personages, stoelen: Zitplek[], sec: number, zon: boolean) {
  stoelen.forEach((plek, i) => {
    const houding = { ...plek, gebaar: 'zitten' as const, snelheid: 0, zit: true };
    if (plek.zitvlak) mensen.zet(i, { ...houding, zichtbaar: zon ? 1 : 0 }, sec);
    else mensen.zet(i, {
      ...houding, doet: { wat: 'lezen' }, tafel: { hoog: 0.75, rand: 0.34, links: true, rechts: true },
    }, sec);
  });
}

function maakPicknick(x: number, z: number) {
  const maak = new Maaksel();
  bouwKleden(maak);
  const groep = new THREE.Mesh(maak.bouw(), new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  groep.position.set(x, 0, z);
  groep.visible = false;
  return groep;
}

function maakWeercheck(midden: Coordinaat) {
  let minuut = -1;
  let droog = false;
  let zon = false;
  return (weer: Weer | null) => {
    const nu = Date.now();
    if (droog !== helder(weer) || minuut !== Math.floor(nu / 60000)) {
      droog = helder(weer);
      minuut = Math.floor(nu / 60000);
      zon = picknickweer(nu, midden, weer);
    }
    return zon;
  };
}

/** De vaste stoelen van de lezers en de picknickers worden nooit aan de speler aangeboden. */
export function maakBezoekers(midden: Coordinaat, rustig: boolean, verkoop: Verkoop) {
  const hoek = campusplek(midden);
  if (!hoek) return null;
  const [x, z] = hoek;
  const kantine = maakKantine(hoek, verkoop);
  const plekken = verdeelPlekken(hoek);
  const binnen = plekken.vrij.filter((stoel) => !stoel.zitvlak);
  const groep = new THREE.Group();
  const deur = maakSchuifdeur(hoek, rustig);
  const picknick = maakPicknick(x, z);
  groep.add(deur.groep, picknick);
  const magPicknicken = maakWeercheck(midden);
  const stoelen = [...plekken.lezers, ...plekken.buiten];
  const aantal = rustig ? 0 : 2;
  let mensen: Personages | null = null;
  let langs = 0;
  function ruimMensenOp() {
    mensen?.groep.removeFromParent();
    mensen?.opruimen();
    mensen = null;
    picknick.visible = false;
  }
  return {
    groep,
    opruimen() {
      ruimMensenOp();
      deur.opruimen();
      kantine.opruimen();
      picknick.geometry.dispose();
      picknick.material.dispose();
    },
    toonbank: kantine.bedienbaar,
    stoelen: () => picknick.visible ? plekken.vrij : binnen,
    ververs(sec: number, ik: Plaats, oog: Plaats, weer: Weer | null) {
      deur.ververs(sec, ik);
      kantine.ververs(ik, sec);
      const ver = Math.hypot(ik.x - x - KEGEL.midden[0], ik.z - z - KEGEL.midden[1]);
      if (ver > 165) return ruimMensenOp();
      if (ver > 100 && !mensen) return;
      if (!mensen) {
        const kast = garderobe(false);
        if (!kast.isKlaar()) return;
        const kleren = Array.from({ length: stoelen.length + aantal }, (_, i) => kast.kleren[i % kast.kleren.length]!);
        mensen = maakPersonages(kleren, { zuinig: true });
        groep.add(mensen.groep);
      }
      picknick.visible = magPicknicken(weer);
      zetStudenten(mensen, stoelen, sec, picknick.visible);
      langs = (langs + SNELHEID * sec) % lengte;
      for (let i = 0; i < aantal; i++) {
        const p = hardloper((langs + i * lengte / aantal) % lengte);
        mensen.zet(stoelen.length + i, { ...p, x: x + p.x, z: z + p.z, gebaar: 'rennen', snelheid: SNELHEID }, sec);
      }
      mensen.klaar(oog);
    },
  };
}
