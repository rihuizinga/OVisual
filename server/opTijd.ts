/** Wacht hooguit `ms` op een antwoord; te laat of mislukt geeft null. */
export async function opTijd<T>(belofte: Promise<T>, ms: number): Promise<T | null> {
  let klok: ReturnType<typeof setTimeout> | undefined;
  const teLaat = new Promise<null>((klaar) => {
    klok = setTimeout(() => klaar(null), ms);
  });
  try {
    return await Promise.race([belofte.catch(() => null), teLaat]);
  } finally {
    clearTimeout(klok);
  }
}
