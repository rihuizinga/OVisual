/**
 * Zorgt dat de app ook zonder internet opent. Uitzetten: bouw met `VITE_OFFLINE=nee`.
 * We blijven `sw.js` dan aanmelden, want die ruimt op elke telefoon zichzelf op.
 */
export async function zetOfflineKlaar(): Promise<void> {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const uit = import.meta.env.VITE_OFFLINE === 'nee';
  try {
    if (uit && !(await navigator.serviceWorker.getRegistration())) return;
    await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { updateViaCache: 'none' });
  } catch {
    // Zonder dit werkt de app gewoon, alleen niet zonder internet.
  }
}
