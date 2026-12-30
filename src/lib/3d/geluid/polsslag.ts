/** Zo lang mag de klok van een geluidskaart die zegt te spelen, stilstaan. */
const STIL_MS = 800;

/**
 * Na een telefoontje, Siri of een andere app zegt een iPhone soms dat het geluid loopt, terwijl de klok ervan stilstaat. Of het geluid
 * gaat niet meer aan, wat je ook tikt. Dan helpt alleen een nieuwe geluidskaart.
 */
export function maakPolsslag(klok: () => number = () => performance.now()) {
  let [tijd, sinds, geprobeerd] = [-1, 0, false];
  return {
    /** Kijk vaak; de klok hoort telkens verder te zijn. */
    voel({ currentTime }: BaseAudioContext) {
      if (currentTime === tijd) return;
      [tijd, sinds, geprobeerd] = [currentTime, klok(), false];
    },
    /** Het geluid was met opzet stil: vanaf nu telt het weer. */
    opnieuw: () => void ([sinds, geprobeerd] = [klok(), false]),
    /** Bij een tik: is er een nieuwe nodig? Staat hij alleen uit, dan mag aanzetten eerst een keer mislukken. */
    isDood({ state }: BaseAudioContext): boolean {
      if (state === 'closed') return true;
      const [stil, eerder] = [klok() - sinds > STIL_MS, geprobeerd];
      if (state !== 'running') geprobeerd = true;
      return stil && (state === 'running' || eerder);
    },
  };
}
