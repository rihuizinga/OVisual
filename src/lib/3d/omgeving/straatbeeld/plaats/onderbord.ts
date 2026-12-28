const KENTEKEN = /\b[A-Z0-9]{1,3}-[A-Z0-9]{1,3}-[A-Z0-9]{1,3}\b/i;
/** Meer past er niet leesbaar op een onderbord. */
const LANGST = 72;

/** De bron is met de hand overgetypt. Dit schrijft hetzelfde bord steeds hetzelfde; de inhoud verandert niet. */
const NETJES: readonly (readonly [RegExp, string])[] = [
  [/["[\]]/g, ''],
  [/\s+/g, ' '],
  [/\bt ?[/7] ?m ?(?=[a-z\d])/g, 't/m '],
  [/\bvrij\b/g, 'vr'],
  [/\bma-za\b/g, 'ma t/m za'],
  [/\b(ma|vr|za|zo)\./g, '$1'],
  [/(\d)[.:]00/g, '$1'],
  [/\b0(\d)\b/g, '$1'],
  [/(\d) ?[hu]?\.? ?- ?(\d+) ?[hu]?\b\.?/g, '$1-$2 h'],
  [/max ?\.? ?(\d+) ?h\b/g, 'max. $1 h'],
  [/max ?\.? ?(\d+) ?min(uten)?\b/g, 'max. $1 minuten'],
  [/schljf/g, 'schijf'],
  [/uit(sluint|lui)tend|uitluitend/g, 'uitsluitend'],
  [/deelautos?'?s\b/g, "deelauto's"],
  [/.*opladen elektrische.*/, 'opladen elektrische voertuigen'],
  [/fiets(en|ers) toegestaan\W+(snor|brom).*/, 'fietsen toegestaan, snor- en bromfietsen niet'],
  [/^(uitgezonderd [^u].*) uitgezonderd$/, '$1'],
  [/^uitgezonderd (?=uitgezonderd)/, ''],
  [/ontheffinghouder\b/g, 'ontheffinghouders'],
  [/let op! ?/g, 'let op! '],
];

/** De tekst op het onderbord. Wat onleesbaar was laten we weg, en een kenteken is van iemand. */
export function leesOnderbord(teksten: readonly { text: string }[]): string | undefined {
  const regels = teksten.filter(({ text }) => !/onleesbaar/i.test(text) && !KENTEKEN.test(text))
    .map(({ text }) => NETJES.reduce((tekst, [van, naar]) => tekst.replace(van, naar), text.toLowerCase()).trim());
  // Vaak vult de bron alleen "uitgezonderd" in en niet het plaatje eronder. Zonder te weten voor wie, zegt dat bord niets.
  const heel = [...new Set(regels.filter((regel) => regel && regel !== 'uitgezonderd'))].join(' ');
  return heel && heel.length <= LANGST ? heel : undefined;
}
