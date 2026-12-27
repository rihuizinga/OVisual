import * as THREE from 'three';
import { maakToeval, type Toeval } from '@/lib/rekenen/toeval';
import type { Houding, Plaats } from '../wereld/typen';
import { maakHondengang, volgHond, type Hondengang } from './hond/hondengang';
import { halsband, maakHondenvel, type Hondenvel } from './hond/hondenvel';
import { HONDEN, HONDMAAT, type Hondsoort } from './hond/rassen';
import { maakGreep, type Greepblok } from './greep';
import { maakLijnen } from './lijn';
import { maakTassenvel } from './tas/tassenvel';
import type { Handtas } from './tas/vormen';
import { WIELMAAT, type Wielsoort } from './wielen/maten';
import { maakWielenvel } from './wielen/wielenvel';

/** Wat er met iemand meegaat; `kleur` is een willekeurig heel getal. */
export type Metgezel = { soort: Wielsoort | Handtas; kleur: number } | { soort: 'hond'; ras: Hondsoort; kleur: number };

/** Verder weg heeft alles minder hoeken. */
const DICHTBIJ_M = 11;
/** Zo lang duurt een paar keer blaffen. */
const BLAFT_S = 1.4;

interface Plek {
  wat: Metgezel | null;
  hond: Hondengang;
  gerold: number;
  was: Plaats | null;
  baas: Houding | null;
  teken: boolean;
  greep: Greepblok | null;
}

const isTas = (soort: Metgezel['soort']): soort is Handtas => soort === 'boodschappentas' || soort === 'winkeltas';

interface Opzet {
  toeval?: Toeval;
  /** Kan een hond hier lopen? Zonder opgave overal. */
  vrij?: (plek: Plaats) => boolean;
}

/** Hoe ver het vooruit ging; achteruit telt af. */
function rol(plek: Plek, { x, y, z, hoek }: Houding) {
  if (plek.was) plek.gerold += Math.sin(hoek) * (x - plek.was.x) - Math.cos(hoek) * (z - plek.was.z);
  plek.was = { x, y, z };
}

/** Honden en alles op wielen, in één fijnheid. */
function maakVellen(aantal: number, grof: boolean) {
  const honden = Object.fromEntries(HONDEN.map((ras) => [ras, maakHondenvel(ras, aantal, grof)])) as Record<Hondsoort, Hondenvel>;
  const wielen = maakWielenvel(aantal, grof);
  const vellen = Object.values(honden);
  return { honden, wielen, vellen: [...vellen, wielen], meshes: [...vellen.map(({ mesh }) => mesh), ...wielen.alles] };
}

function laatBlaffen({ wat, hond }: Plek): Plaats | null {
  if (wat?.soort !== 'hond' || hond.ruikt || hond.nieuw) return null;
  hond.blaft = BLAFT_S;
  return { x: hond.x, y: hond.y, z: hond.z };
}

function ruimGreepOp({ greep }: Plek) {
  greep?.removeFromParent();
  greep?.geometry.dispose();
  greep?.material.dispose();
}

/**
 * Honden, kinderwagens, buggy's, rollators en tassen bij `aantal` mensen. Geef wie duwt `duwt: true` in zijn houding: dan liggen
 * zijn handen precies op de stang. Een hondenlijn of tas geef je met `personages.houd(i, metgezellen.greep(i), 'hangt')` in de hand;
 * doe `zet` na dat van de persoon zelf.
 */
export function maakMetgezellen(aantal: number, { toeval = maakToeval(7), vrij }: Opzet = {}) {
  const groep = new THREE.Group();
  const [dichtbij, veraf] = [maakVellen(aantal, false), maakVellen(aantal, true)];
  const [lijnen, tassen] = [maakLijnen(aantal), maakTassenvel(aantal)];
  const vellen = [...dichtbij.vellen, ...veraf.vellen, lijnen, tassen];
  groep.add(...dichtbij.meshes, ...veraf.meshes, ...tassen.alles, lijnen.mesh);
  const plekken = Array.from({ length: aantal }, (): Plek => (
    { wat: null, hond: maakHondengang(), gerold: 0, was: null, baas: null, teken: false, greep: null }
  ));
  let tijd = 0;

  return {
    groep,
    /** Geeft persoon `i` iets mee, of met `null` niets meer. */
    geef(i: number, wat: Metgezel | null) {
      const plek = plekken[i]!;
      ruimGreepOp(plek);
      const greep = wat?.soort === 'hond' ? maakGreep() : wat && isTas(wat.soort) ? maakGreep(wat.soort) : null;
      Object.assign(plek, { wat, hond: maakHondengang(), gerold: 0, was: null, baas: null, teken: false, greep });
    },
    /** Om in de hand te geven: van een lijn of een tas. */
    greep: (i: number): Greepblok | null => plekken[i]!.greep,
    van: (i: number): Metgezel | null => plekken[i]!.wat,
    /** Laat de hond van persoon `i` blaffen, en geeft waar; `null` als er geen hond is of hij met zijn neus op de grond loopt. */
    blaf: (i: number) => laatBlaffen(plekken[i]!),
    hond: (i: number): Readonly<Hondengang> | null => (plekken[i]!.wat?.soort === 'hond' ? plekken[i]!.hond : null),
    /** Beweegt mee met persoon `i`; `sec` is de tijd sinds de vorige keer. */
    zet(i: number, houding: Houding, sec: number, teken = true) {
      const plek = plekken[i]!;
      const { wat } = plek;
      if (!wat) return;
      Object.assign(plek, { baas: houding, teken });
      if (sec <= 0) return;
      if (wat.soort === 'hond') volgHond(plek.hond, houding, sec, HONDMAAT[wat.ras], toeval, vrij);
      else if (!isTas(wat.soort)) rol(plek, houding);
    },
    /** Zo groot is wat iemand voor zich uit duwt, als iets om omheen te lopen. */
    ruimte(i: number): { plek: Plaats; straal: number } | null {
      const { wat, baas, hond } = plekken[i]!;
      if (!wat || !baas || isTas(wat.soort)) return null;
      if (wat.soort === 'hond') return { plek: hond, straal: 0.3 };
      const { midden, straal } = WIELMAAT[wat.soort];
      return { plek: { x: baas.x + Math.sin(baas.hoek) * midden, y: baas.y, z: baas.z - Math.cos(baas.hoek) * midden }, straal };
    },
    /** Na alle `zet`-ten van een beeld. `oog` is waar de camera is. */
    klaar(sec: number, oog: Plaats) {
      tijd = (tijd + sec) % 1000;
      for (const vel of vellen) vel.begin();
      plekken.forEach(({ wat, hond, gerold, baas, teken, greep }, i) => {
        if (!wat || !baas || !teken) return;
        const { honden, wielen } = Math.hypot(baas.x - oog.x, baas.z - oog.z) < DICHTBIJ_M ? dichtbij : veraf;
        if (isTas(wat.soort)) return greep && tassen.voeg(wat.soort, greep, wat.kleur);
        if (wat.soort !== 'hond') return wielen.voeg(wat.soort, baas, wat.kleur, gerold);
        honden[wat.ras].voeg(hond, wat.kleur, tijd + i * 1.7);
        // Pas als de lijn echt in de hand ligt.
        if (greep?.parent) lijnen.voeg(greep.position, halsband(hond, wat.ras));
      });
      for (const vel of vellen) vel.klaar();
    },
    opruimen() {
      groep.removeFromParent();
      plekken.forEach(ruimGreepOp);
      for (const vel of vellen) vel.opruimen();
    },
  };
}

export type Metgezellen = ReturnType<typeof maakMetgezellen>;
