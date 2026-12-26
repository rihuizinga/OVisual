import { kortsteDraai, vloeiend } from '@/lib/rekenen/getal';
import type { Stand } from '../../../wereld/typen';
import { HEUP } from '../../vorm/skelet';
import { glij, meng } from '../../vorm/veld';
import { POSE, VOET, type Pose } from '../pose';

/**
 * Naar een stoel toe en er weer vanaf. De wereld zet iemand in één keer op de stoel; het lijf doet er met kleine pasjes over,
 * draait zich om, en zakt pas als het ervoor staat. Bij opstaan gaat het andersom. Voeten die staan, blijven staan.
 */

/** Zo ver voor het midden van de stoel staan de voeten, in de maat van het lijf. */
export const VOOR = 0.37;
/** Tot dit deel van het gaan zitten schuift het lijf vanaf de voeten naar de stoel. */
const SCHUIFT = 0.42;
/** Eén pasje: hoe ver, hoeveel draaien, en hoe lang het duurt. */
const PASJE = { m: 0.3, draai: 0.8, sec: 0.3, hoog: 0.055 };
/** Van verder weg is het geen plaatsnemen maar verplaatsen. */
const [TE_VER_M, TE_HOOG_M] = [2.2, 0.5];
/** Wie wegloopt terwijl het lijf nog bij de stoel is, haalt dat zo snel in, per seconde. */
const INHALEN = 9;

/** Rustig op gang en weer stil. */
const voortgang = (deel: number) => (deel + vloeiend(deel)) / 2;

/** Plek en draaiing ten opzichte van waar iemand hoort te zijn, in de wereld. */
type Verschil = [x: number, z: number, hoek: number];

export function maakPlaats() {
  return {
    /** Waar het lijf nu is, ten opzichte van de opgegeven plek. */
    uit: [0, 0, 0] as Verschil,
    /** Waar de stoel is, ten opzichte van de opgegeven plek. */
    stoel: [0, 0, 0] as Verschil,
    van: [0, 0, 0] as Verschil,
    naar: [0, 0, 0] as Verschil,
    /** Pasjes: hoeveel, en hoe ver we zijn. */
    pasjes: 0,
    deel: 1,
    /** Wie van voren komt, houdt zijn voeten op hun plek bij het zakken. */
    vooraan: true,
    zat: false,
    was: { x: 0, y: 0, z: 0, hoek: 0 },
  };
}
export type Zitplaats = ReturnType<typeof maakPlaats>;

const zet = (doel: Verschil, x: number, z: number, hoek: number) => {
  doel[0] = x;
  doel[1] = z;
  doel[2] = hoek;
};

function begin(q: Zitplaats, naarX: number, naarZ: number, naarHoek: number) {
  zet(q.van, ...q.uit);
  zet(q.naar, naarX, naarZ, naarHoek);
  const ver = Math.hypot(naarX - q.uit[0], naarZ - q.uit[1]) / PASJE.m + Math.abs(naarHoek - q.uit[2]) / PASJE.draai;
  q.pasjes = ver < 0.1 ? 0 : Math.max(2, Math.ceil(ver));
  q.deel = q.pasjes === 0 ? 1 : 0;
}

/** Gaat iemand zitten of staan, dan hoort daar meestal een andere plek bij. */
function wissel(q: Zitplaats, h: Stand, zit: boolean, hoek: number, voor: number, zitdeel: number) {
  const [dx, dz, draai] = [q.was.x - h.x, q.was.z - h.z, kortsteDraai(q.was.hoek - h.hoek)];
  const ver = Math.hypot(dx, dz);
  const verplaatst = ver > TE_VER_M || Math.abs(q.was.y - h.y) > TE_HOOG_M;
  zet(q.uit, q.uit[0] + dx, q.uit[1] + dz, q.uit[2] + draai);
  if (verplaatst || (ver < 0.12 && Math.abs(draai) < 0.3 && zitdeel === 0)) {
    q.vooraan &&= !zit;
    zet(q.uit, 0, 0, 0);
    zet(q.stoel, 0, 0, 0);
    q.deel = 1;
  } else if (zit) {
    q.vooraan = true;
    zet(q.stoel, 0, 0, 0);
    if (zitdeel === 0) begin(q, Math.sin(hoek) * voor, -Math.cos(hoek) * voor, 0);
  } else {
    zet(q.stoel, dx, dz, draai);
    if (zitdeel === 0) begin(q, 0, 0, 0);
  }
}

/** Waar het lijf is terwijl het zakt of omhoog komt. */
function volgStoel(q: Zitplaats, hoek: number, voor: number, zitdeel: number) {
  const nog = q.vooraan ? voor * (1 - glij(0, SCHUIFT, zitdeel)) : 0;
  const kijkt = hoek + q.stoel[2];
  zet(q.uit, q.stoel[0] + Math.sin(kijkt) * nog, q.stoel[1] - Math.cos(kijkt) * nog, q.stoel[2]);
}

function volgPasjes(q: Zitplaats, sec: number) {
  q.deel = Math.min(1, q.deel + sec / PASJE.sec / q.pasjes);
  const nu = voortgang(q.deel);
  for (let k = 0; k < 3; k++) q.uit[k] = meng(q.van[k]!, q.naar[k]!, nu);
}

