import * as THREE from 'three';
import { filmischeSfeer } from '@/lib/3d/licht/sfeer';
import { maakToeval } from '@/lib/3d/mensen/bezetting';
import { huiskleur } from '@/lib/3d/merken/winkels';
import { maakNavigatie } from '@/lib/3d/navigatie';
import { maakToneel } from '@/lib/3d/omgeving/toneel';
import { maakPersonages } from '@/lib/3d/personage/personages';
import { winkelUiterlijk } from '@/lib/3d/personage/werkkleding';
import { willekeurigUiterlijk } from '@/lib/3d/personage/willekeurig';
import { maakAfval } from '@/lib/3d/wereld/afval/afval';
import type { Vloer } from '@/lib/3d/wereld/typen';
import { bouwWinkel, IK } from '@/lib/3d/winkel/bouwWinkel';
import type { Winkelsoort } from '@/lib/3d/winkel/indeling/typen';
import { ZAKEN } from '@/lib/3d/winkel/indeling/zaken';
import { maakWinkelmensen } from '@/lib/3d/winkel/mensen/winkelmensen';
import { plaatsWinkel } from '@/lib/3d/winkel/plaatsWinkel';
import { maakHandproducten } from '@/lib/3d/winkel/product/inHand';
import { maakKioskhuizen } from '@/lib/3d/winkel/station/kioskhuizen';
import { schortkleur } from '@/lib/3d/winkel/vorm/stijl/stijl';
import { maakAf } from '@/lib/3d/winkel/werk';
import { maakOpeten } from '@/lib/winkel/opeten';
import { maakTas } from '@/lib/winkel/tas';

/**
 * /proef.html?stuk=winkel&soort=supermarkt&maat=14.1,6.6,3.1&klanten=6. Verder `van=x,y,z&naar=x,y,z` en `zon=-10`.
 * Bij `soort=perronkiosk` laat `dicht=1` het rolluik zien en `ver=1` alleen het huisje.
 * `window.proef` geeft de winkel; `kijk`, `doe` en `tik` (tijd met de hand vooruit, met `hand=1`) zijn voor schermfoto's.
 */
const vraag = new URLSearchParams(location.search);
const getallen = (naam: string, anders: number[]) => vraag.get(naam)?.split(',').map(Number) ?? anders;
const NAMEN: Record<Winkelsoort, string> = {
  supermarkt: 'AH to go', kiosk: 'Kiosk', koffie: 'Starbucks', snacks: 'Smullers', bakker: 'Broodzaak',
  grill: 'The Döner Company', winkel: 'Winkel', perronkiosk: 'Kiosk', drogist: 'Etos', burger: 'Burger King', sushi: 'YO! Sushi',
  pasta: "Julia's", warenhuis: 'HEMA',
};
const MATEN: Record<Winkelsoort, number[]> = {
  supermarkt: [14.1, 6.6, 3.1], kiosk: [7.7, 6.6, 3.1], koffie: [14, 6, 3.1], snacks: [4.4, 1.5, 3], bakker: [6, 5, 3],
  grill: [6.84, 4.2, 2.85], winkel: [8, 7, 3], perronkiosk: [2.8, 3.6, 2.7], drogist: [8, 7, 3], burger: [8.8, 6.6, 3],
  sushi: [8.8, 6.6, 3], pasta: [8.8, 6.6, 3], warenhuis: [8.8, 6.6, 3],
};
const HAL: Vloer = { id: 'hal', soort: 'hal', vlak: [[-20, 0.4], [20, 0.4], [20, 14], [-20, 14]], hoogte: () => 0 };

