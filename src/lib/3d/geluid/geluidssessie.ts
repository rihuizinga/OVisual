interface MetSessie {
  audioSession?: { type: string };
}

/**
 * Een iPhone in stilstand dempt een website, tenzij die zegt dat er iets afspeelt, zoals een muziekapp. De wereld heeft een eigen
 * geluidsknop; staat die aan, dan hoor je dus altijd iets. Muziek uit een andere app stopt dan wel. Oudere toestellen kennen dit niet.
 */
export function meldSessie(klinkt: boolean) {
  const { audioSession } = navigator as Navigator & MetSessie;
  if (!audioSession) return;
  try {
    audioSession.type = klinkt ? 'playback' : 'auto';
  } catch {
    // Dan geldt gewoon de stand van het toestel.
  }
}
