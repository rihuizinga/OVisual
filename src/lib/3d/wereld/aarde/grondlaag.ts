import * as THREE from 'three';
import type { Coordinaat } from '@/services/ov/types';
import { bouwGrondfoto } from '../../omgeving/grondfoto';
import { fotoIsEr, laadLuchtfoto } from '../../omgeving/luchtfoto';
import { laatGolven } from '../../omgeving/straat/hoogte/golfvorm';
import { metSneeuw } from '../../omgeving/sneeuw';
import type { Punt } from '../../spoor/spoorpad';
import { maakVorm } from '../../spoor/vlakken';
import { STRAAL_M } from '../../spoor/wereld';
import { maakBuurtfoto } from './buurtfoto';

/** Scherpe foto tot in de verte, en een grove tot aan de horizon. */
export const [WIJD_M, HORIZON_M] = [1500, 9000];
const [WIJD_Y, BUURT_Y, HORIZON_Y] = [-0.4, -0.5, -3];

export interface Grondlaag {
  midden: Coordinaat;
  /** Foto van `WIJD_M` rondom, ook voor de daken. */
  foto: THREE.Texture;
  /** Dezelfde foto als grond, die voor straten verderop plaats kan maken. */
  wijd: ReturnType<typeof bouwGrondfoto>;
  /** De grove foto tot aan de horizon, voor straten waar `wijd` niet komt. */
  horizon: ReturnType<typeof bouwGrondfoto>;
  /** Elk beeld bij een station: ver weg komt er een scherpere foto onder je. */
  volg: (x: number, z: number) => void;
  groep: THREE.Group;
  /** De scherpe foto bij een station, die plaats kan maken voor echte straten. */
  dichtbij: Stationsgrond | null;
  /** Gaat in vervulling als de foto dichtbij er is, of als dat te lang duurt. */
  klaar: Promise<void>;
  /** Al opgeruimd? */
  weg: () => boolean;
  /** Gaat mee weg met deze grond. */
  bijOpruimen: (ruim: () => void) => void;
  opruimen: () => void;
}

const vierkant = (r: number): Punt[] => [[-r, -r], [r, -r], [r, r], [-r, r]];

/** Vlak met openingen dat de hele foto beslaat. */
export function vlakMetGaten(straal: number, gaten: Punt[][]): THREE.BufferGeometry {
  const vorm = new THREE.ShapeGeometry(maakVorm(vierkant(straal), gaten));
  const [punt, uv] = [vorm.getAttribute('position'), vorm.getAttribute('uv')];
  for (let i = 0; i < punt.count; i++) uv.setXY(i, punt.getX(i) / (straal * 2) + 0.5, punt.getY(i) / (straal * 2) + 0.5);
  return vorm.rotateX(-Math.PI / 2);
}

/** Ligt de foto onder de straat, dan steekt hij er nergens doorheen. */
const ONDER_STRAAT_Y = -0.09;

/** Heel scherpe grond rond een station, met openingen waar je naar beneden kunt. */
function bouwStationsgrond(midden: Coordinaat, gaten: Punt[][], bijFoto: () => void) {
  let binnen = () => {};
  const fotoKlaar = new Promise<void>((los) => (binnen = los));
  const foto = laadLuchtfoto(midden, STRAAL_M, () => {
    bijFoto();
    binnen();
  });
  const cirkel = { value: new THREE.Vector3() };
  const materiaal = metSneeuw(new THREE.MeshStandardMaterial({ map: foto, roughness: 0.88 }), { cirkel, maat: STRAAL_M * 2 });
  const vlak = new THREE.Mesh(laatGolven(vlakMetGaten(STRAAL_M, gaten), STRAAL_M, midden), materiaal);
  vlak.receiveShadow = true;
  return {
    vlak, foto, fotoKlaar,
    /** Midden (x, z) en straal van de echte straten; zonder straten is de straal nul. */
    cirkel,
    zetCirkel(x: number, z: number, straal: number) {
      cirkel.value.set(x, z, straal);
      vlak.position.y = straal > 0 ? ONDER_STRAAT_Y : 0;
    },
  };
}

