import type { Omroepgrapje } from '@/lib/gesprek';

const plek = ['station'] as const;

/** Voor in de hal en op het perron, altijd na de echte omroep. */
export const OP_HET_STATION: readonly Omroepgrapje[] = [
  { opzet: 'Wie nu nog rent:', clou: 'wij vinden dat u er goed bij loopt.', plek },
  { opzet: 'Paraplu kwijt?', clou: 'Zeg niet dat hij zwart is. Dat zegt iedereen.', plek },
  { opzet: 'De duif op het perron heeft geen kaartje.', clou: 'We houden hem in de gaten.', plek },
  { opzet: 'Bent u iemand kwijt?', clou: 'Blijf staan. Lopen jullie allebei, dan duurt het de hele dag.', plek },
  { opzet: 'De klok op het station loopt goed.', clou: 'Als het niet klopt, bent u het.', plek },
  { opzet: 'Goedemorgen. De koffie is wakker.', clou: 'De rest van ons komt eraan.', plek, als: { uur: [5, 9] } },
  { opzet: 'Het regent.', clou: 'Binnen niet. Daar zijn we best trots op.', plek, als: { weer: ['regen'] } },
  { opzet: 'Het sneeuwt.', clou: 'Sneeuwballen gelden als handbagage. Neem ze niet te lang mee.', plek, als: { weer: ['sneeuw'] } },
  { opzet: 'Hou uw hoed vast.', clou: 'En die van een ander, als hij langskomt.', plek, als: { weer: ['wind'] } },
  { opzet: 'Een goede avond verder.', clou: 'Thuis staat vast nog ergens iets in de koelkast.', plek, als: { uur: [20, 24] } },
  { opzet: 'Het is vrijdagmiddag.', clou: 'Dat zagen we al aan hoe u loopt.', plek, als: { dag: [5], uur: [13, 18] } },
  { opzet: 'U bent in Delft.', clou: 'Kijk in de hal eens omhoog. Verdwalen kan ook op een plafond.', plek, als: { station: ['DT'] } },
  { opzet: 'Delft is beroemd om zijn blauw.', clou: 'Wie hier in het grijs loopt, valt juist op.', plek, als: { station: ['DT'] } },
  { opzet: 'Hebt u een melkkan bij u?', clou: 'In Delft kijkt daar niemand van op. Vraag het Vermeer.', plek, als: { station: ['DT'] } },
];
