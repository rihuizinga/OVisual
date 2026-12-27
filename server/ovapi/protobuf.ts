/** Leest het compacte formaat van de landelijke voertuigposities (Protocol Buffers), net genoeg voor wat wij nodig hebben. */
export type Veld = number | bigint | Uint8Array;
export type Bericht = Map<number, Veld[]>;

const [GETAL, LANG, STUK, KORT] = [0, 1, 2, 5];

/** Splitst een bericht in zijn genummerde velden. Gooit een fout als het bericht kapot of afgekapt is. */
export function leesBericht(bytes: Uint8Array): Bericht {
  const beeld = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const velden: Bericht = new Map();
  let plek = 0;
  function varint(): number {
    let [waarde, schaal] = [0, 1];
    for (;;) {
      const byte = beeld.getUint8(plek++);
      waarde += (byte & 0x7f) * schaal;
      if (byte < 0x80) return waarde;
      schaal *= 128;
    }
  }
  function lees(soort: number): Veld {
    if (soort === GETAL) return varint();
    if (soort === LANG) return beeld.getBigUint64((plek += 8) - 8, true);
    if (soort === KORT) return beeld.getFloat32((plek += 4) - 4, true);
    if (soort !== STUK) throw new Error(`Onbekend soort veld ${soort}`);
    const lengte = varint();
    if (plek + lengte > bytes.length) throw new Error('Bericht is afgekapt');
    return bytes.subarray(plek, (plek += lengte));
  }
  while (plek < bytes.length) {
    const kop = varint();
    const waarde = lees(kop % 8);
    const nummer = Math.floor(kop / 8);
    velden.set(nummer, [...(velden.get(nummer) ?? []), waarde]);
  }
  return velden;
}

const laatste = (bericht: Bericht | null, nummer: number) => bericht?.get(nummer)?.at(-1);
export const alleStukken = (bericht: Bericht, nummer: number): Uint8Array[] =>
  (bericht.get(nummer) ?? []).filter((veld) => veld instanceof Uint8Array);

export function stuk(bericht: Bericht | null, nummer: number): Bericht | null {
  const veld = laatste(bericht, nummer);
  return veld instanceof Uint8Array ? leesBericht(veld) : null;
}

export function tekst(bericht: Bericht | null, nummer: number): string | null {
  const veld = laatste(bericht, nummer);
  return veld instanceof Uint8Array ? new TextDecoder().decode(veld) : null;
}

export function getal(bericht: Bericht | null, nummer: number): number | null {
  const veld = laatste(bericht, nummer);
  return typeof veld === 'number' ? veld : null;
}
