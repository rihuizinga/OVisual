/**
 * Zoveel seconden is de trein verder sinds het vorige beeld. Een beeld telt voor hooguit een tiende seconde, maar stond de app op de
 * achtergrond of tekent het toestel traag, dan is de trein intussen gewoon doorgereden.
 */
export function maakReistijd() {
  let vorige = Infinity;
  return (sec: number, nu: number): number => {
    const verstreken = Math.max(sec, (nu - vorige) / 1000);
    vorige = nu;
    return verstreken;
  };
}
