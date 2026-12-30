import type L from 'leaflet';
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { useLeafletKaart } from '@/components/kaart/kaartContext';
import type { Coordinaat } from '@/services/ov/types';

interface Props {
  plek: Coordinaat;
  className?: string;
  children: ReactNode;
}

/** Iets dat vastzit aan een plek op de kaart, ook terwijl je zoomt. De beweging na een tik op + of - komt van Leaflet zelf. */
export function Speld({ plek: { lat, lng }, className = '', children }: Props) {
  const kaart = useLeafletKaart();
  const speld = useRef<HTMLLIElement>(null);

  useLayoutEffect(() => {
    const zet = ({ x, y }: L.Point) => speld.current?.style.setProperty('transform', `translate3d(${x}px, ${y}px, 0)`);
    const nu = () => zet(kaart.latLngToLayerPoint([lat, lng]));
    /** Waar de plek komt te liggen als de kaart zo ver is gezoomd. */
    const straks = ({ center, zoom }: L.ZoomAnimEvent) => {
      const vanMidden = kaart.project([lat, lng], zoom).subtract(kaart.project(center, zoom));
      zet(kaart.containerPointToLayerPoint(vanMidden.add(kaart.getSize().divideBy(2))).round());
    };
    nu();
    kaart.on('zoomanim', straks);
    kaart.on('viewreset moveend', nu);
    return () => {
      kaart.off('zoomanim', straks);
      kaart.off('viewreset moveend', nu);
    };
  }, [kaart, lat, lng]);

  return <li ref={speld} className={`leaflet-zoom-animated ${className}`}>{children}</li>;
}