/** Stukje stationshal ervoor, met een kale rand waar de pui komt. */
function hal(breed: number, hoog: number) {
  const grijs = new THREE.MeshStandardMaterial({ color: '#9a958c', roughness: 0.9 });
  const vloer = new THREE.Mesh(new THREE.PlaneGeometry(40, 16).rotateX(-Math.PI / 2).translate(0, 0, 8), grijs);
  vloer.receiveShadow = true;
  const rand = new THREE.MeshStandardMaterial({ color: '#4a4f55', roughness: 0.7 });
  const boven = new THREE.BoxGeometry(breed + 0.4, 0.8, 0.12).translate(0, hoog + 0.35, 0.05);
  const paal = (kant: number) => new THREE.BoxGeometry(0.2, hoog + 0.75, 0.12).translate(kant * (breed / 2 + 0.1), hoog / 2, 0.05);
  return new THREE.Group().add(vloer, ...[boven, paal(-1), paal(1)].map((vorm) => new THREE.Mesh(vorm, rand)));
}

/** De winkel met alles wat de wereld er later omheen doet: tas, afval, lopen en mensen. */
function maakZaak(ik: { x: number; y: number; z: number }) {
  const soort = (vraag.get('soort') ?? 'supermarkt') as Winkelsoort;
  const [breed, diep, hoog] = getallen('maat', MATEN[soort]) as [number, number, number];
  const [tas, afval, berichten] = [maakTas(), maakAfval(), [] as string[]];
  const toeval = maakToeval(Number(vraag.get('zaad') ?? 3));
  const gebouwd = bouwWinkel({
    breed, diep, hoog, soort, naam: NAMEN[soort], toeval,
    bijGekocht: (wie, producten) => wie === IK && tas.stop(...producten),
    tasruimte: tas.ruimte,
    bijMelding: (tekst) => berichten.push(tekst),
    bijDienst: (actie, wie) => wie === IK && berichten.push(`personeel: ${actie}`),
    ...(vraag.has('tint') && { tint: `#${vraag.get('tint')}` }),
  });
  const opeten = maakOpeten({ tas, afval, wie: IK, plek: () => ik });
  const winkel = plaatsWinkel(gebouwd, { x: 0, y: 0, z: 0, hoek: 0 }, 'proef', {
    afval, naWeggooien: opeten.neemAfval, suikeren: opeten.suikeren,
  });
  const navigatie = maakNavigatie();
  navigatie.voegToe({ vloeren: [...winkel.vloeren, HAL], hindernissen: winkel.hindernissen });
  const aantal = Number(vraag.get('klanten') ?? 0);
  const mensen = maakWinkelmensen({
    ruimte: winkel.ruimte, navigatie, toeval, klanten: aantal, personeel: Number(vraag.get('personeel') ?? (aantal ? 1 : 0)), naam: 'proef',
  });
  // Net als in het station: een eigen kleur van de zaak, of anders de huiskleur.
  const schort = schortkleur(soort, huiskleur({ naam: NAMEN[soort], tint: ZAKEN[soort].tint }));
  const kleed = (wie: string) => (wie === 'personeel' ? winkelUiterlijk(toeval, schort) : willekeurigUiterlijk(toeval));
  const figuren = maakPersonages(mensen.mensen.map((mens) => kleed(mens.soort)));
  const pand = { plek: { x: 0, y: 0, z: 0, hoek: 0 }, breed, diep, hoog };
  const alsStation = { id: 'proef', naam: NAMEN[soort], geschat: true, tijdGeschat: true, open: () => true, soort, tint: '#e23218', pand };
  const huis = maakKioskhuizen([alsStation]);
  huis?.ververs(9, () => vraag.get('dicht') !== '1');
  return { winkel, tas, afval, opeten, mensen, figuren, berichten, breed, hoog, huis };
}

type Zaak = ReturnType<typeof maakZaak>;

