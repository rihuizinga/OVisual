import { gesprek } from '@/lib/gesprek/schrijf';

/** Gemeente: wat er verder aan balie 1 tot en met 12 gebeurt. */
export default [
  gesprek('gemeente-te-vroeg',
    { over: 'dagelijks', rol: 'gemeente', titel: 'Te vroeg aan de balie',
      als: { plek: ['hal'], bij: 'gemeentebalie', speler: 'zit' } }, {
    begin: ['verbaasd', 'O! Jij zit er al. Ik had nog niemand geroepen.', {
     'De stoel was leeg.': 'stoel', 'Is dit niet mijn beurt?': 'beurt', 'Ik ben altijd overal te vroeg.': 'altijd' }],
    stoel: ['blij', 'Dat klopt, daar heb je me. Een lege stoel is ook wel een soort uitnodiging.', {
     'Zal ik weer opstaan?': 'opstaan', 'Hij zit goed ook.': 'zitgoed' }],
    beurt: ['neutraal', 'Kijk op het scherm. Staat jouw nummer er met het cijfer van deze balie, dan ben je van mij. Anders nog even niet.',
      { 'Er staat een ander nummer.': 'opstaan', 'Ik zat op het verkeerde scherm te letten.': 'scherm' }],
    altijd: ['blij', 'Hoe vroeg is altijd? Er zijn mensen die een kwartier in de auto om de hoek gaan zitten.', {
     'Dat ben ik.': 'auto', 'Een half uur. Met een boek.': ['auto', 'Een boek! Dan ben jij een beroeps.'] }],
    opstaan: ['neutraal', 'Ja, anders komt straks de echte en dan zit er iemand op zijn beurt. Dat geeft gedoe.', {
     'Letterlijk op zijn beurt.': 'eindbeurt', 'Mag ik mijn jas laten liggen?': 'jas' }],
    zitgoed: ['neutraal', 'Dat hoor ik vaker. Aan deze kant hebben we een andere. Die draait. Dat had ik misschien niet moeten zeggen.', {
     'Mag ik een keer?': 'draaien', 'Dan ga ik maar weer op de bank.': 'eindbank' }],
    scherm: ['blij', 'Op welk scherm dan?', { 'Dat van mijn telefoon.': 'eindbank', 'De klok, geloof ik.': 'eindklok' }],
    auto: ['blij', 'Dat zijn de rustigste minuten van je hele dag. Niemand weet waar je bent, en je bent toch op tijd.', {
     'Zo voelt het precies!': 'eindvroeg', 'Thuis snappen ze er niks van.': 'thuis' }],
    jas: ['blij', 'Zoals bij een zwembad met een handdoek? Nee. Maar het is wel het beste voorstel van vandaag.', {
     'Ik kon het proberen.': 'eindbank', 'En als ik alleen een sok neerleg?': 'eindbeurt' }],
    draaien: ['verbaasd', 'Nu? Met al die mensen erbij? Wacht, ik kijk even of er iemand kijkt.', {
     'Niemand kijkt.': 'einddraai', 'De hele zaal kijkt.': 'einddraainiet' }],
    thuis: ['neutraal', 'Bij mij ook niet. "Waar was je nou zo lang?" Nou, ik was te vroeg. Dat leg je niet uit.', {
     'Wij begrijpen elkaar.': 'eindvroeg', 'Daar zou een club voor moeten zijn.': 'eindclub' }],
    eindbeurt: ['blij', 'Ga nou maar. Zo meteen mag je weer zitten, en dan met recht.',
      { weerzien: 'Nu wel geroepen? Dan zit je daar met recht. Voelt anders, hè?' }],
    eindbank: ['blij', 'Die blauwe zit ook lekker. En je ziet het scherm goed. Tot straks, op tijd.',
      { weerzien: 'Je zat keurig te wachten. Ik zag het. Er waren er meer die een voorbeeld aan je namen.' }],
    eindklok: ['blij', 'Dan was je nummer nu ongeveer tweeënzeventig keer aan de beurt geweest. Dat grote scherm, daar.',
      { weerzien: 'Goede scherm deze keer? Gelukkig. De klok roept nooit iemand op.' }],
    eindvroeg: ['blij', 'Kom een volgende keer gerust weer te vroeg. Dan zwaai ik vast, en dan wacht je iets minder alleen.',
      { weerzien: 'Zeg, hoe lang sta jij al om de hoek? Kom erin, joh.' }],
    einddraai: ['blij', 'Toe dan. Eén rondje! Hou je vast. O, hij gaat hard. Niet aan de knoppen komen!',
      { weerzien: 'De stoel piept sinds jouw rondje. Ik heb gezegd dat hij oud is.' }],
    einddraainiet: ['neutraal', 'Dan doen we of we iets heel ingewikkelds bespreken. Knik eens ernstig. Ja. Heel goed.',
      { weerzien: 'Zullen we weer ernstig knikken? De vorige keer werkte het zo goed.' }],
    eindclub: ['blij',
      'De Vroegen. We beginnen om acht uur, dus iedereen is er om half acht. Er is nog niemand binnen, want de deur is dicht.',
      { weerzien: 'De club is een succes. Iedereen was er al voordat ik hem bedacht had.' }],
  }),

  gesprek('gemeente-pen-aan-touwtje',
    { over: 'grappig', rol: 'gemeente', titel: 'De pen van balie zes', als: { plek: ['hal'], bij: 'gemeentebalie' } }, {
    begin: ['neutraal/kijken', 'Je hoeft vandaag niks te tekenen. Maar mocht je een pen vasthouden: leg hem neer. Heel rustig.', {
     'Ik heb helemaal geen pen.': 'geenpen', 'Deze? Die lag hier.': 'deze', 'Gaat dit over iets?': 'over' }],
    geenpen: ['neutraal', 'Dat zeggen ze allemaal. En dan lopen ze de deur uit met drie stuks achter hun oor.', {
     'Kijk maar, twee lege oren.': 'over', 'Wie zijn "ze"?': 'ze' }],
    deze: ['verbaasd', 'Dat is hem! Dat is de blauwe van balie zes. Weet je hoe lang wij die al kwijt zijn?', {
     'Nee?': 'over', 'Hij schrijft niet eens.': 'schrijft' }],
    over: ['neutraal',
      'We begonnen het jaar met een hele doos. Nu delen we er vier, met twaalf balies. Er zijn al vriendschappen op stukgelopen.', {
     'Waar blijven ze?': 'ze', 'En een touwtje eraan?': 'touwtje' }],
    ze: ['neutraal', 'Aardige mensen. Dat is het erge. Niemand steelt een pen. Je praat, je knikt, en hij zit al in je binnenzak.', {
     'Ik voel nu even in mijn zak.': 'zak', 'Misschien een touwtje?': 'touwtje' }],
    schrijft: ['blij',
      'Nee, die is al leeg sinds het voorjaar. Maar het gaat om het idee. Mensen willen iets vasthouden als het spannend is.', {
     'Dat is eigenlijk heel mooi.': 'eindvast', 'Dus jullie zoeken een lege pen.': 'eindleeg' }],
    touwtje: ['blij', 'Hebben we gehad. Toen trok er iemand zo hard dat het hele bakje meeging. Dat vloog tot aan balie negen.', {
     'Was er iemand geraakt?': 'eindbakje', 'Een ketting dan?': 'ketting' }],
    zak: ['neutraal', 'En?', { 'Er zit er een in. Hij is van een hotel.': 'eindhotel', 'Twee. Het spijt me.': 'eindspijt' }],
    ketting: ['neutraal', 'Dan lijkt het net of die pen iets gedaan heeft. Dat wil niemand. We hebben het besproken, met koekjes erbij.', {
     'Wat kwam eruit?': 'eindkoek', 'Geef de pen een naam.': 'eindnaam' }],
    eindvast: ['neutraal', 'Ja, hè? Ik geef hem weleens aan iemand zonder dat er iets te tekenen valt. Gewoon, om even vast te houden.',
      { weerzien: 'Wil je de pen even? Je hoeft er niks mee. Alleen vasthouden.' }],
    eindleeg: ['blij', 'Als je het zo zegt, klinken we niet helemaal goed. Leg hem maar op zijn plek. Dank je. Echt.',
      { weerzien: 'De blauwe ligt er nog. We hebben een rondje om hem heen getekend. Met een andere pen.' }],
    eindbakje: ['blij', 'Alleen een nietmachine. Die ligt sindsdien aan de andere kant en die wil niet meer terug.',
      { weerzien: 'Nog geen nieuw touwtje. De nietmachine laat zich ook niet zien.' }],
    eindhotel: ['blij', 'Dan is er nu ergens een receptie die hem mist. Bewaar hem. Zo komt alles een keer rond.',
      { weerzien: 'Heb je hem nog, die van het hotel? Ik heb er intussen een van een bakker en een van een notaris.' }],
    eindspijt: ['blij', 'Kom hier. Nee, niet boos. We zijn nu weer met zes! Ik ga het meteen aan iedereen vertellen.',
      { weerzien: 'Zes pennen, nog steeds. We tellen ze elke avond. Jij hebt een streepje voor.' }],
    eindkoek: ['neutraal', 'Dat de koekjes ook op waren. En niemand wist waar die gebleven waren.',
      { weerzien: 'Voor je gaat zitten: heb je een pen bij je? En een koekje? Dan ben je dubbel welkom.' }],
    eindnaam: ['verbaasd', 'Dan neem je hem niet mee, nee. Wie loopt er nou weg met Willem? Dat is briljant.',
      { weerzien: 'Willem ligt er nog! Hij werkt! Nou ja, hij is leeg. Maar hij líígt er.' }],
  }),

  gesprek('gemeente-handtekening', {
    over: 'ontmoeting', rol: 'gemeente', titel: 'Een handtekening die steeds anders wordt', als: { plek: ['hal'], bij: 'gemeentebalie' },
  }, {
    begin: ['blij/kijken',
      'Zeg, heb jij een handtekening die er elke keer hetzelfde uitziet? Ik vraag het aan iedereen. Je hoeft niks te laten zien.', {
     'Nee, het is steeds iets anders.': 'anders', 'Ja. Al sinds mijn twaalfde.': 'twaalf', 'Waarom wil je dat weten?': 'waarom' }],
    anders: ['blij', 'Fijn, dan ben je normaal. Wat is het meestal? Een golf, een knoop of een vogel?', {
     'Een golf met een punt.': 'golf', 'Meer een ongeluk.': 'ongeluk' }],
    twaalf: ['verbaasd', 'Geoefend, zeker? Hele schriften vol, achterin, tijdens aardrijkskunde.', {
     'Met een sterretje boven de i.': 'ster', 'Voor als ik beroemd werd.': 'beroemd' }],
    waarom: ['neutraal', 'Omdat ik er zoveel zie. Mensen worden er verlegen van. Alsof ze opeens moeten bewijzen dat ze het zelf zijn.', {
     'Dat gevoel ken ik.': 'ongeluk', 'En, zie jij dat dan?': 'zien' }],
    golf: ['blij', 'De golf is populair. Begint vol goede moed en halverwege denkt hij: ach, ze snappen het wel.', {
     'Dat is ook hoe ik ben.': 'eindgolf', 'Wat is de mooiste die je zag?': 'mooiste' }],
    ongeluk: ['neutraal', 'Dat komt door dat streepje. Zet een streepje op papier en niemand kan nog schrijven.', {
     'Ik ga er altijd overheen.': 'over', 'Wat is de mooiste die je zag?': 'mooiste' }],
    ster: ['blij', 'Nog steeds?', {
     'Alleen op verjaardagskaarten.': 'eindster', 'Nee. Hij is gesneuveld bij mijn eerste baan.': 'eindsterweg' }],
    beroemd: ['blij', 'En? Hoe gaat het ermee?', {
     'De bezorger vraagt er elke week om.': ['eindfan', 'De bezorger telt mee, hoor.'],
      'Het laat nog even op zich wachten.': ['eindfan', 'Hij staat in elk geval klaar.'] }],
    zien: ['neutraal', 'Nee, eigenlijk niet. Maar ik zie wel wie haast heeft, wie trots is, en wie net een nieuwe achternaam uitprobeert.',
      { 'Uitprobeert?': 'nieuw', 'Dat laatste is leuk.': 'nieuw' }],
    over: ['blij', 'Dapper. Er was iemand die op de tafel uitkwam. Dat stukje zit er nog. Ik poets er altijd omheen.', {
     'Laat zien!': 'eindtafel', 'Was diegene boos?': ['eindtafel', 'Boos? Nee, eerder rood.'] }],
    mooiste: ['neutraal',
      'Van iemand van ver in de negentig. Met trillende hand, heel langzaam, elke letter. De rij achter haar werd vanzelf stil.', {
     'Daar word ik zelf stil van.': 'eindstil',
      'Zo wil ik het ook wel leren.': ['eindstil', 'Dat kun je niet leren. Dat moet je worden.'] }],
    nieuw: ['blij', 'Net getrouwd, of juist weer alleen. Ze schrijven hem en kijken ernaar alsof ze een jas passen.', {
     'En dan?': 'eindjas', 'Mooi werk heb jij.': ['eindjas', 'Vind ik ook. Niet verder vertellen.'] }],
    eindgolf: ['blij', 'Dan klopt hij dus. Niks meer aan doen.',
      { weerzien: 'Hé, de golf! Heb je al iets ondertekend vandaag? Hoe ver kwam je?' }],
    eindster: ['blij', 'Hou dat erin. Een volwassene met een ster boven de i, daar kan nog van alles van komen.',
      { weerzien: 'Is er weer iemand jarig? Dan mag de ster aan.' }],
    eindsterweg: ['verdrietig', 'Ach. Haal hem terug. Eén keer, op iets saais. Een pakketje of zo.',
      { weerzien: 'En? Heb je de ster al laten schijnen? Een heel kleine telt ook.' }],
    eindfan: ['blij', 'Zie je? Het is begonnen. Zo klein begint het altijd, met één trouwe fan.',
      { weerzien: 'O, jij bent het! Nee, ik vraag niks. Beroemde mensen willen ook weleens rust.' }],
    eindtafel: ['neutraal', 'Een halve centimeter inkt. Diegene bood nog aan het weg te vegen. Ik zei: nee, dit is nu van ons.',
      { weerzien: 'Het streepje zit er nog. Ik heb er een stoffer voor en een zwak.' }],
    eindstil: ['neutraal', 'Toen ze klaar was, zei ze: zo, die staat. En dat is het. Meer hoeft het niet te zijn.',
      { weerzien: 'Ik zei het vanmorgen zelf nog, na een lange brief. Zo, die staat.' }],
    eindjas: ['blij', 'En dan zie je hem passen. Of ze zeggen: ik moet er nog aan wennen. Dat mag ook, zeg ik dan.',
      { weerzien: 'Vanmorgen iemand die hem vier keer opschreef. Bij de vierde ging het hoofd omhoog. Dan weet je het.' }],
  }),

  gesprek('gemeente-laatste-balie',
    { over: 'werk', rol: 'gemeente', titel: 'Een heel eind langs de balies', als: { plek: ['hal'], bij: 'gemeentebalie' } }, {
    begin: ['blij', 'Gevonden! Je wilt niet weten hoeveel mensen halverwege omdraaien. Het is een heel eind, langs al die cijfers.', {
     'Ik dacht dat het eindeloos was.': 'eind', 'Wil iedereen hier werken?': 'werken', 'Ik heb onderweg iedereen gegroet.': 'groet' }],
    eind: ['neutraal', 'Er hing hier eens een ballon van een jubileum. Mensen dachten dat ze die gewonnen hadden.', {
     'En, hebben ze hem gekregen?': 'ballon', 'Loop jij dat elke dag?': 'lopen' }],
    werken: ['neutraal',
      'Aan het begin zie je iedereen binnenkomen. Aan het eind heb je de stilte. We ruilen elke week, dan klaagt niemand te lang.', {
     'Wat vind jij het fijnst?': 'fijnst', 'Ruilen jullie ook de stoelen?': 'stoelen' }],
    groet: ['verbaasd', 'Allemaal? Dan heb je het hele rijtje blij gemaakt. Zei iedereen iets terug?', {
     'Eén iemand zat te eten.': 'eten', 'Er zwaaide er een met een stempel.': 'stempel' }],
    ballon: ['blij', 'Eén kind wel. Dat liep zo recht op dat ding af dat niemand nog nee durfde te zeggen.', {
     'Terecht.': 'eindballon', 'Dat kind komt er wel.': ['eindballon', 'Die zit hier later zelf. Of ergens hoger.'] }],
    lopen: ['neutraal', 'Heen met koffie, terug zonder. Ik ken elke tegel. Er is er één die een heel klein beetje wiebelt.', {
     'Welke?': 'eindtegel', 'Zeg het niet, ik ga zoeken.': ['eindtegel', 'Goed, dan alleen een klein beetje hulp.'] }],
    fijnst: ['blij', 'Het midden. Dan heb je aan twee kanten iemand om naar te kijken als er iets geks gebeurt.', {
     'Gebeurt er vaak iets geks?': 'gek', 'Zo’n blik zegt alles.': 'eindblik' }],
    stoelen: ['boos', 'Nee. Dat hebben we één keer gedaan. Er zit er nu een op slot, met een briefje.', {
     'Wat staat er op het briefje?': 'eindbriefje', 'Een stoel op slot?': ['eindbriefje', 'Met een fietsslot, ja. En een briefje.'] }],
    eten: ['blij', 'Dan heb je een broodje kaas zien verdwijnen. Officieel eten we niet aan de balie. Dus dat was een gewone stilte.', {
     'Met kruimels.': ['eindkruimel', 'Sst. Welke kruimels?'], 'Ik heb niks gezien.': 'eindkruimel' }],
    stempel: ['blij', 'Die stempelt ook in de lucht als er niks te stempelen valt. Zegt dat het de pols soepel houdt.', {
     'Gebeuren er meer van die dingen?': 'gek', 'Daar wil ik langs op de terugweg.': 'eindstempel' }],
    gek: ['neutraal', 'Vorige week kwam er een duif binnen. Die liep langs alle balies, netjes op volgorde, en ging bij twaalf weer weg.', {
     'Had hij een nummer?': ['eindduif', 'Nee, en daar zei ook niemand iets van.'], 'Werd hij geholpen?': 'eindduif' }],
    eindballon: ['blij', 'Zien en gaan. Ik probeer dat sindsdien ook, met vergaderingen.',
      { weerzien: 'Geen ballon vandaag. Maar je bent er wel weer recht op afgelopen, dat zag ik.' }],
    eindtegel: ['blij', 'Ergens tussen vier en acht. Loop rustig terug, dan voel je hem. Rechtervoet.',
      { weerzien: 'Heb je hem gevoeld? Ze wilden hem maken, maar ik heb gezegd: blijf eraf.' }],
    eindblik: ['blij', 'Precies. Wenkbrauw omhoog, twee tellen wachten, en weer doorwerken. Daar kan geen cursus tegenop.',
      { weerzien: 'Zag je die wenkbrauw van hiernaast? Nee? Beter zo. Die was niet voor jou.' }],
    eindbriefje: ['neutraal', '"Deze is van mij." Zonder ondertekening. We weten allemaal van wie. Niemand zegt iets.',
      { weerzien: 'De stoel staat nog op slot. Er hangt nu een tweede briefje: "Nee, van mij."' }],
    eindkruimel: ['blij', 'Zo hoort het. Jij en ik, wij zwijgen. En die kruimels zijn van de duiven.',
      { weerzien: 'Ik heb ook niks gezien, hoor. Hap. Hoor jij wat?' }],
    eindstempel: ['blij', 'Zeg dat ik je gestuurd heb. Dan krijg je er een op je hand. In het blauw, als je geluk hebt.',
      { weerzien: 'Laat je hand eens zien. Weggewassen? Dan moet je er nodig weer langs.' }],
    eindduif: ['neutraal', 'Nee, hij kwam alleen kijken. Maar iedereen heeft vriendelijk geknikt. Zo zijn we dan ook wel weer.',
      { weerzien: 'De duif is er weer geweest. Andere volgorde. We praten er nog over.' }],
  }),
];
