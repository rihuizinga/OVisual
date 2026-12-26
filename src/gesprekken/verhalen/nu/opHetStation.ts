import { gesprek } from "@/lib/gesprek/schrijf";

/** Kleine dingen die echt net gebeuren: een rij, een bezette wc, iets op de grond. */
export default [
  gesprek('rij-zelfscan',
    { over: 'dagelijks', titel: 'Altijd in de verkeerde rij', leeftijd: ['volwassen', 'oud', 'jong'], als: { gebeurt: 'rij' } }, {
    begin: ['boos', 'Niet in de rij gaan staan waar ik in sta. Daar sta ik al. Dat is altijd de verkeerde.', {
     'Is die andere sneller?': 'andere', 'Dan kom ik gezellig naast je.': 'naast', 'Waarom wissel je niet?': 'wissel' }],
    andere: ['boos', 'Wás. Tot ik keek. Zodra ik naar een rij kijk, haalt er iemand een waardebon uit zijn sok.', {
     'Kijk dan naar mij.': 'niet', 'En als je wisselt?': 'wissel' }],
    naast: ['neutraal', 'Samen verkeerd staan scheelt de helft. Ik heb één komkommer. Eén. En al die mensen voor me doen de week.', {
     'Is hij het waard?': 'komkommer', 'Vraag of je voor mag.': 'voor' }],
    wissel: ['neutraal', 'Wie wisselt, neemt de pech mee. Mijn vader wisselde drie keer en die kwam thuis zonder boodschappen.', {
     'Zonder boodschappen?': 'vader', 'Dat is bijgeloof.': ['niet', 'Natuurlijk. Maar wel met bewijs.'] }],
    niet: ['neutraal', 'Oké. Ik kijk naar jou. Beweegt hij? Zeg maar niks. … Zeg maar wel.', {
     'Hij beweegt.': 'eindbeweegt', 'Nee. Wat heb je daar eigenlijk?': 'komkommer' }],
    vader: ['blij', 'Hij had het karretje laten staan. Vol, midden in de winkel.',
      'Het ging om het principe, zei hij. Wij aten die avond principe met rijst.', {
     'Was het lekker?': 'eindrijst', 'Jij lijkt op hem.': 'eindlijk' }],
    komkommer: ['blij', 'Hij is voor mijn schildpad. Die is jarig. Negenendertig. Hij krijgt hem in plakjes, op het goede schoteltje.', {
     'Gefeliciteerd met je schildpad.': 'eindjarig', 'Die heeft tenminste geen haast.': 'eindhaast' }],
    voor: ['verdrietig', "Dan moet ik uitleggen waarom, en dan zeg ik schildpad, en dan krijg ik zo'n gezicht. … Ja. Dat gezicht.", {
     'Schildpad?': 'komkommer', 'Ik kijk altijd zo.': 'eindkijk' }],
    eindbeweegt: ['verbaasd', 'Echt? Echt! Drie stappen! Niet stoppen met praten. Jij bent mijn geluksgezicht.',
      { weerzien: 'Mijn geluksgezicht! Kom even naast me staan. Ik moet zo naar het postkantoor.' }],
    eindrijst: ['blij', 'Verschrikkelijk. En hij was zo trots. We hebben er alle vier een tweede keer van genomen.',
      { weerzien: 'Ik heb mijn vader gebeld over die rijst. Hij zei: het was de rij links. Hij weet het nog.' }],
    eindlijk: ['boos', 'Nou zeg. … Nou ja. Als ik over vijf minuten mijn komkommer op de grond leg en wegloop, dan had je gelijk.',
      { weerzien: 'Ik ben blijven staan, toen. Tot het eind. Met die komkommer. Zeg dat maar niet tegen mijn vader.' }],
    eindjarig: ['blij', 'Dank je. Ik zal het zeggen. Hij trekt dan zijn hoofd even in, dat is hoe hij bloost.',
      { weerzien: 'Hij heeft de hele komkommer op, mijn schildpad. Het duurde vier dagen. Een heel mooi feest.' }],
    eindhaast: ['blij', 'Ha! Die zou hier staan en het heerlijk vinden. … Weet je wat, ik ga gewoon staan alsof ik een schildpad ben.',
      { weerzien: 'Ik doe het nog steeds, dat schildpad staan. Knieën los, nek naar voren. Het helpt, maar je krijgt wel blikken.' }],
    eindkijk: ['blij', 'O. Dan is het gewoon een heel begripvol gezicht. Sorry. Schildpad! Zo. Nu is het eruit.',
      { weerzien: 'Daar is dat gezicht weer. Ik heb nog geen dier genoemd, hoor.' }],
  }),

  gesprek('wc-bezet',
    { over: 'grappig', titel: 'In de rij voor de wc', los: true, leeftijd: ['jong', 'volwassen', 'oud'], als: { gebeurt: 'bezet' } }, {
    begin: ['neutraal/wachten', 'Sta jij ook in de rij? Of sta je toevallig heel dicht bij een wc?', {
     'In de rij.': 'rij', 'Toevallig.': 'toeval', 'Is er iemand binnen?': 'binnen' }],
    rij: ['neutraal', 'Dan ben ik voor jou. Hoe nodig is het? Van één tot tien. Eerlijk.', { 'Vier.': 'vier', 'Negen.': 'negen' }],
    toeval: ['blij', 'Dat zei ik ook, tegen de vorige. En toen moest ik ineens. Het is net als gapen.', {
     'Nu moet ik ook, ja.': ['rij', 'Zie je wel! Sorry. Ga maar achter mij staan.'], 'Hoelang wacht je al?': 'binnen' }],
    binnen: ['neutraal', 'Al een tijd. Ik heb een beetje geluisterd. Niet gek bedoeld. Er wordt gezongen.', {
     'Gezongen?': 'zing', 'Klop eens.': 'klop' }],
    vier: ['neutraal', 'Met vier kun je nog een gesprek voeren. Ik ben zeven. Bij acht ga ik op mijn tenen staan.', {
     'Je staat al op je tenen.': 'tenen', 'Ga jij maar eerst.': 'eindeerst' }],
    negen: ['verbaasd', 'O jee. Ga maar voor. Nee, echt. Ik denk wel aan iets droogs. Beschuit. Zand. De afwasborstel van mijn oom.', {
     'Dank je. Beschuit.': 'eindbeschuit', 'Zullen we kloppen?': 'klop' }],
    zing: ['blij', 'Heel zacht. Iets van vroeger. Alleen loopt de kraan, dus ik mis steeds de helft van het refrein.', {
     'Zing het refrein dan mee.': 'eindkoor', 'Dan komt er nog een couplet.': 'tenen' }],
    klop: ['verdrietig', 'Dan roept diegene: bezet! En dan roep ik: sorry! En dan komt die deur open en moeten we elkaar aankijken.', {
     'Klop en draai je om.': 'eindomdraai', 'Ik klop wel.': 'eindheld' }],
    tenen: ['verdrietig', 'Dit is ballet inmiddels. Praat tegen me. Over iets wat niks met water te maken heeft.', {
     'De Sahara.': 'eindsahara', 'Een waterval.': 'eindwaterval' }],
    eindeerst: ['blij', 'Jij bent een goed mens. Als ik ooit iets kan terugdoen, in een andere rij, dan zeg je het.',
      { weerzien: 'Jij liet me voorgaan. Bij die wc. Ik heb sindsdien al vier mensen voor laten gaan. Bij de kaas, maar toch.' }],
    eindbeschuit: ['neutraal', "Met niks erop. Zo'n heel oude. Ga maar, ga maar. Ik sta hier prima, met mijn beschuit.",
      { weerzien: 'Hé, negen! Hoe is het nu? Eén? Twee? Je loopt in elk geval een stuk rustiger.' }],
    eindkoor: ['blij', 'La la… Hoor je dat? Hij zingt terug! We zijn een duo! Met een deur ertussen!',
      { weerzien: 'De zanger kwam eruit, die keer. Hij knikte, heel plechtig. Hij had zijn handen heel goed gewassen.' }],
    eindomdraai: ['blij', 'Alsof ik toevallig met mijn knokkels langs die deur kwam. Briljant. Ik doe het. Bijna. Nu.',
      { weerzien: 'Ik heb geklopt en me omgedraaid. En toen stond ik oog in oog met de rij. Daar had ik niet aan gedacht.' }],
    eindheld: ['blij', 'Jij gewoon met je hand! Ik ga achter je staan. Als het misgaat, ken ik je niet.',
      { weerzien: 'Die dag met dat kloppen, daar vertel ik nog over. Jij bent in mijn verhaal wel iets groter geworden.' }],
    eindsahara: ['blij', 'Mooi. Duin. Nog een duin. Een kameel, die heel lang niks hoeft. Wat een beest. Daar ga ik aan denken.',
      { weerzien: 'De Sahara heeft mij toen gered. Net aan. Ik wil er nu ook echt een keer heen.' }],
    eindwaterval: ['boos', 'NEE. O, dat is laag. Dat is echt heel laag. … Ha. … Niet laten lachen!',
      { weerzien: 'Jij. Van die waterval. Ik heb je nog niet vergeven. Maar ik gebruik hem nu zelf ook, op mijn broer.' }],
  }),

  gesprek('jij-raapt-op',
    { over: 'ontmoeting', titel: 'Iemand die telt wat goed gaat', leeftijd: ['oud', 'volwassen'], als: { gebeurt: 'opgeraapt' } }, {
    begin: ['blij', 'Dank je wel. Voor wat je daar opraapte. Dat zag ik.', {
     'O, dat was niks.': 'niks', 'Het lag in de weg.': 'weg', 'Graag gedaan.': 'graag' }],
    niks: ['neutraal', 'Er liepen er dertien langs. Eentje stapte er heel sierlijk overheen, dat was bijna dansen. En toen kwam jij.', {
     'Heb je dat geteld?': 'tellen', 'Raap jij ook weleens op?': 'jij' }],
    weg: ['blij', 'Bij jou niet. Je maakte er een omweg voor. Ik heb het hele traject gevolgd.', {
     'Betrapt.': 'tellen', 'Raap jij ook weleens op?': 'jij' }],
    graag: ['blij', 'Kijk. Die kan een bedankje aannemen. De meesten beginnen dan over het weer.', {
     'Fris, hè, vandaag.': ['tellen', 'Haha! Ja, precies zo. Dat kan ik dan weer noteren.'], 'Raap jij ook weleens op?': 'jij' }],
    tellen: ['neutraal', 'Ik zit hier elke week te wachten tot het koor van mijn vrouw klaar is.',
      'Vroeger telde ik wat er misging. Daar word je heel zuur van.', { 'En nu?': 'nu', 'Hoe zuur?': 'zuur' }],
    jij: ['blij', 'Graag. Maar als ik eenmaal beneden ben, moet iemand mij oprapen. Dus ik doe de boekhouding.', {
     'Wat staat er in de boeken?': 'nu', 'Dan zijn we samen een heel team.': 'eindteam' }],
    nu: ['blij', 'Nu tel ik wat er goed gaat. Een deur die wordt opengehouden. Iemand die op iemand wacht. Jij bent nummer vier.', {
     'Wie was nummer drie?': 'drie', 'Vier is niet veel.': 'veel' }],
    zuur: ['verdrietig',
      'Mijn kleindochter van vijf zei: jij kijkt altijd alsof het brood op is. Vijf! Die avond heb ik een nieuw schriftje gekocht.', {
     'En nu tel je andere dingen.': 'nu', 'En, is het brood op?': 'eindbrood' }],
    drie: ['blij',
      'Een jongen liet een mevrouw voorgaan bij de deur. Maar die mevrouw liet hém voorgaan. Daar hebben ze een minuut gestaan.', {
     'Wie won er?': 'eindwon', 'Dat zijn er dan twee.': 'eindtwee' }],
    veel: ['neutraal', 'Ik tel streng. Een glimlach alleen is een halve. Anders zit het schrift zo vol, op een zonnige dag.', {
     'Hier. Een halve.': 'eindhalf', 'Ik ga er nog een halen.': 'eindhaal' }],
    eindteam: ['blij', 'Jij de knieën, ik het potlood. Daar kunnen ze bij de gemeente nog wat van leren.',
      { weerzien: 'Daar zijn de knieën! Het potlood is er ook. Vandaag al zes, en eentje was een hond.' }],
    eindbrood: ['blij',
      'Er is zat. Neem anders een krentenbol, ik heb er twee. Nee? Dan schrijf ik op: wilde geen krentenbol. Dat is een neutrale.',
      { weerzien: 'Mijn kleindochter zegt dat ik nu kijk alsof er taart is. Dat staat op de eerste bladzijde.' }],
    eindwon: ['blij', 'Een vrouw met een kinderwagen. Die zei: pardon, en reed er tussendoor. Terecht. Dat was nummer drieënhalf.',
      { weerzien: 'Het zijn er vandaag al negen. Mijn vrouw denkt dat ik overdrijf. Zij zit in een koor, die hoort nooit iets goeds.' }],
    eindtwee: ['verbaasd', '… Verdraaid. Dan ben jij nummer vijf. Wacht, even gummen. Het is wel fijn als er iemand meekijkt.',
      { weerzien: 'De accountant! Kijk even mee. Iemand die een kat uit een boom praat, is dat één of twee?' }],
    eindhalf: ['blij', 'Dat was een hele. Met tanden. Die reken ik niet als half, daar ben ik eerlijk in.',
      { weerzien: 'Kijk, daar is die hele glimlach. Ik heb je apart staan, achterin. Bij de bijzondere gevallen.' }],
    eindhaal: ['blij', 'Doe je dat? Dan hou ik een regel vrij. Niet te ver weg, hoor. Mijn ogen gaan maar tot die klok.',
      { weerzien: 'Die regel staat nog open. Ik heb er met potlood een streepje gezet. Voor als je tijd hebt.' }],
  }),

  gesprek('uit-mijn-hand', { over: 'studie', titel: 'Betrapt met een leeg zakje', leeftijd: ['jong'], als: { gebeurt: 'afval' } }, {
    begin: ['verbaasd', 'Ik weet het. Ik zag jou kijken. Het waaide uit mijn hand.', {
     'Welke wind?': 'wind', 'Kan gebeuren.': 'kan', 'Het ligt er nog.': 'ligt' }],
    wind: ['neutraal', 'Oké. Er was geen wind. Mijn hand ging open. Dat is iets anders dan gooien, vind ik.', {
     'Dat verschil is heel dun.': 'dun', 'Waarom ging hij open?': 'waarom' }],
    kan: ['verdrietig', 'Nou ben je ook nog aardig. Dat is veel erger. Als iemand boos is, kan ik tenminste boos terug doen.', {
     'Zal ik boos doen?': 'boos', 'Gaat het wel met je?': 'waarom' }],
    ligt: ['verdrietig', 'Ja. En er staat een lachend gezichtje op. Dat ligt daar nu naar me te lachen.', {
     'Dan moet je het redden.': 'red', 'Zware dag?': 'waarom' }],
    dun: ['neutraal',
      'Dat zegt mijn zusje ook. Die raapt alles op. Op vakantie had ze een hele tas vol. Van andere mensen! Boven op een berg!', {
     'Dan heeft je zusje gelijk.': 'zus',
      'Zat er iets leuks tussen?': ['zus', 'Een dobbelsteen. En een tand, dacht ze, maar dat was een pinda.'] }],
    waarom: ['verdrietig',
      'Ik kreeg een toets terug. Weer een vier. En toen was dat zakje leeg, en toen dacht ik: ook goed. Alles op de grond.', {
     'Dat snap ik wel.': 'vier', 'Welk vak?': ['vier', 'Aardrijkskunde. Ik weet dus niet eens waar dat zakje precies ligt.'] }],
    boos: ['blij', '… Was dat hem? Dat was niks. Mijn oma kan het met één wenkbrauw.', {
     'En dan ruim jij het op?': 'red', 'Ik moet nog oefenen.': ['red', 'Ja. Meer met je kin. … Oké, ik ga al.'] }],
    zus: ['boos', 'Ze is elf en ze heeft altijd gelijk. Weet je hoe vermoeiend dat is? Bij het ontbijt al!', {
     'Raap het op, dan heb jij het een keer.': 'eindgelijk', 'Ik was vroeger ook zo.': 'eindook' }],
    vier: ['verdrietig', 'Ik moet het thuis nog vertellen. Ik ga eerst nog een paar rondjes lopen.', {
     'Begin met dat zakje. Dat is makkelijker.': 'red', 'Vertel het tijdens de afwas.': 'eindafwas' }],
    red: ['neutraal', 'Goed. Kijk. Ik loop. Ik buk. … Hij plakt. Iew. En nu?', {
     'Die bak daar.': 'eindbak', 'Nu ben je een held.': 'eindheld' }],
    eindgelijk: ['blij', 'Dan stuur ik haar een foto! Van mij, met dat zakje, bij de prullenbak. Zonder tekst. Dat gaat ze haten.',
      { weerzien: 'Mijn zusje stuurde een foto terug. Zij, met een heel karretje. Een karretje! Ik geef het op.' }],
    eindook: ['verbaasd', 'Echt? En ben je toen nog normaal geworden? … Ja, best wel. Dan is er hoop voor haar.',
      { weerzien: 'Ik zei tegen mijn zusje dat ik iemand had ontmoet die vroeger ook zo was. Ze vroeg: hoe is het afgelopen?' }],
    eindafwas: ['neutraal',
      'Omdat je dan niet hoeft te kijken? Dat is slim. Ik droog af, mijn vader wast. Oké. En ik pak dat zakje heus wel.',
      { weerzien: 'Het ging goed, bij de afwas. Mijn vader zei: ik had een drie, voor hetzelfde vak. En toen gooide hij met schuim.' }],
    eindbak: ['blij', 'Raak! Van twee meter! Zag je dat? Dat was dus mijn eerste goede ding vandaag. En het ging in de prullenbak.',
      { weerzien: 'Ik had een zes! Een zés! Voor die herkansing. Het blaadje heb ik niet weggegooid.' }],
    eindheld: ['neutraal', 'Een plakkerige held. Zeg het niet te hard, straks willen ze dat ik het elke dag doe.',
      { weerzien: 'Ik heb er weer een opgeraapt. Niet eens van mij. Per ongeluk hoor. Mijn hand ging gewoon dicht.' }],
  }),
];