/** Laat voor de camera zien wat je vasthoudt; in de wereld doet je personage dat. */
function maakHanden({ winkel, opeten }: Zaak) {
  const [groep, los] = [new THREE.Group(), maakAf(maakHandproducten())];
  groep.position.set(0.16, -0.27, -0.55);
  let vast: string | null = null;
  return {
    groep,
    ververs() {
      const mijn = opeten.vast();
      const lijst: [string, number][] = winkel.staat.dingen(IK).map(({ product }) => [product, 1]);
      if (mijn && 'product' in mijn) lijst.push([mijn.product, mijn.deel]);
      const afval = mijn && 'afval' in mijn ? mijn.afval : null;
      if (vast === (vast = `${afval} ${lijst.join()}`)) return;
      groep.clear();
      if (afval) groep.add(los.maakAfval(afval));
      lijst.forEach(([id, deel], i) => groep.add(los.maak(id, deel).translateX((i - (lijst.length - 1) / 2) * 0.22)));
    },
  };
}

const VER_WEG = { x: 0, y: -50, z: 0, hoek: 0, gebaar: 'staan', snelheid: 0 } as const;

export async function toon(canvas: HTMLCanvasElement) {
  await document.fonts.ready;
  const ik = { x: 0, y: 0, z: 1 };
  const zaak = maakZaak(ik);
  const { winkel, opeten, mensen, figuren } = zaak;
  const handen = maakHanden(zaak);
  const hand = vraag.get('hand') === '1';
  let vorige = performance.now();
  const tik = (sec: number) => {
    mensen.stap(sec, [{ plek: ik, vx: 0, vz: 0 }]);
    winkel.ververs(sec, ik, mensen.plekken());
    mensen.mensen.forEach(({ aanwezig, houding }, i) => figuren.zet(i, aanwezig ? houding : VER_WEG, sec));
    handen.ververs();
  };
  const toneel = maakToneel(canvas, {
    beweegt: () => !hand,
    bijBeeld() {
      const nu = performance.now();
      if (!hand) tik(Math.min(0.1, (nu - vorige) / 1000));
      vorige = nu;
      figuren.klaar(toneel.camera.position);
    },
  });
  toneel.camera.add(handen.groep);
  toneel.scene.add(toneel.camera, winkel.groep, zaak.huis?.groep ?? hal(zaak.breed, zaak.hoog), figuren.groep);
  const sfeer = filmischeSfeer({ hoogte: Number(vraag.get('zon') ?? 24), azimut: 160 }, null);
  // `lamp=1` hangt de lampen op die de winkel aanbiedt voor de mensen binnen.
  for (const { x, y, z, kleur, sterkte, bereik } of vraag.get('lamp') === '1' ? winkel.lampen : []) {
    const lamp = new THREE.PointLight(kleur, sterkte, bereik, 1);
    lamp.position.set(x, y, z);
    toneel.scene.add(lamp);
  }
  winkel.groep.visible = vraag.get('ver') !== '1';
  toneel.zetHemel(sfeer);
  toneel.zetLicht(sfeer, false);
  toneel.belicht(new THREE.Vector3());
  toneel.zetOndergronds(vraag.get('buiten') !== '1');
  toneel.bediening.minDistance = 0.1;
  Object.assign(toneel.camera, { near: 0.05, fov: 62 }).updateProjectionMatrix();
  const kijk = (van: number[], naar: number[]) => {
    Object.assign(ik, { x: van[0], z: van[2] });
    toneel.kijk(new THREE.Vector3(...van), new THREE.Vector3(...naar));
  };
  /** Doet een handeling, zoals de speler dat met de knop in beeld doet. */
  const doe = (ding: string, handeling: string) => {
    const lijst = ding === 'tas' ? opeten.handelingen() : winkel.bedienbaar.find(({ id }) => id === `proef-${ding}`)?.handelingen();
    const gevonden = lijst?.find(({ id }) => id.startsWith(handeling));
    gevonden?.doe();
    return gevonden?.naam ?? null;
  };
  tik(0);
  kijk(getallen('van', [0, 1.7, 3.6]), getallen('naar', [0, 1.3, -3]));
  Object.assign(window, { proef: { ...zaak, toneel, kijk, tik, doe } });
}
