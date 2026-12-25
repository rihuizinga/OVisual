import { useEffect, useState } from 'react';

/** Huidige tijd, bijgewerkt om de zoveel milliseconden. */
export function useNu(interval: number): number {
  const [nu, setNu] = useState(() => Date.now());
  useEffect(() => {
    const klok = setInterval(() => setNu(Date.now()), interval);
    return () => clearInterval(klok);
  }, [interval]);
  return nu;
}
