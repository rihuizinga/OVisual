import type { Stand } from '../../wereld/typen';
import type { Reiziger, Stap } from '../typen';

/** Zet iemand meteen op zijn plek, zonder erheen te lopen. */
export function zetNeer(r: Reiziger, { x, y, z, hoek }: Stand, stap: Stap) {
  Object.assign(r, { stap, fase: 'is er', nog: Infinity, thuis: { x, y, z }, zit: stap.zitje ? 1 : 0, gebaarNog: 0 });
  Object.assign(r.loper, { plek: { x, y, z }, hoek, vx: 0, vz: 0 });
  // Ver weg werkt iemand maar af en toe bij; vervagen en verplaatsen horen in hetzelfde beeld.
  Object.assign(r.houding, { x: stap.zitje?.x ?? x, y, z: stap.zitje?.z ?? z, hoek, snelheid: 0, zit: Boolean(stap.zitje) });
}
