import type L from 'leaflet';
import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { Kaart } from './Kaart';
import { useLeafletKaart } from './kaartContext';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

test('ga je weg terwijl de kaart nog zoomt, dan gaat er daarna niets mis', () => {
  vi.useFakeTimers();
  let kaart: L.Map | null = null;
  function Pak() {
    kaart = useLeafletKaart();
    return null;
  }
  const { unmount } = render(<Kaart midden={{ lat: 52, lng: 4.36 }} zoom={14} label="Kaart"><Pak /></Kaart>);
  // jsdom kan zelf niet bewegen; dit is de stap waarmee Leaflet een zoombeweging start.
  const bewegend = kaart as unknown as { _animateZoom(midden: L.LatLng, zoom: number, begin: boolean): void } & L.Map;
  bewegend._animateZoom(bewegend.getCenter(), 17, true);
  unmount();
  expect(() => vi.advanceTimersByTime(1000)).not.toThrow();
});
