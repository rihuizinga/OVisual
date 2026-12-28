import { gesprek } from '@/lib/gesprek/schrijf';

/** Fiets & Service: verhalen van de fietsenmaker over de fietsen van anderen. */
export default [
  gesprek('fiets-nooit-opgehaald',
    { over: 'ontmoeting', rol: 'fietsenmaker', titel: 'De fiets die niemand ophaalt', als: { plek: ['stalling'], bij: 'fietswinkel' } }, {
    begin: ['neutraal/kijken', 'Zie je die fietsen langs de muur? Allemaal klaar. Bij eentje durf ik niet meer te bellen.', {
     'Waarom niet?': 'waarom', 'Welke is het?': 'welke', 'Zal ik bellen?': 'jij' }],
    waarom: ['neutraal', 'De eerste keer zei hij: ik kom eraan. De tweede keer: ik sta al bijna buiten. Hij klonk telkens of hij lag.', {
     'Misschien is hij verhuisd.': 'verhuisd', 'Misschien is hij bang voor de fiets.': 'bang' }],
    welke: ['neutraal', 'Dat zeg ik niet hardop. Fietsen voelen dat. Kijk maar naar het stuur dat een beetje naar beneden hangt.', {
     'Ach. Die arme fiets.': 'arm', 'Dat hangt gewoon los.': 'los' }],
    jij: ['verbaasd', 'Dat zou je doen? En wat zeg je dan?', {
     '"Kom hem halen, hij eet niet meer."': 'eet', '"U spreekt met uw fiets."': 'spreekt' }],
    verhuisd: ['neutraal', 'Naar een berg, misschien. Dan snap ik het. Dan zou ik ook zonder fiets verdergaan.', {
     'Of naar een boot.': 'eindboot', 'Je mist hem een beetje.': 'eindmis' }],
    bang: ['blij',
      'Dat denk ik soms ook. Nieuwe remmen, nieuwe ketting, alles doet het ineens. Dan heb je geen smoes meer om de bus te nemen.', {
     'Ik ken dat gevoel.': 'eindsmoes', 'Zet hem voor zijn deur.': 'einddeur' }],
    arm: ['blij', 'Ja, hè? Ik zet hem elke avond een plekje verder naar voren. Dan ziet hij wat meer mensen.', {
     'Dat is lief van je.': 'eindlief', 'Heeft hij een naam?': 'eindnaam' }],
    los: ['verbaasd', 'Los? Je hebt gelijk, dat is gewoon los. Nou ja. Dan was hij dus toch nog niet klaar.', {
     'Dan heb je nog tijd.': 'eindtijd', 'Ik zeg niks tegen de eigenaar.': 'eindzwijg' }],
    eet: ['blij', 'Geweldig. Dan staat hij hier binnen een kwartier, met een schuldgevoel en een appel.',
      { weerzien: 'Het werkte! Hij kwam met een appel. Die heb ik opgegeten, namens de fiets.' }],
    spreekt: ['blij', 'Dan hangt hij op. Of hij vraagt hoe het gaat, en dan zit jij daar de rest van de middag.',
      { weerzien: 'Hij vroeg of de fiets nog eens terug kon bellen. Jij hebt iets op je geweten.' }],
    eindboot: ['neutraal', 'Een boot! Dan heeft hij nu andere lekken aan zijn hoofd. Ik laat hem nog een weekje met rust.',
      { weerzien: 'Hij is gekomen. Kletsnat. Ik heb niks gevraagd, alleen een handdoek gegeven.' }],
    eindmis: ['blij', 'Wie, die man? Nee. Nou ja. Hij kon zo mooi zeggen dat hij er bijna was.',
      { weerzien: 'Hij heeft weer gebeld. "Ik sta al bijna buiten." Heerlijk. Ik zette meteen koffie.' }],
    eindsmoes: ['blij', 'Iedereen kent dat gevoel. Daarom laat ik soms één klein piepje zitten. Dan houden ze iets om over te klagen.',
      { weerzien: 'Heb jij vandaag een smoes, of ben je gewoon op de fiets? Je hoeft niet te antwoorden.' }],
    einddeur: ['neutraal', 'Aanbellen en wegrennen. Dat heb ik sinds mijn negende niet meer gedaan. Ik krijg er bijna zin in.',
      { weerzien: 'Ik heb het nog niet gedaan, van die deur. Mijn knieën zijn het er niet mee eens.' }],
    eindlief: ['blij', 'Niet verder vertellen. Straks willen ze allemaal vooraan, en dan kan er geen mens meer bij de kassa.',
      { weerzien: 'Hij staat nu bij het raam. Er bleef al een hondje voor stilstaan. Dat telt.' }],
    eindnaam: ['neutraal', 'Dat doe ik niet meer. Zodra je ze een naam geeft, komen ze ze halen. Kees was in één dag weg.',
      { weerzien: 'Goed, ik heb hem toch Gerrit genoemd. Een uur later stond de eigenaar er. Het werkt dus.' }],
    eindtijd: ['blij', 'Zo is het. Officieel ben ik nog bezig. Je hebt net een heel ongemakkelijk telefoontje voorkomen.',
      { weerzien: 'Het stuur zit vast. Nu is de standaard aan de beurt. Ik heb geen enkele haast.' }],
    eindzwijg: ['blij', 'Dan zwijg ik over hoe je naar die gele fiets keek. Zo hebben we allebei iets.',
      { weerzien: 'Je kijkt er weer naar. Ik zeg niks. Ik poets alleen heel toevallig net zijn bel.' }],
  }),

  gesprek('fiets-welk-licht',
    { over: 'dagelijks', rol: 'fietsenmaker', titel: 'Licht dat het altijd doet', als: { plek: ['stalling'], bij: 'fietswinkel' } }, {
    begin: ['neutraal', 'Heb jij licht op je fiets? Niet "er zit een lamp op". Licht.', {
     'Eh. Soms.': 'soms', 'Voor wel, achter niet.': 'voor', 'Ik fiets alleen als het licht is.': 'overdag' }],
    soms: ['neutraal', 'Soms. Dat is het antwoord dat ik het vaakst krijg. Meestal als het buiten al donker is.', {
     'Het is een los draadje.': 'draad', 'Ik geef er een klap op.': 'klap' }],
    voor: ['blij', 'Dan zie jij alles, en ziet niemand jou. Handig als je verstoppertje speelt.', {
     'Ik win altijd.': 'verstop', 'Daar had ik niet aan gedacht.': 'achter' }],
    overdag: ['verbaasd', 'In december? Dan heb je maar een klein stukje dag. Moet je hard trappen.', {
     'Ik woon dichtbij.': 'einddichtbij', 'Ik loop veel.': 'eindloop' }],
    draad: ['neutraal', 'Het is altijd een draadje. Het hele leven hangt aan een draadje, en bij fietsen zit het achter het spatbord.', {
     'Dat klinkt diep.': 'einddiep', 'Is dat snel gemaakt?': 'eindsnel' }],
    klap: ['blij', 'De harde aanpak. Helpt bij lampen, ouderwetse televisies en verder nergens bij.', {
     'Ook bij de verwarming.': 'eindwarm', 'Mijn hand doet nu zeer.': 'eindhand' }],
    verstop: ['neutraal',
      'Tot een automobilist meedoet zonder dat hij het weet. Rood lampje achterop, dan verlies je een keer. Dat is winst.', {
     'Goed punt.': 'eindpunt', 'Ik ben een slechte verliezer.': 'eindverlies' }],
    achter: ['blij', 'Bijna niemand. Je ziet hem zelf niet, dus je mist hem ook niet. Vraag eens of iemand achter je loopt te lachen.', {
     'Er werd inderdaad gelachen.': 'eindlach', 'Ik kijk zo meteen even.': 'eindkijk' }],
    einddichtbij: ['blij', 'Dan heb je geluk. Hang er toch maar een lampje aan. Al is het alleen zodat je huis jou ziet aankomen.',
      { weerzien: 'Nog voor het donker thuis geweest? Ik dacht aan je, toen de lantaarns aangingen.' }],
    eindloop: ['neutraal', 'Lopen is ook goed. Daar verdien ik niks aan, maar ik gun het je.',
      { weerzien: 'Daar is de wandelaar! Schoenen lappen we hier niet, voor je het vraagt.' }],
    einddiep: ['blij',
      'Dat krijg je als je veel op je rug onder fietsen ligt. Dan ga je nadenken, en dan valt er een moertje op je voorhoofd.',
      { weerzien: 'Ik had weer iets heel wijs bedacht. Maar er kwam een moertje, en nu ben ik het kwijt.' }],
    eindsnel: ['blij', 'Vaak wel. Het zoeken duurt langer dan het maken. Dat geldt trouwens ook voor mijn bril.',
      { weerzien: 'Brandt hij nog? Mooi. Mijn bril is ook terecht. Hij zat op mijn hoofd.' }],
    eindwarm: ['verbaasd', 'Nee, daar moet je echt vanaf blijven. Lampen: goed. Ketels: bellen. Dat is de hele cursus.',
      { weerzien: 'Heb je de verwarming met rust gelaten? Ik kijk even of je wenkbrauwen er nog zijn. Ja.' }],
    eindhand: ['neutraal', 'Zie je, die lamp slaat terug. Koop een klein kliklampje. Dat doet het gewoon, en het heeft geen karakter.',
      { weerzien: 'Hoe is het met je hand? En met de lamp? In die volgorde, ja. Ik ben geen onmens.' }],
    eindpunt: ['blij', 'Een rood puntje, om precies te zijn. Meer hoeft het niet te zijn. Klein lampje, groot verschil.',
      { weerzien: 'Ik zag een rood puntje wegrijden en dacht: dat is er weer eentje die geluisterd heeft.' }],
    eindverlies: ['neutraal', 'Dan plak ik er een sticker bij: "Deze persoon laat zich expres zien." Eer gered.',
      { weerzien: 'Heb je al eens expres verloren? Goed zo. Ik ben trots, op een vakkundige manier.' }],
    eindlach: ['blij', 'Dan weet je het nu. Al kan het ook om je jas geweest zijn. Dat onderzoek ik niet, daar zijn andere winkels voor.',
      { weerzien: 'Wordt er nog gelachen? Dan was het toch de jas. Het lampje doet het namelijk.' }],
    eindkijk: ['blij', 'Even je hand erachter houden, dan zie je je vingers rood worden. Zo niet, dan staat er hier een heel rek vol.',
      { weerzien: 'Rode vingers gehad? Van het lampje, bedoel ik. Niet van de kou.' }],
  }),
];
