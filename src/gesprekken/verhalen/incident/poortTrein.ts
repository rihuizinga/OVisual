import { gesprek } from '@/lib/gesprek/schrijf';

/** De conducteur hoorde al van het station dat je zonder kaartje binnen bent. Kort, want er zitten meer reizigers. */
export default [
  gesprek('trein-gebeld',
    { over: 'ov', titel: 'Ze hadden al over je gebeld', rol: 'conducteur', als: { plek: ['trein'], gebeurt: 'zwartrijden' } }, {
    begin: ['blij', 'Aha. Jij bent van dat poortje.', 'Ze hebben me gebeld vanaf het station.', {
     'Wat zeiden ze dan?': 'zeiden', 'Dat was iemand anders.': 'anders', 'Klopt. Dat was ik.': 'klopt' }],
    zeiden: ['blij', 'Vlug ter been, en geen kaartje. Dat eerste zeiden ze met een beetje bewondering.', {
     'Dat is aardig van ze.': 'klopt', 'Dan kan het iedereen zijn.': 'anders' }],
    anders: ['neutraal', 'Zou kunnen. Alleen kijkt de rest van de coupé nu naar jou.', {
     'Oké. Ik was het.': 'klopt', 'Ik heb een heel gewoon gezicht.': 'smoes' }],
    klopt: ['neutraal', 'Goed. Dan ronden we het hier af. Een kaartje of een boete, wat wordt het?', {
     'Een kaartje.': 'kaartje', 'Een boete, eerlijk is eerlijk.': 'boete', 'Mag ik ook gewoon uitstappen?': 'uit' }],
    uit: ['neutraal', 'Straks, op een station. En tot die tijd reis je mee, dus tot die tijd hoort er een kaartje bij.', {
     'Dan maar een kaartje.': 'kaartje', 'Goed, de boete.': 'boete' }],
    kaartje: ['blij', 'Koop hem maar op je telefoon. Ik kom straks nog langs, dan doen we alsof we elkaar niet kennen.',
      { weerzien: 'Goedendag. Wij kennen elkaar niet. Mag ik je kaartje zien?' }],
    boete: ['neutraal', 'In speelgeld, dus je avondeten is veilig. En nu lekker naar buiten kijken.',
      { weerzien: 'Kijk eens aan. Vandaag heeft er niemand over je gebeld.' }],
    smoes: ['blij', 'Dan zeg ik het tegen dat gewone gezicht: de volgende keer eerst piepen.',
      { weerzien: 'Dat gezicht ken ik. Heel gewoon. Het reisde de vorige keer ook mee.' }],
  }),

  gesprek('trein-gezocht',
    { over: 'grappig', titel: 'Heb jij iemand gezien?', rol: 'conducteur', als: { plek: ['trein'], gebeurt: 'zwartrijden' } }, {
    begin: ['blij/kijken', 'Niet schrikken.', 'Ik zoek iemand die zonder kaartje binnenkwam. Heb jij iemand gezien?', {
     'Die ging die kant op.': 'kant', 'Dat ben ik.': 'ben', 'Hoe ziet die eruit?': 'uit' }],
    kant: ['neutraal', 'Daar kom ik net vandaan. Er zaten twee zusjes en een cello.', {
     "Verdacht, zo'n cello.": 'cello', 'Goed. Ik was het.': 'ben' }],
    ben: ['blij', 'Dank je. Ik had al drie coupés zin in dit gesprek. En nu het leuke deel: hoe maken we het goed?', {
     'Met een kaartje.': 'kaartje', 'Met een boete.': 'boete' }],
    uit: ['neutraal', 'Ongeveer zoals jij. Zelfs dezelfde schoenen. Wat een toeval, hè?', {
     'Een heel populair model.': 'smoes', 'Betrapt aan mijn schoenen.': 'ben' }],
    cello: ['verbaasd', 'Die had een kaartje. En een eigen stoel. Een voorbeeld voor ons allemaal.', {
     'Dan leg ik het af tegen een cello.': 'ben', 'Hij speelt dat goed.': 'smoes' }],
    kaartje: ['blij', 'Mooi. Dan sta je quitte met de cello. Regel het maar op je telefoon, ik wacht wel even.',
      { weerzien: 'Je reist vandaag als een cello. Rechtop, en met kaartje.' }],
    boete: ['neutraal', 'Eén boete in speelgeld. Ik streep je door op mijn lijstje, en dan is het klaar.',
      { weerzien: 'Ik zocht vandaag niemand. En toch vond ik jou. Leuk.' }],
    smoes: ['neutraal', 'Ik loop nog één rondje. Zie ik daarna deze schoenen weer, dan praten we verder.',
      { weerzien: 'Nieuwe schoenen? Jammer. Aan die oude had ik je zo herkend.' }],
  }),
];
