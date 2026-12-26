import { gesprek } from "@/lib/gesprek/schrijf";

/** Mensen die in de supermarkt op het station werken. */
export default [
  gesprek('zelfscan-truus', { over: 'werk', rol: 'supermarkt', titel: 'De stem van de zelfscan', als: { plek: ['winkel', 'hal'] } }, {
    begin: ['neutraal', 'Onbekend artikel in de tas. Met die zin begint hier elke ruzie.', {
     'Is dat mijn schuld?': 'schuld', 'Wat voor artikel dan?': 'artikel', 'Jij zegt het aardiger dan dat ding.': 'stem' }],
    schuld: ['blij', 'Nooit. Het ligt aan de tas. Dat leerde ik op dag één: geef de tas de schuld, dan heeft niemand iets gedaan.', {
     'En wat leerde je op dag twee?': 'regel', 'Arme tas.': ['stem', 'Die kan het hebben. Ik heb zelf meer met de stem te stellen.'] }],
    artikel: ['blij', 'Vandaag? Een elleboog, een natte paraplu en een baby.', {
     'Een baby?': 'baby', 'Word je daar niet gek van?': 'stem' }],
    regel: ['neutraal', 'Nooit rennen als er een lampje knippert. Dan denkt iedereen dat er iemand betrapt is.',
      'Je slentert. Alsof je toevallig van lampjes houdt.', {
     'Is er weleens iemand betrapt?': 'betrapt',
      'Heel overtuigend geslenterd.': ['stem', 'Dank je. Jaren op geoefend, onder het toeziend oor van dat apparaat.'] }],
    stem: ['neutraal', 'Maandenlang heb ik niks teruggezegd. Nu wel. Zij zegt: plaats het artikel in de tas. En ik zeg: rustig, Truus.', {
     'Truus?': 'truus', 'Luistert ze?': 'luister' }],
    truus: ['blij',
      'Een collega vond dat ze een naam moest hebben. Dan word je minder boos. En het werkt! Klanten zeggen nu: Truus heeft weer wat.', {
     'Arme Truus.': 'eindtruus', 'Zou je haar missen?': 'eindmis' }],
    baby: ['blij',
      'Zijn vader leunde ermee op de weegschaal. Dat ding riep om hulp en de baby moest lachen. Toen deed die vader het nog drie keer.', {
     'En wat kostte hij?': 'eindbaby', 'Dat zijn de goede dagen.': 'eindgoed' }],
    betrapt: ['verdrietig',
      'Een mevrouw had op ui gedrukt en het was paprika. Ze stond te trillen. Om een paprika! Ze dacht dat ze werd meegenomen.', {
     'Wat heb je gezegd?': 'eindui', 'Ui en paprika horen bij elkaar.': 'eindsoort' }],
    eindtruus: ['blij', 'Ze heeft het zwaar. Iedereen schreeuwt tegen haar, en ze zegt altijd nog fijne dag. Daar kan ik wat van leren.',
      { weerzien: 'Truus is schor vandaag. Er zit appelstroop in haar luidspreker. Vraag niet hoe.' }],
    eindmis: ['verbaasd', 'Haar? … Op zondag, thuis, bij het uitpakken. Dan is het zo stil dat ik zelf zeg: plaats het artikel in de kast.',
      { weerzien: 'Ze hebben Truus een nieuwe stem gegeven. Jonger. Ik zeg wel gedag, maar het is niet hetzelfde.' }],
    eindbaby: ['blij', 'Bijna vijf kilo, zei Truus. Er kwam geen prijs bij. Dat vond ik voor een apparaat heel goed aangevoeld.',
      { weerzien: 'Die baby loopt nu! Hij klom zelf op de weegschaal. Truus riep meteen om mij.' }],
    eindgoed: ['blij', 'Ja. Er stonden zes mensen te wachten en niemand zei er iets van. Zelfs die man met één banaan niet.',
      { weerzien: 'Vandaag was het een taart op zijn kop. Dat was geen goede dag. Wel een lekkere pauze.' }],
    eindui: ['neutraal',
      'Ik zei: gelukkig, ik dacht al, wie eet er nou zeven uien. Toen zakten haar schouders. Ze is wel een kwartier gebleven.',
      { weerzien: 'De mevrouw van de paprika houdt haar groente nu omhoog als ze me ziet. Vanaf de deur al: PAPRIKA!' }],
    eindsoort: ['blij', 'Precies! In dezelfde pan nog wel! Ik ga dat voorstellen. Eén knop: ongeveer ui.',
      { weerzien: 'Het hoofdkantoor wil geen knop die ongeveer ui heet. Ik heb het netjes gevraagd, op papier.' }],
    luister: ['neutraal', 'Voor geen cent. Maar iemand anders wel.',
      'Er kwam laatst een man elke dag één citroen kopen, en die zei altijd zachtjes: dank u wel, mevrouw.', {
     'Tegen het apparaat?': 'citroen', 'Heet ze echt Truus?': 'truus' }],
    citroen: ['neutraal',
      "Ja. Ik heb gevraagd of het ging. Hij zei: mijn vrouw had ook zo'n stem. Een beetje streng, en dan aan het eind toch vriendelijk.", {
     'Komt hij nog voor citroenen?': 'eindcitroen', 'Van wie heeft ze die naam?': 'truus' }],
    eindcitroen: ['neutraal',
      'Elke dag. Hij moet er thuis een hele berg van hebben. Ik zet hem altijd bij kassa twee. Daar praat ze het duidelijkst.',
      { weerzien: 'De man van de citroenen heeft limonade voor ons gemaakt. Een emmer vol. Eén glas heeft hij bij kassa twee gezet.' }],
  }),

  gesprek('vakkenvuller',
    { over: 'werk', rol: 'supermarkt', leeftijd: ['volwassen',
      'oud'], titel: 'Opnieuw beginnen tussen de melk', als: { plek: ['winkel', 'hal'] } }, {
    begin: ['neutraal', 'Achteraan is altijd langer houdbaar. Dat geldt voor de melk, en ik hoop ook voor mij.', {
     'Hoezo voor jou?': 'jou', 'Ik pak altijd de achterste.': 'achter', 'Werk je hier al lang?': 'lang' }],
    jou: ['blij', 'Ik ben achtenvijftig en vakkenvuller. De jongen die mij inwerkt is zestien. Hij zegt u, en daarna wat ik fout doe.', {
     'Is hij streng?': 'streng', 'Wat deed je hiervoor?': 'voor' }],
    achter: ['blij',
      'Dat hoor ik drie paden verderop! Die hele rij klettert mee naar voren. Ik zeg er niks van. Ik doe het in andere winkels ook.', {
     'Betrapt. Werk je hier al lang?': 'lang', 'Van wie moet dat dan weer recht?': ['jou', 'Van mij. En van de baas van dit pad.'] }],
    lang: ['neutraal', 'Elf weken. Hiervoor zat ik tweeëntwintig jaar op een kantoor, en toen was dat kantoor er ineens niet meer.', {
     'Wat deed je daar?': 'voor', 'En nu melk.': ['streng', 'En nu melk. En hagelslag, maar daar moet je voor doorleren.'] }],
    voor: ['neutraal', 'Ik regelde de pensioenen van andere mensen. Daar zit ergens een grap in, maar ik ben er nog niet aan toe.', {
     'Neem de tijd.': 'thuis', 'Zal ik hem maken?': ['thuis', 'Nee, hij is van mij. Ik heb hem duur betaald.'] }],
    thuis: ['verdrietig',
      "Acht maanden thuis. Honderd brieven terug met helaas erin. Toen dacht ik: ik wil werk waar je 's avonds naar kunt kijken.", {
     'En dat is dit schap.': 'schap', 'Acht maanden helaas.': 'eindhelaas' }],
    streng: ['blij',
      'Etiketten naar voren. Een schap moet eruitzien alsof er nog nooit iemand is geweest, zegt hij. Dat vond ik bijna een gedicht.', {
     "Zestien, en dan zo'n zin.": 'eindzin', "Laat eens zien, zo'n schap.": 'schap' }],
    schap: ['blij',
      'Hier. Alles recht. Over een uur is het een slagveld en dan doe ik het nog een keer. Ik heb in jaren niet zo goed geslapen.', {
     'Mag ik er één uit pakken?': 'eindpak', 'Wat zeggen ze er thuis van?': 'eindthuis' }],
    eindhelaas: ['neutraal', 'Hier heeft nog niemand dat woord gebruikt. Wel: o jee. Meestal bij de eieren. Dat vind ik een vooruitgang.',
      { weerzien: 'Er kwam nog een brief met helaas. Ik las hem in de pauze, met een broodje. Hij deed niks meer.' }],
    eindzin: ['blij', 'Ik heb hem gevraagd of hij schrijft. Hij zei: nee, ik voetbal. Maar hij keek wel even naar de hagelslag.',
      { weerzien: 'Mijn baas van zestien moest naar zijn examenfeest. Ik heb zijn pad gedaan. Hij kwam controleren, in pak.' }],
    eindpak: ['neutraal', 'Pak maar. Ik kijk even de andere kant op. … Ging het? Nu ben jij de eerste die er geweest is.',
      { weerzien: 'Van dat gat dat jij maakte is niks meer te zien. Nou ja. Ik weet nog precies waar het was.' }],
    eindthuis: ['blij', 'Mijn vrouw zegt dat ik ook onze voorraadkast doe. In mijn slaap. Alle blikken kijken je aan.',
      { weerzien: 'Ik heb een vast contract! En mijn vrouw heeft één blik omgedraaid, om te zien hoe lang ik het volhield. Vier tellen.' }],
  }),

  gesprek('laatste-brood',
    { over: 'dagelijks', rol: 'supermarkt', titel: 'Vier broden voor sluitingstijd', als: { plek: ['winkel', 'hal'], uur: [18, 22] } }, {
    begin: ['neutraal', 'Nog vier broden. Wijs er een aan, dan zeg ik wie hem anders krijgt.', {
     'Die ronde.': 'rond', 'Wie krijgt ze allemaal?': 'wie', 'Ik hoef geen brood.': 'geen' }],
    rond: ['blij', 'Die gaat naar mijn moeder. Voor de vogels, zegt ze. Ik heb alleen nog nooit een vogel met boter en kaas gezien.', {
     'En wat zegt ze als je komt?': 'moeder',
      'Dan laat ik hem liggen.': ['moeder', 'Netjes. Ze zal niet weten hoe dicht het erbij was.'] }],
    wie: ['neutraal', 'De ronde is voor mijn moeder, de lange voor mijn buurjongen. En die twee gewone haalt Roel op, voor de buurtkeuken.',
      { 'Wie is Roel?': 'roel', 'Die buurjongen koopt zelf geen brood?': 'buur' }],
    geen: ['blij', 'Dat zeg je nu. Straks sta je thuis voor een lege trommel, en dan denk je: er was iemand die het me nog vroeg.', {
     'Goed dan. Wie krijgt ze anders?': 'wie', 'Geef me die ronde maar.': 'rond' }],
    moeder: ['blij',
      'Dat ik er mager uitzie. En dan smeert ze twee boterhammen voor mij, van het brood dat ik net voor haar heb meegebracht.', {
     'En jij eet ze op.': 'eindboter', 'Dan is het brood gewoon jouw smoes.': 'eindsmoes' }],
    roel: ['blij', 'Met de bakfiets, door weer en wind. Hij zegt elke avond: is dit alles? Ook als het er dertig zijn.', {
     'Een optimist.': 'eindroel', 'En als er een keer niks over is?': 'nul' }],
    nul: ['neutraal', 'Dan koop ik er twee. Zelf. Roel weet dat niet. Die denkt dat ik gewoon heel slecht kan bestellen.', {
     'Ik zeg niks.': 'eindniks', 'En je baas?': 'eindbaas' }],
    buur: ['neutraal', 'Negentien, net op kamers. Hij eet zijn brood staand, boven de gootsteen.',
      'Ik heb hem een bord gegeven. Dat staat nu onder een plant.', {
     'Je hebt het geprobeerd.': 'eindbord', 'Heeft hij weleens iets teruggegeven?': 'eindterug' }],
    eindboter: ['blij', 'Met de korst. Ik ben vijfenveertig en ze kijkt nog of de korst op is.',
      { weerzien: 'Mijn moeder heeft echt vogels nu. Twee mussen. Ze zegt tegen ze dat ze er mager uitzien.' }],
    eindsmoes: ['verbaasd', '… Zou zij dat ook weten? Dan staan we daar elke avond allebei te doen of het om brood gaat.',
      { weerzien: 'Ik kwam een keer zonder brood. Ze keek niet eens naar mijn handen. Ze had al gedekt.' }],
    eindroel: ['blij', 'En daarna bedankt hij je alsof je ze zelf gebakken hebt. Ik ga altijd een beetje rechter op naar huis.',
      { weerzien: 'Roel had een lekke band. Toen zijn we lopend gegaan, met broden onder onze armen. Net een optocht.' }],
    eindniks: ['blij', 'Fijn. En als je hem tegenkomt: ik ben hopeloos in bestellen. Echt een ramp. Zeg dat maar.',
      { weerzien: 'Roel vroeg of ik een cursus bestellen wilde. Hij had er een gevonden. Voor mij. Ik kon wel door de grond.' }],
    eindbaas: ['blij', 'Die ziet twee broden op mijn bonnetje, elke keer als het rek leeg is.',
      'Vorige week lagen er ineens twee opzij. Met een stickertje.',
      { weerzien: 'Mijn baas en ik kopen er nu om de beurt twee. We hebben het er nooit over gehad.' }],
    eindbord: ['neutraal', 'Hij zei dat het een mooi bord was. Dat is ook zo. De plant doet het geweldig.',
      { weerzien: 'Hij heeft een meisje op bezoek gehad. Het bord was even terug. De plant stond in de gootsteen.' }],
    eindterug: ['blij', 'Mijn telefoon gemaakt. En hij zet mijn vuilnis buiten, zonder iets te zeggen. Dus wie helpt hier wie.',
      { weerzien: 'De buurjongen heeft gebakken! Zelf! Het was zo hard dat ik het onder de deur heb gezet. Hij zag het. Hij lachte.' }],
  }),

  gesprek('bijbaan-kassa',
    { over: 'dagelijks', rol: 'supermarkt', leeftijd: ['jong'], titel: 'Een bijbaan op het station', als: { plek: ['winkel', 'hal'] } }, {
    begin: ['neutraal', 'Bonnetje? O nee, je hebt niks gekocht. Sorry. Ik zeg het nu ook al tegen mijn ouders.', {
     'Werk je hier al lang?': 'lang', 'Doe maar, een bonnetje.': 'bon' }],
    bon: ['blij', 'Alsjeblieft. Eén gesprek, nul euro. Bewaren, hoor, anders kun je hem niet ruilen.', {
     'Tegen wat voor gesprek?': 'ruil', 'Hoe lang sta je hier al?': 'lang' }],
    lang: ['neutraal', 'Zeven weken. Op dag één heb ik een heel rek laten vallen. Dat zoemt nog na. Ze noemen me hier Domino.', {
     'Dat is best een coole naam.': 'naam', 'Waar spaar je voor?': 'sparen' }],
    ruil: ['blij', 'Eentje met een baas. Dan mag jij zeggen dat je echt te laat was vanwege een geit.', {
     'Is dat jouw smoes geweest?': 'geit', 'Ben je vaak te laat?': 'geit' }],
    naam: ['verbaasd', 'Vind je? Ik baalde. Maar als jij het zegt, klinkt het als iemand met een leren jas.', {
     'Zeg hem eens hardop.': 'einddomino', 'Waar werk je voor?': 'sparen' }],
    geit: ['neutraal', 'Waargebeurd. Hij stond op het fietspad en hij ging niet weg.',
      'En mijn chef zei: nieuwe smoes, tien punten. Hij gelooft me nog steeds niet.', {
     'Heb je geen foto?': 'eindfoto', 'Een baan vol verhalen.': 'sparen' }],
    sparen: ['neutraal', 'Rijlessen, zeg ik tegen iedereen. Maar eigenlijk voor een kaartje naar mijn vader. Hij woont in Lissabon.', {
     'Weet hij dat?': 'vader', 'Waarom zeg je rijlessen?': 'waarom' }],
    waarom: ['verdrietig', 'Omdat mensen dan niks meer vragen. Bij rijlessen zeggen ze: succes. Bij vader zeggen ze: o.', {
     'O.': 'eindo', 'Hoeveel moet je nog?': 'vader' }],
    vader: ['blij', 'Nog drie zaterdagen. Hij weet het niet. Ik ga gewoon aanbellen en zeggen: wilt u het bonnetje erbij?', {
     'Hij lacht of hij huilt.': 'eindbeide', 'Neem een extra rek mee.': 'eindrek' }],
    einddomino: ['blij', 'Domino. … Dómino. Oké. Ja. Ik ga anders lopen vandaag.',
      { weerzien: 'Domino, aangenaam. Ik heb er een naambordje van gemaakt. De chef heeft het nog niet gezien.' }],
    eindfoto: ['verbaasd', 'Jawel! Maar daar staat hij weg te kijken, dus hij kan ook een hond zijn. Ik had geen tijd om hem te vragen.',
      { weerzien: 'De chef kwam te laat. Weet je waarom? De geit. Ik kreeg tien punten én excuses.' }],
    eindo: ['blij', 'Haha. Nee, dat was een goeie. Dat was een goede o. De meeste zijn veel hoger.',
      { weerzien: 'Hé, jij van die goede o! Nog één zaterdag. Ik tel het af op de binnenkant van de kast.' }],
    eindbeide: ['neutraal', 'Allebei, denk ik. Dat heb ik van hem. O jee, daar gaat mijn stem al. Ik ga vakken vullen.',
      { weerzien: 'Hij deed open in zijn badjas. En hij zei: ja graag, het bonnetje. Meteen! Hij hád me gewoon door.' }],
    eindrek: ['blij', 'Dan zeker weten herkent hij me. Vroeger thuis was het de boekenkast.',
      { weerzien: 'Lissabon was geweldig. Niks omgegooid. Eén stoel. En dat was zijn eigen schuld, vindt hij ook.' }],
  }),
];
