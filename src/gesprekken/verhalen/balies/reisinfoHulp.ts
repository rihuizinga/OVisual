import { gesprek } from '@/lib/gesprek/schrijf';

/** Reisinformatie: kaartje, verloren spullen, hulp onderweg en vragen die niemand anders stelt. */
export default [
  gesprek('info-verloren', { over: 'ov', rol: 'reisinfo', titel: 'Ik ben iets kwijt', als: { plek: ['hal'], bij: 'reisinfobalie' } }, {
    begin: ['neutraal/kijken', 'Rustig maar. Klop eerst eens op al je zakken. Ook de zak waar je nooit iets in doet.', {
     'Heb ik al gedaan. Niks.': 'niks', 'O. Daar zit hij.': 'gevonden', 'Het was geen ding voor in een zak.': 'groot' }],
    niks: ['neutraal', 'Goed. Wat is het, en waar had je het voor het laatst zeker nog vast?', {
     'Mijn sjaal, in de trein.': 'trein', 'Mijn sleutels, hier in de hal.': 'hal', 'Dat is het hem juist.': 'terug' }],
    gevonden: ['blij', 'Kijk! Het snelste onderzoek van vandaag. Dat komt nooit in de krant.', {
     'Ik schaam me een beetje.': 'schaam', 'Hoe vaak gebeurt dat?': ['schaam', 'Elke dag. Vaak voor de lunch al.'] }],
    groot: ['verbaasd', 'Nu word ik nieuwsgierig. Hoe groot praten we?', {
     'Een paraplu met een eendenkop.': 'eend', 'Een plant.': 'plant' }],
    trein: ['neutraal', 'Dan is die sjaal nu alleen op reis. Meld het bij de gevonden voorwerpen van de vervoerder, zo snel mogelijk.', {
     'Wat moet ik erbij zetten?': 'erbij', 'Kun jij de trein niet even bellen?': 'bellen' }],
    hal: ['neutraal', 'Loop dan je eigen weg terug. Kijk laag. Sleutels vallen, die gaan niet op een richel liggen.', {
     'En als iemand ze heeft gevonden?': 'erbij', 'Ik ga nu kijken.': 'eindlaag' }],
    terug: ['blij', 'Dan spoelen we terug. Je kwam binnen, je liep hierheen. Waar heb je iets neergezet?', {
     'Op een bankje!': 'hal', 'In de trein, denk ik.': 'trein' }],
    erbij: ['neutraal', 'Waar het was, hoe laat ongeveer, en één ding dat alleen jij weet. Een vlek, een knoop die er niet bij hoort.', {
     'Er zit een gat in van de kat.': 'eindkat', 'Dat kan ik wel bedenken.': 'eindmeld' }],
    bellen: ['blij', 'Ik zou niet weten waar bij een trein het oor zit. Nee, melden werkt echt beter.', {
     'Dan ga ik dat doen.': 'eindmeld', 'Wat schrijf ik erbij?': 'erbij' }],
    schaam: ['neutraal', 'Hoeft niet. Ik heb hier iemand gehad die een bril zocht, en ik keek door die bril recht in twee ogen.', {
     'Heb je het gezegd?': ['eindbril', 'Eerst op mijn lip gebeten.'], 'Dan valt het bij mij mee.': 'eindbril' }],
    eend: ['blij', 'Die vergeet niemand die hem ziet. Dat is je geluk. Een gewone zwarte, dat is pas zoeken.', {
     'Waar meld ik hem?': 'eindmeld', 'Hij heet Gerrit.': 'eindgerrit' }],
    plant: ['blij', 'Iemand geeft hem nu water. Dat weet ik zeker. Niemand laat een plant alleen in een trein zitten.', {
     'Ik hoop het maar.': 'eindmeld', 'Hij heeft juist heel weinig water nodig.': ['erbij', 'Zet dat er dan bij als je hem meldt.'] }],
    eindlaag: ['blij', 'En vraag het ook aan wie er schoonmaakt. Die zien meer vloer dan wij allemaal bij elkaar.',
      { weerzien: 'Sleutels terug? Nee, niet zeggen. Laat horen. Rinkel eens.' }],
    eindkat: ['blij', 'Perfect. Schrijf dat op, precies zo. Een gat van een kat, dat verzint niemand.',
      { weerzien: 'Is je sjaal al terug? En is de kat er weer aan begonnen?' }],
    eindmeld: ['neutraal', 'Er komt echt veel terug. Niet alles, dat zeg ik er eerlijk bij. Maar wie niks meldt, krijgt zeker niks.',
      { weerzien: 'Heb je al iets gehoord? Nog niet? Geduld. Spullen reizen langzaam.' }],
    eindbril: ['blij', 'Ik zei: probeer eens te zoeken mét bril. Toen was het even stil. En toen hebben we heel hard gelachen.',
      { weerzien: 'Alles bij je? Zakken geklopt? Bril op je neus? Dan ben je er klaar voor.' }],
    eindgerrit: ['blij', 'Dan hoop ik dat Gerrit droog zit. Zet zijn naam erbij, dan spreken ze hem tenminste goed aan.',
      { weerzien: 'Nog nieuws van Gerrit? Ik kijk bij elke bui of ik hem zie.' }],
  }),

  gesprek('info-kaartje',
    { over: 'ov', rol: 'reisinfo', titel: 'Hoe kom ik aan een kaartje?', als: { plek: ['hal'], bij: 'reisinfobalie' } }, {
    begin: ['blij/kijken', 'Nog nooit met de trein geweest, of gewoon lang geleden? Mag allebei.', {
     'Lang geleden. Ik zocht een loket.': 'loket', 'Ik wil weten hoe ik betaal.': 'betaal', 'Mijn pas piept raar.': 'piept' }],
    loket: ['blij', 'Ach, het loket. Met zo’n rond gaatje waar je je mond voor moest houden. Nu zit alles in een pasje of een automaat.', {
     'Hoe werkt dat dan?': 'betaal', 'Ik mis dat gaatje wel.': 'gaatje' }],
    betaal: ['neutraal', 'Inchecken bij het poortje met je pas, of een kaartje kopen bij de automaat. Aan het eind weer uitchecken.', {
     'En als ik vergeet uit te checken?': 'vergeten', 'Wat kost het?': 'kost' }],
    piept: ['neutraal', 'Eén keer of twee keer? Kijk vooral op het schermpje. Daar staat of je binnen bent of niet.', {
     'Ik kijk nooit op dat schermpje.': 'schermpje', 'Hij deed het gewoon niet.': 'nietdoen' }],
    gaatje: ['neutraal', 'Ik ook. Mensen vertelden erdoorheen hun halve leven, met een rij achter zich.', {
     'En nu?': 'eindgaatje', 'En hoe betaal ik nu?': 'betaal' }],
    vergeten: ['neutraal',
      'Dan betaal je waarschijnlijk te veel. Laat het zo snel mogelijk nakijken bij de vervoerder, dan valt er vaak iets te regelen.', {
     'Vergeten veel mensen het?': 'schermpje', 'Ik plak een briefje op mijn hand.': 'eindhand' }],
    kost: ['neutraal', 'Dat hangt af van waar je heen gaat en wanneer. De automaat laat het zien voordat je betaalt. Ik ga niet gokken.', {
     'Eerlijk antwoord.': 'eindautomaat', 'Is er iemand die helpt bij dat ding?': 'help' }],
    schermpje: ['blij', 'Niemand kijkt. We horen een piep en we lopen door. Bij elke andere piep in je leven kijk je wél even.', {
     'Bij de magnetron ren ik zelfs.': 'eindpiep', 'Vanaf nu kijk ik.': 'eindhand' }],
    nietdoen: ['neutraal',
      'Haal hem uit je hoesje en hou hem even stil. Zitten er twee passen bij elkaar, dan weet het poortje niet wie er praat.', {
     'Er zitten er vier in.': 'vier', 'Dat probeer ik.': 'eindpiep' }],
    help: ['blij', 'Ik loop zo met je mee als het moet. Maar probeer het eerst zelf. Hij bijt niet, hij is alleen wat traag van begrip.', {
     'Dat ben ik ook.': 'eindautomaat', 'Dan zijn we met zijn drieën.': ['eindautomaat', 'Een prima ploegje.'] }],
    vier: ['verbaasd', 'Vier! Dan staan ze daarbinnen allemaal tegelijk hun vinger op te steken. Pak er één uit.', {
     'De goede, hoop ik.': 'eindpiep', 'Welke was het ook weer…': 'eindvier' }],
    eindgaatje: ['blij', 'Nu vertellen ze het aan mij. Zonder gaatje. En de rij is er ook nog.',
      { weerzien: 'Daar ben je! Kom maar, ik doe net of er een gaatje in de balie zit.' }],
    eindhand: ['blij', 'Goed idee. Of zeg het hardop bij het uitstappen. Mensen kijken even, en dan checken ze zelf ook uit.',
      { weerzien: 'Uitgecheckt? En, heb je het hardop gezegd? Ik dacht al dat ik iets hoorde.' }],
    eindautomaat: ['blij', 'Neem de tijd. Als er iemand achter je zucht, zucht je gewoon terug.',
      { weerzien: 'En, zijn jullie vrienden geworden, jij en de automaat?' }],
    eindpiep: ['blij', 'Goed luisteren en goed kijken. Dan komt het voor elkaar, met die piep.',
      { weerzien: 'Eén piep, en je keek op het schermpje. Ik zag het. Ik ben trots.' }],
    eindvier: ['neutraal', 'Spreid ze maar uit op de balie. Die van de bibliotheek mag blijven, maar die doet niks voor je in de trein.',
      { weerzien: 'Hoeveel passen vandaag? Twee? Kijk eens aan, je bent aan het opruimen.' }],
  }),

  gesprek('info-slecht-zien',
    { over: 'ov', rol: 'reisinfo', titel: 'Hulp voor wie slecht ziet', als: { plek: ['hal'], bij: 'reisinfobalie' } }, {
    begin: ['neutraal/luisteren', 'Hallo, je staat recht voor de balie. Ik ben van de reisinformatie. Wat kan ik voor je doen?', {
     'Ik zie slecht. Kun je het bord voorlezen?': 'bord', 'Ik vraag het voor mijn tante.': 'tante',
      'Je zegt meteen wie je bent. Mooi.': 'wie' }],
    bord: ['neutraal', 'Ja, natuurlijk.', 'Bovenaan staat {bestemming}, spoor {spoor}, om {vertrek}.',
      'Zeg maar waar je heen moet, dan zoeken we het samen op.', {
     'Kan er iemand meelopen?': 'mee', 'Ik wil het liever zelf vinden.': 'zelf' }],
    tante: ['blij', 'Goed dat je het vraagt. Heeft ze al eens gezegd wat ze zelf fijn vindt? Dat scheelt een hoop raden.', {
     'Ze houdt niet van aan haar arm trekken.': 'arm', 'Ze wil het liefst alles zelf doen.': 'zelf' }],
    wie: ['neutraal',
      'Dat heeft een vaste reiziger me geleerd. Die zei: jullie zeggen allemaal hallo, maar ik weet nooit of het voor mij is.', {
     'Daar had ik nooit aan gedacht.': ['geleerd', 'Ik ook niet. Nu zeg ik er altijd bij wie ik ben.'],
      'Wat heb je nog meer geleerd?': 'arm' }],
    mee: ['neutraal', 'Ik mag niet zomaar iets beloven. Vraag reishulp aan bij de vervoerder, het liefst voordat je op pad gaat.', {
     'En als ik er nu al sta?': 'nustaan', 'Dat ga ik regelen.': 'eindregel' }],
    zelf: ['blij', 'Kan heel goed. Er ligt een ribbelstrook in de vloer. Die loopt van de ingang naar de poortjes en verder.', {
     'Tot aan het perron?': 'noppen', 'Als er maar geen koffers op staan.': 'koffers' }],
    arm: ['neutraal', 'Nooit trekken. Je biedt je eigen arm aan, en dan loop jij een halve stap voor. En je zegt het als er een trap komt.',
      { 'Omhoog of omlaag ook?': 'geleerd', 'Eigenlijk heel logisch.': 'eindarm' }],
    geleerd: ['blij', 'En zeg het helemaal. "Trap" is niet genoeg. "Trap naar beneden", daar heb je iets aan.', {
     'Dat onthoud ik.': 'eindarm', 'Zeg jij ook gedag als je wegloopt?': 'einddag' }],
    nustaan: ['neutraal', 'Dan bellen we het samen. En tot dat rond is, blijf je hier lekker bij mij staan.',
      'De balie is recht voor je, daar kun je op leunen.', {
     'En zeg je het als je wegloopt?': 'einddag', 'Dank je. Dat is duidelijk.': 'eindregel' }],
    noppen: ['neutraal', 'Ja. Voel je noppen in plaats van ribbels, dan stop je even. Dan verandert er iets: een trap, of de rand.', {
     'Ribbels lopen, noppen stoppen.': 'eindnop', 'Als er maar niemand op staat.': 'koffers' }],
    koffers: ['boos', 'Daar kan ik dus slecht tegen. Mensen parkeren er alles op. Ik loop er soms achter vandaan om iets weg te schuiven.',
      { 'Zeg je er iets van?': 'eindkoffer', 'Ik ga er nooit meer op staan.': ['eindkoffer', 'Dan ben jij vanaf nu mijn favoriet.'] }],
    eindregel: ['blij', 'Goed. En mocht het onderweg anders lopen, spreek dan iemand aan die loopt te neuriën. Die hebben de tijd.',
      { weerzien: 'Hallo! Ik ben het weer, van de reisinformatie. Hoe is de reis gegaan?' }],
    eindarm: ['blij', 'Zo doen we het. En gewoon blijven kletsen onderweg. Dat vergeten mensen van de zenuwen.',
      { weerzien: 'Heb je je arm nog uitgeleend? Een halve stap voor, hè.' }],
    einddag: ['blij', 'Altijd. Anders staat iemand nog tien minuten gezellig tegen de lucht te praten. Dus: dag, ik ga weer zitten.',
      { weerzien: 'Hallo, hier de reisinformatie weer. Ik sta. Nu zit ik.' }],
    eindnop: ['blij', 'Ja! Zo kort heb ik het nog nooit gehoord. Die ga ik gebruiken.',
      { weerzien: 'Ribbels lopen, noppen stoppen. Ik heb hem al aan de hele ploeg geleerd. Hij is van jou.' }],
    eindkoffer: ['neutraal',
      'Ik zeg: u staat op iemands weg. Dan kijken ze naar beneden, en je ziet het kwartje vallen. Boos worden hoeft bijna nooit.',
      { weerzien: 'Jij staat keurig naast de ribbels. Ik keek meteen. Beroepsafwijking.' }],
  }),

  gesprek('info-rolstoel',
    { over: 'ov', rol: 'reisinfo', titel: 'Met de rolstoel de trein in', als: { plek: ['hal'], bij: 'reisinfobalie' } }, {
    begin: ['blij/kijken', 'Hoi. Waar kan ik mee helpen?', {
     'Hoe kom je met een rolstoel in de trein?': 'instap', 'Hoe kom je zonder trap beneden?': 'beneden',
      'Een vriend van me rolt morgen mee.': 'vriend' }],
    instap: ['neutraal', 'Dat verschilt per trein. Bij de ene rol je zo naar binnen, bij de andere zit er een hoogte tussen, of een gat.', {
     'En dan?': 'plank', 'Hoe weet je dat van tevoren?': 'vooraf' }],
    beneden: ['neutraal', 'Met de lift. Er zit een breed poortje bij, dus je hoeft je niet ergens tussendoor te wurmen.', {
     'En dan de trein in?': 'instap', 'En als de lift stuk is?': 'stuk' }],
    vriend: ['blij', 'Leuk! Dan zou ik vanavond al even uitzoeken welke hulp er is. Morgen op het perron is wel erg spannend.', {
     'Wat moet hij regelen?': 'vooraf', 'Hij wil juist niet te veel gedoe.': 'gedoe' }],
    plank: ['neutraal', 'Dan is er iemand nodig met een oprijplank. Die hulp vraag je aan bij de vervoerder. Hoe vroeg, dat staat daar.', {
     'Kan jij hem niet gewoon neerleggen?': 'jij', 'Waarom is dat nog niet overal gelijk?': 'gelijk' }],
    vooraf: ['neutraal',
      'Bij de reishulp van de vervoerder. Daar weten ze welke trein er komt en of er iemand klaarstaat. Ik zie dat hier niet.', {
     'Goed dat je dat zegt.': 'eindvooraf', 'En zonder afspraak?': 'plank' }],
    stuk: ['neutraal', 'Dan is het echt vervelend, dat ga ik niet mooier maken. Bel de reishulp, die weten welk station wel gaat.', {
     'Dat kost dan wel je middag.': ['gelijk', 'Ja. En dat hoort niet.'], 'Kun je dat van tevoren zien?': 'eindvooraf' }],
    gedoe: ['neutraal',
      'Snap ik heel goed. Vraag dan aan hem wat jij kunt doen. En duw nooit zonder te vragen. Dat is een stoel, geen winkelwagen.', {
     'Dat heb ik één keer gedaan.': 'winkelwagen', 'Dat zal ik doen.': 'eindvriend' }],
    jij: ['neutraal', 'Ik zou willen. Maar daar hoort iemand bij die het geleerd heeft. Het is een plank, en jij zit erop.', {
     'Zo’n plank moet je vertrouwen.': 'eindvooraf', 'Maak je vaak mee dat het misgaat?': ['gelijk', 'Vaker dan ik zou willen.'] }],
    gelijk: ['neutraal',
      'Oude treinen, nieuwe treinen, hoge perrons, lage perrons. Het wordt beter. Maar "beter" is niet hetzelfde als "gewoon goed".', {
     'Mooi gezegd.': 'eindgoed', 'Zeg dat maar tegen de baas.': ['eindgoed', 'Die weet het al. Ik blijf het gewoon zeggen.'] }],
    winkelwagen: ['verbaasd', 'En?', {
     'Hij zette de rem erop.': 'eindrem',
      'Ik heb een week geen koffie gekregen.': ['eindrem', 'Een week! Dan ben je er genadig vanaf gekomen.'] }],
    eindvooraf: ['blij',
      'Liever één telefoontje te veel dan een uur op een perron. Goede reis, en veel plezier. Dat vergeten we er steeds bij te zeggen.',
      { weerzien: 'Hoe ging het, met die instap? Stond er iemand klaar?' }],
    eindvriend: ['blij', 'Mooi. En ga er in de trein naast zitten, niet ertegenover met al je tassen. Dan kan er tenminste iemand langs.',
      { weerzien: 'Hoe was jullie uitje? Had je vriend nog commentaar op je? Vast wel.' }],
    eindgoed: ['neutraal', 'Ik zeg het elke keer dat iemand het wil horen. En ook als ze het niet willen horen.',
      { weerzien: 'Ik heb het weer gezegd, over dat "gewoon goed". Er werd deze keer iets opgeschreven. Een begin.' }],
    eindrem: ['blij', 'Terecht. Die vriend moet je houden.',
      { weerzien: 'En, vraag je het nu eerst? Ja? Dan krijg je ook weer koffie, denk ik.' }],
  }),

  gesprek('info-gekke-vraag',
    { over: 'grappig', rol: 'reisinfo', titel: 'Een vraag die niemand stelt', als: { plek: ['hal'], bij: 'reisinfobalie' } }, {
    begin: ['neutraal/kijken', 'Je hebt een vraag waar je zelf een beetje om moet lachen. Kom maar, ik heb alles al gehoord.', {
     'Waar slapen de treinen?': 'slapen', 'Welk spoor gaat er naar zee?': 'zee', 'Mag mijn cactus mee in de trein?': 'cactus' }],
    slapen: ['blij',
      'Op een rijtje, buiten, met het licht uit. Ze worden gewassen en geveegd, en ’s ochtends doen ze of er niks gebeurd is.', {
     'Snurken ze?': 'snurken', 'Wie stopt ze in?': 'instoppen' }],
    zee: ['blij', 'Geen enkel. Ik heb het vaak genoeg gehoopt. Vlak voor het water stoppen ze allemaal, en dan moet je zelf.', {
     'Dat laatste stukje loop ik graag.': 'stukje', 'Kun je dat niet doortrekken?': 'doortrekken' }],
    cactus: ['verbaasd', 'Als jij hem vasthoudt en hij niet op een stoel gaat zitten, zie ik het probleem niet. Hoe groot is hij?', {
     'Zo groot als een kat.': ['kat', 'Dan is het een flinke.'], 'Hij groeit nog.': ['kat', 'Hopelijk niet onderweg.'] }],
    snurken: ['neutraal',
      'Ze tikken. Als het koud wordt, krimpt er van alles. Een collega van de nacht zegt dan altijd: stil maar, ze dromen.', {
     'Waar droomt een trein van?': 'eindbocht', 'Mooi werk, de nacht.': 'instoppen' }],
    instoppen: ['neutraal', 'Mensen die jij nooit ziet. Die gaan naar huis als jij opstaat. Zwaai maar eens, als je heel vroeg bent.', {
     'Dat ga ik doen.': 'eindzwaai', 'Zwaaien ze terug?': ['eindzwaai', 'O ja, en hoe.'] }],
    stukje: ['blij', 'Dat is ook het beste stuk. Je ruikt het al, je ziet het nog niet, en iedereen gaat ineens sneller lopen.', {
     'Nu wil ik erheen.': 'eindzee', 'Jij moet er nodig weer eens heen.': ['eindzee', 'Dat zegt mijn vakantiepot ook.'] }],
    doortrekken: ['blij', 'Ik heb het gevraagd. Ze zeiden: en als het vloed is? Toen had ik niet meteen een antwoord.', {
     'Een trein met een snorkel.': ['eindsnorkel', 'Ja! En ruitenwissers aan de binnenkant.'],
      'Alleen bij eb rijden.': ['eindsnorkel', 'Dan wordt de dienstregeling wel een puzzel.'] }],
    kat: ['blij', 'Zet hem bij het raam. En ga er zelf aan de andere kant naast zitten. Heb je meteen een plek vrij, let maar op.', {
     'Heeft hij een kaartje nodig?': 'kaartje', 'Slim. Heel slim.': 'eindcactus' }],
    kaartje: ['neutraal', 'Daar staat bij mij niks over cactussen. En als er niks staat, dan heb ik niks gezien.', {
     'Wij waren hier nooit.': 'eindcactus', 'Hij bedankt je.': ['eindcactus', 'Zeg maar graag gedaan. Zachtjes, tegen de stekels.'] }],
    eindbocht: ['blij', 'Van één lang recht stuk zonder borden, denk ik. En dan aan het eind iemand die zegt: goed gereden.',
      { weerzien: 'Ik heb vannacht zelf van een trein gedroomd. Er zat een cactus in. Vraag maar niks.' }],
    eindzwaai: ['neutraal', 'Een keer met een bezem, zag ik. Dat telt dubbel.',
      { weerzien: 'Heb je al gezwaaid naar de vroege ploeg? Eén zwaai met een bezem, en je dag kan niet meer stuk.' }],
    eindzee: ['blij', 'Zeg, als jij gaat, neem je dan een schelp voor me mee? Een lelijke. De mooie heb ik al.',
      { weerzien: 'Is dat zand op je schoenen? Of zie ik weer wat ik graag wil zien?' }],
    eindsnorkel: ['blij', 'Zie je, daarom moet jij hier niet weggaan. Ik schrijf het op, achterin, bij de goede ideeën.',
      { weerzien: 'Achterin mijn schriftje sta jij. Tussen de snorkel en iemand die een glijbaan naar het perron wilde.' }],
    eindcactus: ['blij', 'Goede reis, jullie twee. En zet hem niet op een noodrem.',
      { weerzien: 'Hoe is het met de cactus? Al aan een abonnement toe?' }],
  }),
];
