import { useEffect, useRef, useState } from 'react';

/** Beeld van de camera achterop. Het blijft op het toestel; er wordt niets opgenomen. */
export function useCamera(aan: boolean) {
  const beeld = useRef<HTMLVideoElement>(null);
  const [lukt, setLukt] = useState(true);

  useEffect(() => {
    if (!aan) return;
    let gestopt = false;
    let stroom: MediaStream | null = null;
    const sluit = () => stroom?.getTracks().forEach((spoor) => spoor.stop());
    async function begin() {
      stroom = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      if (gestopt || !beeld.current) return sluit();
      beeld.current.srcObject = stroom;
      await beeld.current.play();
    }
    begin().catch(() => !gestopt && setLukt(false));
    return () => {
      gestopt = true;
      sluit();
    };
  }, [aan]);

  return { beeld, lukt };
}
