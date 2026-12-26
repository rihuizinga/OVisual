import { gesprek } from "@/lib/gesprek/schrijf";

/** Wie er in de fietsenstalling werkt: je fiets zoeken, pakken en terugzetten. */
export default [
  gesprek('beheerder-stalling',
    { over: 'werk', rol: 'service', titel: 'Wat er in een fietsenstalling gebeurt', als: { plek: ['stalling'] } }, {
    begin: ['neutraal', 'Zachte band, natte kont of liefdesverdriet? Andere smaken krijg ik hier niet binnen.', {
     'Zachte band.': 'band', 'Liefdesverdriet?': 'liefde', 'Ik kijk alleen even rond.': 'rond' }],
    band: ['blij', 'De pomp ligt achter, bij mij. Hij bijt. Je moet hem eerst een tik geven en daarna aardig doen. Andersom werkt niet.', {
     'Wie heeft dat ontdekt?': 'pomp', 'Dat heb ik met mensen ook.': ['liefde', 'Ja hè. Die krijg ik hier ook. Zonder band.'] }],
    pomp: ['blij',
      'Een jongen van acht. Zijn vader stond al een tijd te vloeken, en hij gaf dat ding een tik. Pssst. En toen zei hij: sorry, pomp.', {
     'Die jongen komt er wel.': 'eindpomp', 'En zijn vader?': 'eindvader' }],
    liefde: ['neutraal',
      'Ze komen op de rand van dat rek zitten. Niemand kijkt in een fietsenstalling of je huilt. En je hebt meteen een smoes.', {
     'Wat voor smoes?': 'smoes', 'Wat zeg jij dan?': 'zeg' }],
    smoes: ['neutraal', 'De ketting. Zwarte vingers, rode ogen, dat past bij elkaar. Ik geef een doekje en ik vraag nergens naar.', {
     'Dat is precies goed.': 'einddoek', 'En als het echt de ketting is?': 'eindketting' }],
    zeg: ['neutraal', 'Ik ga in de buurt zitten en plak een band. Die is niet lek. Maar dan is er iemand, en toch kijkt er niemand.', {
     'Hoeveel hele banden heb je al geplakt?': 'eindband', 'Heeft iemand het ooit gemerkt?': 'gemerkt' }],
    gemerkt: ['blij', 'Eén meisje. Ze zei: u plakt een band die niet lek is. Ik zei: nóg niet. Toen moest ze lachen, met haar neus vol.', {
     'Nóg niet. Die is goed.': 'eindnog', 'Kwam ze nog eens terug?': 'eindterug' }],
    rond: ['blij',
      'Mag ook. Het is hier net een hotel, alleen komt er niemand voor het ontbijt. Die groene is al drie weken niet van zijn kamer af.', {
     'Weet je van wie hij is?': 'wie', 'Heb je een lieveling?': 'lieveling' }],
    wie: ['neutraal', 'Nee, en ik word er onrustig van. Ik heb er een briefje aan gehangen: gaat het?',
      'Gisteren hing er een ander briefje. Er stond: bijna.', { 'Bijna!': 'eindbijna', 'Dat is een eerlijk antwoord.': 'eindeerlijk' }],
    lieveling: ['blij', 'Die met twee kinderzitjes. De kinderen passen er allang niet meer in, maar ze haalt ze er niet af.',
      'Voor de boodschappen, zegt ze.', { 'Voor de boodschappen, ja ja.': 'eindzitje', 'Krijgen die een gordeltje om?': 'eindgordel' }],
    eindpomp: ['blij', 'Hij wilde hier later werken. Ik heb hem een reflector gegeven. Als voorschot.',
      { weerzien: 'De jongen van de pomp was er weer. Hij had zijn hele klas bij zich. Iedereen heeft sorry gezegd.' }],
    eindvader: ['blij', 'Die gaf de pomp een hand. Echt waar. Zo nederig zie je ze niet vaak, met een natte broek.',
      { weerzien: 'Er hangt nu een bordje bij de pomp: eerst tikken, dan aardig doen. Er staan mensen naar te kijken, dat is prachtig.' }],
    einddoek: ['neutraal', 'Ik koop ze per vijftig. Mijn vrouw denkt dat ik veel knoei.',
      { weerzien: 'Heb je een doekje nodig? Nee? Goed zo. Dan is het gewoon een gezellige dag.' }],
    eindketting: ['blij', 'Dan ben ik hartstikke lief geweest voor een ketting. Die heeft ook gevoel. Kom op.',
      { weerzien: 'Ik had vandaag drie kettingen. Echte. Geen traan gezien. Het was bijna saai.' }],
    eindband: ['blij', 'Aan de voorkant van mijn eigen fiets zit inmiddels meer pleister dan band. Rijdt heerlijk. Heel zacht.',
      { weerzien: 'Ik heb een nieuwe voorband gekocht. Kan ik weer van voren af aan beginnen.' }],
    eindnog: ['blij', 'Ze zei: dan wacht ik wel even mee. Toen hebben we samen naar een hele band zitten kijken. Tot het over was.',
      { weerzien: 'Dat meisje fietst nu met iemand die ook erg lacht. Ze belde naar me. Met de fietsbel, bedoel ik.' }],
    eindterug: ['blij', 'Een half jaar later. Met een echte lekke band. Ze zei: nu mag je. Het was een eer.',
      { weerzien: 'Er zat weer iemand op de rand van het rek. Ik heb mijn plakspullen gepakt. Zo gaat dat.' }],
    eindbijna: ['blij',
      'Sindsdien kijk ik elke ochtend of hij weg is. En dan ben ik blij dat hij er nog staat, want dan weet ik nog even niks.',
      { weerzien: 'De groene is opgehaald! Er lag een briefje op zijn plek. Er stond: ja.' }],
    eindeerlijk: ['neutraal', "Dat vond ik ook. Bijna. Ik heb eronder geschreven: neem de tijd. Meer past er niet op zo'n kaartje.",
      { weerzien: 'De groene staat er nog. Hij heeft nu een zadelhoesje op. Van mij. Tegen de regen, voor als het zover is.' }],
    eindzitje: ['neutraal', 'Ik heb haar een keer zien fietsen met een brood in elk zitje. Ze keek steeds even achterom. Uit gewoonte.',
      { weerzien: 'Haar jongste is laatst meegefietst. Vijftien. Hij heeft het geprobeerd, dat zitje. Het zat klem. Zij straalde.' }],
    eindgordel: ['blij', 'Het brood wel! Ik heb het gezien. De melk moest los, die was groot genoeg.',
      { weerzien: 'Er zat een bloemkool in dat voorste zitje. Met een mutsje op. Ik heb gezwaaid. Naar de bloemkool.' }],
  }),

  gesprek('fiets-terugdenken', { over: 'werk', rol: 'service', titel: 'Je fiets vinden met je ogen dicht', als: { plek: ['stalling'] } }, {
    begin: ['neutraal', 'Je zoekt. Dat zie ik aan de hals. Mensen die zoeken, worden vanboven langer.', {
     'Ik weet niet meer waar hij staat.': 'waar', 'Ik vind hem wel.': 'wel', 'Doe jij dit de hele dag?': 'dag' }],
    waar: ['blij', 'Rustig. Niet lopen. Ogen dicht. Waar dacht je aan, toen je hem neerzette?', {
     'Aan mijn trein.': 'trein', 'Aan eten.': 'eten', 'Werkt dat echt?': 'werkt' }],
    wel: ['neutraal', 'Dat hoor ik vaak, en meestal klopt het ook. Na drie rondjes. Ik heb een keer iemand vijf keer gedag gezegd.', {
     'Dan vraag ik het toch maar.': 'waar', 'Wie was dat, met die vijf keer?': 'vijf' }],
    dag: ['blij',
      'Ja, en ik heb er een methode voor. Niet kijken naar fietsen. Kijken naar mensen. De fiets weet namelijk precies waar hij staat.', {
     'Hoe gaat die methode?': 'waar', 'Lukt het altijd?': 'werkt' }],
    trein: ['neutraal', 'Dan had je haast. Haast zet hem in het eerste gat, dicht bij de trap, een beetje scheef.',
      'Kijk daar maar eens. En laag, niet hoog.', { 'Waarom niet hoog?': 'hoog', 'Daar! Scheef! Dat is hem!': 'eindscheef' }],
    eten: ['blij', 'Dan liep je langzaam. Dan staat hij achteraan, netjes, want je was al aan het bedenken wat je ging nemen. Wat was het?',
      { 'Patat.': 'eindpatat', 'Iets gezonds.': 'eindgezond' }],
    werkt: ['neutraal',
      'Bij negen van de tien. En die tiende was lopend gekomen. Die heeft hier een uur gezocht naar iets wat thuis stond.', {
     'O. Nu ga ik twijfelen.': 'eindlopend', 'Vijf rondjes en dan lopend gekomen?': 'vijf' }],
    vijf: ['neutraal', 'Een vrouw in een groene jas. Bij de vijfde keer bleef ze staan.',
      'Ze zei: ik zoek hem eigenlijk niet meer. Het is hier gewoon zo rustig.', {
     'Wat heb je toen gezegd?': 'gezegd', 'Dat snap ik wel.': 'eindrustig' }],
    hoog: ['blij',
      'Wie haast heeft, tilt niet. Boven staan alleen de fietsen van mensen die op vakantie gaan. En van één jongen die wil opscheppen.', {
     'Ik ben die jongen.': 'eindjongen', 'Dan zoek ik onderin.': 'eindonder' }],
    gezegd: ['neutraal', 'Dat rij zes het stilst is. Daar is ze even gaan staan. En toen ze wegging, zei ze: gevonden.', {
     'Haar fiets?': 'eindgevonden', 'Mooi. Rij zes dus.': 'eindrustig' }],
    eindscheef: ['blij', 'Ha! Alweer eentje! Vandaag de elfde. Ik zeg altijd: je bent hem niet kwijt, jullie zijn alleen even uit elkaar.',
      { weerzien: 'Zoeken of brengen? Brengen! Denk dan even ergens aan. Iets moois. Dan vind je hem zo terug.' }],
    eindpatat: ['blij', 'Dan achterin, links. Mensen met patat in hun hoofd gaan altijd naar links. Vraag me niet waarom.',
      { weerzien: 'Stond hij links? Natuurlijk stond hij links. Ik heb er intussen nog drie gehad. Allemaal met mayonaise.' }],
    eindgezond: ['neutraal', 'Hm. Je zegt het, maar je knipperde. Dan zoeken we gewoon bij de patat.',
      { weerzien: 'Het was geen salade, hè, die keer? Je fiets stond links. Dat zegt genoeg.' }],
    eindlopend: ['blij', 'Voel eens in je zak. Zit er een fietssleutel in? Ja? Dan is er hoop. Nee? Dan heb je lekker gewandeld.',
      { weerzien: 'En, ben je vandaag wél met de fiets? Zeker weten? Zit er een broekspijp vol vet? Dan geloof ik je.' }],
    eindrustig: ['neutraal', 'Je mag hier best even staan, hoor. Zonder fiets. Ik vraag nooit iemand waarom.',
      { weerzien: 'Rij zes is vrij. Gewoon om te staan. Ik doe daar het licht altijd als laatste uit.' }],
    eindjongen: ['verbaasd', 'Jij? … Goed. Doe hem dan maar eens in één keer naar beneden. Ik kijk. Heel nonchalant.',
      { weerzien: 'Daar is mijn hoogspringer. Weer bovenin? Ik heb een plekje vrijgehouden. Voor de show.' }],
    eindonder: ['neutraal',
      'Onderin, bij de trap, een beetje scheef. En als het hem niet is, dan leer je in elk geval nieuwe fietsen kennen.',
      { weerzien: 'Gevonden toen? Ja, je hals is weer normaal. Dat zag ik meteen.' }],
    eindgevonden: ['neutraal', 'Ze had geen fiets bij zich. Ze liep zo de trap op. Maar heel anders dan ze naar beneden was gekomen.',
      { weerzien: 'De vrouw met de groene jas was er. Ze had vandaag wel een fiets. Ze stond er heel trots naast.' }],
  }),

  gesprek('straatnamen-in-de-stalling',
    { over: 'grappig', rol: 'service', titel: 'Een adres voor je fiets', als: { plek: ['stalling'] } }, {
    begin: ['blij', 'Wacht! Voordat je wegloopt. Zeg eens hardop waar hij staat. Dan onthoud je het.', {
     'Ergens daar.': 'ergens', 'Naast een rode fiets.': 'rood', 'Is dat nodig?': 'nodig' }],
    ergens: ['verdrietig', 'Ergens daar. Weet je hoe groot Ergens Daar is? Daar staan er honderden. Sommige al sinds de zomer.', {
     'Hoe moet het dan?': 'hoe', 'Ik onthoud altijd alles.': 'nodig' }],
    rood: ['blij', 'Ha! De rode! Die gaat om vijf uur naar huis. Dan staat er straks een groene, en dan staan wij samen te zoeken.', {
     'Wat moet ik dan onthouden?': 'hoe', 'Ken jij alle fietsen?': 'ken' }],
    nodig: ['neutraal', 'Voor jou nu niet. Voor jou van vanavond wel. Die is moe en die vertrouwt op jou.', {
     'Zo had ik het nog niet bekeken.': 'hoe', 'Die van vanavond redt zich wel.': 'vanavond' }],
    hoe: ['neutraal', 'Ik heb alle rijen een naam gegeven. Dit is de Koekstraat.',
      'Daarachter ligt de Tante Annielaan. Jij staat nu op het Pannenkoekplein.', {
     'Waarom Tante Annie?': 'annie', 'Welke straat is de beste?': 'beste' }],
    ken: ['neutraal', 'Van gezicht. Die met dat krat is van een jongen die elke dag een andere hoed op heeft.',
      'En die daar kraakt zo mooi, die hoor je al van boven.', {
     'Kraakt mijn fiets ook?': 'kraak', "Zo'n stalling is net een dorp.": 'hoe' }],
    vanavond: ['blij',
      'Dat zeggen ze altijd. En dan staat hij hier om elf uur te bellen, met een fietsbel, in de hoop dat er een antwoordt.', {
     'Dat heeft iemand echt gedaan?': 'bel', 'Goed. Geef me een adres.': 'hoe' }],
    annie: ['neutraal', 'Omdat hij zo lang is en er nooit een eind aan komt. Zo praatte zij. Een schat.',
      'Je ging met één vraag naar binnen en het was donker als je buitenkwam.', {
     'Weet ze dat ze een laan heeft?': 'eindannie', 'Dan sta ik daar graag.': 'eindlaan' }],
    beste: ['blij', 'De Koekstraat. Dicht bij de trap, droog, nette buren. Er is een wachtlijst. Nee hoor. Of toch. Ik kan je erop zetten.',
      { 'Zet me erop.': 'eindlijst', 'Ik ben meer een Pannenkoekplein.': 'eindplein' }],
    kraak: ['neutraal', 'Een beetje, bij het duwen. In mineur. Ik zou er niks aan doen, dan herken ik je.', {
     'Dat is het liefste wat iemand over hem zei.': 'eindlief', 'Dan ga ik hem toch smeren.': 'eindsmeer' }],
    bel: ['blij',
      'En er antwoordde er een! Aan de andere kant stond nóg iemand te zoeken. Tring. Tring-tring. Zo zijn ze naar elkaar toe gelopen.', {
     'En hun fietsen?': 'eindnaast', 'Dat verzin je.': 'eindverzin' }],
    eindannie: ['neutraal', 'Ze is er niet meer. Maar er staan daar elke dag vijftig fietsen, dus ze heeft aanspraak genoeg.',
      { weerzien: 'Naar de Tante Annielaan? Neem de tijd. Ze laat je niet zomaar gaan.' }],
    eindlaan: ['blij', 'Helemaal aan het eind is altijd plek. Doe haar de groeten. En zeg dat je zo weer weg moet, dat zei ik ook altijd.',
      { weerzien: 'Tante Annielaan, achteraan. Zie je? Ik weet het nog. En jij ook, want je liep er zo naartoe.' }],
    eindlijst: ['blij', 'Je bent nummer vier. De vorige nummer één wacht al sinds maart. Hij is er heel gelukkig mee, dat wachten.',
      { weerzien: 'Je bent nummer drie geworden! Er is iemand verhuisd. Naar een garage. Heel verdrietig, heel fijn voor jou.' }],
    eindplein: ['blij', 'Dan ben jij van de gezellige kant. Veel kinderzitjes, af en toe een belletje. Welkom in de buurt.',
      { weerzien: 'Alles rustig op het Pannenkoekplein. Er is een bakfiets bij gekomen. De buurt moet nog even wennen.' }],
    eindlief: ['verbaasd', 'Dan wordt er te weinig tegen hem gezegd. Doe het zelf ook eens. Bij het afstappen. Het kost niks.',
      { weerzien: 'Ik hoorde je al aankomen. In mineur. Dag, fiets. Dag, jij.' }],
    eindsmeer: ['verdrietig', 'Dan wordt hij stil. Dan is hij net als de anderen. … Nee, je hebt gelijk. Het is beter voor de ketting.',
      { weerzien: 'Ik schrok van je! Je bent gesmeerd! Ik heb je helemaal niet horen komen. Zeg voortaan zelf even iets.' }],
    eindnaast: ['blij', 'Naast elkaar! De hele tijd! Ik heb het zelf gezien. Daarom heet dat stukje nu het Belpad.',
      { weerzien: 'Die twee van het Belpad komen nu samen. Op één fiets. De andere staat hier nog. Ik let erop.' }],
    eindverzin: ['blij', 'Eén stukje. Raad maar welk. Tip: niet het stukje met de bel.',
      { weerzien: 'Weet je al welk stukje ik verzonnen had? Nee? Ik ben het zelf ook een beetje kwijt.' }],
  }),

  gesprek('avond-in-de-stalling',
    { over: 'werk', rol: 'service', titel: 'De laatste fietsen van de dag', als: { plek: ['stalling'], uur: [18, 1] } }, {
    begin: ['neutraal', 'Dit is het mooiste uur. Ze worden opgehaald. Eén voor één, net als op een kinderfeestje.', {
     'En de fietsen die blijven staan?': 'blijven', 'Ik kom de mijne ook halen.': 'halen', 'Is dat niet een beetje eenzaam?': 'eenzaam' }],
    blijven: ['neutraal',
      'Die krijgen een rondje. Ik loop erlangs en ik zet de omgevallen exemplaren weer rechtop. Dan zeg ik: morgen, hoor.', {
     'Praat je tegen ze?': 'praat', 'Hoeveel vallen er om?': 'om' }],
    halen: ['blij', 'Hij heeft zich keurig gedragen. Eén keer omgevallen, maar daar hebben we het over gehad.', {
     'Wie heeft hem omgegooid?': 'om', 'Dank je voor het oppassen.': 'oppas' }],
    eenzaam: ['neutraal',
      'Nee. Overdag is het pas eenzaam. Dan rennen er duizend mensen langs. Nu zijn het er tien, maar die zeggen gedag.', {
     'Dag, dan.': 'gedag', 'Wie komt er altijd als laatste?': 'laatste' }],
    praat: ['blij',
      'Een beetje. Het begon als grap. Maar iemand die nachtdienst heeft gehad, die snapt dat. Je hoort jezelf dan tenminste nog.', {
     'Praten ze terug?': 'eindterug', 'Wie komt er als laatste?': 'laatste' }],
    om: ['neutraal', 'Als er één gaat, gaan ze allemaal. Vorige week elf op een rij. Het klonk als een keuken die van de trap valt.', {
     'En toen moest jij ze overeind zetten.': 'overeind', 'Wie deed het?': 'eindwie' }],
    oppas: ['verbaasd',
      'Dat zegt er bijna niemand. Ze zeggen: waar is hij, en dan zijn ze weg. Nu moet ik even een ander gezicht opzetten.', {
     'Dit staat je goed.': 'eindgezicht', 'Wie zegt het nog meer?': 'laatste' }],
    gedag: ['blij', 'Zie je! Zo makkelijk. Ik turf het. Jij bent vandaag nummer vierentwintig, en het is nog niet eens laat.', {
     'Wat is het record?': 'record', 'Waarom turf je dat?': 'waarom' }],
    laatste: ['neutraal',
      'Een kok. Die ruikt naar uien. Hij zet zijn hand op het zadel, heel even, en dan pas pakt hij zijn sleutel. Elke avond.', {
     'Waarom zou hij dat doen?': 'hand', 'Neemt hij weleens iets mee?': 'eindmee' }],
    overeind: ['blij',
      'Ik was net bij de eerste, toen begon er een meisje aan de andere kant. We kwamen in het midden uit. Bij nummer zes.', {
     'En wat zei je toen?': 'eindzes', 'Dat was aardig van haar.': 'eindaardig' }],
    record: ['blij', 'Negenenveertig. Op een heel warme avond, in juni. Eentje kwam terug omdat hij het vergeten was. Die telt dubbel.', {
     'Dan ga ik ook nog een keer terug.': 'einddubbel', 'Morgen vijftig.': 'eindvijftig' }],
    waarom: ['neutraal',
      'Mijn vrouw vraagt elke avond: en, hoe was het? En dan zeg ik niet: goed. Dan zeg ik: vierentwintig. Dan weet zij het.', {
     'En wat zegt zij dan?': 'eindvrouw', 'Zeg haar gedag van mij.': 'eindvrouw2' }],
    hand: ['neutraal', 'Ik heb het gevraagd. Hij zei: de hele dag moet alles snel en heet. En dit ding is altijd koud en heeft de tijd.', {
     'Dat ga ik ook doen.': 'eindhand', 'Daar kan een kok van dromen.': 'einddroom' }],
    eindterug: ['neutraal', 'Er tikt er altijd één. Bij het afkoelen, denk ik. Tik, tik. Ik zeg dan: ja, ja, ik kom zo.',
      { weerzien: 'Hoor je? Tik. Dat is die van daarnet. Hij is de hele dag al ergens mee bezig.' }],
    eindwie: ['blij', 'Een man met een vouwfiets. Een heel klein fietsje.',
      'Hij stond erbij als een kind bij een kapotte ruit. Ik kon er niet boos om worden.',
      { weerzien: 'De man met de vouwfiets loopt nu altijd met een heel grote boog om alles heen. Hij doet er twee keer zo lang over.' }],
    eindgezicht: ['blij', 'Hou op, zeg. … Kom, pak je fiets. Straks ga ik nog neuriën.',
      { weerzien: 'Kijk, ik heb hem al op. Dat gezicht. Ik hoorde je op de trap.' }],
    eindmee: ['blij',
      'Soep! In een bakje. Voor mij. Omdat ik een keer had gezegd dat ik honger had. Dat was in september. Het is er nog steeds.',
      { weerzien: 'Uiensoep vandaag. Ik heb nog een halve. Nee? Je weet niet wat je mist. Nou ja, je ruikt het.' }],
    eindzes: ['blij', 'Hoi. Heel gewoon, hoi. En zij zei: deze is van mij. Die lag dus middenin.',
      'Ze had er tien overeind gezet om bij die van haar te komen.',
      { weerzien:
        'Dat meisje van die elf fietsen heeft een belletje aan haar stuur gehangen. Zodat ik haar hoor. Tring, bij het uitgaan.' }],
    eindaardig: ['neutraal', 'Het zijn er meer dan je denkt. Je ziet ze alleen pas als er iets omvalt.',
      { weerzien: 'Er is vandaag niks omgevallen. Bijna jammer. Ik was wel benieuwd wie er zou komen.' }],
    einddubbel: ['blij', 'Doe je dat? Gewoon nog een keer die trap op en af? … Zie je, dit bedoel ik. Dit uur.',
      { weerzien: 'Daar is mijn dubbele! Ik zit op achttien. Eén keer is goed hoor. Maar ik hou je niet tegen.' }],
    eindvijftig: ['blij', 'Vijftig! Dan trakteer ik. Op gedag. Aan iedereen.',
      { weerzien: 'Drieënvijftig! Gisteren! Er kwam een heel koor hun fietsen halen. Is dat vals spelen? Ik heb ze geteld.' }],
    eindvrouw: ['neutraal', 'Ze zegt: dan was het een goeie. En dan schuift ze haar voeten onder de mijne, op de bank. Meer is het niet.',
      { weerzien: 'Eenendertig, tot nu toe. Dat worden warme voeten vanavond.' }],
    eindvrouw2: ['blij', 'Dan is het er vijfentwintig. Die laatste geef ik haar dan zelf. Daar wordt ze verlegen van, na al die tijd.',
      { weerzien: 'Je moet de groeten hebben terug. Van mijn vrouw. Zij wil nu elke dag weten of je er was.' }],
    eindhand: ['neutraal', 'Goed zo. Heel even maar. Voel je? Koud. En hij gaat nergens heen zonder jou.',
      { weerzien: 'Ik zag je hand. Op het zadel. Ik zeg niks. Er doen er al vier mee.' }],
    einddroom: ['neutraal',
      'Ja. En dan rijdt hij weg, zonder te trappen, want het loopt daar een beetje af. Dat ziet er heel mooi uit, van achteren.',
      { weerzien: 'De kok heeft morgen vrij. Hij kwam het speciaal zeggen. Zodat ik niet op hem zou wachten.' }],
  }),
];
