import { gesprek } from '@/lib/gesprek/schrijf';

/** Gemeente: papieren en pasjes. Geen bedragen, termijnen of regels: die staan bij de echte gemeente. */
export default [
  gesprek('gemeente-paspoort',
    { over: 'dagelijks', rol: 'gemeente', titel: 'Een nieuw paspoort', als: { plek: ['hal'], bij: 'gemeentebalie' } }, {
    begin: ['blij/kijken', 'Ga zitten. Een nieuw paspoort, begrijp ik? Waar gaat de reis heen?', {
     'Ver weg!': 'ver', 'Nergens. Hij is gewoon oud.': 'oud', 'Ik ben hem kwijt.': 'kwijt' }],
    ver: ['blij', 'Heerlijk. Ik zit hier al jaren mensen naar verre landen te helpen. Zelf ga ik naar Zeeland.', {
     'Zeeland is ook mooi.': 'zeeland', 'Wat moet ik meenemen?': 'mee' }],
    oud: ['neutraal', 'Mag ik raden? Je kijkt er liever niet meer in, vanwege de foto.', {
     'Dat kapsel was toen mode.': 'kapsel', 'Klopt. Wat heb je nodig?': 'mee' }],
    kwijt: ['neutraal', 'Vervelend. Kijk nog één keer op de plek waar je hem veilig hebt opgeborgen. Daar raken ze het vaakst zoek.', {
     'Zo veilig dat ik het niet meer weet.': 'veilig', 'En als hij echt weg is?': 'weg' }],
    mee: ['neutraal', 'Dat staat op de site van de gemeente. Kijk daar, en niet naar wat een buurman zegt. Buurmannen lopen jaren achter.',
      { 'Mijn buurman weet anders alles.': 'buurman', 'Doe ik. Mag ik lachen op de foto?': 'lachen' }],
    zeeland: ['blij', 'En je paspoort mag in de la blijven. Al neem ik het altijd mee. Voor het gevoel.', {
     'Dan is het toch een beetje buitenland.': 'eindzee', 'Ik ga toch liever ver.': 'mee' }],
    kapsel: ['blij', 'Het heeft in elk geval veel gezien, dat haar. Alle douaniers van Europa.', {
     'En niemand zei iets.': 'eindhaar', 'Mag ik op de nieuwe lachen?': 'lachen' }],
    veilig: ['blij', 'Bij mij was het de map "Belangrijk". Die lag in de doos "Diversen". En op die doos stond een andere doos.', {
     'Ik ga thuis dozen tillen.': 'einddoos', 'En als hij er niet ligt?': 'weg' }],
    weg: ['neutraal',
      'Dan meld je dat, bij de echte gemeente. Niet blijven hopen, want een paspoort is geen sok. Die komt niet vanzelf terug.', {
     'Sokken ook niet, bij mij.': 'eindsok', 'Duidelijk. Dank je.': 'eindklaar' }],
    buurman: ['blij', 'Er is altijd zo’n buurman. Vraag hem naar de heg, daar is hij goed in. Voor papieren kom je bij ons.', {
     'Hij is ook goed met heggen.': ['eindheg', 'Zie je wel. Ieder zijn vak.'], 'Ik zal het hem zeggen.': 'eindheg' }],
    lachen: ['neutraal', 'Nee. Kijk maar alsof iemand je net een lang verhaal heeft verteld en je bent beleefd gebleven.', {
     'Zo kijk ik nu al.': ['eindklaar', 'Dat zag ik al. Ik durfde er niks van te zeggen.'], 'Dat kan ik heel goed.': 'eindklaar' }],
    eindzee: ['blij', 'Zo voel ik dat ook. De brug over en ik ben op reis.',
      { weerzien: 'Ik ben weer geweest, in Zeeland. Paspoort mee, niemand heeft ernaar gevraagd. Jammer.' }],
    eindhaar: ['blij', 'Dat is beleefdheid. Of schrik. Laat hem nog één keer aan iemand zien, voordat je een nieuwe hebt.',
      { weerzien: 'Kijk, nieuw haar! Of is het hetzelfde, maar dan met meer moed?' }],
    einddoos: ['blij', 'Begin onderaan. En neem er koffie bij, want je gaat ook oude brieven lezen.',
      { weerzien: 'Onderste doos? Zie je wel. En, hoeveel brieven heb je gelezen?' }],
    eindsok: ['blij', 'Dan heb ik goed nieuws. Met één paspoort kun je de deur uit. Met één sok wordt het lastig.',
      { weerzien: 'Alles compleet vandaag? Paspoort, sokken? Eén van de twee is ook goed.' }],
    eindklaar: ['blij', 'Heel goed. Dat gezicht hou je vast, tot en met de fotograaf.',
      { weerzien: 'Je kijkt nog precies zo. Je kunt het nu gerust loslaten.' }],
    eindheg: ['blij', 'Neem wel de tijd. Als je een buurman met een heg iets vraagt, ben je een middag kwijt.',
      { weerzien: 'Hoe is het met de buurman? En met de heg? In die volgorde.' }],
  }),

  gesprek('gemeente-foto-glimlach',
    { over: 'grappig', rol: 'gemeente', titel: 'Een pasfoto met een grote glimlach', als: { plek: ['hal'], bij: 'gemeentebalie' } }, {
    begin: ['verbaasd/kijken', 'Is dit je foto? Goeiedag. Ik zie wel drieëndertig tanden.', {
     'Mooi, hè? Zo ben ik.': 'zoben', 'Mag het niet?': 'magniet', 'Een mens heeft er maximaal tweeëndertig.': 'tellen' }],
    zoben: ['blij', 'Ik geloof het meteen. Ik word er zelf vrolijk van. En dat is precies het probleem.', {
     'Waarom is dat een probleem?': 'waarom', 'Dan is hij toch geslaagd?': ['waarom', 'Als foto wel. Als pasfoto niet.'] }],
    magniet: ['verdrietig', 'Voor in een paspoort moet je neutraal kijken. Mond dicht. Ik heb het ook niet bedacht.', {
     'Neutraal is niet hoe ik kijk.': 'neutraal', 'Wie bedenkt zoiets?': 'waarom' }],
    tellen: ['blij', 'Dan heb jij er één geleend. Kijk zelf, hier, achterin, die glimt nog.', {
     'Dat is de flits.': 'flits', 'Oké. Mag hij zo in mijn paspoort?': 'magniet' }],
    waarom: ['neutraal',
      'Een apparaat moet je herkennen. Bij een lach schuift alles op. Wangen omhoog, ogen weg. Dan ziet het iemand anders.', {
     'Dus vrolijk ben ik iemand anders?': 'iemand', 'Wat moet ik dan doen?': 'neutraal' }],
    neutraal: ['neutraal', 'Denk aan iets wat je niets doet. Een lege vensterbank. Een dinsdag. Doe eens voor?', {
     'Zo?': 'zo', 'Ik moet lachen van "een dinsdag".': 'dinsdag' }],
    flits: ['blij', 'Zelfs je flits heeft er zin in. Bewaar deze foto goed. Maar niet in je paspoort.', {
     'Waar dan wel?': 'waarwel', 'Dus hij wordt afgekeurd.': 'neutraal' }],
    iemand: ['neutraal', 'Volgens het apparaat. Ik zou je juist aan die lach herkennen, op een vol plein, van achteren.', {
     'Van achteren?': 'eindoren', 'Dat is een lief ding om te zeggen.': 'waarwel' }],
    zo: ['blij', 'Bijna. Je mond doet het, maar je ogen vieren nog feest. Iets minder. Ja. Nee. Ja!', {
     'Hou ik dit lang vol?': 'eindhou', 'Ik voel me een aardappel.': 'eindaardappel' }],
    dinsdag: ['blij', 'Ja, nu ik ook. Neem een andere dag. Nee, woensdag is nog erger.', {
     'Ik krijg de slappe lach.': 'eindslap', 'Ik denk aan een vensterbank.': 'zo' }],
    waarwel: ['blij', 'Op de koelkast van iemand die je mist. Daar hoort zo’n foto. Een paspoort zit de hele dag in een donkere la.', {
     'Dan weet ik wel wie.': 'eindkoelkast',
      'Mag hij bij jullie op de koelkast?': ['eindkoelkast', 'Daar hangt al een rooster, en dat kan wel wat vrolijks gebruiken.'] }],
    eindoren: ['blij', 'Je oren gaan mee omhoog. Echt waar. Vraag maar aan wie er achter je zit.',
      { weerzien: 'Ik zag je oren al van ver. Goede dag, zeker?' }],
    eindhou: ['neutraal', 'Eén klik lang. Daarna mag alles er weer uit. Ik heb mensen gezien die na de foto een kwartier moesten lachen.',
      { weerzien: 'Nieuwe foto? Laat zien. O, wat kijk je prachtig nergens naar.' }],
    eindaardappel: ['blij', 'Perfect. Dat is hem. De mooiste aardappel van de dag.',
      { weerzien: 'Hé, de aardappel! Sorry. Dat was tussen ons, en dat blijft het ook.' }],
    eindslap: ['blij', 'Kom, we wachten even. Adem. Niet naar mij kijken. Ik kijk ook niet naar jou. O nee, daar gaan we.',
      { weerzien: 'Niet zeggen welke dag het is. Niet doen. Ik heb straks nog een gesprek.' }],
    eindkoelkast: ['blij', 'Zo komt hij goed terecht. En voor hier maken we een saaie. Daar zijn we ook goed in.',
      { weerzien: 'Hangt hij al op de koelkast? Dan kijkt er nu iemand vrolijker naar de melk.' }],
  }),

  gesprek('gemeente-rijbewijs',
    { over: 'dagelijks', rol: 'gemeente', titel: 'Een rijbewijs ophalen', als: { plek: ['hal'], bij: 'gemeentebalie' } }, {
    begin: ['blij', 'Rijbewijs? Dat zie ik aan je handen. Je stuurt al een beetje.', {
     'Ik ben net geslaagd!': 'geslaagd', 'Ik moet hem alleen verlengen.': 'verleng', 'Ik kom eigenlijk altijd met de trein.': 'trein' }],
    geslaagd: ['blij/zwaaien', 'Gefeliciteerd! Hoe vaak heb je het moeten doen? Je hoeft het niet te zeggen. Ik vier keer.', {
     'In één keer.': 'een', 'Ook vier.': 'vier' }],
    verleng: ['neutraal',
      'Dus je rijdt al een poos. Dan heb jij dingen gezien. Files, regen, en iemand op de achterbank die moest plassen.', {
     'Dat was ik zelf.': 'zelf', 'Wat moet ik ervoor doen?': 'doen' }],
    trein: ['verbaasd', 'En dan toch een rijbewijs. Voor als je een keer een kast moet ophalen?', {
     'Precies daarvoor.': 'kast', 'Voor het idee dat het kan.': 'idee' }],
    een: ['blij', 'Zo iemand dus. Dat soort zie ik graag, dan weet ik wie ik moet bellen met verhuizen.', {
     'Ik kan nog niet inparkeren.': 'inparkeren', 'Vier keer? Vertel.': 'vier' }],
    vier: ['blij', 'De eerste keer reed ik weg met de ruitenwissers aan. Het was droog. Ik durfde ze niet meer uit te zetten.', {
     'De hele tijd?': 'eindwis',
      'En de derde keer?': ['inparkeren', 'Inparkeren. Daar wil ik het niet over hebben. Maar ik heb er wel iets van geleerd.'] }],
    zelf: ['blij', 'Kijk, eerlijk. Ik zit hier niet te oordelen. Ik heb een keer in een maisveld gestaan bij Tilburg.', {
     'Dat vertel je me gewoon.': 'eindmais', 'Goed. Wat heb je van mij nodig?': 'doen' }],
    doen: ['neutraal', 'In het echt kijk je dat na bij de gemeente voordat je komt. Hier bij mij is ja knikken genoeg.', {
     'Ik knik.': 'eindknik', 'Was het maar altijd zo.': ['eindknik', 'Dan zat ik hier voor niks. Nou ja, voor de gezelligheid.'] }],
    kast: ['neutraal', 'Altijd een kast. Niemand heeft ooit een auto nodig, tot er ergens gratis een kast staat.', {
     'Hij past nooit.': ['eindkast', 'Nooit. Altijd net die ene plank.'],
      'En dan moet er iemand helpen tillen.': ['eindkast', 'En dat ben jij dan, want jij hebt het rijbewijs.'] }],
    idee: ['neutraal', 'Dat snap ik. Ik heb zo een zwemdiploma. Ik ga nooit in het water, maar ik zou het kunnen.', {
     'Welk diploma?': 'eindzwem', 'Dat geeft rust.': ['eindzwem', 'Heel veel rust. Ik zwem beter dan ooit, zo in gedachten.'] }],
    inparkeren: ['blij', 'Rij gewoon door tot er een plek is waar je er zo in kunt. Iets verder lopen heeft nog nooit iemand kwaad gedaan.',
      { 'Ik knik. Dat is mijn hele plan.': 'eindknik', 'Mensen kijken altijd zo.': 'eindkijk' }],
    eindwis: ['blij', 'De hele tijd. Ze piepten. De examinator zei na afloop: u heeft in elk geval een schone ruit.',
      { weerzien: 'Als het straks regent, denk dan aan mij. Dan mogen ze aan.' }],
    eindmais: ['neutraal', 'Het bord zei links. Ik ging links. Alleen iets te vroeg.',
      { weerzien: 'Nog gereden? Op de weg gebleven? Dan doe jij het beter dan ik.' }],
    eindknik: ['blij', 'Mooi geknikt. Hou je aan de snelheid, zwaai naar fietsers, en rij nooit met honger.',
      { weerzien: 'Hoe rijdt het? Of ben je toch weer met de trein? Verstandig.' }],
    eindkast: ['blij', 'En dan staat hij een jaar in de gang. Ik groet de onze elke ochtend.',
      { weerzien: 'Staat er al een kast in jouw gang? Hier gaat het goed met hem, dank je.' }],
    eindzwem: ['blij', 'Alleen A. Dus tot aan de rand van de vijver kan me niks gebeuren.',
      { weerzien: 'Ik overweeg B. Mensen lachen erom, maar ik heb al een badmuts.' }],
    eindkijk: ['neutraal', 'Laat ze. Wie kijkt, is allang blij dat jij het bent en niet zij.',
      { weerzien: 'Ik stond laatst zelf te kijken hoe iemand inparkeerde. Betrapt. Ik heb maar geklapt.' }],
  }),

  gesprek('gemeente-parkeren',
    { over: 'dagelijks', rol: 'gemeente', titel: 'Een vraag over parkeren', als: { plek: ['hal'], bij: 'gemeentebalie' } }, {
    begin: ['neutraal', 'Parkeren, hè? Je hoeft niks te zeggen. Ik hoorde je al zuchten toen je je stoel pakte.', {
     'Er is nooit plek in mijn straat.': 'straat', 'Hoe kom ik aan een vergunning?': 'vergunning',
      'Mijn schoonfamilie komt op bezoek.': 'schoon' }],
    straat: ['neutraal', 'En als er een plek is, dan net als je hem niet nodig hebt. Dan ga je er even naar staan kijken.', {
     'Ja! Alsof het een hert is.': 'hert', 'Wat kan ik eraan doen?': 'vergunning' }],
    vergunning: ['neutraal', 'Dat verschilt per straat. Kijk op de site van de gemeente, dan zie je meteen of het voor die van jou geldt.',
      { 'Kun jij het niet even opzoeken?': 'opzoek', 'Ik heb eigenlijk alleen een fiets.': 'fiets' }],
    schoon: ['verbaasd', 'Met hoeveel auto’s?', { 'Drie.': 'drie', 'Eén, maar ze blijven lang.': 'lang' }],
    hert: ['blij', 'Precies zo! Niet bewegen, zachtjes je partner roepen. En dan komt er een bestelbus.', {
     'Altijd die bestelbus.': 'eindbus', 'Ik ga op zoek naar een vergunning.': 'eindsite' }],
    opzoek: ['neutraal', 'Dan zou ik moeten weten waar je woont, en dat vraag ik hier nooit. Hou dat maar lekker voor jezelf.', {
     'Netjes.': 'eindsite', 'Het is een heel lelijke straat.': 'lelijk' }],
    fiets: ['blij', 'Dan ben je klaar. Tegen de muur, slot erop. Al staat er dan wel weer iemand anders tegenaan geleund.', {
     'En die van mij onderop.': 'eindfiets', 'Waarom zit ik hier eigenlijk?': 'eindwaarom' }],
    drie: ['neutraal', 'Dan zou ik ze naar het station laten komen, met de trein. Kun je meteen zeggen hoe laat de laatste terug gaat.', {
     'O, dat is slim.': 'eindlaatste', 'Dat vinden ze nooit goed.': 'lang' }],
    lang: ['neutraal', 'Tja. Voor bezoek is er vaak iets te regelen, voor schoonfamilie bestaat geen formulier.', {
     'Dat zou er moeten zijn.': 'eindform', 'Ze zijn best lief, hoor.': 'eindlief' }],
    lelijk: ['blij', 'Dan heb je vast mooi uitzicht op de overkant. O nee. Dat is dezelfde straat.', {
     'Wat doe ik hier dan eigenlijk?': 'eindwaarom', 'We hebben wel een boom.': 'eindboom' }],
    eindbus: ['neutraal', 'Met knipperlichten. "Eén minuutje." En dan gaan ze een hele keuken naar binnen dragen.',
      { weerzien: 'Vanmorgen, bij mij in de straat: een plek. Ik was lopend. Ik heb er even gestaan.' }],
    eindsite: ['blij', 'Neem er iets lekkers bij, want je leest die uitleg twee keer. Dat doen we hier ook.',
      { weerzien: 'En, uitgevonden hoe het zit in jouw straat? Leg het dan eens aan mij uit.' }],
    eindfiets: ['blij', 'Altijd die van jou. Die van mij ook. Ik vraag me af wie de fiets bovenop heeft.',
      { weerzien: 'Ik weet wie de bovenste fiets heeft. Een collega. Ze lachte er nog bij ook.' }],
    eindwaarom: ['blij', 'Voor de stoel, denk ik. Ze zitten ook goed. Blijf nog even, ik zeg wel dat het ingewikkeld is.',
      { weerzien: 'Kom je weer zitten? Ik zeg gewoon dat we er nog niet uit zijn.' }],
    eindlaatste: ['blij', 'Je bent niet de eerste die ik ermee help. En ze vinden het nog gezellig ook, zo samen in de trein.',
      { weerzien: 'Kwamen ze met de trein? En zijn ze ook weer weggegaan? Prima.' }],
    eindform: ['blij', 'Ik begin er een. Vraag één: hoeveel tassen hebben ze bij zich? Eén is een middag. Vier is een probleem.',
      { weerzien: 'Mijn formulier voor schoonfamilie is al twee kanten lang. Ik mis nog iets over de hond.' }],
    eindlief: ['blij', 'Zet dan koffie en geef ze de beste stoel. En laat jouw auto een straat verderop logeren.',
      { weerzien: 'Hoe was het bezoek? Lief geweest? Allebei de kanten?' }],
    eindboom: ['blij', 'Eén boom is genoeg. Zet er een stoel onder, dan is het een plein.',
      { weerzien: 'Hoe staat het met de boom? Al een stoel eronder?' }],
  }),
];
