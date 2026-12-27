import { gesprek } from '@/lib/gesprek/schrijf';

/** Kleine dingen op straat en langs de gracht. Los van iemands leven, dus dit kan bij iedereen. */
export default [
  gesprek('stad-uit-de-gracht',
    { over: 'delft', titel: 'Wat er allemaal in de gracht ligt', los: true, als: { plek: ['stad'], bij: 'gracht' } }, {
    begin: ['blij/kijken', 'Zie je daar iets glimmen? In het water? Volgens mij is dat een fiets.', {
     'Alweer een fiets.': 'alweer', 'Ik zie een eend.': 'eend', 'Hoe komt die daar?': 'hoe' }],
    alweer: ['neutraal', 'Ze zeggen dat elke gracht uit drie lagen bestaat. Water, modder, en fietsen.', {
     'Hoe komen ze erin?': 'hoe', 'Dan is hij nu van de vissen.': 'vis' }],
    eend: ['blij', 'Op het stuur, ja! Die heeft een zitplaats met uitzicht.', {
     'Hij kan nergens heen.': 'vis', 'Zou het zijn fiets zijn?': 'eigen' }],
    hoe: ['neutraal', 'Wind. Zegt iedereen. Al heb ik nog nooit een fiets zien waaien over een hek van een meter.', {
     'Wat denk jij dan?': 'denk', 'Harde wind.': 'wind' }],
    vis: ['blij', 'Een snoek op weg naar zijn werk. Met een broodtrommel onder zijn vin.', {
     'Hij heeft altijd wind tegen.': ['eindvis', 'En dan ook nog tegen de stroom in.'], 'Zonder licht, zeker.': 'eindvis' }],
    eigen: ['blij', 'Je weet het niet. Eenden hebben alles: water, brood, en nooit haast. Dan is een fiets toch overdreven.', {
     'Voor de zondag.': 'eindeend', 'Wij zouden met hem moeten ruilen.': 'eindeend' }],
    denk: ['blij', 'Dat ze er zelf in springen. Jarenlang in de regen, nooit een druppel olie. Dan heb je er genoeg van.', {
     'Ik ga de mijne meteen smeren.': 'eindolie', 'Wat een treurig verhaal.': 'wind' }],
    wind: ['neutraal', 'Of iemand dacht: ik zet hem even tegen niks aan. Dat gaat precies één tel goed.', {
     'Dat was ik bijna een keer.': 'eindolie', 'Arme eigenaar.': ['eindvis', 'Die loopt nu ergens natte sokken te hebben. Al jaren.'] }],
    eindvis: ['blij', 'Ik ga nooit meer gewoon naar water kijken. Dank je. Denk ik.',
      { weerzien: 'Er zwaaide er net eentje. Ik weet bijna zeker dat het een plastic zak was.' }],
    eindeend: ['blij', 'Kijk hem zitten. Niks aan zijn hoofd, behalve veren.',
      { weerzien: 'De eend heeft nu een passagier. Ze worden zo groot.' }],
    eindolie: ['blij', 'Doe dat. En zeg er iets aardigs bij. Dan springt hij niet.',
      { weerzien: 'Fiets nog droog? Gesmeerd en al? Dan voelt hij zich gewaardeerd.' }],
  }),

  gesprek('stad-brug-in-het-midden',
    { over: 'ontmoeting', titel: 'Wie gaat er opzij op een brug?', los: true, als: { plek: ['stad'], bij: 'brug' } }, {
    begin: ['verbaasd', 'O, jij gaat links. Nee, ik ga links. Nee… Zullen we het anders even afspreken?', {
     'Ik ga rechts.': 'rechts', 'Blijf jij gewoon zo.': 'blijf', 'Dit gebeurt mij altijd.': 'altijd' }],
    rechts: ['neutraal', 'Jouw rechts of mijn rechts?', { 'Het mijne.': 'mijn', 'Dat maakt het erger.': 'erger' }],
    blijf: ['blij', 'Goed. Ik beweeg niet. Ik ben een lantaarnpaal. … Nu kriebelt mijn neus.', { 'Krab maar.': 'krab', 'Hou vol!': 'vol' }],
    altijd: ['blij', 'Ja hè? Mijn record is vier keer heen en weer. Met een priester.', {
     'Wie gaf er op?': 'priester', 'Vier! Dat is een dans.': 'dans' }],
    mijn: ['neutraal', 'Goed, dan is mijn rechts de andere kant van jouw rechts. En dan botsen we dus niet. In theorie.', {
     'Klaar? Nu!': 'dans', 'Theorie is eng.': 'erger' }],
    erger: ['blij', 'Zullen we anders ruilen? Jij wordt mij, ik word jou, en dan lopen we allebei gewoon rechtdoor.', {
     'Dan heb jij wel mijn wekker.': ['eindruil', 'En jij mijn agenda.'], 'Dat is de beste oplossing.': 'eindruil' }],
    krab: ['blij', 'Ah. Dank je. Lantaarnpalen hebben het zwaar, dat besef je pas als je er een bent.', {
     'En altijd die honden.': 'eindpaal', 'Ik ben er zo langs.': ['eindpaal', 'Ik blijf nog even staan.'] }],
    vol: ['neutraal', 'Hnnng. Schiet je wel een beetje op?', { 'Ik ben er al.': 'eindpaal', 'Ik geniet nog even.': 'dans' }],
    priester: ['blij', 'Hij sloeg een kruis en liep recht op mij af. Toen ben ik maar opzij gegaan. Voor de zekerheid.', {
     'Heel verstandig.': 'eindpriester', 'En wie heeft er nu voorrang?': 'dans' }],
    dans: ['blij', 'Eén, twee, stap opzij… Kijk! We zijn langs elkaar! En niemand is nat.', {
     'Dank je voor de dans.': 'einddans', 'Volgende keer leid ik.': ['einddans', 'Dan oefen ik alvast.'] }],
    eindruil: ['blij', 'Prima. Jij moet dan om vier uur naar de tandarts. Succes.',
      { weerzien: 'Daar loop ik! O nee, dat ben jij. Hoe was het bij de tandarts?' }],
    eindpaal: ['blij', 'Fijne dag nog. Zeg het voort: bij deze paal kun je lachen.',
      { weerzien: 'Vandaag ben ik weer mens. Loop maar links. Of rechts. O jee, daar gaan we.' }],
    eindpriester: ['blij', 'Ik zeg tegenwoordig altijd eerst amen. Dan gaan ze vanzelf opzij.',
      { weerzien: 'Amen. … Zie je, het werkt. Loop maar door.' }],
    einddans: ['blij', 'Tot de volgende brug. Neem wat ruimte, ik doe er dan een draai bij.',
      { weerzien: 'Ha, mijn danspartner! Zonder te oefenen, kijk, in één keer goed.' }],
  }),

  gesprek('stad-meeuw-en-friet', { over: 'grappig', titel: 'Pas op voor de meeuw', los: true, als: { plek: ['stad'], bij: 'meeuw' } }, {
    begin: ['verbaasd', 'Kijk uit! Die meeuw daar. Die kijkt al de hele tijd naar jou.', {
     'Ik heb geen eten bij me.': 'geen', 'Wat wil hij?': 'wil', 'Hij kijkt naar jou, hoor.': 'jou' }],
    geen: ['neutraal', 'Weet hij niet. Hij gokt. Zo is hij groot geworden.', {
     'Hij ziet er sterk uit.': 'sterk', 'Ik laat mijn lege handen zien.': 'handen' }],
    wil: ['neutraal', 'Friet. Altijd friet. Ik had er gisteren nog één, en toen had ik er nul.', {
     'Eén frietje?': 'friet', 'Heb je hem gezien toen?': 'sterk' }],
    jou: ['verbaasd', 'O nee. O nee, hij heeft gelijk. Er zit nog mayonaise op mijn mouw.', {
     'Niet bewegen.': 'stil', 'Bied hem de mouw aan.': 'mouw' }],
    sterk: ['blij', 'Hij heeft een kale plek op zijn vleugel. Van een ruzie met een tosti.', {
     'Wie won er?': 'eindtosti', 'Ik loop met een boog om hem heen.': 'eindboog' }],
    handen: ['blij', 'Oei. Nu denkt hij dat je wil handen schudden. Hij komt dichterbij.', {
     'Dag meneer meeuw.': 'eindhand', 'Rennen!': 'eindboog' }],
    friet: ['blij', 'De laatste. Die bewaar je. De grootste, met een knapperig puntje. En toen: vleugels.', {
     'Dat is echt verdriet.': 'eindfriet',
      'Je had hem eerst moeten opeten.': ['eindfriet', 'Dat zegt iedereen. Dat maakt het niet minder leeg.'] }],
    stil: ['blij', 'Ik adem niet. Is hij weg?', {
     'Bijna. Hij stapt op een muurtje.': 'eindboog', 'Hij heeft een vriend gehaald.': 'mouw' }],
    mouw: ['blij', 'Alsjeblieft, meneer. Het is een wollen. … Hij snuift. Hij vindt het niks!', {
     'Je bent gered.': 'eindmouw', 'Hij is beledigd.': ['eindmouw', 'Daar komt hij wel overheen.'] }],
    eindtosti: ['neutraal', 'De tosti. Kaas was te heet. Sindsdien heeft hij respect.',
      { weerzien: 'Je hebt geen tosti bij je? Jammer. Daar wijkt hij voor.' }],
    eindboog: ['blij', 'Goed plan. Rustig lopen, niet omkijken, en vooral niet over patat praten.',
      { weerzien: 'Hij is er weer. Zeg het woord met de p niet.' }],
    eindhand: ['blij', 'Keurig! Hij knikte. Volgens mij hoor je er nu bij.',
      { weerzien: 'De meeuw groette je net. Ik heb dat bij niemand anders gezien.' }],
    eindfriet: ['blij', 'Ik koop nu altijd twee porties. Eén voor mij, en één voor de schrik.',
      { weerzien: 'Vandaag heb ik gewonnen! Ik heb gegeten in een portiek. Met mijn rug naar de wereld.' }],
    eindmouw: ['blij', 'Zie je dat? Zelfs een meeuw heeft grenzen. Dit is een heel oude trui.',
      { weerzien: 'Ik heb hem gewassen. Nu kijkt hij weer.' }],
  }),

  gesprek('stad-verkeerd-gezwaaid', { over: 'grappig', titel: 'Ik zwaaide naar de verkeerde', los: true, als: { plek: ['stad'] } }, {
    begin: ['verbaasd', 'Hoi! O. Sorry. Ik dacht dat je iemand anders was. En nu hangt mijn arm in de lucht.', {
     'Hoi terug.': 'terug', 'Op wie lijk ik dan?': 'lijk', 'Doe of je je uitrekt.': 'rek' }],
    terug: ['blij', 'Dat is aardig. Nu lijkt het of het zo hoorde.', { 'Het hoorde ook zo.': 'hoorde', 'Zullen we doen alsof?': 'alsof' }],
    lijk: ['neutraal', 'Op Bas van de zwemles. Alleen heeft hij minder haar. En een andere jas. En hij is groter.', {
     'Dus eigenlijk helemaal niet.': 'helemaal', 'Doe Bas de groeten.': 'hoorde' }],
    rek: ['blij', "Aaah. Heerlijk. Zo'n rekoefening midden op straat. Kijkt er nog iemand?", {
     'Een mevrouw doet mee.': 'mevrouw',
      'Nee, het is gelukt.': ['alsof', 'Mooi. Nu nog een gezellig praatje, dan valt het helemaal niet op.'] }],
    hoorde: ['blij', 'Weet je wat? We zwaaien gewoon elke keer. Dan heb ik er een kennis bij, zonder verjaardag.', {
     'Afgesproken.': 'eindzwaai', 'Wanneer ben jij jarig dan?': 'eindjarig' }],
    alsof: ['blij', 'O ja joh, wat toevallig! Hoe is het thuis? Zeg nou iets, er kijken mensen.', {
     'Thuis is alles goed!': 'thuis', 'De hamster heeft het gehaald!': 'hamster' }],
    helemaal: ['neutraal', 'Ik heb ook mijn bril niet op. Eigenlijk zie ik een jas met een hoofd.', {
     'Een vriendelijk hoofd, hoop ik.': 'eindzwaai', 'Dan zwaai je zeker heel de dag.': 'mevrouw' }],
    mevrouw: ['blij', 'Dat gebeurt vaker dan je denkt! Vorige maand zwaaiden er vijf mee. Niemand wist naar wie.', {
     'Dat klinkt als een feest.': 'eindzwaai', 'En wie was het?': 'eindniemand' }],
    thuis: ['blij', 'Fijn! En met de kinderen? O, ze lopen al door. Goed gespeeld.', {
     'Ik heb geen kinderen.': ['eindtoneel', 'Dan heb ik er net een paar verzonnen.'], 'Jij ook. Tot de volgende scène.': 'eindtoneel' }],
    hamster: ['verbaasd', 'De hamster! O, wat een opluchting! Wacht, nu moet ik echt bijna huilen.', {
     'Hij loopt weer in zijn rad.': 'eindtoneel', 'Er is geen hamster.': ['eindtoneel', 'Zeg dat niet zo hard. Hij was net beter.'] }],
    eindzwaai: ['blij', 'Dag! Tot zwaaiens!', { weerzien: 'Hoi! Ja, nu bedoel ik jou echt. Voelt goed, hè?' }],
    eindjarig: ['blij', 'In mei. Je hoeft niks te doen. Eén keer iets hoger zwaaien is genoeg.',
      { weerzien: 'Hoi! Is het al mei? Nee? Dan gewoon op normale hoogte.' }],
    eindniemand: ['blij', 'Een man die een taxi probeerde te krijgen. Hij had er ineens geen zin meer in.',
      { weerzien: 'Vandaag heb ik mijn bril op. Jij bent niet Bas. Dat zie ik nu heel duidelijk.' }],
    eindtoneel: ['blij', 'Wat een spel. We zouden een toneelclub moeten beginnen. Op straat. Zonder kaartjes.',
      { weerzien: 'Hoe is het met de hamster? Zeg het zacht, ik kan veel hebben, maar niet alles.' }],
  }),

  gesprek('stad-regenplas', { over: 'weer', titel: 'Eén losse stoeptegel', los: true, als: { plek: ['stad'], weer: ['regen'] } }, {
    begin: ['verbaasd', 'Niet op die tegel! Die derde daar. Die spuugt.', {
     'Spuugt?': 'spuug', 'Te laat.': 'laat', 'Hoe weet je dat?': 'weet' }],
    spuug: ['neutraal', 'Er zit water onder. Je stapt erop, en dan komt het omhoog. Altijd in de schoen, nooit ernaast.', {
     'Dat kan geen toeval zijn.': 'toeval', 'Kunnen ze hem niet vastmaken?': 'vast' }],
    laat: ['verdrietig', 'Ach. Links of rechts?', { 'Links.': 'sok', 'Allebei.': 'allebei' }],
    weet: ['neutraal', 'Drie jaar ervaring. Ik heb thuis een droogrek met alleen linkersokken.', {
     'Dan loop je toch anders?': 'gewoon', 'Is hij al die tijd los?': 'vast' }],
    toeval: ['blij', 'Hij mikt. Vorige week liep er iemand in witte schoenen. Toen heeft hij extra lang gewacht.', {
     'Een gemene tegel.': 'eindgemeen', 'Ik stap eroverheen.': 'eindover' }],
    vast: ['neutraal', 'Dat hebben ze gedaan. De week erna was die ernaast los. Ze lossen elkaar af, denk ik.', {
     'Een ploegendienst.': 'eindgemeen', 'Dan is er niets aan te doen.': 'gewoon' }],
    sok: ['neutraal', 'Altijd links. Dat is de sok waarmee je naar huis loopt. Eén kant zegt niks, de andere kant zegt sop.', {
     'Sop, stil, sop, stil.': 'eindmuziek', 'Ik trek hem uit.': 'eindbloot' }],
    allebei: ['verbaasd', 'Allebei! Dat is een dubbele. Die heb ik alleen in verhalen gehoord.', {
     'Ik voel me bijna trots.': 'eindmuziek', 'Ik voel me vooral nat.': 'eindbloot' }],
    gewoon: ['blij', 'Je went eraan. Iedereen in de straat doet hier een klein sprongetje. Van een afstand is het net ballet.', {
     'Dan doe ik mee.': 'eindover', 'Ook de postbode?': ['eindover', 'Vooral de postbode. Met tassen en al. Prachtig.'] }],
    eindgemeen: ['blij', 'Als het zomer is, ligt hij er heel onschuldig bij. Trap er niet in. Letterlijk.',
      { weerzien: 'Hij heeft er vandaag al vier gehad. Het is een goede dag voor hem.' }],
    eindover: ['blij', 'Mooi! Tenen gestrekt, landing zacht. Je hoort er nu bij.',
      { weerzien: 'Wat een sprong! Je hebt thuis geoefend, geef maar toe.' }],
    eindmuziek: ['blij', 'Zo loop je tenminste op de maat. Zoek er een met rechts, en je hebt een band.',
      { weerzien: 'Sop, stil, sop, stil. Ik hoorde je al aankomen.' }],
    eindbloot: ['blij', 'Dan heb je koude tenen, maar wel eerlijke. Hou je haaks.',
      { weerzien: 'Droge sokken? Koester ze. Loop er met een boog omheen.' }],
  }),
];
