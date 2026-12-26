import { gesprek } from '@/lib/gesprek/schrijf';

/** Vragen en meningen die bij iedereen passen: niemand vertelt hier wie hij is, dus het kan ook na een ander gesprek. */
export default [
  gesprek('raam-of-gangpad', { over: 'treinen', titel: 'Raam of gangpad', los: true, leeftijd: ['jong', 'volwassen', 'oud'] }, {
    begin: ['neutraal', 'Raam of gangpad? Denk er niet over na, zeg het gewoon.', {
     'Raam.': 'raam', 'Gangpad.': 'gangpad', 'Staan.': 'staan' }],
    raam: ['blij', 'Voor het uitzicht of om tegenaan te slapen? Dat zijn twee heel verschillende mensen.', {
     'Uitzicht.': 'uitzicht', 'Slapen.': 'slapen' }],
    gangpad: ['neutraal', 'Aha. Iemand die weg wil kunnen. Of iemand met lange benen. Welke van de twee?', {
     'Ik wil weg kunnen.': 'weg', 'Lange benen.': 'benen' }],
    staan: ['verbaasd', 'Staan! Vrijwillig! Dan ben je óf heel gezond, óf je stapt bij de volgende uit.', {
     'Heel gezond.': 'benen', 'Ik wil gewoon niemand storen.': 'weg' }],
    uitzicht: ['neutraal', 'Waar kijk je dan het liefst naar? Ik let altijd op achtertuinen.',
      'Van de voorkant is iedereen netjes, maar vanuit de trein zie je de trampoline.', {
     'Ook achtertuinen.': 'eindtuin', 'Water.': 'eindwater' }],
    slapen: ['blij', 'Met je jas als kussen. En dan met een ribbel op je wang uitstappen, alsof je een brief bent geweest.', {
     'En toch nét wakker worden op tijd.': 'eindslaap', 'Ik kwijl ook.': ['eindslaap', 'Dat hoort. Droog slapen is oefenen.'] }],
    weg: ['neutraal', 'Snap ik. En dan zit er iemand aan het raam die eruit wil, en die zegt niks, maar gaat heel hard zijn tas inpakken.',
      { 'Dat geritsel!': 'eindtas', 'Dat ben ik weleens.': ['eindtas', 'O. Sorry. Je doet het vast heel ingetogen.'] }],
    benen: ['neutraal', 'Dan heb je recht op een klapstoeltje. Daar kun je ze uitstrekken tot er een kinderwagen komt.', {
     'Dan vouw ik ze weer op.': 'eindben', 'Voor kinderwagens ga ik altijd opzij.': 'eindben' }],
    eindtuin: ['blij', 'Eén keer zag ik een man in een opblaasbadje de krant lezen. In oktober. Daar denk ik nog steeds aan.',
      { weerzien: 'Achtertuinen, dat was jij toch? Ik zag er laatst een met een pony. Ik dacht meteen: dat moet ik vertellen.' }],
    eindwater: ['neutraal', 'Ja. Als je over een brug rijdt, houdt iedereen heel even op met praten. Let maar op.',
      { weerzien: 'Heb je op de bruggen gelet? Dat iedereen dan stil wordt? Ik doe het nu expres.' }],
    eindslaap: ['blij', 'Dat is een talent. Je zou er een diploma voor moeten krijgen, met een ribbel erin.',
      { weerzien: 'Je hebt weer een ribbel op je wang. Lekker geslapen?' }],
    eindtas: ['blij', 'Rits open. Rits dicht. Zuchtje. Zeg dan gewoon pardon, zou je zeggen. Maar nee.',
      { weerzien: 'Pardon! Zie je, ik zeg het nu gewoon. Geen geritsel meer.' }],
    eindben: ['blij', 'Goed volk ben jij. Dat zie je niet aan iemands gezicht, dat zie je bij een kinderwagen.',
      { weerzien: 'Hoe is het met de benen? Nog steeds lang?' }],
  }),

  gesprek('uur-in-het-verleden',
    { over: 'dagelijks', titel: 'Eén uur terug in de tijd', leeftijd: ['jong', 'volwassen', 'oud'], los: true }, {
    begin: ['neutraal', 'Stel, je mag één uur terug in de tijd. Niks veranderen, alleen kijken. Waar ga je heen?', {
     'Naar iemand die er niet meer is.': 'iemand', 'Naar de dinosaurussen.': 'dino', 'Naar gisteren, ik zocht mijn sleutels.': 'sleutel' }],
    iemand: ['neutraal', 'Ja. Dat zeggen de meesten, na even nadenken. Een bijzondere dag, of gewoon een dinsdag?', {
     'Een gewone dinsdag.': 'dinsdag', 'Een bijzondere dag.': 'dag' }],
    dino: ['blij', 'Een uur is dan wel lang. Je kijkt vijf minuten, je zegt wauw, en dan moet je nog vijfenvijftig minuten heel stil zijn.',
      { 'Ik verstop me in een boom.': 'boom', 'Dan toch liever de middeleeuwen.': 'middel' }],
    sleutel: ['blij', 'Een tijdmachine voor je sleutels! Dat is of heel zonde, of het slimste antwoord dat er bestaat.', {
     'Ik wil het gewoon weten.': 'eindsleutel', 'Oké, iets groters dan.': 'middel' }],
    dinsdag: ['neutraal', 'Mooi. Een beetje de afwas, een beetje de radio. En jij aan tafel, zonder dat iemand weet dat het bijzonder is.',
      { 'Precies zo.': 'eindradio', "Dan is vandaag misschien ook zo'n dag.": 'eindvandaag' }],
    dag: ['neutraal', 'En zou je dan naar die persoon kijken, of naar jezelf, hoe je toen was?', {
     'Naar die ander. Alleen maar.': 'eindradio', 'Naar mezelf. Ik lette niet op.': 'eindvandaag' }],
    boom: ['neutraal', "Er waren er die bij de boomtoppen konden, hè. Met zo'n nek. Dan kijk je ineens een heel groot oog aan.", {
     'Dan zeg ik hallo.': 'eindoog', 'Ik neem een ander uur.': 'middel' }],
    middel: ['neutraal', 'De middeleeuwen, daar wil ik alleen de geur wel van weten. Niet lang. Een minuut. Met een knijper bij de hand.', {
     'Ik zou het brood willen proeven.': 'eindbrood', 'En de stilte.': 'eindbrood' }],
    eindradio: ['neutraal', 'Ik hoop dat er dan net een goed liedje was. Zo. Nu moeten we allebei even naar buiten kijken.',
      { weerzien: 'Ik heb nog aan jouw uur gedacht. Dat je het zo snel wist. Mooi vond ik dat.' }],
    eindvandaag: ['neutraal', 'O. … Dan ga ik maar eens opletten. Dag, gewone dag.',
      { weerzien: 'Weet je nog, dat we zouden opletten? Vandaag is er weer zo een. Een heel gewone.' }],
    eindsleutel: ['blij', 'In je jas. De andere. Zit altijd in de andere. Daar hebben we geen machine voor nodig.',
      { weerzien: 'Sleutels bij je? Nee, voel even. … Goed zo.' }],
    eindoog: ['blij', 'Hallo tegen een dinosaurus. Beleefd tot het einde. Letterlijk, waarschijnlijk.',
      { weerzien: 'Jij was van de dinosaurus. Nog steeds niet opgegeten, zie ik.' }],
    eindbrood: ['blij', 'Met steentjes erin, van de molen. Daar sleten hun tanden van. Dus klein hapje. En dan snel terug naar nu.',
      { weerzien: 'Ik at laatst zuurdesem en ik dacht aan jou. Er zaten geen steentjes in. Dat is dan toch vooruitgang.' }],
  }),

  gesprek('mooiste-woord',
    { over: 'dagelijks', titel: 'Het mooiste woord', los: true, aard: ['dromerig', 'vriendelijk', 'verlegen', 'uitbundig', 'grappig'] }, {
    begin: ['blij', 'Ik zit al de hele tijd met één woord in mijn mond. Desalniettemin. Zeg het eens. Het is net een trap.', {
     'Desalniettemin.': 'trap', 'Ik heb een mooier woord.': 'mooier', 'Wat betekent het ook alweer?': 'betekent' }],
    trap: ['blij', 'Zie je! Je gaat naar beneden en aan het eind sta je toch weer boven. Heb jij er ook zo een?', {
     'Pantoffel.': 'pantoffel', 'Schemering.': 'schemer', 'Ik let er nooit op.': 'nooit' }],
    betekent: ['neutraal', 'Toch. Het betekent gewoon: toch. Maar dan met een hoed op.', {
     'Een woord met een hoed.': 'trap', 'Dan zeg ik liever toch.': 'nooit' }],
    mooier: ['verbaasd', 'Kom op dan. Maar je moet het langzaam zeggen, anders telt het niet.', {
     'Pan… tof… fel.': 'pantoffel', 'Sche… me… ring.': 'schemer', 'Kwispelstaarten.': 'kwispel' }],
    pantoffel: ['blij', 'O, die is zacht. Je hoort hem over het zeil gaan. Pantoffel, pantoffel, pantoffel.', {
     'Nu klinkt het raar.': 'raar', 'En wat is een lelijk woord?': 'lelijk' }],
    schemer: ['neutraal', 'Dat is er een die langzaam uitgaat. Aan het eind is het woord donker.', {
     'Zo mooi had ik het niet bedacht.': 'eindschemer', 'En wat is een lelijk woord?': 'lelijk' }],
    kwispel: ['blij', 'Dat woord doet het zelf! Als je het zegt, gaat er iets heen en weer. Ik weet niet wat, maar er gaat iets.', {
     'Bij mij ook.': 'eindkwis', 'En een lelijk woord?': 'lelijk' }],
    nooit: ['neutraal', 'Dan moet je er één dag op letten. Er zit er altijd een tussen die zomaar in je zak blijft zitten.', {
     'Nu zit desalniettemin erin.': ['eindzak', 'En die gaat er niet meer uit ook. Vijf lettergrepen, met een deur erin.'],
      'Ik zal het proberen.': 'eindzak' }],
    raar: ['blij',
      'Dat gebeurt altijd bij de derde keer! Dan valt de betekenis eruit en hou je alleen het geluid over. Net een sok zonder voet.', {
     'Pantoffel zonder voet.': 'eindpan', 'Maak het weer heel, alsjeblieft.': 'eindpan' }],
    lelijk: ['neutraal', 'Slijmbeurs. Het doet niks verkeerd, het zit gewoon in je schouder. En dan heet je zo.', {
     'Arme slijmbeurs.': 'eindslijm', 'Ik weet er ook een: oksel.': 'eindslijm' }],
    eindschemer: ['neutraal', 'Nu is het van ons allebei. Zeg het eens als het zover is, vanavond.',
      { weerzien: 'Schemering. Zie je, ik weet hem nog. Hij doet het nog steeds, ook overdag.' }],
    eindkwis: ['blij', 'Dan zijn we het eens. Kwispelstaartend uit elkaar.',
      { weerzien: 'Hé, kwispelstaart! Ik had er bijna nog een voor je. Hij is me ontschoten. Dat is er ook een: ontschoten.' }],
    eindzak: ['blij', 'Desalniettemin, een goede reis. Zie je? Werkt overal.',
      { weerzien: 'Heb je hem nog in je zak? Desalniettemin? Ik gebruik hem bijna nooit, maar het is fijn dat hij er is.' }],
    eindpan: ['blij', 'Twee minuten niet aan denken. Dan komt de voet er vanzelf weer in.',
      { weerzien: 'Pantoffel. Hij is weer heel, hoor. Bij jou ook?' }],
    eindslijm: ['blij', 'Oksel en slijmbeurs. Die wonen vlak bij elkaar ook nog. Dat is dus gewoon een slechte buurt.',
      { weerzien: 'Ik kwam er nog een tegen voor onze lelijke buurt: aambeeld. Zit in je oor. Doet niks fout.' }],
  }),

  gesprek('klein-superkracht', { over: 'grappig', titel: 'Een heel kleine superkracht', los: true }, {
    begin: ['neutraal', 'Vliegen en onzichtbaar zijn, dat wil iedereen.',
      'Maar als je nou een heel kleine superkracht mocht? Bijvoorbeeld dat je brood altijd goed valt.', {
     'Altijd de snelste rij kiezen.': 'rij', 'Nooit meer iets kwijt zijn.': 'kwijt', 'Wat is die van jou?': 'jij' }],
    jij: ['neutraal', 'Dat ik één tel lang weet wat een hond denkt. Eén tel. Meer kan ik denk ik niet aan.', {
     'Hij denkt: worst.': 'hond', 'Dat zou alles veranderen.': ['hond', 'Het zou in elk geval het uitlaten langer maken.'] }],
    rij: ['verbaasd', 'Dat is niet klein! Dan win je per jaar een week. Wat ga je doen met die week?', {
     'In een andere rij staan.': ['week', 'Vrijwillig! Er zijn dus mensen zoals jij. Dan sta je dus uit te rusten.'], 'Slapen.': 'week' }],
    kwijt: ['neutraal', 'Maar dan ook nooit meer die blijdschap van: ha, daar ben je! Is dat het waard?', {
     'Ja. Absoluut.': 'waard', 'Hm. Nee, eigenlijk niet.': 'waardniet' }],
    hond: ['blij', 'En stel dat het geen worst is. Stel dat hij denkt: jij ziet er moe uit. Dan sta je daar.', {
     'Dan aai ik hem terug.': 'eindhond', 'Dan is hij slimmer dan wij.': 'eindhond' }],
    week: ['blij', 'Dan krijg je dus een superkracht en je gebruikt hem om uit te rusten. Daar wordt nooit een film van gemaakt.', {
     'Ik zou die film kijken.': 'eindfilm', 'Half slapend.': 'eindfilm' }],
    waard: ['neutraal', 'Jij hebt vandaag nog iets gezocht. Dat hoor ik. Wat was het?', {
     'Mijn oplader.': 'eindzoek', 'Dat zeg ik niet.': ['eindzoek', 'Geheim. Oké. Dan is het iets met een sleutel, of een mens.'] }],
    waardniet: ['blij', 'Zie je! Ik vond laatst een tientje in een winterjas. Ik was rijker dan toen ik het verloor.', {
     'Dat is de beste winst die er is.': 'eindtien', 'Je moet expres geld verstoppen.': 'eindtien' }],
    eindhond: ['neutraal', 'Laten we aannemen dat het toch worst was. Dat is voor iedereen rustiger.',
      { weerzien: 'Er keek vanmorgen een hond naar me. Ik dacht aan jou, en aan worst. Hij ook, denk ik. Aan dat laatste.' }],
    eindfilm: ['blij', 'De Man Die Nooit Hoefde Te Wachten. Drie uur lang. En je mag zo doorlopen naar je stoel.',
      { weerzien: 'Hoe staat het met de rij-superkracht? Ik stond net achter iemand met een kapotte pas. Dus bij mij: nee.' }],
    eindzoek: ['blij', 'Kijk eens op de plek waar je hem als eerste zocht. Maar dan nu met rust. Dat is geen kracht, dat is ervaring.',
      { weerzien: 'Was het gevonden, uiteindelijk? Op de eerste plek? Ik zeg het niet om gelijk te krijgen. Een beetje wel.' }],
    eindtien: ['blij', 'In oktober, in een zomerjas! En dan vergeten. Dat vergeten is het moeilijkste stuk.',
      { weerzien: 'Heb je al geld verstopt? Niet zeggen waar! Dan ben je het nu vergeten, hoop ik.' }],
  }),

  gesprek('raad-de-reiziger', { over: 'ontmoeting', titel: 'Raden waar mensen heen gaan', los: true, als: { plek: ['perron', 'hal'] } }, {
    begin: ['neutraal/kijken',
      'Speel je mee? Je kiest iemand uit en je verzint waar die heen gaat. We krijgen nooit antwoord, dus je hebt altijd gelijk.', {
     'Die met die grote tas.': 'tas', 'Die daar, die zo rent.': 'rent', 'Doe mij eens.': 'mij' }],
    tas: ['neutraal', 'Die verhuist. In één keer. Er zit een bank in, opgevouwen, en een grootmoeder.', {
     'De grootmoeder geeft aanwijzingen.': 'oma', 'Nee, er zit was in.': 'was' }],
    rent: ['neutraal', 'Is hij te laat, of rent hij graag? Kijk naar zijn gezicht.', {
     'Hij glimlacht. Hij is verliefd.': 'lief', 'Hij heeft de oven aan laten staan.': 'oven' }],
    mij: ['blij', 'Jij? Jij bent iemand die doet alsof het toeval is. Maar er zit een plan achter. Klopt dat?', {
     'Er is geen plan.': 'geenplan', 'Hoe wist je dat?!': 'plan' }],
    oma: ['blij', "Meer naar links, jongen! En dan steekt er zo'n hand uit de rits, met een pepermuntje.", {
     'Voor de moed.': 'eindoma', "Ik wil ook zo'n tas.": ['eindoma', 'Eerst een oma. De tas komt dan later vanzelf.'] }],
    was: ['blij', 'Naar zijn moeder dus. Schoon terug, en een bakje eten erbovenop. Dat is geen tas, dat is een regeling.', {
     'De beste regeling van Nederland.': 'eindwas', 'Tot zij ermee stopt.': 'eindwas' }],
    lief: ['neutraal', 'Dan staat er straks iemand op hem te wachten die doet alsof ze net aankomt. Terwijl ze er al een half uur is.', {
     'En allebei zeggen ze: jij ook net?': 'eindlief', 'Ik hoop het voor ze.': 'eindlief' }],
    oven: ['verbaasd', 'Met een lasagne erin! O nee. Nu wil ik achter hem aan. Zullen we iets roepen?', {
     'TWEEHONDERD GRADEN!': 'eindoven',
      'Laat hem rennen. Hij redt het.': ['eindoven', 'Je hebt gelijk. Als wij gaan roepen, zoekt hij eerst naar wie er riep.'] }],
    geenplan: ['neutraal',
      'Dat zegt iemand met een plan. Maar goed. Dan geef ik je er een: je gaat ergens koffiedrinken waar je nog nooit bent geweest.', {
     'Aangenomen.': 'eindplan', 'En jij dan?': 'eindplan' }],
    plan: ['blij', 'Je schoenen. Iemand zonder plan strikt ze minder strak. Vertel niks, dat hoort bij het spel.', {
     'Mijn mond is dicht.': 'eindschoen', 'Het is echt een goed plan.': 'eindschoen' }],
    eindoma: ['neutraal', 'We hebben nu een wildvreemde een grootmoeder gegeven. Dat is best een nette dag.',
      { weerzien: 'Ik zag weer iemand met een grote tas! Geen hand eruit. Maar ik heb wel even gewacht.' }],
    eindwas: ['blij', 'Kijk, hij kijkt om. Hij voelt het. Snel, naar die duif kijken.',
      { weerzien: 'Hé, medespeler! Kies er een. Nee, niet die, die heb ik al gehad. Die gaat naar Parijs met een schildpad.' }],
    eindlief: ['blij', 'Ja: ik kom ook net. Zo beginnen de beste dingen, met een klein leugentje over tijd.',
      { weerzien: 'Ik zag twee mensen die allebei net kwamen aanlopen. Echt waar. Ik moest er zo om lachen.' }],
    eindoven: ['blij', 'Hij redt het. En die lasagne wordt gewoon wat donker aan de rand. Daar vechten ze dan om.',
      { weerzien: 'Heb jij de oven uit? Sorry, sinds dat spelletje vraag ik dat aan iedereen.' }],
    eindplan: ['neutraal', 'Ik blijf hier. Iemand moet ze allemaal ergens heen sturen.',
      { weerzien: 'En, ben je ergens gaan zitten waar je nog nooit was? Je ruikt naar koffie, dus ik ga ervan uit.' }],
    eindschoen: ['blij', 'Dan zeg ik alleen: succes. Met alles wat ik niet weet.',
      { weerzien: 'Is het gelukt, het plan? Niet vertellen. Alleen knikken. … Mooi.' }],
  }),

  gesprek('twee-waar-een-gelogen',
    { over: 'ontmoeting', titel: 'Twee keer waar, één keer gelogen', los: true, leeftijd: ['jong',
      'volwassen', 'oud'], aard: ['uitbundig', 'grappig', 'vriendelijk', 'nuchter'] }, {
    begin: ['blij', 'Drie zinnen, één is gelogen. Eén: een octopus heeft drie harten.',
      'Twee: een struisvogel steekt zijn kop in het zand. Drie: honing kan heel oud worden.', {
     'Eén is gelogen.': 'octopus', 'Twee is gelogen.': 'struis', 'Drie is gelogen.': 'honing' }],
    octopus: ['blij', 'Nee! Drie harten, echt. En als hij zwemt, slaat er één even over. Daarom kruipt hij liever.', {
     'Dan is het die struisvogel.': 'struis', 'Drie harten. En maar één liefdesleven.': 'hart' }],
    struis: ['blij', 'Goed! Hij legt zijn eieren in een kuil en draait ze om met zijn snavel. Van ver lijkt het dan of zijn kop weg is.', {
     "Arm beest. Al die jaren zo'n naam.": 'naam', 'Nu ik.': 'jouw' }],
    honing: ['neutraal', 'Nee hoor. Ze hebben potten gevonden in oude graven, duizenden jaren oud. Goed afgesloten bederft het bijna niet.',
      { 'Wie durfde die te proeven?': 'proef', 'Dan was het de struisvogel!': 'struis' }],
    hart: ['neutraal', 'Dan is een gebroken hart wel minder erg. Je hebt er nog twee.', {
     'Of het is drie keer zo erg.': 'eindhart', 'Reservehart. Goed idee.': ['eindhart', 'Voor zondags.'] }],
    naam: ['neutraal',
      'En hij weet het zelf niet. Er is ergens een vogel die gewoon zijn eieren keert, en wij zeggen: kijk, die durft niet.', {
     'Voortaan neem ik het voor hem op.': 'eindstruis',
      'Ik ken mensen bij wie dat ook zo is.': ['eindstruis', 'Ja. Die staan ook heel stil, en ondertussen ligt er van alles onder.'] }],
    jouw: ['blij', 'Ja! Kom op. Drie zinnen. En kijk me aan, want dan zie ik het.', {
     'Ik lust geen kaas, ik kan jongleren, ik ben ooit gebeten door een gans.': 'gans', 'Ik weet er zo snel geen.': 'geen' }],
    proef: ['neutraal', 'Dat vraag ik me dus ook altijd af. Er is altijd iemand die zegt: ik hou het lepeltje wel even vast.', {
     'Dat zou ik zijn.': 'eindlepel', 'Zonder die mensen aten we alleen gras.': 'eindlepel' }],
    gans: ['neutraal', 'De gans is waar. Niemand verzint een gans. Die kaas ook. Dus jij kunt niet jongleren.', {
     'Klopt. Hoe zag je dat?': 'eindgans', 'Mis!': 'eindmis' }],
    geen: ['blij', 'Zie je, je bent te eerlijk. Dat was eigenlijk ook al een antwoord.', {
     'Ik ga oefenen.': 'eindgeen', 'Of was dat gelogen?': 'eindgeen' }],
    eindhart: ['blij', 'Ik hoop dat het een beetje meevalt, onder water. Zwem ze.',
      { weerzien: 'Drie harten, dat waren wij! Heb je er al iemand mee verrast? Op feestjes werkt het.' }],
    eindstruis: ['neutraal', 'Goed. Dan is er weer iets rechtgezet vandaag. Klein, maar wel recht.',
      { weerzien: 'Heb je het al voor de struisvogel opgenomen? Ik wel, bij de tandarts. Ik lag, maar ik zei het.' }],
    eindlepel: ['blij', 'Op de mensen met het lepeltje dan. En op de mensen die erbij stonden en zeiden: en?',
      { weerzien: 'Lepeltje bij je? Ik heb iets in de koelkast staan waar ik niet zeker over ben.' }],
    eindgans: ['blij', 'Je handen. Iemand die jongleert, zegt dat niet, die pakt je mandarijnen.',
      { weerzien: 'Van de gans! Hoe is het met je kuit? Of zat de beet ergens anders? Laat maar, ik hoef het niet te weten.' }],
    eindmis: ['verbaasd', 'Mis? Dan lust je wél kaas? En daar lieg je over? Dat vind ik het schokkendste van alles.',
      { weerzien: 'Jij! Jij liegt over kaas. Ik vergeet geen gezichten.' }],
    eindgeen: ['blij', 'O. … O, die is goed. Nu weet ik het echt niet meer. Gefeliciteerd.',
      { weerzien: 'Ik ben er nog steeds niet uit of jij toen loog. Zeg maar niks. Ik slaap er goed op.' }],
  }),

  gesprek('uitvinding',
    { over: 'grappig', titel: 'De uitvinding die niemand nodig heeft', los: true, leeftijd: ['jong', 'volwassen', 'oud'] }, {
    begin: ['neutraal', 'Waarom bestaat er eigenlijk geen lampje dat aangaat als je iets vergeten bent?', {
     'Dan brandt het bij mij altijd.': 'altijd', 'Hoe weet dat lampje dat?': 'hoe', 'Ik wil liever een ander apparaat.': 'ander' }],
    altijd: ['blij', 'Dan heb je er tenminste leeslicht van. Zie je, het verkoopt zichzelf al.', {
     'Waar hang je het?': 'hoe', 'Doe mij er twee.': 'geld' }],
    hoe: ['neutraal', 'Dat is een detail. Uitvinders doen het grote idee en dan komt er een handige nicht die het uitzoekt.', {
     "Ken je zo'n nicht?": 'nicht', 'En wat levert het op?': 'geld' }],
    ander: ['blij', 'Kom maar op. Alles mag. Het mag ook overbodig zijn, juist graag.', {
     'Een vork die zegt dat het nog te heet is.': 'vork', 'Sokken die elkaar terugvinden.': 'sok' }],
    vork: ['blij', 'HEET! Zegt hij dan, hardop, in een restaurant. En dan kijkt iedereen naar jou. Kan hij ook fluisteren?', {
     'In de luxe uitvoering.': 'eindvork',
      'Hij blaast zelf.': ['eindvork', 'Kijk, dan kun je dus ook gewoon zelf blazen. Maar nee. We gaan door.'] }],
    sok: ['neutraal', 'Met een piepje? Of dat ze in de nacht naar elkaar toe kruipen? Dat laatste vind ik eng en mooi.', {
     'Kruipen.': 'eindsok',
      'Een piepje, alsjeblieft.': ['eindsok', 'Dan ligt er straks een la vol te piepen. Dat lijkt me het ergste geluid van de wereld.'] }],
    geld: ['neutraal', 'Niks, denk ik. De beste uitvindingen zijn niet eens van iemand. De knoop. De emmer. Wie heeft de emmer bedacht?', {
     'Iemand met natte handen.': 'emmer', 'Daar moet een standbeeld van komen.': 'emmer' }],
    nicht: ['blij', 'Elke familie heeft er een. Zij maakt ook altijd de printer. En niemand vraagt ooit of ze daar zin in heeft.', {
     'Die nicht ben ik.': 'eindnicht',
      'Op alle nichten.': ['eindnicht', 'Er is er in elke familie een. Meestal zit ze onder een bureau.'] }],
    emmer: ['neutraal', 'En de dag erna liep iedereen ermee en zei: hoe deden we dit hiervoor? En iemand zei: heel vaak lopen.', {
     'Vooruitgang.': 'eindemmer', 'Misschien ontbreekt er nu ook zoiets.': 'eindemmer' }],
    eindvork: ['blij', 'Met een klein ventilatortje in het steeltje. Ik zie het voor me. Niemand heeft het nodig en iedereen wil het.',
      { weerzien: 'Ik heb mijn tong gebrand, gisteren. En weet je wat ik dacht? Die vork had er allang moeten zijn.' }],
    eindsok: ['blij', 'Ik slaap vannacht met mijn kastdeur dicht. Voor het geval jij het écht gaat maken.',
      { weerzien: 'Sokken nog steeds alleen? De mijne ook. Ze hebben elkaar nog niet gevonden.' }],
    eindnicht: ['blij', 'Op de nichten. En dat iemand hún printer eens komt maken.',
      { weerzien: 'Hoe gaat het met de nichten? Ik heb de mijne een taart gestuurd. Ze dacht dat mijn printer stuk was.' }],
    eindemmer: ['neutraal', 'Ja. Iets heel simpels, en dan slaan we ons straks voor ons hoofd. Als jij het bedenkt, bel me.',
      { weerzien: 'En, al iets simpels bedacht waar de wereld op wacht? Ik ook niet. Maar ik kijk wel anders naar mijn emmer.' }],
  }),
];
