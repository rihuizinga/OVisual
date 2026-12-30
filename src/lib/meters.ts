/** Een afstand zoals je hem zegt: "40 m", "350 m" of "1,2 km". Schattingen, dus rond. */
export function leesMeters(meters: number): string {
  if (meters < 95) return `${Math.max(10, Math.round(meters / 10) * 10)} m`;
  if (meters < 975) return `${Math.round(meters / 50) * 50} m`;
  return `${(meters / 1000).toFixed(1).replace('.', ',')} km`;
}
