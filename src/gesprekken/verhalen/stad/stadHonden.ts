import { gesprek } from '@/lib/gesprek/schrijf';

/** Mensen die hun hond uitlaten, of andersom. */
export default [
  gesprek('hond-elke-paal',
    { over: 'dagelijks', titel: 'Elke paal is een krant', kenmerk: 'hond', leeftijd: ['jong', 'volwassen', 'oud'],
      als: { plek: ['stad'] } }, {
    begin: ['neutraal/wachten', 'Wacht even. Hij leest nog.', {
     'Hij leest?': 'lees', 'Wat staat erin?': 'nieuws', 'Neem de tijd.': 'tijd' }],
    lees: ['blij', 'Elke paal is een krant. Hij slaat niks over, ook de advertenties niet.', {
     'En schrijft hij ook wat?': 'schrijf', 'Hoe lang duurt één paal?': 'tijd' }],
    nieuws: ['blij', 'Aan zijn staart te zien iets over een teckel. Het houdt hem al dagen bezig.', {
     'Goed nieuws of slecht?': ['teckel', 'Slecht nieuws.'], 'Vraag hem om een samenvatting.': 'teckel' }],
    tijd: ['neutraal', 'Ik heb uitgerekend dat ik per jaar een week naar een paal kijk. Ik ken ze nu bij naam.', {
     'Welke is de mooiste?': 'mooist', 'Leest hij ze echt allemaal?': 'schrijf' }],
    schrijf: ['blij', 'O ja. Een ingezonden stuk, bij elke paal. Kort, maar fel.', {
     'Heeft hij veel lezers?': 'eindlezer', 'Er komt een punt dat het op is.': 'eindop' }],
    teckel: ['verbaasd', 'Ze is verhuisd, denk ik. Hij keek ineens heel lang naar een hoek. En toen naar mij.', {
     'Ach. Arme jongen.': 'eindteckel', 'Zoek haar op.': ['eindteckel', 'Daar zijn we net mee bezig.'] }],
    mooist: ['blij', 'Die bij de brug. Lekker schuin. Daar hebben we een keer een herder ontmoet, en een regenboog.', {
     'Daar raakt zijn inkt zeker snel op.': 'eindop', 'En daar leest iedereen mee?': 'eindlezer' }],
    eindlezer: ['blij', "Er zijn er die er speciaal voor omlopen. Zo'n publiek had ik ook wel gewild.",
      { weerzien: 'Er is vandaag heel veel gereageerd. We komen nooit meer thuis.' }],
    eindop: ['blij', 'Dan doet hij alsof. Voor zijn goede naam. Ik kijk dan even de andere kant op.',
      { weerzien: 'Eén paal overgeslagen! We zijn weer teruggegaan. Er stond toch iets in.' }],
    eindteckel: ['blij', 'We lopen vandaag een andere route. Je weet nooit. Hij heeft zijn nette halsband om.',
      { weerzien: 'Hij heeft haar gezien! Aan de overkant! Ze keken allebei heel onverschillig. Het was prachtig.' }],
  }),

  gesprek('hond-kiest-de-weg',
    { over: 'dagelijks', titel: 'Wie laat hier wie uit?', kenmerk: 'hond', leeftijd: ['jong', 'volwassen', 'oud'],
      als: { plek: ['stad'] } }, {
    begin: ['blij', 'Vraag mij niet waar ik heen ga. Dat bepaalt degene met de vier poten.', {
     'Doet hij dat goed?': 'goed', 'Wie laat wie uit?': 'wie', 'Waar kwamen jullie laatst uit?': 'laatst' }],
    goed: ['blij', 'Beter dan ik. Hij komt altijd ergens uit waar iemand staat met worst.', {
     'Toeval.': ['worst', 'Dat dacht ik eerst ook.'], 'Dan loop ik mee.': 'worst' }],
    wie: ['neutraal', 'Er zit een riem tussen ons. Over de vraag aan welke kant de baas zit, praten we niet.', {
     'Je hoort hem lachen.': 'baas', 'Hij trekt nu naar links.': 'links' }],
    laatst: ['verbaasd', 'Op een bruiloft. Achterin. Hij zat al, dus toen ben ik ook maar gaan zitten.', {
     'Kende je iemand?': 'bruiloft', 'Kreeg hij taart?': ['bruiloft', 'Taart wel. Maar of we iemand kenden?'] }],
    worst: ['blij', 'Drie jaar, en nog nooit mis. Ik heb eens een kaart gemaakt van alle plekken. Het had de vorm van een worst.', {
     'Dat verzin je.': ['eindkaart', 'Echt niet.'], 'Laat die kaart eens zien.': 'eindkaart' }],
    baas: ['blij', 'Hij heeft het grootste bed, hij werkt niet, en ik ruim achter hem op. Zeg het maar.', {
     'Dan ben jij het personeel.': 'eindpersoneel',
      'Betaalt hij goed?': ['eindpersoneel', 'In kwijl. Maar wel elke dag, en nooit te laat.'] }],
    links: ['blij', 'Dat is dan mijn plan voor vanmiddag. Ik wilde naar de tandarts, maar hij heeft gesproken.', {
     'Een wijze hond.': 'eindlinks', 'De tandarts wacht.': 'eindlinks' }],
    bruiloft: ['blij', 'Niemand. Maar we staan op de groepsfoto, en met kerst kregen we een kaart. Aan hem gericht.', {
     'Dan hoor je bij de familie.': 'eindfeest', 'En jij stond er niet op?': ['eindfeest', 'Jawel. Heel klein, onder zijn naam.'] }],
    eindkaart: ['blij', 'Hij hangt boven zijn mand. Hij kijkt er soms naar, heel tevreden, voor het slapen.',
      { weerzien: 'Er is een plek bij gekomen op de kaart. Een heel goede. Met mosterd.' }],
    eindpersoneel: ['blij', 'Zo is het. Nou, ik moet verder. De baas kijkt op zijn horloge.',
      { weerzien: 'Ik heb om een vrije dag gevraagd. Hij gaapte.' }],
    eindlinks: ['blij', 'Ja. Ik bel ze zo. Dit is al de vierde keer. Ze vragen altijd eerst hoe het met de hond gaat.',
      { weerzien: 'Vandaag rechtsaf! Het was toch de tandarts. Hij had het al die tijd geweten.' }],
    eindfeest: ['blij', '"En begeleider." Zo stond ik erop. Ik heb hem ingelijst.',
      { weerzien: 'Er komt een doop! We zijn uitgenodigd. Hij dan. Ik mag mee, voor de riem.' }],
  }),

  gesprek('hond-bang-voor-kat',
    { over: 'grappig', titel: 'Groot van buiten, klein van binnen', kenmerk: 'hond', leeftijd: ['jong',
      'volwassen', 'oud'], los: true, als: { plek: ['stad'] } }, {
    begin: ['neutraal', 'Loop je even met ons mee, voorbij dat raam? Er woont daar een kat.', {
     'Bijt hij katten?': 'bijt', 'Natuurlijk, kom maar.': 'mee', 'Wie van jullie is er bang?': 'bang' }],
    bijt: ['verbaasd',
      'Hij? Nee! Die kat is de baas over drie straten. Ze heeft één keer "pssst" gezegd en toen is hij onder een auto gaan wonen.', {
     'Hoe kreeg je hem eruit?': 'auto', "Zo'n grote hond!": 'groot' }],
    mee: ['blij', 'Fijn. Jij aan de kant van het raam. Gewoon kijken alsof je er elke dag loopt.', {
     'Zit ze er nu?': 'zit', 'Ik doe mijn best.': 'zit' }],
    bang: ['blij', "Hij. En sinds een maand ik ook. Ze heeft zo'n blik. Alsof ze weet wat je gisteren stiekem hebt gesnoept.", {
     'Kom, we doen het samen.': 'mee', 'Loop dan een blokje om.': 'om' }],
    auto: ['blij', 'Met een liedje, een stuk leverworst, en de eigenaar van de auto. Die moest naar zijn werk.', {
     'En nu durft hij weer.': 'groot', 'Dat werd laat, dus.': 'eindliedje' }],
    groot: ['verdrietig', 'Van buiten is het een beer. Van binnen is het een dekentje.', {
     'Dat zijn de beste.': 'eindbeer', 'Weet de kat dat?': 'zit' }],
    zit: ['blij', 'Niet kijken. Niet kijken. … Je keek. Nu weet ze hoe je heet.', {
     'Ik zag niks bewegen.': 'eindgaap', 'Rennen?': ['eindliedje', 'Nooit rennen. Zachtjes zingen en doorlopen.'] }],
    om: ['neutraal', 'Dat doen we ook. Een kwartier extra, elke dag. Hij is er vijf kilo door afgevallen.', {
     'Dan is de kat zijn trainer.': 'eindbeer',
      'Stuur haar een bedankje.': ['eindgaap', 'Gedaan. Een visje. En toen mochten we er één keer langs.'] }],
    eindliedje: ['blij', 'Ik zing altijd hetzelfde. "Wij zijn heel erg klein." Dan laat ze ons met rust.',
      { weerzien: 'Wij zijn heel erg klein… O, jij bent het. Loop maar mee, zij zit er weer.' }],
    eindbeer: ['blij', 'Kom, grote vriend. Rechtop. Borst vooruit. … Nee, niet achter mijn benen.',
      { weerzien: 'Hij heeft vandaag geblaft. Naar een plastic stoel. Maar toch: geblaft!' }],
    eindgaap: ['blij', 'Dat was genade. Dat krijg je hier niet elke dag. We gaan, voor ze zich bedenkt.',
      { weerzien: 'Er lag een muis voor onze deur. Geen idee of dat een cadeau is of een waarschuwing.' }],
  }),

  gesprek('hond-heet-gerard',
    { over: 'grappig', titel: 'Een hond die Gerard heet', kenmerk: 'hond', leeftijd: ['jong',
      'volwassen', 'oud'], los: true, als: { plek: ['stad'] } }, {
    begin: ['verbaasd', 'Gerard! Gerard, hier! … O, sorry. Hij heet Gerard. Niet jij. Of wel?', {
     'Nee, ik niet.': 'niet', 'Waarom Gerard?': 'waarom', 'Ik schrok ervan.': 'schrok' }],
    niet: ['blij', 'Gelukkig. Vorige week kwam er een meneer aanlopen. Heel vriendelijk. Hij ging nog net niet zitten.', {
     'En de hond?': 'meneer', 'Dat kan gebeuren.': ['meneer', 'Het werd juist gezellig.'] }],
    waarom: ['neutraal', 'Hij keek zo. Vanaf de eerste dag. Alsof hij zijn bril zocht.', {
     'Dan is het Gerard.': ['bril', 'Precies. En dat is nooit overgegaan.'], 'Een puppy?': 'bril' }],
    schrok: ['blij', 'Dat snap ik. Je roept "Gerard" en de halve straat denkt dat het eten klaar is.', {
     'Roep dan Max.': 'max', 'En luistert hij?': 'luister' }],
    meneer: ['blij', 'Ze hebben elkaar een poot gegeven. En een hand. En toen keken ze allebei even naar de lucht. Twee Gerards.', {
     'Dat had ik willen zien.': ['eindgerard', 'Het was ook mooi.'], 'Zien ze elkaar nog?': 'eindgerard' }],
    bril: ['blij', 'Als pup al. Hij zuchtte als hij ging liggen. Hij vond mijn muziek te hard.', {
     'Een oude ziel.': 'eindziel', 'Wat vindt hij leuk?': 'leuk' }],
    max: ['neutraal', 'Dan komen er veertig. Bij Gerard komt er één. Soms twee, als het verjaardag is.', {
     'Goed over nagedacht.': ['luister', 'Dank je. En luisteren doet hij ook.'],
      'En als hij niet komt?': ['luister', 'Dan wacht ik. Luisteren doet hij wel.'] }],
    luister: ['neutraal', 'Als hij het ermee eens is. Hij komt niet meteen. Eerst denkt hij: waar gaat het over?', {
     'Net een echte Gerard.': 'eindziel', 'Zeg er iets lekkers bij.': 'leuk' }],
    leuk: ['blij', 'Het weerbericht. Echt waar. Dan komt hij binnen en blijft hij tot na de wind.', {
     'Daarna slaapt hij zeker.': ['eindweer', 'Met één oor open.'], 'Dan weet hij of hij uit moet.': 'eindweer' }],
    eindgerard: ['blij', 'Ze drinken nu elke zondag samen koffie. De ene dan. De andere ligt eronder.',
      { weerzien: 'Gerard! … Nee, ik bedoel de hond. O, er komen er weer twee aan.' }],
    eindziel: ['blij', 'Kom, Gerard. Zeg de mensen gedag. … Hij knikt. Meer krijg je niet, en dit is al veel.',
      { weerzien: 'Hij herkent je. Kijk, die wenkbrauw. Dat doet hij alleen bij vrienden.' }],
    eindweer: ['blij', 'Als er regen komt, kijkt hij mij aan alsof ik het heb besteld.',
      { weerzien: 'Gerard zegt dat het droog blijft. Tenminste, hij is gaan liggen. Dat is zijn "ja".' }],
  }),
];
