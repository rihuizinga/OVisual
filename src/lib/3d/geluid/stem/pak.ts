/**
 * Eén bestand met alle gesproken zinnen van een gesprek, elk in de stem die hem zegt. Ook `scripts/stemmen` schrijft het hiermee.
 * Opbouw: lengte van de inhoudsopgave (4 bytes), de inhoudsopgave als JSON, en dan de zinnen achter elkaar.
 */
export interface Zinplek {
  begin: number;
  lengte: number;
  /** Seconden. */
  duur: number;
}
type Inhoud = Record<string, Zinplek>;

/** Kort kenmerk van een tekst (cyrb53). Verandert de tekst, dan past de opname niet meer en zwijgt hij. */
export function kenmerk(tekst: string): string {
  let [a, b] = [0xdeadbeef, 0x41c6ce57];
  for (let i = 0; i < tekst.length; i++) {
    const teken = tekst.charCodeAt(i);
    a = Math.imul(a ^ teken, 2_654_435_761);
    b = Math.imul(b ^ teken, 1_597_334_677);
  }
  a = Math.imul(a ^ (a >>> 16), 2_246_822_507) ^ Math.imul(b ^ (b >>> 13), 3_266_489_909);
  b = Math.imul(b ^ (b >>> 16), 2_246_822_507) ^ Math.imul(a ^ (a >>> 13), 3_266_489_909);
  return (4_294_967_296 * (2_097_151 & b) + (a >>> 0)).toString(36);
}

/** Zo heet een zin in het pak: twee mensen kunnen hetzelfde zeggen. */
export const regelnaam = (bank: string, tekst: string) => `${bank}|${tekst}`;

/** Groeten en losse opmerkingen horen bij geen gesprek; elk staat in een eigen klein bestand. Geef dit als `gesprek`. */
export const losseZin = (tekst: string) => `zin-${kenmerk(tekst)}`;

export interface Zin {
  tekst: string;
  duur: number;
  klank: Uint8Array;
}

export function schrijfPak(zinnen: readonly Zin[]): Uint8Array<ArrayBuffer> {
  const inhoud: Inhoud = {};
  let begin = 0;
  for (const { tekst, duur, klank } of zinnen) {
    inhoud[kenmerk(tekst)] = { begin, lengte: klank.length, duur: Math.round(duur * 1000) / 1000 };
    begin += klank.length;
  }
  const kop = new TextEncoder().encode(JSON.stringify(inhoud));
  const uit = new Uint8Array(4 + kop.length + begin);
  new DataView(uit.buffer).setUint32(0, kop.length);
  uit.set(kop, 4);
  let plek = 4 + kop.length;
  for (const { klank } of zinnen) {
    uit.set(klank, plek);
    plek += klank.length;
  }
  return uit;
}

export interface Pak {
  zoek: (tekst: string) => { duur: number; klank: ArrayBuffer } | null;
}

/** Null als het geen goed bestand is, bijvoorbeeld een foutpagina van de server. */
export function leesPak(data: ArrayBuffer): Pak | null {
  try {
    const lengte = new DataView(data).getUint32(0);
    const inhoud = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, lengte))) as Inhoud;
    return {
      zoek(tekst) {
        const plek = inhoud[kenmerk(tekst)];
        if (!plek) return null;
        const begin = 4 + lengte + plek.begin;
        return { duur: plek.duur, klank: data.slice(begin, begin + plek.lengte) };
      },
    };
  } catch {
    return null;
  }
}
