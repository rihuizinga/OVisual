import type { Aard } from '@/lib/gesprek';

/** Wat iemand zegt als je tegen hem op loopt. */
export const BOTSZINNEN: Readonly<Record<Aard, readonly string[]>> = {
  vriendelijk: ['Oeps, sorry! Gaat het?', 'O pardon. Jij links, ik ook links.', 'Geeft niks, hoor.'],
  verlegen: ['O. Sorry. Sorry.', 'Ik stond in de weg, denk ik.', 'Eh. Pardon.'],
  kortaf: ['Hé. Kijk uit.', 'Er is hier plaats genoeg.', 'Ja hoor. Loop maar door me heen.'],
  uitbundig: ['Ho! Botsauto\'s!', 'Hopla! Nog een keer?', 'Hé hallo! Zo ontmoet je nog eens iemand.'],
  dromerig: ['Hm? O. Was jij dat?', 'Ik dacht even dat het de wind was.', 'Botsten wij nou net?'],
  nuchter: ['Kan gebeuren.', 'Niks aan de hand.', 'Zo. Die zag ik niet aankomen.'],
  grappig: ['Au. Mijn goede kant ook nog.', 'Dat wordt papierwerk.', 'Ik geef je een zes voor de landing.'],
};
