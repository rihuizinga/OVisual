import { gesprek } from '@/lib/gesprek/schrijf';

/** Iemand die hulp kan gebruiken bij de trap of een plek zoekt. Het einde zegt wat jij doet. */
export default [
  gesprek('trap-kinderwagen-slaapt',
    { over: 'dagelijks', titel: 'Zonder wakker maken naar boven', kenmerk: 'kinderwagen', leeftijd: ['volwassen',
      'oud'], als: { gebeurt: 'kinderwagenTrap' } }, {
    begin: ['neutraal', 'Sst. Net in slaap.', 'En nu sta ik hier onderaan een trap. Met een wagen. En twee armen.', {
     'Zal ik helpen tillen?': 'til', 'Is er geen lift?': 'zoek', 'Hoe lang slaapt je kleintje al?': 'slaapt' }],
    slaapt: ['blij', 'Vier minuten. Dat klinkt kort. Maar weet je wat ik ervoor heb gedaan? Zes keer een rondje om dezelfde lantaarn.', {
     'Dan doen we heel zachtjes.': 'til', 'En als het wakker wordt?': 'wakker' }],
    til: ['blij', 'Echt? Dan pak jij de voorkant. En we praten niet, we knikken alleen.', {
     'Eén knik is omhoog?': 'knik', 'Ik ben niet zo sterk.': ['zoek', 'Dat geeft niks. Eerlijk is beter dan laten vallen.'] }],
    zoek: ['neutraal', 'Misschien is er een lift. Daar gaat alleen altijd een belletje. En dan die stem, met "deuren sluiten".', {
     'Ik houd de deur wel open.': 'lift', 'Dan liever tillen.': 'knik', 'Ik moet nu echt weg.': 'door' }],
    wakker: ['verbaasd', 'Zeg dat niet hardop!', 'Dan begint het zingen weer. Ik ken één slaapliedje, en ik ben er zelf doodmoe van.', {
     'Knikken en tillen dus.': 'knik', 'Zullen we de lift zoeken?': 'zoek' }],
    knik: ['blij', 'Eén knik is omhoog. Twee is stop. En niezen is een ramp.', {
     'Knik.': 'tillen', 'Ik krijg nu al kriebel.': ['tillen', 'Knijp in je neus. Zo. En nu met één hand. Nee, grapje. Met twee.'] }],
    tillen: ['blij', '… … Boven! En nog steeds slapend!', 'Ik kan niet juichen. Dus kijk goed naar mijn gezicht. Dit is juichen.',
      { weerzien: 'Jij van de knik! Nu durf ik het hardop: dank je wel. Toen sliep er namelijk iemand.' }],
    lift: ['blij', 'Jij de deur, ik de wagen. En als die stem begint, kuchen we eroverheen. Fijn dat je meeloopt.',
      { weerzien: 'De lift zei "deuren sluiten" en iedereen bleef slapen. Ik niet meer. Ik was klaarwakker van trots.' }],
    door: ['blij', 'Snap ik. Ik wacht op iemand met lange armen. Of op zijn achttiende verjaardag, dan loopt hij zelf wel.',
      { weerzien: 'Hé, jij had haast, toen. Het is gelukt, hoor. Een man met een contrabas hielp. Die is wat gewend.' }],
  }),

  gesprek('trap-kinderwagen-vol',
    { over: 'grappig', titel: 'Wat er allemaal in een kinderwagen gaat', kenmerk: 'kinderwagen', leeftijd: ['volwassen',
      'oud'], als: { gebeurt: 'kinderwagenTrap' } }, {
    begin: ['blij', 'Hoi! Heb jij toevallig twee armen vrij?', 'De mijne zitten aan deze wagen vast, en die wil naar boven.', {
     'Tuurlijk.': 'voor', 'Wat zit daar allemaal in?': 'inhoud', 'Is hij zwaar?': 'zwaar' }],
    inhoud: ['blij',
      'Een baby. Dat is het lichtste. En verder luiers, een deken, een reservedeken, en een olifant op ware grootte, geloof ik.', {
     'Een olifant?': 'olifant', 'Haal er eerst wat uit.': 'eruit' }],
    zwaar: ['neutraal', 'De baby weegt vijf kilo. De rest weegt mee uit gezelligheid.', {
     'Tillen we samen?': 'voor', 'Zoek liever een lift.': 'ofzo' }],
    voor: ['blij', 'Voor of achter? Achter is zwaarder. Maar voor loop je achteruit, en dan zie je mijn gezicht de hele tijd.', {
     'Ik neem achter.': 'tillen', 'Voor. Mooi uitzicht.': ['tillen', 'Dat zegt nooit iemand voor het ontbijt.'] }],
    olifant: ['blij', 'Van pluche. Hij gaat overal mee. Zonder hem kunnen we niet weg, en met hem passen we nergens door.', {
     'Geef mij die olifant.': 'eruit', 'Ik neem de olifant én de wagen.': 'tillen' }],
    eruit: ['neutraal', 'Als ik nu begin met uitpakken, dan zijn we met Pasen klaar. Er zit onderin ook nog iets van vorig jaar.', {
     'Dan zo maar. Kom op.': 'voor', 'Zullen we de lift nemen?': 'ofzo', 'Ik laat jullie even.': 'door' }],
    ofzo: ['blij', 'De lift! Daar had ik ook aan kunnen denken. Ik heb al sinds oktober niet meer dan drie uur geslapen.', {
     'Ik zoek hem met je mee.': 'lift', 'Succes ermee!': 'door' }],
    tillen: ['blij', 'Eén, twee… hop! Kijk ons gaan. De baby kijkt alsof wij dit elke dag doen.', 'Hartstikke bedankt!',
      { weerzien: 'Mijn vaste tiller! De baby is zwaarder geworden. De olifant gelukkig niet.' }],
    lift: ['blij', 'Jij loopt voorop, ik stuur. En de olifant houdt de knop in, daar heeft hij de neus voor.',
      { weerzien: 'Die lift was een goed idee. We zijn er nog drie keer mee op en neer geweest. Voor het slapen.' }],
    door: ['blij', 'Geen probleem. We wachten hier wel even. We hebben te eten, te drinken en een olifant.',
      { weerzien: 'We zijn er gekomen! Er kwam een voetbalelftal langs. De baby denkt nu dat hij beroemd is.' }],
  }),

  gesprek('zitplaats-knie',
    { over: 'dagelijks', titel: 'Een knie die het weer voorspelt', leeftijd: ['oud'], als: { gebeurt: 'zitplaats' } }, {
    begin: ['neutraal', 'Blijf rustig zitten hoor.', 'Ik sta hier prima. Ik houd me alleen wat stevig vast.', {
     'Wilt u zitten?': 'wilt', 'Zo te zien niet prima.': 'prima', 'Gaat het met uw knie?': 'knie' }],
    wilt: ['neutraal', 'Nou… Als je het zo vraagt. Maar dan sta jij. En jij hebt vast ook een lange dag gehad.', {
     'Ik ben zo weer uitgerust.': 'ruil', 'Een heel lange, ja.': 'samen' }],
    prima: ['blij', 'Gezien, hè? Ik dacht dat ik een heel ontspannen gezicht had. Dat oefen ik voor de spiegel.', {
     'Heel goed geoefend.': 'knie', 'Ga toch zitten.': 'ruil' }],
    knie: ['verbaasd', 'Hoe weet jij dat nou? Die linker. Hij voorspelt regen, storm en bezoek. Alleen nooit op tijd.', {
     'Wat zegt hij nu?': 'zegt', 'Dan mag hij even zitten.': 'opstaan' }],
    ruil: ['blij', 'Weet je het zeker? Vroeger stond ik zelf altijd op. Daar krijg je een recht gevoel van, van binnen.', {
     'Dan wil ik dat ook.': 'opstaan', 'Ik zoek een andere plek voor u.': 'zoekt' }],
    samen: ['blij', 'Dan blijf jij zitten. Ik meen het. Ik leun wel een beetje, en dan zeggen we dat het dansen is.', {
     'Leun maar op mijn stoel.': 'blijven', 'Nee, kom, we wisselen.': 'opstaan' }],
    zegt: ['blij', 'Hij zegt: "Ga nou zitten, mens." Zo praat hij tegen me. We zijn al heel lang samen.', {
     'Dan luisteren we naar de knie.': 'opstaan', 'Zeg maar dat ik ook moe ben.': 'blijven' }],
    zoekt: ['blij', 'Lief, maar hoe vind je er een? Het zit hier vol met mensen die ineens heel hard slapen.', {
     'Neem dan de mijne.': 'opstaan', 'Dan blijf ik toch maar zitten.': 'blijven' }],
    opstaan: ['blij', 'O, heerlijk. Dank je wel.', 'Mijn knie zegt ook iets, maar dat is meer een soort zucht.',
      { weerzien: 'Ben jij het! Zit ik weer, dankzij jou. Of nou ja, in gedachten zit ik nog steeds op die stoel.' }],
    blijven: ['neutraal', 'Goed. Dan staan we zo. Of nou ja, ik. En als ik omval, dan val ik jouw kant op. Dat is nu afgesproken.',
      { weerzien: 'Ik ben niet omgevallen, toen! Maar een beetje hoop had ik er wel op. Je had een zachte jas aan.' }],
  }),

  gesprek('zitplaats-lange-dag',
    { over: 'werk', titel: 'Twaalf uur op dezelfde schoenen', leeftijd: ['jong', 'volwassen'], als: { gebeurt: 'zitplaats' } }, {
    begin: ['verdrietig', 'Sorry dat ik zo naar je stoel kijk.', 'Ik heb twaalf uur gestaan. Ik begin meubels mooi te vinden.', {
     'Twaalf uur? Waar?': 'waar', 'Wil je zitten?': 'wil', 'Kijken mag.': 'kijk' }],
    waar: ['neutraal', 'In een ziekenhuis. Ik loop daar alles achterna. Mijn telefoon telt mijn stappen, en die vroeg of het wel ging.', {
     'En, ging het?': 'ging', 'Ga nu zitten.': 'wil' }],
    wil: ['verbaasd', 'Meen je dat? Straks zit ik, en dan kom ik nooit meer overeind. Dan ben jij je plek voor altijd kwijt.', {
     'Dat risico neem ik.': 'opstaan', 'We doen om de beurt.': 'beurt' }],
    kijk: ['blij', 'Dank je. Hij heeft mooie poten. En die rug! Je zit er wel een beetje slordig in, als ik eerlijk ben.', {
     'Dan mag jij het beter doen.': 'opstaan', 'Het is míjn stoel.': 'mijn' }],
    ging: ['neutraal', 'Er zei iemand dank je wel. Een meneer die de hele week niks had gezegd. Daar loop je dan weer zes uur op.', {
     'Ik zeg het ook. En sta op.': 'opstaan', 'Mooi. En je voeten?': 'voeten' }],
    beurt: ['blij', 'Eerlijk. Maar wie telt? Als ik zit, tel ik heel langzaam. Dat zeg ik er maar vast bij.', {
     'Dat mag. Begin jij maar.': 'opstaan', 'Dan begin ik met zitten.': 'blijven' }],
    mijn: ['blij', 'Dat is waar. Ik zie ook hoe goed jullie bij elkaar passen. Ik wil er niet tussen komen.', {
     'Ach, vooruit. Ga zitten.': 'opstaan', 'Dank voor je begrip.': 'blijven' }],
    voeten: ['verdrietig', 'Die voel ik niet meer. Volgens mij zijn ze ergens bij de lift achtergebleven.', {
     'Dan nu een stoel.': 'opstaan', 'Trek je schoenen uit.': ['blijven', 'Hier? Dan ben ik zo de enige in deze ruimte.'] }],
    opstaan: ['blij', 'Aaaah.', 'Zeg even niks. Dit moment is van mij en deze stoel. … Dank je. Echt.',
      { weerzien: 'Jij van de stoel! Ik heb een vrije dag. Ik zit al de hele ochtend, en ik denk aan je.' }],
    blijven: ['blij', 'Is goed hoor. Dan sta ik er nog een halfuurtje bij. Wat is een halfuurtje, op twaalf uur?',
      { weerzien: 'Vandaag heb ik zelf een stoel gevonden! Niet kijken. Hij is een beetje verlegen.' }],
  }),
];
