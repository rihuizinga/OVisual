/** "[Utrecht Zuilen] OV halte Cartesiusweg richting Maarssen" wordt "Utrecht Zuilen, halte Cartesiusweg". */
export function leesbareHalte(ruw: string): { naam: string; richting: string | null } {
  const [, plaats, rest] = /^\[([^\]]+)\],? *(.*)$/.exec(ruw) ?? [];
  if (!plaats) return { naam: ruw, richting: null };
  const [plek = '', richting] = (rest ?? '').split(/,? richting /);
  const naam = [plaats, plek.replace(/\bOV[ -]?(?=(bus)?halte|busstation)/i, '')].filter(Boolean).join(', ');
  return { naam, richting: richting ? `richting ${richting}` : null };
}
