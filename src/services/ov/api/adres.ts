/** Openbaar adres van de server; leeg als website en server op dezelfde plek draaien. */
const SERVER = (import.meta.env.VITE_SERVER ?? '').replace(/\/$/, '');

export const serverAdres = (pad: string) => `${SERVER}/api/${pad}`;
