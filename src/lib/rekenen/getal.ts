/** Houdt een getal tussen twee grenzen; zonder grenzen tussen 0 en 1. */
export const klem = (waarde: number, van = 0, tot = 1) => Math.min(tot, Math.max(van, waarde));

/** Loopt gelijkmatig van `a` naar `b` als `t` van 0 naar 1 gaat. */
export const meng = (a: number, b: number, t: number) => a + (b - a) * t;

/** Zelfde weg van 0 naar 1, met een zacht begin en eind. */
export const vloeiend = (t: number) => t * t * (3 - 2 * t);

/** Zelfde richting, geschreven als de kortste draai: van -π tot π. */
export const kortsteDraai = (hoek: number) => Math.atan2(Math.sin(hoek), Math.cos(hoek));
