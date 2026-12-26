const [B, H, ONDER] = [320, 110, 22];
const UUR = 60 * 60_000;
/** Zit er meer tijd tussen twee metingen, dan verbinden we ze niet. */
const GAT = 5 * 60_000;

/** Het werk in het laatste uur als lijn, met een streep op het aantal kernen. Waar niet gemeten is, zit een gat. */
export function uurlijn(uur: [string, number][], kernen: number, nu: number): string {
  const punten = uur.map(([tijd, waarde]) => [Date.parse(tijd), waarde] as const).filter(([tijd]) => tijd > nu - UUR && tijd <= nu);
  if (punten.length < 2) return '<p class="leeg">Nog te weinig metingen voor een lijn.</p>';
  const waarden = punten.map(([, waarde]) => waarde);
  const top = Math.max(kernen * 1.25, ...waarden) * 1.05;
  const x = (tijd: number) => 6 + ((tijd - nu + UUR) / UUR) * (B - 12);
  const y = (waarde: number) => H - ONDER - (waarde / top) * (H - ONDER - 14);
  const lijn = punten.map(([tijd, waarde], i) => {
    const los = i === 0 || tijd - punten[i - 1]![0] > GAT;
    return `${los ? 'M' : 'L'}${x(tijd).toFixed(1)} ${y(waarde).toFixed(1)}`;
  });
  const tussen = `Tussen ${Math.round(Math.min(...waarden))} en ${Math.round(Math.max(...waarden))} programma’s tegelijk`;
  const [tijd, waarde] = punten.at(-1)!;
  return `<svg class="uurlijn" viewBox="0 0 ${B} ${H}" role="img" aria-label="${tussen}. Er is plek voor ${kernen}.">
    <path d="M6 ${y(kernen).toFixed(1)} H${B - 6}" stroke="#56607c" stroke-dasharray="4 4"/>
    <text x="6" y="${(y(kernen) - 5).toFixed(1)}">plek voor ${kernen}</text>
    <path d="${lijn.join(' ')}" fill="none" stroke="#003082" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
    <circle cx="${x(tijd).toFixed(1)}" cy="${y(waarde).toFixed(1)}" r="4" fill="#003082" stroke="#fffaf0" stroke-width="2"/>
    <text x="6" y="${H - 4}">een uur geleden</text><text x="${B - 6}" y="${H - 4}" text-anchor="end">nu</text></svg>
    <p class="leeg">${tussen}.</p>`;
}