export type Stationsgrond = ReturnType<typeof bouwStationsgrond>;

/** De straat ligt rond de plek waar je was; zo ver mag je daarvandaan zijn. */
const ROND_JOU_M = 45;

/** Ligt er echte straat rond deze plek? Zonder straten, of hoog en ver weg, telt de luchtfoto. */
export function grondLigt({ dichtbij, wijd }: Pick<Grondlaag, 'dichtbij' | 'wijd'>, { x, z }: { x: number; z: number }, straten: boolean) {
  const bij = dichtbij && Math.max(Math.abs(x), Math.abs(z)) < STRAAL_M ? dichtbij : wijd;
  if (!straten || !dichtbij) return fotoIsEr(bij.foto);
  const { x: midX, y: midZ, z: straal } = bij.cirkel.value;
  return straal > 0 && Math.hypot(midX - x, midZ - z) < ROND_JOU_M;
}

const TE_LANG_MS = 6000;
/** Bij een station liggen er meteen straten; dan hoeft niemand op een foto te wachten. */
const STATION_MS = 300;

/** Luchtfoto onder je voeten. Met `gaten` komt er een station: dan is de grond dichtbij scherper en open waar dat moet. */
export function laadGrondlaag(midden: Coordinaat, gaten: Punt[][] | null, vraagBeeld: () => void): Grondlaag {
  const groep = new THREE.Group();
  const erbij: (() => void)[] = [];
  let weg = false;
  let gereed = () => {};
  const klaar = new Promise<void>((los) => {
    gereed = los;
    setTimeout(los, gaten ? STATION_MS : TE_LANG_MS);
  });
  const bijFoto = () => {
    vraagBeeld();
    gereed();
  };
  const horizonfoto = bouwGrondfoto(midden, HORIZON_M, HORIZON_Y, vraagBeeld);
  const wijdfoto = bouwGrondfoto(midden, WIJD_M, WIJD_Y, gaten ? vraagBeeld : bijFoto);
  const buurt = maakBuurtfoto(midden, [WIJD_M, BUURT_Y], groep, vraagBeeld);
  // Waar echte straten liggen, gaan alle foto's opzij: welke je daar zou zien, hangt af van hoe ver je bent.
  const zetCirkel: typeof wijdfoto.zetCirkel = (...plek) => {
    for (const een of [wijdfoto, horizonfoto, buurt]) een.zetCirkel(...plek);
  };
  const [wijd, horizon] = [{ ...wijdfoto, zetCirkel }, { ...horizonfoto, zetCirkel }];
  const lagen = [horizon, wijd];
  const dichtbij = gaten && bouwStationsgrond(midden, gaten, bijFoto);
  if (dichtbij) {
    // De verre foto's liggen lager en zouden anders dwars door een station onder de grond gaan.
    for (const [laag, straal] of [[horizon, HORIZON_M], [wijd, WIJD_M]] as const) {
      laag.vlak.geometry.dispose();
      laag.vlak.geometry = vlakMetGaten(straal, [vierkant(STRAAL_M - 1)]) as THREE.PlaneGeometry;
    }
    lagen.push(dichtbij as unknown as typeof wijd);
  }
  groep.add(...lagen.map(({ vlak }) => vlak));
  return {
    midden,
    foto: wijd.foto,
    wijd,
    horizon,
    volg: buurt.volg,
    groep,
    dichtbij,
    klaar,
    weg: () => weg,
    bijOpruimen: (ruim) => void erbij.push(ruim),
    opruimen() {
      weg = true;
      buurt.opruimen();
      erbij.splice(0).forEach((ruim) => ruim());
      groep.removeFromParent();
      for (const { foto, vlak } of lagen) {
        foto.dispose();
        vlak.geometry.dispose();
        vlak.material.dispose();
      }
    },
  };
}
