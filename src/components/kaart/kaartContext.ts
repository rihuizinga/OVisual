import type { Map as LeafletKaart } from 'leaflet';
import { createContext, useContext } from 'react';

export const KaartContext = createContext<LeafletKaart | null>(null);

/** Alleen te gebruiken in lagen binnen <Kaart>. */
export function useLeafletKaart(): LeafletKaart {
  const kaart = useContext(KaartContext);
  if (!kaart) throw new Error('Gebruik kaartlagen alleen binnen <Kaart>');
  return kaart;
}
