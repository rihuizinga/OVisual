import type { Treinplan, Vloervlak } from './typen';

/** Smaller dan dit is het geen drempel maar het strookje midden voor de deur. */
const STROOKJE = 0.3;
/** Halve breedte van een looplijn, en hoe ver hij het balkon op en de gang in gaat. */
const LIJN = { half: 0.08, balkon: 0.8, gang: 1 };
/** Zoveel blijft er vrij tot de overkant van het balkon. */
const VRIJ = 0.3;

const inHetMidden = ({ soort, links, rechts, van, tot }: Vloervlak) =>
  soort === 'gang' && links < -VRIJ && rechts > VRIJ && tot - van > LIJN.gang;

/** Een smalle lijn midden van elk balkon de gang in: zo loop je er recht in, en niet schuin langs een hoek. */
function looplijnen(vloeren: readonly Vloervlak[]): Vloervlak[] {
  const balkons = vloeren.filter(({ soort }) => soort === 'balkon');
  return vloeren.filter(inHetMidden).flatMap((gang) =>
    balkons.filter(({ van, tot }) => van < gang.tot && tot > gang.van).map((balkon): Vloervlak => ({
      ...gang, soort: 'looplijn', links: -LIJN.half, rechts: LIJN.half,
      ...(balkon.van < gang.van
        ? { van: Math.max(balkon.van + VRIJ, gang.van - LIJN.balkon), tot: gang.van + LIJN.gang }
        : { van: gang.tot - LIJN.gang, tot: Math.min(balkon.tot - VRIJ, gang.tot + LIJN.balkon) }),
    })));
}

/**
 * Legt de vloeren zo dat routes door smalle doorgangen bestaan, waar de trein ook stilstaat: `Navigatie` kiest per vierkante meter en
 * per vloer één plek. Liggen vloeren op elkaar, dan telt de eerste.
 */
export function maakDoorloop(uit: Treinplan) {
  const deuren = uit.vloeren.filter(({ soort }) => soort === 'toiletdeur');
  const strookjes = deuren.filter(({ van, tot }) => tot - van < STROOKJE);
  const drempels = deuren.filter(({ van, tot }) => tot - van >= STROOKJE);
  const toiletten = uit.vloeren.filter(({ soort }) => soort === 'toilet');
  const rest = uit.vloeren.filter(({ soort }) => soort !== 'toiletdeur' && soort !== 'toilet');
  uit.vloeren = [...strookjes, ...looplijnen(uit.vloeren), ...toiletten, ...drempels, ...rest];
}