/** Houdt bij waar het lijf is. Geeft terug of iemand kan zakken: eerst voor de stoel staan. `zitdeel` is hoe ver iemand al zit. */
export function volgPlaats(
  q: Zitplaats, h: Stand & { snelheid: number }, zit: boolean, sec: number, zitdeel: number, schaal: number, meteen: boolean, voeten = VOOR,
): boolean {
  const voor = voeten * schaal;
  if (meteen) Object.assign(q, maakPlaats(), { zat: zit });
  else if (zit !== q.zat) wissel(q, h, zit, h.hoek, voor, zitdeel);
  q.zat = zit;
  Object.assign(q.was, { x: h.x, y: h.y, z: h.z, hoek: h.hoek });
  const loopt = !zit && h.snelheid > 0.05;
  if (loopt) {
    const over = Math.exp(-sec * INHALEN);
    const klaar = Math.hypot(...q.uit) < 0.004;
    for (let k = 0; k < 3; k++) q.uit[k] = klaar ? 0 : q.uit[k]! * over;
    q.deel = 1;
    zet(q.stoel, 0, 0, 0);
    return false;
  }
  if (zitdeel > 0) {
    volgStoel(q, h.hoek, voor, zitdeel);
    // Bijna overeind: vanaf hier lopen we naar de eigen plek.
    if (!zit) begin(q, 0, 0, 0);
  } else if (q.deel < 1) volgPasjes(q, sec);
  return q.deel >= 1 || zitdeel > 0;
}

const voetplek = new Float64Array(3);
/** Waar een voet staat als het lijf op `deel` van de weg gewoon zou staan. */
function staat({ van, naar }: Zitplaats, deel: number, hoek: number, x: number, z: number) {
  const kijkt = meng(van[2], naar[2], deel);
  const [c, s] = [Math.cos(hoek + kijkt), Math.sin(hoek + kijkt)];
  voetplek[0] = meng(van[0], naar[0], deel) + c * x - s * z;
  voetplek[1] = meng(van[1], naar[1], deel) + s * x + c * z;
  voetplek[2] = kijkt;
}

/** De pasjes zelf: om en om één voet, de andere blijft staan waar hij staat. */
export function zetPasjes(p: Pose, q: Zitplaats, hoek: number, schaal: number) {
  if (q.deel >= 1) return;
  const tijd = q.deel * q.pasjes;
  const nu = Math.floor(tijd);
  // De voet aan de kant waar je heen gaat, gaat eerst.
  const opzij = Math.cos(hoek) * (q.naar[0] - q.van[0]) + Math.sin(hoek) * (q.naar[1] - q.van[1]);
  const eerst = opzij >= 0 ? 1 : 0;
  for (const kant of [-1, 1] as const) {
    const voet = kant < 0 ? POSE.voetL : POSE.voetR;
    const [x, z] = [(kant * HEUP[0] + p[voet + VOET.x]!) * schaal, p[voet + VOET.z]! * schaal];
    const beurt = (kant > 0 ? 1 : 0) === eerst ? 0 : 1;
    const zwaait = nu % 2 === beurt;
    /** Na pas `k` staat de voet waar het lijf twee passen later is. */
    const vorige = zwaait ? nu - 2 : nu - 1;
    const plek = (k: number) => staat(q, k < 0 ? 0 : voortgang(Math.min(1, (k + 2) / q.pasjes)), hoek, x, z);
    plek(vorige);
    let [vx, vz, draai] = voetplek as unknown as Verschil;
    if (zwaait) {
      // Eerst omhoog, dan pas vooruit; en eerst ernaast, dan pas neer.
      const t = glij(0.1, 0.9, tijd - nu);
      plek(nu);
      [vx, vz, draai] = [meng(vx, voetplek[0]!, t), meng(vz, voetplek[1]!, t), meng(draai, voetplek[2]!, t)];
      p[voet + VOET.y]! += PASJE.hoog * Math.sin(Math.PI * (tijd - nu));
    }
    const [dx, dz] = [(vx - q.uit[0]) / schaal, (vz - q.uit[1]) / schaal];
    const [c, s] = [Math.cos(hoek + q.uit[2]), Math.sin(hoek + q.uit[2])];
    p[voet + VOET.x] = c * dx + s * dz - kant * HEUP[0];
    p[voet + VOET.z] = c * dz - s * dx;
    p[voet + VOET.draai]! += kant * (draai - q.uit[2]);
  }
  p[POSE.bekkenY]! -= 0.02 * Math.sin(Math.PI * q.deel);
}

/** Voeten die al goed staan, blijven bij het zitten waar ze zijn; bungelende benen gaan gewoon mee. */
export function houdVoeten(zit: Pose, staan: Pose, voor: number) {
  for (const voet of [POSE.voetL, POSE.voetR]) {
    zit[voet + VOET.x] = staan[voet + VOET.x]!;
    zit[voet + VOET.draai] = staan[voet + VOET.draai]!;
    zit[voet + VOET.z] = staan[voet + VOET.z]! - voor;
  }
}

/** Het lijf gaat naar achteren en de voeten dus naar voren; wie klein is, laat ze daarna pas los van de vloer. */
export function schuifVoeten(uit: Pose, zit: Pose, naarVoren: number, omlaag: number, voor: number) {
  for (const voet of [POSE.voetL, POSE.voetR]) {
    uit[voet + VOET.z]! -= voor * naarVoren;
    for (const k of [VOET.y, VOET.kantel, VOET.teen]) uit[voet + k] = meng(uit[voet + k]!, zit[voet + k]!, omlaag);
  }
}

/** Hoe ver het lijf vanaf de voeten naar de stoel is geschoven. */
export const schuift = (zitdeel: number) => glij(0, SCHUIFT, zitdeel);
