import { gesprek } from '@/lib/gesprek/schrijf';

/** Weer, vertraging en drukte: alleen als het op dit moment echt zo is. */
export default [
  gesprek('trampoline-storm', { over: 'weer', titel: 'De trampoline is weg', als: { weer: ['storm'], plek: ['perron', 'buiten'] } }, {
    begin: ['verbaasd', 'Als je een trampoline ziet: hij is van mij.', { 'Een trampoline?': 'tramp', 'Zien? Waar dan?': 'waar' }],
    tramp: ['verbaasd', 'Drie meter doorsnee. Met net. Ik had hem vastgezet met haringen en toen zei de wind: leuk geprobeerd.', {
     'Heb je hem zien gaan?': 'zien', 'Is er iemand geraakt?': 'geraakt' }],
    waar: ['neutraal',
      'In de lucht, het laatst. Richting het dorp. De buurman volgt hem per telefoon, maar hij blijft lachen dus ik versta de helft.', {
     'Hoe groot is dat ding?': 'tramp', 'Dat is ook wel een beetje…': 'lach' }],
    zien: ['neutraal',
      'Vanuit de keuken. Hij ging eerst rechtop staan. Heel rustig. Alsof hij nog even omkeek. En toen rolde hij door de heg.', {
     'Een waardig vertrek.': 'lach', 'En de heg?': 'heg' }],
    geraakt: ['neutraal', 'Nee, gelukkig. Dat was het eerste wat ik ging bellen. Alle buren binnen, alle honden binnen. Eén kip is boos.', {
     'Dan mag je nu lachen.': 'lach', 'Wat zegt de kip?': 'eindkip' }],
    lach: ['blij', '… Ja. Ja, vooruit. Mijn dochter stond op de bank te juichen.',
      'HIJ VLIEGT! Dat ding heeft in twee jaar niet zoveel plezier gegeven.', { 'Koop je een nieuwe?': 'nieuw', 'En de heg?': 'heg' }],
    heg: ['neutraal', 'Daar zit nu een gat in. Rond. En erachter staat mijn buurvrouw, die ik in vier jaar alleen heb gehoord.',
      'Ze zwaaide met een koffiekan.', { 'Laat dat gat zitten.': 'eindgat', 'Heb je koffie gehad?': 'eindkoffie' }],
    nieuw: ['neutraal', 'Zij wil een vlieger. Dat vind ik eigenlijk heel verstandig. Dan hoort het er tenminste bij.', {
     'Met een heel dik touw.': 'eindtouw', 'Blijf vandaag maar binnen.': 'eindbinnen' }],
    eindkip: ['blij', 'Die zit in de wasmand en komt er niet uit. Ze heeft gelijk. Ga jij ook maar ergens in zitten.',
      { weerzien: 'De kip legt weer! Het eerste ei was heel klein en een beetje scheef. Van de schrik.' }],
    eindgat: ['neutraal', 'Dat zei zij ook. Precies dat. Dan zet ik er een poortje in, als het weer stil is.',
      { weerzien: 'Het poortje zit erin. Het piept. Dan weet ik dat ze komt. Beste storm die ik ooit heb gehad.' }],
    eindkoffie: ['blij', 'Nog niet. Ik moest achter een trampoline aan. Ik zei: straks! Tegen een gat in de heg.',
      { weerzien:
        'Ik heb die koffie gehad. En de trampoline is terecht. Hij stond bij een school. Ze hadden de bel al twee keer moeten luiden.' }],
    eindtouw: ['blij', 'En ik aan het andere eind, met zware schoenen aan. Kom. Hou je jas vast, daar komt er weer een.',
      { weerzien: 'De vlieger hangt in een boom. Van de buurvrouw. Maar je hebt mij niet horen klagen.' }],
    eindbinnen: ['neutraal', 'Jij ook. En niet onder een boom gaan staan met je goede manieren.',
      { weerzien: 'Alles staat weer stil. Raar hoor. Ik kijk nog steeds omhoog als ik een schaduw zie.' }],
  }),

  gesprek('boer-en-regen',
    { over: 'weer', titel: 'Eindelijk regen', leeftijd: ['volwassen',
      'oud'], als: { weer: ['regen'], maand: [4, 9], plek: ['perron', 'buiten'] } }, {
    begin: ['blij', 'Kijk dan! Kijk nou toch! Recht naar beneden en niet te hard. Precies zoals je het zou bestellen.', {
     'Jij bent de enige die blij is.': 'blij', 'Heb je hem besteld?': 'besteld' }],
    besteld: ['blij', 'Al weken! Ik sta elke avond in de deur te kijken als een kind voor een etalage. Ik heb aardappels.', {
     'In de tuin?': 'blij', 'En die hebben dorst.': 'dorst' }],
    blij: ['neutraal',
      "Iedereen trekt zo'n gezicht. En ik snap het, je haar en je schoenen. Maar ik heb twintig hectare die nu ligt te drinken.", {
     'Je bent boer.': 'dorst', 'Hoor je dat, dat drinken?': 'hoor' }],
    dorst: ['neutraal',
      "Je wordt er niet beter op, als het droog blijft. Ik liep 's nachts door de gang. Mijn vrouw zei: ga dan ook gewoon regenen, joh.", {
     'Hoe ging het met haar?': 'vrouw', 'Dat je daar niks aan kunt doen.': 'niks' }],
    hoor: ['blij',
      "Ja! Als je stil bent. Zo'n zacht getik en eronder iets wat zucht. Mijn vader zei: dat is geld. Ik vind het gewoon mooi.", {
     'Doet je vader nog mee?': 'vader', 'Laten we even luisteren.': 'eindluister' }],
    niks: ['verdrietig', 'Dat is het. Je kunt alles goed doen. En dan nog. Er is geen baas om op te bellen.', {
     'Hoe hou je dat vol?': 'vader', 'En vandaag dus wel.': 'eindwel' }],
    vrouw: ['blij', 'Die belde net. Ze zei niks, ze hield de telefoon uit het raam.',
      'Tik tik tik. Vierendertig jaar getrouwd en dit is het romantischste ooit.', {
     'Bewaar dat bericht.': 'eindbericht', 'Ga naar huis, jij.': 'eindhuis' }],
    vader: ['neutraal', 'Negentig. Hij zit voor het raam en hij telt de millimeters uit zijn hoofd.',
      'Hij zit er nooit meer dan één naast. Ik heb een meter, ik controleer hem.', {
     'Zeg je dat hij goed zit?': 'eindmeter', 'Dan ga jij straks kijken.': 'eindhuis' }],
    eindluister: ['neutraal', '… … Ja. Zo. Dank je. De meeste mensen gaan dan toch praten.',
      { weerzien: 'Hé, jij die kon luisteren. De aardappels zijn eruit. Goeie. Een beetje klein, maar goeie.' }],
    eindwel: ['blij', 'Vandaag wel! Ik ga eronder staan. Zonder pet. Let maar niet op mij.',
      { weerzien: 'Ik was verkouden, van dat staan zonder pet. Een week. Het was het waard, elke nies.' }],
    eindbericht: ['neutraal', 'Achttien seconden. Ik heb hem al vier keer afgeluisterd. In een trein vol natte mensen die zuchten.',
      { weerzien: "Het is weer droog. Dan draai ik dat berichtje maar, 's avonds. Achttien seconden regen." }],
    eindhuis: ['blij', 'Dat is het hem. Ik moest vandaag naar een vergadering. Over droogte.',
      { weerzien: 'Het regent niet, ik weet het. Maar mijn knie zegt donderdag. En die knie is beter dan het journaal.' }],
    eindmeter: ['neutraal', 'Nee. Ik zeg: bijna, pa. Anders wordt hij onuitstaanbaar. En hij weet het natuurlijk toch.',
      { weerzien: 'Mijn vader had elf en het was elf. Precies. Ik heb het hem voor één keer gezegd. Hij heeft er een week op geteerd.' }],
  }),

  gesprek('ijstaart-hitte',
    { over: 'weer', titel: 'Een ijstaart tegen de klok', leeftijd: ['jong', 'volwassen'], als: { weer: ['warm'], heeft: 'tas' } }, {
    begin: ['verbaasd', 'Vraag niks over deze tas. Elke seconde telt en ik hoor het druppelen.', {
     'Is dat ijs?': 'ijs', 'Ik vraag niks.': 'niks', 'Ik ruik framboos.': 'roze' }],
    niks: ['blij', 'Goed zo. … Oké, ik wil het toch vertellen. Het is een ijstaart. Drie lagen. Ik ben niet goed bij mijn hoofd.', {
     'Voor wie?': 'wie', 'Met dit weer?': 'ijs' }],
    ijs: ['neutraal', 'Een ijstaart. Het is {temperatuur} graden.',
      'Ik heb hem ingepakt in twee winterjassen. Mensen kijken naar mij alsof ík het koud heb.', {
     'Voor wie is hij?': 'wie', 'Hoe lang heb je nog?': 'lang' }],
    roze: ['verbaasd', 'Dat is de framboos! Die ging er als eerste vandoor! De bovenste laag, altijd de zwakste.', {
     'Voor wie is hij?': 'wie', 'Hou die tas rechtop.': 'lang' }],
    lang: ['neutraal', 'Volgens de ijsman een uur. Maar de ijsman stond in een vriescel toen hij dat zei. Dat is geen eerlijke meting.', {
     'Loop dan in de schaduw.': 'schaduw', 'Wat als het soep is?': 'soep' }],
    wie: ['neutraal', 'Voor mijn huisgenoot. Hij mocht vandaag naar huis, uit het ziekenhuis.',
      'En hij zei al drie weken maar één ding: ik wil iets kouds.', {
     'Dan moet hij het halen!': 'schaduw', 'Hoe gaat het met hem?': 'gaat' }],
    gaat: ['verdrietig',
      'Beter. Hij is heel dun. Ik herkende zijn jas en toen pas hem. Dus nu wil ik dat hij taart eet. Alle drie de lagen.', {
     'En als hij gesmolten is?': 'soep', 'Dan opschieten.': 'schaduw' }],
    schaduw: ['neutraal',
      'Van boom naar boom. Ik heb de route uitgestippeld. Er is één stuk van tachtig meter volle zon. Daar ga ik rennen.', {
     'Ik duim voor de framboos.': 'eindframboos', 'Rennen met een taart?': 'eindren' }],
    soep: ['blij', 'Dan drinken we hem. Uit wijnglazen. Dan zeg ik dat het zo bedoeld was, en dan gelooft hij me niet, en dan lacht hij.', {
     'Dan is het toch gelukt.': 'eindgelukt', 'Neem rietjes mee.': 'eindriet' }],
    eindframboos: ['neutraal', 'Doe dat maar voor de vanille. De framboos zit al in mijn schoen.',
      { weerzien: 'Twee van de drie lagen gehaald! De framboos wordt herdacht. In mijn linkerschoen.' }],
    eindren: ['blij', 'Snelwandelen. Als een ober in een brandend restaurant. Daar ga ik. DAG!',
      { weerzien:
        'Hij stond boven aan de trap te kijken hoe ik kwam aanrennen, met twee jassen in een tas. Hij zei: was het koud buiten?' }],
    eindgelukt: ['neutraal', 'Ja. Daar gaat het om, eigenlijk. Dank je. Nu kan ik gewoon lopen.',
      { weerzien: 'Het was soep. We hebben hem gedronken met het raam open. Hij heeft er twee op. Hij krijgt weer wangen.' }],
    eindriet: ['blij', 'Rietjes! Slim. En een vork, voor de hoop.',
      { weerzien: 'De vork was niet nodig. De rietjes wel. Hij zegt dat het het beste is wat hij dit jaar gegeten heeft. Gedronken.' }],
  }),

  gesprek('vertraging-voorspellen', { over: 'vertraging', titel: 'Wat doe je met cadeau gekregen minuten', als: { vertraging: true } }, {
    begin: ['neutraal', 'Ze zeggen {minuten} minuten. Door {oorzaak}.', 'Zo. Dan heb ik dus tijd. Dat is lang geleden.', {
     'Je bent niet boos?': 'boos', 'Wat ga je ermee doen?': 'doen', 'Ik baal wel.': 'baal' }],
    boos: ['neutraal', 'Vroeger wel. Ik ben een keer zo kwaad geworden dat ik mijn eigen tas in een prullenbak gooide.',
      'Daar zat mijn lunch in. En mijn sleutels.', { 'En toen?': 'prullenbak', 'Wat is er veranderd?': 'veranderd' }],
    baal: ['boos', 'Mag ook. Baal maar even lekker. Zal ik meedoen? Eén, twee… PFFF. … Dat hielp mij wel. Jou?', {
     'Een beetje.': 'doen', 'Nog een keer.': 'nog' }],
    nog: ['blij', 'PFFFFF. … Hoorde je dat? Ergens deed er iemand mee. We zijn met zijn drieën.', {
     'Wat ga jij nu doen?': 'doen', 'Moet je niet ergens heen?': 'veranderd' }],
    prullenbak: ['blij', 'Tot mijn elleboog erin. En er kwam een jongetje bij staan, en die vroeg: mama, woont die mens daar?', {
     'Dat zet je met beide benen op de grond.': 'veranderd', 'Wat zei zijn moeder?': 'eindmoeder' }],
    veranderd: ['neutraal',
      "Ik kwam ooit door zo'n vertraging te laat voor een afspraak. En dat was maar goed ook, want ik had er nooit ja moeten zeggen.", {
     'Een baan?': 'baan', 'Een huwelijk?': 'baan', 'Dat meen je niet.': 'baan' }],
    doen: ['blij', 'Er is altijd één ding dat je al een maand uitstelt en dat maar vijf minuten duurt. Heb jij er een?', {
     'Iemand terugbellen.': 'bellen', "Mijn foto's opruimen.": 'foto', 'Eh… ja. Meer dan één.': 'bellen' }],
    baan: ['blij',
      'Een huis! Met een sauna. Ik ben nog nooit in een sauna geweest. Iemand anders was me voor. Ik heb gefloten op de terugweg.', {
     'Leve de vertraging.': 'eindleve', 'En nu, met deze minuten?': 'eindnu' }],
    bellen: ['neutraal', 'Bel dan. Ik draai me om. En als je klaar bent, dan is de helft al voorbij.',
      'Dat is het geheim van wachten: iets kleins doen wat groot is.', { 'Oké. Ik doe het.': 'eindbel', 'Straks. Echt.': 'eindstraks' }],
    foto: ['blij', 'O, heerlijk. Ik heb er vorige keer veertig weggegooid. Allemaal van mijn eigen duim. Er zat groei in, die duim.', {
     'Bij mij zijn het bonnetjes.': 'eindbon', 'Ik begin meteen.': 'eindnu' }],
    eindmoeder: ['blij', 'Ze keek naar mij, en naar mijn das, en ze zei: alleen overdag, schat.',
      { weerzien: 'Ik heb een nieuwe tas. Hij is oranje. Die gooi ik zelf nooit meer weg en een ander ook niet.' }],
    eindleve: ['neutraal', "Nou, leve. Laten we zeggen: soms weet zo'n trein meer dan ik.",
      { weerzien: 'Ze hebben dat huis met die sauna weer te koop gezet. Zie je wel. Er was iets mee. Ik wist het. De trein ook.' }],
    eindnu: ['neutraal',
      'Ik ga een brief schrijven aan mijn tante. Ze is achtentachtig en ze schrijft mij elke maand. Ik ben er drie achter.',
      { weerzien: 'Mijn tante schreef terug: heb je weer vertraging gehad? Ze heeft me door, die vrouw.' }],
    eindbel: ['blij', 'Goed zo! … Ik luister niet. … Ik luister bijna niet.',
      { weerzien: 'En? Hoe was dat telefoontje, toen? Ik heb me echt omgedraaid, hoor. Bijna de hele tijd.' }],
    eindstraks: ['neutraal', 'Straks. Ja. Die heb ik ook in de familie. Nou, sterkte met Straks.',
      { weerzien: 'Heb je inmiddels gebeld? … Dat gezicht ken ik. Vandaag dan. Ik draai me vast om.' }],
    eindbon: ['neutraal', 'Bewaar er één. Van iets lekkers. De rest mag weg, die heeft zijn best gedaan.',
      { weerzien: "Ik heb mijn foto's op orde! Er zijn er nog negen over. Ze zijn allemaal van iemand die lacht." }],
  }),

  gesprek('trein-valt-uit', { over: 'storing', titel: 'Samen verder als de trein niet rijdt', als: { uitval: true, bij: 'bord' } }, {
    begin: ['neutraal', 'Jij keek ook net zo naar dat bord. Alsof het zich nog zou bedenken.', {
     'Hij rijdt niet, hè?': 'rijdt', 'Ik hoopte het, ja.': 'rijdt', 'Moet jij ergens op tijd zijn?': 'tijd' }],
    rijdt: ['neutraal', 'Nee. Deze niet. En ik ken mezelf: nu ga ik drie minuten doen alsof het niet waar is. Doe je mee?', {
     'Goed. Er is niks aan de hand.': 'alsof', 'Liever een plan.': 'plan' }],
    alsof: ['blij', 'Heerlijk, hè. De zon schijnt, vermoedelijk. We zijn hier voor ons plezier. … Zo. Dat was hem. Ik voel het al zakken.',
      { 'Nu dan een plan.': 'plan', 'Waar moest je heen?': 'tijd' }],
    tijd: ['verdrietig', 'Naar de diploma-uitreiking van mijn nicht. Ze is vijfenveertig.',
      "Ze heeft er zeven jaar over gedaan, 's avonds, met drie kinderen.", {
     'Dan moet je daarheen.': 'plan', 'Weet ze dat je komt?': 'komt' }],
    plan: ['blij', 'Vorige keer zijn we met vijf onbekenden gaan overleggen.',
      'Eén had een kaart in zijn hoofd, één had chips, en ik had een stem die ver draagt.', {
     'Dan ben ik de chips.': 'chips', 'Lukte het?': 'lukte' }],
    komt: ['neutraal', 'Ja. Ze heeft een stoel voor me vrijgehouden, op de eerste rij. Ik heb nog nooit ergens op de eerste rij gezeten.', {
     'Dan gaan we iets verzinnen.': 'plan', 'Bel haar.': 'bel' }],
    bel: ['neutraal',
      'Dan gaat ze huilen en dan loopt haar make-up uit. Nee. Ik bel mijn broer, die zit naast die stoel. Die kan een tas neerzetten.', {
     'Een tas als plaatsvervanger.': 'eindtas', 'En dan nu een route.': 'eindroute' }],
    chips: ['blij', 'Onderschat het niet! Zonder chips waren we ruzie gaan maken bij de tweede overstap. Zout houdt een groep bij elkaar.',
      { 'Wie waren die anderen?': 'groep', 'Kom, we vragen het na.': 'eindroute' }],
    lukte: ['blij',
      'Via drie plaatsen waar ik nog nooit van gehoord had. Anderhalf uur te laat, en we hebben bij het afscheid gezoend. Allemaal.', {
     'Spreken jullie elkaar nog?': 'groep', 'Dan kan dit ook.': 'eindroute' }],
    groep: ['neutraal', 'We hebben een groepsapp. Hij heet Uitgevallen.',
      'Er wordt nooit iets in gezegd, maar op die datum stuurt iemand een foto van chips.', {
     'Dat wil ik ook.': 'eindapp', 'Mooi, zonder reden.': 'eindapp2' }],
    eindtas: ['blij', 'Hij heeft een keurige tas. Leer. Die kan best even voor mij klappen. Goed. Nu jij, waar moet jij heen?',
      { weerzien:
        'Ik kwam binnen toen ze haar naam noemden! Achterin, rood hoofd. Ze zag me. De tas heeft voor me geklapt, zei mijn broer.' }],
    eindroute: ['neutraal',
      'Kijk in de reisplanner, en vraag het hier aan iemand met een hesje. Twee bronnen. Dat heb ik van die man met de kaart.',
      { weerzien: 'We staan er weer. Maar vandaag rijdt hij, zie ik. Bijna jammer. Ik had chips bij me.' }],
    eindapp: ['blij', 'Dan moet je pech hebben, samen met de goede mensen. Dat kun je niet plannen. Maar je bent al halverwege.',
      { weerzien: 'De app Uitgevallen heeft weer een foto gekregen. Paprika, dit jaar. Er was meteen discussie.' }],
    eindapp2: ['neutraal', 'Ja. Er zijn mensen die ik elke week spreek en die weten niet hoe ik kijk als het tegenzit. Zij wel.',
      { weerzien: "Hoi. Ik wist meteen weer wie je was. Je leert iemand kennen bij zo'n bord." }],
  }),

  gesprek('te-veel-mensen', { over: 'ov', titel: 'Zo veel mensen tegelijk', als: { drukte: ['druk'], houding: ['staat'] } }, {
    begin: ['neutraal', 'Mag ik even naast jou staan? Jij neemt weinig ruimte in. Dat bedoel ik aardig.', {
     'Zo vat ik het op.': 'aardig', 'Hou je niet van drukte?': 'drukte' }],
    aardig: ['neutraal', 'Gelukkig. Ik zeg op dit soort plekken steeds dingen die ik thuis eerst had willen oefenen.', {
     'Oefen maar op mij.': 'oefen', 'Is het te druk voor je?': 'drukte' }],
    drukte: ['neutraal', 'Eén voor één zijn ze prima. Maar samen worden ze een soort weer. En ik ben er niet op gekleed.', {
     'Wat helpt er dan?': 'helpt', 'Ik heb dat ook.': 'ook' }],
    oefen: ['verbaasd', 'Oké. Eh. Wat een… mooie… rits. Heb je. … Zie je. Dit is waarom ik een kat heb.', {
     'Ik ben blij met die rits.': 'eindrits', 'Hoe heet je kat?': 'kat' }],
    ook: ['blij', 'Echt? Wat fijn. Of nee, niet fijn voor jou. Fijn dat je hier dan ook staat. Dan zijn we met twee.', {
     'Wat doe jij ertegen?': 'helpt', 'Met twee is geen drukte.': 'eindtwee' }],
    helpt: ['neutraal', 'Schoenen kijken. Gezichten willen iets van je, maar schoenen niet.',
      'Kijk, die daar. Groene veters. Die heeft vanmorgen een keuze gemaakt.', {
     'En die met de verf?': 'verf', 'Dat is een goeie truc.': 'truc' }],
    kat: ['blij', 'Meneer Pietersen. Hij is een vrouwtje. Dat ontdekten we laat, en toen vonden we het onbeleefd om hem nog te veranderen.',
      { 'Hoe is Meneer Pietersen in drukte?': 'eindkat', 'Mis je hem nu?': 'helpt' }],
    verf: ['blij', 'O, díé. Lichtblauw. Een kinderkamer, denk ik. En één witte spat, dus het plafond moest ook. Die is moe en gelukkig.', {
     'Of heel slecht in verven.': 'eindverf', 'Wat zeggen mijn schoenen?': 'eindschoen' }],
    truc: ['neutraal', 'Hij is van mijn zus. Zij stond met mij in een warenhuis toen ik zeven was, en ik ging bijna gillen.',
      'Ze zei: tel de rode. Er waren er vier.', { 'Lieve zus.': 'eindzus', 'Hoeveel zie je er nu?': 'eindrood' }],
    eindrits: ['neutraal', 'Dank je. Dat meen ik. Het gaat al veel beter. Ik denk dat ik er nu een groet uit krijg. Dag!',
      { weerzien: 'Hé! Mooie r… Nee. Hoi. Gewoon hoi. Zie je? Geoefend.' }],
    eindtwee: ['neutraal', 'Nee. Met twee is het gewoon… iemand. Bedankt dat je iemand bent.',
      { weerzien: 'Hoi, Iemand. Zo heb ik je onthouden. Rustig vandaag, hè. Ik kan je helemaal zien.' }],
    eindkat: ['blij',
      'Die gaat onder het bed liggen tot iedereen weg is. Dan komt ze eruit en doet of ze gastheer is. Mijn grote voorbeeld.',
      { weerzien: 'Meneer Pietersen heeft vijf jongen gekregen. We zijn nu met zeven. In huis. Drukte, maar wel in mijn maat.' }],
    eindverf: ['blij', 'Ja! Nu moet ik lachen en nu kijken er mensen. Naar mij! En het valt eigenlijk best mee.',
      { weerzien: 'Ik heb zelf geverfd. Kijk, mijn schoenen. Geel. Als iemand kijkt, dan mag hij raden.' }],
    eindschoen: ['neutraal', 'Dat ze even blijven staan voor een vreemde. Dat zie ik niet zo vaak, van bovenaf.',
      { weerzien: 'Die schoenen ken ik! Ik keek niet eens omhoog. Dag.' }],
    eindzus: ['neutraal', 'Ze belt nog steeds. Als ik ergens heen moet, vraagt ze alleen: hoeveel rode? En dan weet ze genoeg.',
      { weerzien: 'Negen rode, vandaag. Ik heb het mijn zus net gemeld. Ze zei: dan is het mooi weer.' }],
    eindrood: ['blij', 'Even kijken. … Zes. Nee, zeven, er staat een kind op zijn vaders schoenen.',
      'O. En nu is het bijna mijn beurt om te gaan. Kijk aan.',
      { weerzien: 'Tel jij ze nu ook? De rode? Sorry. Dat raak je dus nooit meer kwijt.' }],
  }),
];
