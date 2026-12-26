import { gesprek } from '@/lib/gesprek/schrijf';

/** Losse onderwerpen: kunnen bij iedereen, ook als je elkaar al gesproken hebt. */
export default [
  gesprek('toetje-eerst', { over: 'dagelijks', titel: 'Als je de regels mocht maken', los: true }, {
    begin: ['blij', "Stel: jij mag vandaag één regel afschaffen. Geen wet, zo'n gewone. Dat je je bord moet leegeten. Welke?", {
     'Toetje pas na het eten.': 'toetje', 'Dat je altijd terug moet bellen.': 'bellen', 'Dat je moet zeggen dat het goed gaat.': 'goed' }],
    toetje: ['blij', 'O, die. Ik heb hem al afgeschaft! Op dinsdag begin ik met vla. En dan is die andijvie ineens een soort uitdaging.', {
     'Eet je hem dan nog?': 'andijvie', 'En wat zou je invoeren?': 'invoer' }],
    bellen: ['neutraal', 'Heerlijk. Dan is een gemiste oproep gewoon: iemand dacht aan je. Klaar. Je mag het laten liggen als een bloem.', {
     'Mensen worden ongerust.': 'ongerust', 'En welke regel zou je invoeren?': 'invoer' }],
    goed: ['neutraal', 'Hoe gaat het? Goed. En met jou? Goed. Twee mensen die net gelogen hebben. Wat zou jij zeggen als het mocht?', {
     'Wisselend, met buien.': 'buien', 'Dat ik moe ben.': 'moe', 'Gewoon goed, eigenlijk.': 'invoer' }],
    andijvie: ['neutraal', 'De helft. Vroeger ging dat bord dan mee naar het ontbijt. Mijn vader hield dat drie dagen vol, en ik vier.', {
     'Je hebt gewonnen.': 'eindwin', 'En nu, een regel erbij?': 'invoer' }],
    ongerust: ['neutraal', 'Dat is waar. Dan maak ik een uitzondering voor moeders. Er is altijd een uitzondering voor moeders.', {
     'En voor beste vrienden.': 'eindvriend', 'Mag ik er ook een invoeren?': 'invoer' }],
    buien: ['blij', 'Kijk, daar heb ik iets aan! Dan weet ik of ik een paraplu mee moet nemen voor dit gesprek.', {
     'Een kleine is genoeg.': 'eindbui', 'Zouden we dat moeten invoeren?': 'invoer' }],
    moe: ['neutraal', 'Ik ook. … Zie je, nu zijn we samen moe. Dat is al veel minder vermoeiend.', {
     'Even zuchten, op drie.': 'eindzucht', 'Dat zou de regel moeten zijn.': 'invoer' }],
    invoer: ['blij', 'Mijn nieuwe regel: elke dag moet iemand anders je één keer aan het lachen maken.',
      'Lukt dat niet voor zes uur, dan moet je de straat op.', {
     'Dan is jouw dag al goed.': 'eindlach', 'En als niemand grappig is?': 'eindraar' }],
    eindwin: ['neutraal', 'Ja, en mijn prijs was koude andijvie. Zo leer je iets over winnen.',
      { weerzien: 'Het is weer vladag! Ik moest aan je denken. Ik heb nog een lepel over.' }],
    eindvriend: ['blij', 'Goed. Moeders en beste vrienden. En de tandarts. Nou ja, zo komen regels dus in de wereld.',
      { weerzien: 'Ik had een gemiste oproep. Ik heb hem laten liggen als een bloem. Het was de loodgieter. Dat was niet handig.' }],
    eindbui: ['blij', 'Mooi. En later op de dag opklaringen. Ik zeg het namens ons allebei.',
      { weerzien: 'En, hoe is het vandaag? Nog buien? Bij mij windstil.' }],
    eindzucht: ['neutraal', 'Eén, twee… Hhhhh. … Dat was een hele mooie. We zouden op tournee kunnen.',
      { weerzien: 'Hhhh. … Zo zeggen wij hallo, toch? Dat was onze afspraak.' }],
    eindlach: ['blij', 'Ja, kwart over net. Dan ben ik voor vandaag klaar. Nu jij nog. Kijk eens naar mijn sokken.',
      { weerzien: 'Het is nog geen zes uur en ik heb nog niet gelachen. Dus zeg eens wat. Geen druk.' }],
    eindraar: ['blij', 'Dan ga je naar duiven kijken. Een duif die iets moet beslissen. Dat werkt altijd.',
      { weerzien: 'Ik heb een halfuur naar een duif gekeken. Hij kon niet kiezen tussen links en rechts. Hij is blijven staan.' }],
  }),

  gesprek('wat-wilde-je-worden', { over: 'werk', titel: 'Wat wilde je vroeger worden', los: true }, {
    begin: ['neutraal', 'Wat wilde jij worden, toen je zes was? Niet wat je zei tegen de juf. Echt.', {
     'Brandweer.': 'brand', 'Dolfijn.': 'dolfijn', 'Dat weet ik niet meer.': 'weet', 'Precies wat ik nu ben.': 'precies' }],
    brand: ['blij', 'Voor de vlammen, voor de auto of voor de paal waar je langs naar beneden glijdt?', {
     'De paal, natuurlijk.': 'paal', 'Om mensen te redden.': 'red' }],
    dolfijn: ['blij', 'Ha! Dat is een roeping. Heb je ooit gesolliciteerd?', {
     'Ze zochten iemand met ervaring.': 'eindervaring', 'Ik kan niet goed tegen water.': 'water' }],
    weet: ['neutraal', 'Dan was het vast iets waar iemand om gelachen heeft. Dat stop je weg. Denk eens aan een geur, dan komt het.', {
     'Verf. Ik tekende altijd.': 'verf', 'Er komt niks.': 'eindniks' }],
    precies: ['verbaasd', 'Echt? Dan ben jij zeldzaam. Is het zoals je dacht, toen je zes was?', {
     'Er is meer papierwerk bij.': 'papier', 'Soms wel, op goede dagen.': 'eindgoed' }],
    paal: ['neutraal', 'Iedereen. En niemand zegt dan: bij mijn werk nu heb ik ook geen paal. Terwijl dat dus het echte gemis is.', {
     'Ik zou er een willen op kantoor.': 'eindpaal', 'En jij, wat wilde jij?': 'ik' }],
    red: ['neutraal', 'En, red je weleens iemand? Het hoeft niet uit een brandend huis. Uit een vergadering telt ook.', {
     'Vorige week nog.': 'eindred', 'Niet genoeg.': 'eindgenoeg', 'En jij?': 'ik' }],
    water: ['blij', 'Dat is voor een dolfijn wel een aandachtspunt. Maar je had het kunnen zeggen bij het kennismaken.', {
     'Ik ben er eerlijk over.': 'eindervaring', 'Wat wilde jij worden?': 'ik' }],
    verf: ['neutraal', 'Zie je wel. Daar zit hij nog. Wanneer heb je voor het laatst iets getekend? Een telefoonnummer telt niet.', {
     'Heel lang geleden.': 'eindteken', 'Bloemetjes, tijdens het bellen.': 'eindbloem' }],
    papier: ['blij',
      'Dat vertellen ze een kind van zes ook niet. Een astronaut vult waarschijnlijk drie dagen formulieren in voor hij omhoog mag.', {
     'En jij, wat wilde jij worden?': 'ik', 'Toch zou ik het weer doen.': 'eindgoed' }],
    ik: ['neutraal', 'Degene die in een circus achter de olifant loopt met een schep.',
      'Ik vond dat hij het beste zicht had. Iedereen keek naar voren, en hij zag álles.', {
     'Dat is best wijs voor zes.': 'eindzicht', 'En is het gelukt?': 'eindschep' }],
    eindervaring: ['neutraal', 'Hun verlies. Ik zie het nog steeds een beetje in je schouders.',
      { weerzien: 'Hé, dolfijn! Ik heb je niet herkend, zo droog.' }],
    eindniks: ['neutraal', 'Laat maar liggen. Het komt vanavond, onder de douche. Dan roep je het hardop en dan schrikt er iemand.',
      { weerzien: 'En? Weet je het al, wat je wilde worden? Onder de douche, zei ik toch.' }],
    eindgoed: ['blij', 'Op goede dagen. Meer hoeft ook niet. Ik zou het die van zes gaan vertellen, als ik jou was.',
      { weerzien: 'Dag, geluksvogel. Nog steeds geworden wat je wilde? Goed volhouden. Iemand moet het doen.' }],
    eindpaal: ['blij', 'Van de derde naar de kantine. Zoef. Je zou nooit meer iemand horen klagen over de lift.',
      { weerzien: 'Ik heb dat voorgesteld, van die paal. De directie denkt erover na. Dat zeggen ze altijd.' }],
    eindred: ['neutraal', 'Dan ben je er een. Zonder helm, dat valt minder op. Dank je wel, namens die ander.',
      { weerzien: 'Nog iemand gered? Eén is genoeg, hoor. Je moet het rustig verdelen over het jaar.' }],
    eindgenoeg: ['neutraal', 'Dat zeggen de goeien altijd. Begin met iemand laten uitpraten. Dat scheelt al een hele ladder.',
      { weerzien: 'Jij van de brandweer! Je hebt mij die keer laten uitpraten. Ik telde dat mee.' }],
    eindteken: ['neutraal', 'Neem vandaag een pen mee. Je hoeft er niks mee. Hij moet alleen weten dat hij welkom is.',
      { weerzien: 'Heb je de pen? … Laat zien. … Dat is een heel goede koe. O. Een hond. Een heel goede hond.' }],
    eindbloem: ['blij', "Dan was hij nooit weg! Kijk eens in je oude agenda's, daar ligt een hele tuin.",
      { weerzien: 'Ik heb op jouw advies mijn kladblok bekeken. Ik teken trappen. Alleen maar trappen. Wat zou dat betekenen?' }],
    eindzicht: ['neutraal', "Ja, ik was toen een stuk slimmer. Daarna heb ik diploma's gehaald.",
      { weerzien: 'Ik kijk nog steeds vanaf achteren. Je bent een beetje gegroeid, geloof ik. Of je hebt andere schoenen.' }],
    eindschep: ['blij', 'Op mijn manier. Ik ruim op wat anderen laten liggen. Alleen zonder olifant, en dat blijf ik missen.',
      { weerzien: 'Nog geen olifant. Ik hou de schep warm.' }],
  }),

  gesprek('fijnste-geluid', { over: 'muziek', titel: 'Het fijnste geluid dat er is', los: true }, {
    begin: ['neutraal/luisteren', 'Als je één geluid mocht bewaren, in een potje. Welk? Ik ga eerst luisteren en dan pas oordelen.', {
     'Regen op een tent.': 'regen', 'Iemand die thuiskomt.': 'thuis', 'Stilte.': 'stilte' }],
    regen: ['blij', 'O, die is heel sterk. Je ligt droog en de hele wereld niet. Mag er ook een rits bij?', {
     'Van een slaapzak, graag.': 'rits', 'Alleen regen.': 'puur', 'Wat zit er in jouw potje?': 'potje' }],
    thuis: ['neutraal', 'Hoe klinkt die bij jou? Sleutels? Of eerst de fiets, tegen de muur, en dan de sleutels?', {
     'Sleutels, en een zucht.': 'zucht', 'Eerst een hond die gek wordt.': 'hond', 'Het is stil geworden, bij mij.': 'leeg' }],
    stilte: ['neutraal',
      'Echte stilte, of de stilte net nadat iemand de stofzuiger heeft uitgezet? Want dat zijn twee heel verschillende potjes.', {
     'Die van de stofzuiger!': 'stof', 'Echte. In de sneeuw.': 'sneeuw' }],
    rits: ['blij', 'Zzzip. En dan die ene die zegt: ik moet toch nog plassen. Dat geluid hoort er ook bij, vrees ik.', {
     'Dat ben ik altijd.': 'eindplas', 'Jouw beurt. Welk geluid?': 'potje' }],
    puur: ['neutraal', 'Puur. Goed. Een kenner. Dan doe ik er geen etiket op. Wie hem opent, weet het meteen.', {
     'En wat zit er in jouw potje?': 'potje', 'Zet het op een donkere plank.': 'eindplank' }],
    zucht: ['neutraal', 'De zucht van iemand die er is. Je hoort eraan of je thee moet zetten of juist niks moet zeggen.', {
     'Meestal thee.': 'eindthee', 'Wat bewaar jij?': 'potje' }],
    hond: ['blij', 'Nagels op het laminaat! Vier voeten die alle kanten op willen, en die staart tegen de kapstok. Bonk bonk bonk.', {
     'Precies dat!': 'eindbonk', 'En jij, wat bewaar jij?': 'potje' }],
    leeg: ['verdrietig', 'Ja. Dan hoor je ineens de koelkast. Die was er altijd al, en niemand had hem gevraagd om zo aanwezig te zijn.', {
     'Ik zet de radio aan.': 'eindradio', 'Het went. Bijna.': 'eindwent' }],
    stof: ['blij', 'Aaah. … Dat dus. Ik denk weleens dat mensen alleen stofzuigen voor het uitzetten.', {
     'Ik geef het toe.': 'eindstof', 'Wat zit er in jouw potje?': 'potje' }],
    sneeuw: ['neutraal',
      'Dan kraakt alleen jij. En als je stopt met lopen, stopt alles. Het is een beetje eng, en ik zou het zo weer willen.', {
     'Het mooiste potje tot nu toe.': 'eindsneeuw', 'En dat van jou?': 'potje' }],
    potje: ['neutraal',
      "Mijn vader die het brood sneed. Zo'n groot brood, met een zaag bijna. Raspend, vier keer, en dan viel de plak om. Pof.", {
     'Ik hoor hem vallen.': 'eindpof', 'Snijd jij nu zelf?': 'eindzelf' }],
    eindplas: ['blij', 'Dan ken ik jou al van elke vakantie die ik ooit heb gehad. Aangenaam.',
      { weerzien: 'Hé, jij bent van de rits! Moet je nog plassen voor we beginnen?' }],
    eindplank: ['neutraal', 'Naast de jam van mijn tante. Dan heb ik daar straks twee dingen die ik niet durf open te maken.',
      { weerzien: 'Je potje regen staat er nog. Ik heb eraan geschud. Heel zachtjes. Het zit er nog in.' }],
    eindthee: ['neutraal', 'Dat is ook bijna altijd goed. Heb je weleens gehoord hoe jijzelf zucht? Moet je iemand eens vragen.',
      { weerzien: 'Ik let sinds jou op zuchten. Er was er vanmorgen een bij van een buschauffeur. Dat was duidelijk thee.' }],
    eindbonk: ['blij', 'Dan heb je geen bel nodig, en geen therapeut. Doe hem de groeten. Bonk.',
      { weerzien: 'Bonk bonk! Zeg ik nu tegen iedereen met een hond. Jij snapt hem tenminste.' }],
    eindradio: ['neutraal', 'Goed plan. Iemand die praat en niks terug hoeft. Ik heb er een in de keuken staan, die is vaste bewoner.',
      { weerzien: 'Speelt je radio nog? De mijne had het vanmorgen over tulpen. We waren het niet eens.' }],
    eindwent: ['neutraal', 'Bijna. Dat vind ik een eerlijk woord. Dank je dat je dat zei, en niet: het went.',
      { weerzien: 'Dag. Ik dacht aan je, laatst, bij mijn koelkast. Ik hoop dat de jouwe een beetje zacht doet.' }],
    eindstof: ['blij', 'Geweldig. Ik ga vanavond stofzuigen. Drie seconden. En dan uit.',
      { weerzien: 'Ik heb het gedaan, hoor. Aan, uit. Aan, uit. De benedenbuurman kwam vragen of alles goed was.' }],
    eindsneeuw: ['neutraal',
      'Je moet er alleen vroeg voor opstaan. En dan kom je er iemand tegen die er ook vroeg voor is opgestaan. En dan knik je.',
      { weerzien: 'Kraak, kraak. … Nee, het waren chips. Maar ik dacht even aan jouw potje.' }],
    eindpof: ['blij', 'Pof. En dan de volgende. Ik krijg er nu nog trek van. Dank je. Ik had hem lang niet gehoord.',
      { weerzien: 'Pof! … Sorry. Dat is nu een begroeting geworden, van mij naar jou.' }],
    eindzelf: ['neutraal', 'Voorgesneden. En ik weet dat het makkelijk is. Maar je hebt gelijk. Zaterdag koop ik een heel brood.',
      { weerzien: 'Ik snijd weer zelf! Schots en scheef. Het geluid klopt. De boterhammen niet.' }],
  }),

  gesprek('bewaren-of-weggooien', { over: 'dagelijks', titel: 'Wat bewaar je zonder reden', los: true }, {
    begin: ['neutraal', "Heb jij ook zo'n la? Je weet welke. De la.", {
     'Met batterijen en touwtjes.': 'la', 'Ik gooi alles weg.': 'weg', 'Ik heb er drie.': 'drie' }],
    la: ['blij', 'En een sleutel die nergens op past! Iedereen heeft die sleutel.',
      'Er moeten in dit land miljoenen deuren zijn waar niemand meer in kan.', {
     'Ik durf hem niet weg te gooien.': 'sleutel', 'En batterijen die misschien leeg zijn.': 'batterij' }],
    weg: ['verbaasd', 'Alles? Ook dat ene kabeltje? En wat doe je dan als je het een dag later nodig hebt?', {
     'Dan leen ik het.': 'leen', 'Dan heb ik spijt.': 'spijt' }],
    drie: ['blij', 'Drie! Hoe zijn ze verdeeld? Zeg niet: alles door elkaar in drie laden.', {
     'Alles door elkaar in drie laden.': 'eindkaos', 'Eén is voor papier.': 'papier' }],
    sleutel: ['neutraal', 'Nee! Want stel. Stel dat er ooit een deur komt. Ik heb er een van mijn oude studentenkamer.',
      'Daar woont nu iemand die niet weet dat ik zo binnen kan.', {
     'Stuur hem op.': 'eindopsturen', 'Dat slot is allang vervangen.': 'eindslot' }],
    batterij: ['blij', 'De enige manier om erachter te komen is ze in iets stoppen.',
      'Doet het niks, dan leg je ze terug. In de la. Zo doen wij dat. Als volk.', {
     'Ik voel me gezien.': 'eindvolk', 'Bewaar jij ook papier?': 'papier' }],
    leen: ['blij', 'Dan ben jij dus degene die belt. En ik ben degene die het heeft. Zo werkt de wereld. Zonder mij was jij nergens.', {
     'En zonder mij had jij geen bezoek.': 'eindruil', 'Dank voor je la.': 'eindruil2' }],
    spijt: ['neutraal', 'Waar heb je de meeste spijt van gehad? Ik van een jas. Lelijk ding. Er zat dus een brief in.', {
     'Van wie?': 'brief', 'Een trui. Van iemand.': 'trui' }],
    papier: ['neutraal', 'Kaarten zeker. Ik bewaar elke kaart waar meer op staat dan alleen een naam. Dat zijn er minder dan je denkt.', {
     'Wat staat er op de mooiste?': 'mooiste', 'Ik schrijf ook altijd alleen mijn naam.': 'eindnaam' }],
    brief: ['verdrietig', 'Dat weet ik dus niet. Ik voelde iets knisperen toen ik hem in de bak gooide.',
      'En ik dacht: kassabon. Drie weken later dacht ik: nee.', {
     'Het was een kassabon.': 'eindbon', 'Misschien heeft iemand hem gevonden.': 'eindvond' }],
    trui: ['neutraal', 'Ja. Truien van iemand moet je niet wassen en niet wegdoen. Dat staat alleen nergens in het label.', {
     'Hij rook nog lang.': 'eindgeur', 'Het was toen wel goed zo.': 'eindgoed' }],
    mooiste: ['neutraal', 'Van een oud-collega. Er stond op: je hebt je kop laten staan.',
      'En daaronder: zonder jou is het stiller, en niet op een fijne manier.', {
     'Die zou ik ook bewaren.': 'eindkaart', 'En die kop?': 'eindkop' }],
    eindkaos: ['blij', 'Ha! Dan ben jij de baas van de laden. Ik kom een keer kijken. Ik neem een touwtje mee.',
      { weerzien: 'Hoe staat het met de drie laden? Ik heb inmiddels een tweede. Het gaat snel.' }],
    eindopsturen: ['blij', 'Met een briefje: hoi, ik ben je vorige. De vierde trede kraakt, stap erover als het laat is.',
      { weerzien:
        'Ze heeft teruggeschreven, die van mijn oude kamer. De trede kraakt nog. Er zat een nieuwe sleutel bij.' }],
    eindslot: ['neutraal', 'Vast. Maar de sleutel weet dat niet, en ik ga het hem niet vertellen.',
      { weerzien: 'De sleutel ligt er nog. Ik heb hem gisteren even gedag gezegd toen ik plakband zocht. Er was geen plakband.' }],
    eindvolk: ['blij', 'Het zou in ons volkslied moeten. Een derde couplet, over de la.',
      { weerzien: 'Ik had een batterij nodig. Ik heb er negen geprobeerd. De tiende was van een ander merk leeg.' }],
    eindruil: ['neutraal', 'Verdorie, dat is waar. Bij mij komen ze altijd voor een schroevendraaier en dan blijven ze eten.',
      { weerzien: 'Er heeft deze week niemand iets geleend. Kom je anders iets halen? Maakt niet uit wat.' }],
    eindruil2: ['blij', 'Graag gedaan. Je mag altijd komen. Alleen niet in de rechterhoek voelen, daar zit een punaise.',
      { weerzien: 'Ha, de lener! Ik heb een kabeltje voor je apart gehouden. Ik weet niet waarvoor. Jij ook niet. Neem maar.' }],
    eindnaam: ['neutraal',
      'Schrijf er de volgende keer één zin bij. Al is het over het weer. Iemand legt hem in een la, en dan ben je er nog.',
      { weerzien: 'Heb je al een kaart geschreven? Met een zin? Ik verwacht er geen, hoor. Maar ik kijk wel elke dag.' }],
    eindbon: ['neutraal', 'Je hebt gelijk. Van een paraplu. Of brood. Ik kies brood. Dank je, dat scheelt mij een hoop.',
      { weerzien: 'Brood was het. Van die bon. Dat hebben jij en ik besloten, en sindsdien slaap ik beter.' }],
    eindvond: ['blij', 'En dat die nu denkt: wat fijn dat iemand mij dit schrijft. Ja. Laten we dat doen. Dat is beter dan een la.',
      { weerzien: 'Ik stop nu soms zelf een briefje in een jas, voor hij naar de winkel gaat. Hallo, staat erop. Hij zat altijd goed.' }],
    eindgeur: ['neutraal',
      'Dat is het laatste wat blijft, geur. En dan op een dag is het gewoon wol. Ik zou hem toch bewaard hebben, hoor.',
      { weerzien: 'Dag. Jij van de trui. Ik heb er een van mijn broer gehouden. Door jou. Hij weet nergens van, hij zoekt hem al weken.' }],
    eindgoed: ['neutraal', 'Kijk, dat kun je dus ook. Iets weggooien en het dan goed vinden. Leer mij dat eens.',
      { weerzien: 'Ik heb iets weggegooid! Eén ding. Een halve wasknijper. Ik voel me al dagen licht.' }],
    eindkaart: ['neutraal', 'Ligt bovenin. Als ik het even niet weet, dan doe ik de la open. En ik doe net of ik een schaar zoek.',
      { weerzien: 'Ik zoek weer een schaar, zogenaamd. Jij snapt dat, hè. Verder snapt niemand waarom ik zo veel scharen nodig heb.' }],
    eindkop: ['blij', 'Die gebruikte ze toen zelf. Tot hij brak. Toen kreeg ik een foto van de scherven, met een zwart randje erom.',
      { weerzien: 'De kop is gelijmd! Hij lekt. Hij staat nu op haar vensterbank, met een cactus erin. Hij heeft het ver geschopt.' }],
  }),
];
