import { useEffect } from 'react';

interface Rit {
  trein: string;
  volgende: string | null;
}

interface Invoer {
  melding: { ingecheckt: boolean; trein: string | null; volgende: string | null };
  onIncheck: (ingecheckt: boolean) => void;
  onRit: (rit: Rit | null) => void;
}

/** Geeft door wat bovenaan het scherm staat: ben je ingecheckt, en in welke trein rijd je mee? */
export function useDoorgeven({ melding, onIncheck, onRit }: Invoer) {
  const { ingecheckt, trein, volgende } = melding;
  useEffect(() => onIncheck(ingecheckt), [onIncheck, ingecheckt]);
  useEffect(() => onRit(trein ? { trein, volgende } : null), [onRit, trein, volgende]);
}
