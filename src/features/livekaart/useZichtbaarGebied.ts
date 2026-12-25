import type { Map as LeafletKaart } from 'leaflet';
import { useEffect, useState } from 'react';
import type { Gebied } from '@/services/ov/ovService';

function lees(kaart: LeafletKaart): Gebied {
  const grenzen = kaart.getBounds().pad(0.2);
  return { zuid: grenzen.getSouth(), west: grenzen.getWest(), noord: grenzen.getNorth(), oost: grenzen.getEast() };
}

export function useZichtbaarGebied(kaart: LeafletKaart): Gebied {
  const [gebied, setGebied] = useState(() => lees(kaart));
  useEffect(() => {
    const bijwerken = () => setGebied(lees(kaart));
    kaart.on('moveend', bijwerken);
    return () => {
      kaart.off('moveend', bijwerken);
    };
  }, [kaart]);
  return gebied;
}
