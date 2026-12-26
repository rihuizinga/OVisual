interface Punt {
  lat: number;
  lng: number;
}

const GRAAD_KM = 111.2;

/** Afstand in kilometer; nauwkeurig genoeg binnen Nederland. */
export function afstandKm(a: Punt, b: Punt): number {
  const noordZuid = (a.lat - b.lat) * GRAAD_KM;
  const oostWest = (a.lng - b.lng) * GRAAD_KM * Math.cos(((a.lat + b.lat) / 2) * (Math.PI / 180));
  return Math.hypot(noordZuid, oostWest);
}

export const afstandM = (a: Punt, b: Punt): number => afstandKm(a, b) * 1000;
