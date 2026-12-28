import { gesprek } from '@/lib/gesprek/schrijf';

/** Fiets & Service: aan de toonbank van de fietsenmaker in de stalling. Prijzen noemt die niet; die staan op de kaart ernaast. */
export default [
  gesprek('fiets-raar-geluid',
    { over: 'grappig', rol: 'fietsenmaker', titel: 'Mijn fiets maakt een geluid', als: { plek: ['stalling'], bij: 'fietswinkel' } }, {
    begin: ['blij', 'Zeg het maar. Of nee, doe het maar na. Iedereen die hier binnenkomt heeft een fiets met een geluidje.', {
     'Tik, tik, tik.': 'tik', 'Iiieeep.': 'piep', 'Hij zegt juist niks meer.': 'stil' }],
    tik: ['neutraal', 'Mooi strak getikt. Eén tik per rondje van je trappers, of één per rondje van je wiel?', {
     'Per rondje van de trappers.': 'trapper', 'Van het wiel, denk ik.': 'wiel' }],
    piep: ['verbaasd', 'Au. Die voelde ik in mijn kiezen. Doet hij dat bij het remmen, of gewoon altijd?', {
     'Bij het remmen.': 'rem', 'Altijd. Ook als ik ernaast loop.': 'altijd' }],
    stil: ['neutraal', 'Een stille fiets. Daar maken wij ons pas echt zorgen over. Zit de ketting er nog om?', {
     'Nee, die ligt in mijn tas.': 'ketting', 'Ik heb eigenlijk geen fiets.': 'geen' }],
    trapper: ['blij', 'Dan zit er iets los bij de as. Of je schoenveter tikt mee. Dat laatste komt vaker voor dan je denkt.', {
     'Ik draag klittenband.': 'eindas', 'O. Het is mijn veter.': 'eindveter' }],
    wiel: ['neutraal', 'Dan zit er bijna altijd iets tussen de spaken. Een takje, een elastiek. Ik vond ooit een hele paperclipketting.', {
     'Van wie was die?': 'eindclip', 'Ik ga meteen kijken.': 'eindtakje' }],
    rem: ['blij',
      'Blokjes versleten, of nat, of allebei. Het goede nieuws: iedereen gaat voor je opzij. Je hebt nooit meer een bel nodig.', {
     'Zo had ik het nog niet bekeken.': 'eindbel', 'Mijn buren wel.': 'eindburen' }],
    altijd: ['neutraal',
      'Dan heeft de ketting dorst. Een druppeltje olie, een oude lap erlangs, en hij zwijgt weer als een kat in de zon.', {
     'Zonnebloemolie?': 'eindkeuken', 'Dat kan ik zelf wel.': 'eindzelf' }],
    ketting: ['verbaasd', 'In je tas! Bij je boterhammen? Dan heb je straks een lunch met een bite.', {
     'Hij zit in een zakje.': 'eindzakje', 'Ik proefde al iets.': 'eindlunch' }],
    geen: ['blij', 'Dat is het stilste model dat er is. Nooit een lekke band, en hij past in elk rek.', {
     'Ik wilde vooral even kijken.': 'eindkijken', 'Hij is ook nooit gestolen.': 'eindniets' }],
    eindas: ['blij', 'Dan is het de as. Klittenband, slim. Ik loop hier de hele dag met losse veters langs draaiende wielen.',
      { weerzien: 'Kijk, daar is het klittenband weer. Ik heb nu ook van die schoenen. Leven gered.' }],
    eindveter: ['blij', 'Strik erin en klaar. Dit was de snelste reparatie van het jaar, en ik hoefde niet eens op te staan.',
      { weerzien: 'Hoe is het met je veter? Goed vastgemaakt? Dan rijdt je fiets nu ook weer netjes.' }],
    eindclip: ['neutraal', 'Van een boekhouder. Hij was er dagen naar op zoek geweest. Er viel veel op zijn plek die middag.',
      { weerzien: 'De boekhouder is nog langs geweest. Hij fietst nu met een map achterop. Dicht, gelukkig.' }],
    eindtakje: ['blij', 'Goed idee. Neem dat takje gerust mee terug, dan leg ik het bij de andere. Ik spaar voor een boom.',
      { weerzien: 'De boom is al zo hoog als de toonbank. Alleen de blaadjes willen nog niet.' }],
    eindbel: ['blij', 'Laat ze toch maar eens nakijken. Een rem die zingt is leuk, een rem die remt is leuker.',
      { weerzien: 'Hoorde ik jou net aankomen? Nee, hè? Dan remt hij weer zoals het hoort.' }],
    eindburen: ['neutraal', 'Dan doe je het voor de buren. Dat is ook liefde, alleen dan met remblokjes.',
      { weerzien: 'Zwaaien je buren weer? Zie je wel, het zat hem gewoon in twee kleine blokjes.' }],
    eindkeuken: ['verbaasd', 'Niet doen! Dan plakt hij, en ruikt je hele straat naar patat. Neem gewoon fietsolie. Beloof het.',
      { weerzien: 'Je ruikt niet naar patat. Mooi zo. Ik heb me er een nacht zorgen over gemaakt.' }],
    eindzelf: ['blij', 'Zo hoor ik het graag. Lapje eronder, broekspijp omhoog, en niet daarna aan je neus krabben.',
      { weerzien: 'Je hebt een zwart streepje op je neus. Ik zei nog zo: niet krabben.' }],
    eindzakje: ['blij', 'Dan ben je voorbereid als de beste. Kom maar met fiets en zakje, dan maken we er weer één geheel van.',
      { weerzien: 'Zit alles weer om de fiets in plaats van in de tas? Goed zo. Smakelijk eten.' }],
    eindlunch: ['neutraal', 'IJzer is gezond, zeggen ze. Maar het hoort in spinazie, niet in schakeltjes.',
      { weerzien: 'Wat zit er vandaag op je brood? Kaas? Dat is een hele opluchting voor ons allebei.' }],
    eindkijken: ['blij', 'Kijken mag altijd. Pas alleen op bij de banden: wie er één aanraakt, heeft de rest van de dag zwarte vingers.',
      { weerzien: 'Laat je handen eens zien. Zwart! Ik wist het. Iedereen wil even knijpen.' }],
    eindniets: ['blij', 'Precies. Al heb ik hier weleens iemand gehad die een fiets kwijt was die hij helemaal niet had. Lange middag.',
      { weerzien: 'Nog steeds geen fiets? Netjes. Er staat er ook geen één van jou in de weg.' }],
  }),

  gesprek('fiets-lekke-band',
    { over: 'dagelijks', rol: 'fietsenmaker', titel: 'Wat er in banden zit', als: { plek: ['stalling'], bij: 'fietswinkel' } }, {
    begin: ['neutraal/kijken', 'Raad eens wat ik vanochtend uit een band heb gehaald. Je mag drie keer.', {
     'Een spijker?': 'spijker', 'Een stukje glas?': 'glas', 'Lucht.': 'lucht' }],
    spijker: ['blij', 'Te makkelijk. Een spijker is bijna een compliment, dan weet je tenminste waar je aan toe bent. Nog eens.', {
     'Een punaise!': 'punaise', 'Een oorbel?': 'oorbel' }],
    glas: ['neutraal',
      'Dat is maandagochtend. Dan rijdt half Delft door het weekend van iemand anders heen. Maar vandaag was het gekker.', {
     'Een oorbel?': 'oorbel', 'Een tand?': 'tand' }],
    lucht: ['verbaasd', 'Hé. Technisch gezien wel. Je bent óf heel flauw, óf je bent ook fietsenmaker.', {
     'Heel flauw.': 'flauw', 'Mijn oma was het.': 'oma' }],
    punaise: ['neutraal', 'Warm! Het was iets met een puntje. Uit een doosje. Ze worden meestal in een oor gestoken.', {
     'Dan toch een oorbel.': 'oorbel', 'Een vulpen?': 'vulpen' }],
    oorbel: ['blij', 'Ja! Een zilveren visje. Zwom zo door het rubber heen. De eigenaar van de fiets had geen gaatjes in haar oren.', {
     'Van wie was hij dan?': 'vanwie', 'Alleen in haar band.': 'eindgaatje' }],
    tand: ['verbaasd', 'Een tand? Wat voor mensen ken jij? Nee, een oorbel. Een klein zilveren visje.', {
     'Een tand kan best.': 'eindtand', 'Waar is dat visje nu?': 'vanwie' }],
    flauw: ['blij', 'Dan pas je hier goed. Wij hebben een jaar lang een briefje "Even bandenpauze" op de deur gehad.', {
     'Daar moet ik van zuchten.': 'eindzucht', 'Ik ga nu een fietseind om.': 'eindom' }],
    oma: ['blij', 'Echt? Dan heb jij het plakken met de paplepel gehad. Hopelijk niet met dezelfde lepel.', {
     'Ze lichtte er banden mee.': 'eindlepel', 'De pap smaakte wel gek.': 'eindpap' }],
    vulpen: ['neutraal', 'In een oor? Bij jou thuis is het gezelliger dan bij mij. Nee: een oorbel, een zilveren visje.', {
     'En nu?': 'vanwie', 'Iemand mist hem vast.': 'vanwie' }],
    vanwie: ['neutraal',
      'Dat weet niemand. Hij hangt nu bij de gereedschappen, tussen de ringsleutels. Een ring en een visje, dat past wel.', {
     'Misschien komt ze hem halen.': 'eindhaal', 'Houd hem zelf.': 'eindhoud' }],
    eindgaatje: ['blij', 'Zo is het! Band geplakt, oorbel gewonnen. Daar kan een gewone spijker niet tegenop.',
      { weerzien: 'Weer iemand met een oorbel in de band. Nee, grapje. Gewoon een spijker. Ik was bijna teleurgesteld.' }],
    eindtand: ['neutraal', 'Ik ga het bijhouden. Als er ooit een uitkomt, ben jij de eerste die ik ervan vertel. Of de politie.',
      { weerzien: 'Nog geen tand gevonden. Wel een kunstnagel. Komt dat in de buurt?' }],
    eindzucht: ['blij', 'Zuchten is goed. Dat is ook gewoon lucht laten ontsnappen, alleen dan zonder dat ik hoef te plakken.',
      { weerzien: 'Je loopt nog niet leeg, zie ik. Mooi. Ik heb er weer een paar bij bedacht.' }],
    eindom: ['blij', 'Kijk, dat bedoel ik. Kom vaker. We hebben nog een plek vrij in de bandenspannendste winkel van Delft.',
      { weerzien: 'Daar ben je weer! Ik zit net lekker in mijn vel. Eh, velg.' }],
    eindlepel: ['blij', 'Precies zoals het hoort! Twee lepels, één teiltje water, en zoeken naar de belletjes. Doe haar de groeten.',
      { weerzien: 'Hoe is het met je oma? Als ze wil invallen op zaterdag: het teiltje staat klaar.' }],
    eindpap: ['neutraal', 'Rubber met kaneel. Er zijn restaurants waar ze daar een wachtlijst voor hebben.',
      { weerzien: 'Heb je al gegeten? Ik vraag het maar even, voor je weer aan een binnenband begint.' }],
    eindhaal: ['blij', 'Dat hoop ik elke dag. Als er iemand binnenkomt met één visje in, dan sta ik op en zeg ik niks. Dan wijs ik alleen.',
      { weerzien: 'Het visje hangt er nog. Ik poets het op vrijdag. Je moet voorbereid zijn.' }],
    eindhoud: ['neutraal', 'Ik heb hem even voorgehouden, voor de spiegel van een bakfiets. Het stond me best goed.',
      { weerzien: 'Valt je iets op aan mij? Nee? Ik draag het visje. Aan mijn sleutelbos, hoor. Rustig aan.' }],
  }),

  gesprek('fiets-hoe-pomp-je',
    { over: 'dagelijks', rol: 'fietsenmaker', titel: 'Hoe hard moet een band zijn?', als: { plek: ['stalling'], bij: 'fietswinkel' } }, {
    begin: ['blij', 'Kom je voor de pomp? Die staat bij de deur, die blauwe. Mag je zo gebruiken, hoef je niks voor te vragen.', {
     'Hoe hard moet een band zijn?': 'hard', 'Ik krijg dat slangetje er nooit op.': 'slang', 'Waar let ik verder op?': 'verder' }],
    hard: ['neutraal', 'Op de zijkant van de band staat het, in heel kleine lettertjes. Wie dat niet kan lezen, mag ook knijpen.', {
     'Hoe voelt goed dan?': 'voelt', 'Ik knijp nu in mijn arm.': 'arm' }],
    slang: ['neutraal',
      'Dat heeft iedereen. Recht erop drukken en dan pas het hendeltje om. Sist hij, dan zit hij scheef. Sis je zelf, ook.', {
     'En als hij blijft sissen?': 'sissen', 'Ik heb een ander ventiel.': 'ventiel' }],
    verder: ['blij', 'Ketting, remmen, licht. Dat is mijn rijtje. Eén keer per maand erlangs lopen en je ziet mij bijna nooit.', {
     'Dat is slecht voor je winkel.': 'winkel', 'Eén keer per maand?': 'maand' }],
    voelt: ['neutraal', 'Als een appel. Niet als een perzik. Een perzik is zwaar fietsen, en bij de eerste stoeprand sta je op je velg.', {
     'En een kokosnoot?': 'eindkokos', 'Mijn voorband is een druif.': 'einddruif' }],
    arm: ['blij', 'En? Appel of perzik? Wacht, niet zeggen. Dat is misschien persoonlijk.', {
     'Banaan.': 'eindbanaan', 'Dat houd ik voor mezelf.': 'eindprive' }],
    sissen: ['neutraal', 'Dan is het lek, of het rubbertje is op. Laat het me zien, dan weet je het. Kijken alleen kost niemand iets.', {
     'Fijn. Dan kom ik ermee langs.': 'eindlangs', 'Ik durf eigenlijk niet.': 'einddurf' }],
    ventiel: ['blij', 'Er zijn drie soorten, en je hebt altijd net die andere. Aan de pomp zit een kop voor allemaal. Even draaien.', {
     'Wie verzint drie soorten?': 'einddrie', 'Dat scheelt me een jaar tobben.': 'eindtob' }],
    winkel: ['blij', 'Welnee. Er rijden hier duizenden fietsen, en de meeste mensen horen hun ketting pas als hij eraf ligt.', {
     'Dan ben ik er één van.': 'eindketting', 'Ik ga het beter doen.': 'eindbeter' }],
    maand: ['neutraal', 'Kies een vaste dag. Ik doe het als de huur wordt afgeschreven. Dan heb ik tenminste ook iets fijns gedaan.', {
     'Dat is een goede dag om te pompen.': 'eindhuur', 'Ik zet het in mijn agenda.': 'eindagenda' }],
    eindkokos: ['verbaasd', 'Dan stuiter je over de klinkers en trilt je bril eraf. Hier in de binnenstad proef je elke steen.',
      { weerzien: 'Heb je je bril nog? Dan heb je naar me geluisterd: appel, geen kokosnoot.' }],
    einddruif: ['verbaasd', 'Een druif! Dan ben je hierheen gelopen, hoop ik. Snel naar die pomp, voor het een rozijn wordt.',
      { weerzien: 'Is de druif weer een appel geworden? Kijk, zo word je vanzelf fruitteler.' }],
    eindbanaan: ['neutraal', 'Daar heb ik geen gereedschap voor. Maar ik waardeer je eerlijkheid.',
      { weerzien: 'Ha, de banaan. Gaat het goed met de arm? En met de banden?' }],
    eindprive: ['blij', 'Zo hoort het. Wat er bij de fietsenmaker geknepen wordt, blijft bij de fietsenmaker.',
      { weerzien: 'Ik heb niemand iets gezegd. Ook niet over die arm. Vooral niet over die arm.' }],
    eindlangs: ['blij', 'Doe dat. En neem het dopje mee, als je het nog hebt. Niemand heeft ooit het dopje nog.',
      { weerzien: 'Heb je het dopje bij je? Nee, hè. Ik heb er een la vol van. Niemand weet hoe die zich vult.' }],
    einddurf: ['blij', 'Geeft niks. Ik heb fietsen gezien waar gras in groeide. Bij die van jou schrik ik echt niet.',
      { weerzien: 'Kijk eens wie er toch is! En? Groeit er al iets in? Dan zet ik hem bij het raam.' }],
    einddrie: ['neutraal', 'Een Fransman, een automonteur en iemand die er zin in had. Ze hebben elkaar nooit gesproken, dat merk je.',
      { weerzien: 'Er is nog steeds geen vierde soort bij gekomen. Ik houd de post in de gaten.' }],
    eindtob: ['blij', 'Zo zie je maar. Soms zit het hele probleem in een kopje dat je om kunt draaien.',
      { weerzien: 'Ben je uitgetobd? Mooi. Dan mag je nu over je versnelling beginnen.' }],
    eindketting: ['blij', 'Dan kennen wij elkaar straks heel goed. Ik onthoud geen namen, maar wel kettingen.',
      { weerzien: 'Jou ken ik! Nee, niet je gezicht. Er zat vast zwarte vet aan je broek, de vorige keer.' }],
    eindbeter: ['blij', 'Dat zeggen ze bij de tandarts ook. Maar bij jou geloof ik het, op de een of andere manier.',
      { weerzien: 'En, heb je gepompt? Niet liegen. Ik hoor het aan hoe je binnenkomt.' }],
    eindhuur: ['blij', 'Zie je? Lucht is het laatste dat nog niks kost. Ga er dan ook royaal mee om.',
      { weerzien: 'Is de huur er alweer af? Dan is het pompdag. De blauwe staat klaar.' }],
    eindagenda: ['neutraal', 'Schrijf erbij waaróm. Anders zit je straks met een afspraak "pompen" en bel je de brandweer.',
      { weerzien: 'Stond het in je agenda? En wist je nog waar het over ging? Dan loop je voor op de meesten.' }],
  }),
];
