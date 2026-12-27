import { gesprek } from '@/lib/gesprek/schrijf';

/** Over wat er op de Markt in Delft staat. Elk gesprek kan alleen als je dat ook ziet. */
export default [
  gesprek('delft-orgel-dirigent',
    { over: 'muziek', titel: 'De dirigent van het draaiorgel', los: true, als: { plek: ['stad'], bij: 'orgel', uur: [10, 18] } }, {
    begin: ['blij', 'Zie je dat poppetje in het midden van het orgel? De dirigent. Ik let al een tijdje op hem.', {
     'Doet hij het goed?': 'goed', 'Waarom hij?': 'waarom', 'Ik kijk liever naar de bellen.': 'bellen' }],
    goed: ['blij', 'Hij zit er nooit naast. Al speelt het orgel gewoon door als hij stopt. Dat heeft niemand hem verteld.', {
     'Laat dat zo.': 'geheim', 'Dat moet hij toch weten.': 'weten' }],
    waarom: ['neutraal', "Ik heb ook zo'n baan. Ik zwaai met mijn armen, en achter mij gaat alles gewoon zijn gang.", {
     'Wat voor baan?': 'baan', 'Zwaai jij op de maat?': 'maat' }],
    bellen: ['verbaasd',
      'Die twee aan de zijkant! Eén tik, en dan weer wachten. Dat is pas een beroep. Nooit te laat komen, en nooit te vroeg.', {
     'Dat zou ik niet kunnen.': 'maat', 'Wie van de twee is beter?': 'beter' }],
    geheim: ['blij', "Ja. Hij staat er zo trots bij. Rechte rug, stokje omhoog. Ik heb collega's die minder uitstralen.", {
     "Wat voor collega's?": 'baan', 'Klap eens voor hem.': 'klap' }],
    weten: ['verdrietig', 'En dan? Dan legt hij dat stokje neer. En dan staat daar een pop zonder doel, midden op de Markt.', {
     'Goed, we zwijgen.': 'klap', 'Hij kan ook bellen leren.': 'beter' }],
    baan: ['neutraal', 'Ik ben teamleider. Ze zeiden laatst: we merkten niet eens dat je vakantie had. Dat was aardig bedoeld.', {
     'Au.': 'eindteam', 'Dan heb je het goed geregeld.': ['eindteam', 'Zo heb ik het nog nooit gehoord. Zeg dat nog eens?'] }],
    maat: ['blij', 'Probeer het maar. Alleen met je vinger. … Zie je, na een tijdje geeft niet het orgel de maat aan, maar jij.', {
     'Ik voel de macht!': 'eindmacht', 'Mijn vinger is moe.': ['eindmacht', 'Dan weet je wat hij doormaakt.'] }],
    beter: ['blij', 'Die ene. Die kijkt ook een beetje opzij, of de ander wel oplet. Dat zijn geen vrienden.', {
     'Al jaren niet.': 'eindbel', 'Ze horen toch bij elkaar.': ['eindbel', 'Dat zeggen ze van broers ook altijd.'] }],
    klap: ['blij', 'Klappen? Nu? Midden in het liedje? … Weet je wat, als jij het doet, doe ik mee.', {
     'Eén, twee…': 'eindklap', 'Jij eerst.': ['eindklap', 'Samen dan. Nu!'] }],
    eindteam: ['blij', 'Kijk hem staan. Morgen neem ik een stokje mee naar kantoor.',
      { weerzien: 'Ik had een stokje mee. Niemand vroeg iets. Maar ze waren wel stiller dan anders.' }],
    eindmacht: ['blij', 'Pas op, hoor. Ik heb een keer zo gestaan tot het donker was. Ik kon het orgel toch niet zomaar achterlaten?',
      { weerzien: 'Mijn vinger beweegt nog steeds. Vooral bij de tandarts is dat vervelend.' }],
    eindbel: ['blij', 'Precies. Tik, en een blik. Tik, en een blik. En samen is het muziek. Ik moet mijn zus eens bellen.',
      { weerzien: 'Ik heb mijn zus gebeld. Tik, zei ze. Tik, zei ik. We begrepen elkaar meteen.' }],
    eindklap: ['blij', 'Zag je dat? Hij boog! Nee? Nou, dan stond jij verkeerd. Ik zag het duidelijk.',
      { weerzien: 'Ik klap nu elke keer. Er klapt al iemand anders mee. Zo begint een publiek.' }],
  }),

  gesprek('delft-hugo-boekenkist',
    { over: 'delft', titel: 'Ontsnapt in een kist vol boeken', leeftijd: ['volwassen', 'oud'], als: { plek: ['stad'], bij: 'hugo' } }, {
    begin: ['blij', 'Weet je hoe die man van dat standbeeld uit de gevangenis kwam? In een boekenkist.', {
     'In een kist?': 'kist', 'Wie is het?': 'wie', 'Slim bedacht.': 'slim' }],
    kist: ['verbaasd', 'Opgevouwen, met het deksel dicht. En de soldaten maar tillen. Ze zeggen dat er een klaagde over het gewicht.', {
     'Hadden ze niks door?': 'door', 'Dat zou ik nooit durven.': 'durven' }],
    wie: ['neutraal', 'Hugo de Groot. Hij wist alles van de wet. En toch zat hij vast. Dat zie je mijn neef nog niet uitleggen.', {
     'Is je neef ook zo slim?': 'neef', 'Hoe kwam hij dan weg?': ['kist', 'Met de post, zou je bijna zeggen.'] }],
    slim: ['blij', 'Van zijn vrouw! Maria. Zij bedacht het. Hij hoefde alleen maar te gaan liggen en zijn mond te houden.', {
     'En Maria?': 'maria', 'Dat laatste is het moeilijkst.': ['neef', 'Voor een geleerde wel, ja. Net als bij mijn neef.'] }],
    door: ['neutraal',
      'Er gingen steeds kisten met boeken heen en weer. In het begin keken ze erin. Later niet meer. Dat is het hele geheim.', {
     'Gewoon lang volhouden.': 'eindsaai', 'En zijn vrouw wist dat.': 'maria' }],
    durven: ['neutraal', 'Ik ook niet. Ik krijg het al benauwd in een trui met een col. En hij kon niet eens niezen.', {
     'Of hoesten.': ['maria', 'Of zeggen: iets meer naar links graag.'], 'Ik zou meteen gaan lachen.': 'eindlach' }],
    neef: ['blij', 'Mijn neef praat altijd. Laatst ook onder water. Die kist was nog geen tien stappen ver gekomen.', {
     'Stop hem eens in een kist.': ['eindneef', 'Met een kussen, en een boterham.'], 'Dat is ook een talent.': 'eindneef' }],
    maria: ['blij',
      'Zij bleef achter in dat kasteel. Alsof er niks aan de hand was. En kijk nu eens om je heen: wie heeft er hier een standbeeld?', {
     'Hugo.': ['eindmaria', 'Hugo, ja. Alleen Hugo.'], 'Dat is niet eerlijk.': 'eindmaria' }],
    eindsaai: ['blij', 'Saai worden tot niemand meer kijkt. Ik doe dat al jaren op feestjes. En dan ben ik ineens thuis.',
      { weerzien: 'Ik was laatst weer weg voordat ze het merkten. Zonder kist. Ik word er steeds beter in.' }],
    eindlach: ['blij', 'Een kist die lacht. Dan had hier iemand anders gestaan. Een soldaat, denk ik, met een heel verbaasd gezicht.',
      { weerzien: 'Ik moest laatst lachen om een doos in de hal. Er zat niks in. Dat hoop ik tenminste.' }],
    eindneef: ['blij', 'Ik zal het hem vragen. Ik weet nu al wat hij zegt. En ik weet ook hoe lang dat duurt.',
      { weerzien: 'Mijn neef vond het een goed idee. Hij heeft er twee uur over gepraat. Buiten de kist.' }],
    eindmaria: ['blij', 'Precies. Daarom groet ik altijd twee keer. Eén keer voor hem, en één keer voor wie er niet staat. Dag, Maria.',
      { weerzien: 'Ik heb haar net weer gegroet. Er groette een mevrouw terug. Die heette echt zo!' }],
  }),

  gesprek('delft-stadhuis-trouwen',
    { over: 'delft', titel: 'De verkeerde bruiloft bij het stadhuis', leeftijd: ['volwassen',
      'oud'], als: { plek: ['stad'], bij: 'stadhuis' } }, {
    begin: ['blij', 'Daar, bij dat stadhuis, heb ik een keer een heel uur op de verkeerde bruiloft gestaan.', {
     'Hoe kan dat nou?': 'hoe', 'Was het leuk?': 'leuk', 'Heb je iets gezegd?': 'zeg' }],
    hoe: ['neutraal', 'Iedereen was netjes aangekleed, en iemand gaf mij een handje rijst. Dan ga je niet moeilijk doen.', {
     'En toen kwam de bruid.': 'bruid', 'Had je een cadeau bij je?': 'cadeau' }],
    leuk: ['blij', 'Heel leuk. Leuker dan de goede, hoorde ik later. Daar is de taart gevallen.', {
     'Ben je daar nog geweest?': 'goede', 'En kreeg jij taart?': 'taart' }],
    zeg: ['verbaasd', 'Ja! "Wat lijkt ze op haar moeder." Dat zeg ik altijd. Bleek de moeder naast me te staan, en die was heel blij.', {
     'Goed gegokt.': 'moeder', 'En toen moest je blijven.': 'taart' }],
    bruid: ['verbaasd', 'Die kende ik niet. Dat is schrikken. Eerst denk je nog: wat een mooi kapsel. En dan: dat is niet Annelies.', {
     'En de bruidegom?': ['moeder', 'Die ook niet. Al had die wel iets bekends.'], 'Dan loop je toch weg?': 'taart' }],
    cadeau: ['neutraal',
      'Een broodrooster. Met een kaartje voor Annelies. Die staat nu bij twee mensen die Bram en Youssef kennen, en mij niet.', {
     'Vroeg je hem terug?': 'eindrooster', 'En Annelies?': 'goede' }],
    goede: ['verdrietig', 'Ik kwam binnen toen ze gingen opruimen. Annelies zei: waar was jij nou? Ik zei: op een bruiloft.', {
     'Dat was eerlijk.': ['eindeerlijk', 'Dat vond ik ook. Ik schrok er zelf van.'], 'Werd ze boos?': 'eindeerlijk' }],
    taart: ['blij', 'Twee stukken. En ik sta op de groepsfoto. Vooraan nog wel, want iemand zei: kom er toch bij!', {
     'Die foto hangt nu ergens.': 'eindfoto', 'Hebben ze je nooit gezocht?': ['eindfoto', 'Nooit. Ik hoor er nu bij, geloof ik.'] }],
    moeder: ['blij', 'Een oom vroeg van welke kant ik was. Ik zei: van de overkant. Dat klopte, want daar stond mijn fiets.', {
     'Heel sterk.': 'eindfoto', 'En je cadeau?': 'cadeau' }],
    eindrooster: ['blij', 'Dat doe je niet. En het was ook best een mooie dag voor ze. Ik hoop dat het brood lukt.',
      { weerzien: 'Ik liep laatst langs een huis waar het naar geroosterd brood rook. Ik heb even stilgestaan.' }],
    eindeerlijk: ['blij', 'Ze moest zo lachen dat haar sluier afzakte. Nu vraagt ze me elk jaar om het verhaal. Zelfs nu, na de scheiding.',
      { weerzien: 'Annelies gaat weer trouwen! Ze komt me thuis ophalen, zegt ze. Voor de zekerheid.' }],
    eindfoto: ['blij', 'Ik denk er weleens aan. Dat ze wijzen, bij de koffie: en wie is dat dan? Niemand weet het. Ik ben een raadsel.',
      { weerzien: 'Iemand keek me laatst heel lang aan, hier. Ik ben toch maar snel de hoek om gegaan.' }],
  }),

  gesprek('delft-duiven-vergadering',
    { over: 'grappig', titel: 'De duiven zijn het nergens over eens', los: true, als: { plek: ['stad'], bij: 'duiven', uur: [9, 17] } }, {
    begin: ['blij', 'Kijk, die duiven. Eén loopt er naar links, en dan loopt iedereen naar links. Tot er één naar rechts gaat.', {
     'Net mensen.': 'mensen', 'Wie is de baas?': 'baas', 'Wat zoeken ze?': 'zoeken' }],
    mensen: ['neutraal', 'Dat dacht ik ook. Ik stond laatst in een rij, en na een kwartier vroeg ik waar die voor was. Niemand wist het.', {
     'En toen?': 'rij', 'Bleef je staan?': 'rij' }],
    baas: ['blij', 'Die dikke. Of die ene die niets doet. Bij ons op het werk is het ook altijd één van die twee.', {
     'Die dikke.': 'dikke', 'Die niets doet.': 'niets' }],
    zoeken: ['neutraal', 'Kruimels, zeggen ze. Maar ze pikken ook als er niets ligt. Ik denk dat het een soort knikken is.', {
     'Ze zijn het eens.': 'knik', 'Of ze doen maar alsof.': 'niets' }],
    rij: ['blij', 'Natuurlijk. Je hebt er dan al een kwartier in zitten. Uiteindelijk kwam ik bij een deur, en daar zat een briefje op.', {
     'Wat stond erop?': 'eindrij', 'Laat me raden: gesloten.': ['eindrij', 'Bijna.'] }],
    dikke: ['verbaasd', 'Zie je hoe hij loopt? Borst vooruit, en er komt niemand aan de kant. Dan maar er zelf omheen, denkt hij.', {
     'Dat heet ervaring.': 'einddik', 'Loop eens zo mee.': ['einddik', 'Goed, daar ga ik. Borst vooruit!'] }],
    niets: ['blij', 'Die heeft het door. De rest loopt, vliegt op, landt weer. En hij denkt: straks staan jullie toch weer hier.', {
     'Zo wil ik ook zijn.': 'eindniets', 'Of hij slaapt.': 'knik' }],
    knik: ['blij', 'Knik eens terug. Rustig, met je hele hals. … Nu heb je ergens mee ingestemd. Geen idee waarmee.', {
     'Kan ik dat terugdraaien?': 'eindknik', 'Als het maar geen vlieg is.': ['eindknik', 'Dat weet je pas achteraf.'] }],
    eindrij: ['blij', '"Ingang aan de andere kant." En daar stond ook een rij. Van mensen die ons hadden gezien.',
      { weerzien: 'Ik sta nergens meer in de rij zonder te vragen. Al twee keer was ik zelf de eerste.' }],
    einddik: ['blij', 'Zie je wel, het werkt. Niemand zegt iets van je als je zo loopt. Ze denken dat je ergens over gaat.',
      { weerzien: 'Ik liep laatst zo een kantoor in. Ze vroegen of ik koffie wilde. Ik ben tot twee uur gebleven.' }],
    eindniets: ['blij', 'Dan gaan wij nu ook heel even niets doen. … … Zo. Dat was het beste overleg van deze week.',
      { weerzien: 'Ik heb weer niets gedaan, en het is prima gegaan. Dat moeten ze op mijn werk nooit horen.' }],
    eindknik: ['verdrietig', 'Nee. Bij duiven staat zoiets vast. Schrik niet als er morgen eentje op je vensterbank zit met vragen.',
      { weerzien: 'Er zat er een bij mij, voor het raam. Hij keek. Ik heb voor de zekerheid geknikt.' }],
  }),

  gesprek('delft-kerstboom-lampjes',
    { over: 'dagelijks', titel: 'Eén lampje doet niet mee', los: true, als: { plek: ['stad'], bij: 'kerstboom', maand: [12, 12] } }, {
    begin: ['neutraal', 'Mooie boom, hè. Zo groot krijg ik hem thuis niet. Bij mij doet er altijd één lampje niet mee.', {
     'En dan gaat alles uit.': 'alles', 'Welk lampje?': 'welk', 'Laat het zo.': 'laat' }],
    alles: ['verdrietig', 'Alles! Eén kapot, en de rest is ook meteen beledigd. Vorig jaar stond ik ze om middernacht los te draaien.', {
     'Hoeveel waren het er?': 'draai', 'Neem een nieuw snoer.': 'snoer' }],
    welk: ['blij', 'Dat is de kunst. Je draait er een los, je draait hem weer vast. En dan de volgende. Een heel lange avond.', {
     'En, gevonden?': 'draai', 'Met muziek erbij?': 'muziek' }],
    laat: ['blij', 'Dat zegt mijn man ook. Een donkere boom is ook gezellig, zegt hij. Hij zegt het vanaf de bank.', {
     'Hij heeft een punt.': 'bank', 'Geef hem de ladder.': ['bank', 'Dat heb ik gedaan. Hij is er precies één keer op geweest.'] }],
    draai: ['verbaasd', 'Het was de stekker. Die zat er niet in. Ik had ze toen allemaal gehad, en onze kat zat ernaar te kijken.', {
     'De kat wist het.': 'eindkat', 'Dat vertel je aan niemand.': 'eindstekker' }],
    snoer: ['neutraal', 'Heb ik gedaan. Nu heb ik er vier. Ze liggen in een doos en ze zijn één geheel geworden.', {
     'Een bal van licht.': 'eindbal', 'Trek aan een eind.': ['eindbal', 'Dan komt het andere eind mee. En de doos.'] }],
    muziek: ['blij', 'Eén plaat, steeds dezelfde. Bij het derde liedje zing ik mee, en bij het zesde zingt de buurman mee. Door de muur.', {
     'Zingt hij mooi?': 'eindbuur', 'Nodig hem uit.': ['eindbuur', 'Heb ik al gedaan.'] }],
    bank: ['blij', 'Nu heeft hij een lamp naast de boom gezet. "Ook licht," zegt hij. En het ergste is: het staat best leuk.', {
     'Niet tegen hem zeggen.': 'eindlamp', 'Dat is dan opgelost.': ['eindlamp', 'Was het maar zo.'] }],
    eindkat: ['blij', 'Natuurlijk wist hij het. Hij zat op het snoer. Hij had alleen maar even hoeven wijzen.',
      { weerzien: 'Hij brandt! Meteen! De kat was erbij en keek een beetje teleurgesteld.' }],
    eindstekker: ['blij', 'Alleen aan jou. En ik zie dat jij ook weleens een stekker bent vergeten. Je knikte iets te snel.',
      { weerzien: 'Ha, jij van de stekker! Ik kijk nu altijd eerst. Bij de stofzuiger scheelt dat ook.' }],
    eindbal: ['blij',
      'Ik heb hem in het stopcontact gestoken, zo, als bal. Hij hangt nu in de gang. Iedereen vraagt waar ik hem heb gekocht.',
      { weerzien: "Mijn zus wil ook zo'n bal. Ik heb gezegd: dat duurt een paar jaar. Je moet het laten groeien." }],
    eindbuur: ['blij', 'Nee, hij zingt verschrikkelijk. En hij komt eten, tweede kerstdag. Hij neemt de plaat mee, zei hij.',
      { weerzien: 'De buurman heeft gezongen aan tafel. Zonder muur ertussen. Dat scheelt toch meer dan je denkt.' }],
    eindlamp: ['blij', 'Dan zegt hij: zie je wel. En dat duurt dan tot Pasen. Mondje dicht dus, hè?',
      { weerzien: 'Hij heeft het gemerkt. "Zie je wel," zei hij. Het is begonnen.' }],
  }),
];
