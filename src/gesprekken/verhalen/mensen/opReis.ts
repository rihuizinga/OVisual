import { gesprek } from '@/lib/gesprek/schrijf';

/** Mensen die onderweg net iets anders regelen, ruiken of vragen dan jij. */
export default [
  gesprek('rolstoel-uitzicht',
    { over: 'ov', kenmerk: 'rolstoel', titel: 'Reizen in een rolstoel', leeftijd: ['jong',
      'volwassen'], aard: ['nuchter', 'grappig', 'kortaf'] }, {
    begin: ['neutraal', 'Voor je begint: nee, ik heb geen hulp nodig. Ja, het is een mooie stoel. En ja, hij kan hard.', {
     'Hoe hard?': 'hard', 'Ik wilde naar de tijd vragen.': 'tijd', 'Hoe vaak krijg je dat?': 'vaak' }],
    tijd: ['blij', 'Ha. Oké, sorry. Punt voor jou. Dat was gewoon een normale vraag, daar moet ik weer aan wennen.', {
     'Wat vragen mensen dan?': 'vaak', 'Ga je ver weg vandaag?': 'weg' }],
    hard: ['blij', 'Harder dan goed is. In het centrum van Den Haag ben ik ooit aangehouden.',
      'De agent wist niet wat hij moest opschrijven. Fiets? Voetganger? Hij koos voor een gesprek.', {
     'En wat zei hij?': 'agent', 'Waar racet je heen?': 'weg' }],
    vaak: ['neutraal', 'Het ergst is als ze over me heen praten. Tegen mijn vriend: wil zij ook koffie?',
      'En hij kan geen koffie zetten én hij weet het niet, dus wat moet hij zeggen?', {
     'Wat zegt hij dan?': 'koffie', 'Dat zou mij gek maken.': 'gek' }],
    koffie: ['blij', 'Hij zegt: ik ken deze vrouw niet. En dan kijken ze allebei naar mij, en dan bestel ik.', {
     'Die houd je erin.': 'eindfam', 'Dan heb je een goeie.': 'eindvriend' }],
    weg: ['neutraal', 'Naar een concert.',
      'Dat betekent: van tevoren hulp aanvragen voor de plank, uitzoeken of de lift het doet, en een plan voor als het niet zo is.',
      'Wat regel jij van tevoren?', {
     'Eerlijk? Niks.': 'niks', 'Mijn oplader, soms.': ['niks', 'Je oplader. Dat had ik in mijn hoofd ook willen hebben, die plek.'] }],
    niks: ['neutraal', 'Dat bedoel ik niet lullig. Maar daar ben ik dus jaloers op. Niet op lopen. Op zomaar gaan.', {
     'Zo had ik het nooit bekeken.': ['zomaar', 'Geeft niet. Ik zeg het ook niet elke dag.'], 'Ging het ooit wel zomaar?': 'zomaar' }],
    zomaar: ['blij',
      'Eén keer! De bus kwam, de plank ging uit, en er was plek. Ik ben gewoon meegegaan. Naar Kijkduin. Zonder jas. Het was februari.', {
     'Hoe was Kijkduin?': 'eindkijk', 'Dat moet vaker kunnen.': 'eindvaker' }],
    agent: ['neutraal', 'Hij zei: mevrouw, dit is een winkelstraat.',
      'Ik zei: dan moet u de winkels ook iets langzamer zetten. Daar moest hij over nadenken.', {
     'Ik ook, eigenlijk.': ['eindboete', 'Mooi. Dan zijn we met zijn drieën.'], 'Geen boete dus?': 'eindboete2' }],
    eindvriend: ['blij', 'Ja, die mag blijven. Al zet hij nog steeds vreselijke koffie.',
      { weerzien: 'Hé. Mijn vriend heeft een cursus koffiezetten gedaan. Nu kent hij me weer wél, zegt hij.' }],
    eindkijk: ['blij', 'IJskoud. Fantastisch. Ik heb een oliebol gegeten met mijn wanten aan en ik heb met niemand iets afgesproken.',
      { weerzien: 'Ik ben weer zomaar ergens heen gegaan. Delfzijl. Vraag me niet waarom, dat is juist het punt.' }],
    eindvaker: ['neutraal',
      'Ja. Als jij ooit iets te zeggen krijgt over drempels: doe er iets aan. En tot dan: gewoon koffie vragen aan mij.',
      { weerzien: 'Al iets te zeggen gekregen over drempels? Nee? Ik ook niet. We houden vol.' }],
    eindboete: ['neutraal', 'Geen boete. Hij heeft een stukje met me meegerend. Voor de vorm, zei hij. Hij was snel buiten adem.',
      { weerzien: 'Nieuwe wielen. Ik zeg niks. Als je straks wind voelt, was ik dat.' }],
    eindfam: ['blij', 'Ja, die blijft. Al heb ik nu een heel café dat denkt dat ik elke week met een onbekende uitga.',
      { weerzien:
        'We zijn ringen gaan kopen. De juwelier vroeg: voor deze mevrouw? En hij zei: ik ken deze vrouw niet. Ik heb ja gezegd.' }],
    eindboete2: ['blij',
      'Nee. Hij zei: ik zou niet weten waar ik het moest invullen. Er is geen vakje voor. Dus heb ik hem gered, eigenlijk.',
      { weerzien: 'Er is nu een vakje. Nee hoor. Maar die agent zwaait nu altijd, en heel hard: langzaam, hè!' }],
    gek: ['neutraal', 'Mij ook. Dus ik heb iets bedacht.',
      'Als ze aan hem vragen wat ik wil, dan geef ik antwoord met een heel zware stem. Alsof hij buikspreekt.', {
     'Doe eens voor.': 'buik', 'En wat doet hij dan?': 'koffie' }],
    buik: ['blij', 'ZIJ WIL EEN CAPPUCCINO. … Zie je, nu zou iedereen naar jóú kijken. Ze denken dan dat jij het deed.', {
     'Ik beweeg mijn lippen de volgende keer mee.': 'eindbuik', 'En wat zegt je vriend ervan?': 'koffie' }],
    eindbuik: ['blij', 'Ja! Jij de lippen en ik de cappuccino! Daar kunnen we mee optreden. Mijn vriend mag de koffer dragen.',
      { weerzien: 'Mijn buikspreker! We moeten nog oefenen. ZIJ VINDT VAN WEL. … Zie je, je lippen waren te laat.' }],
  }),

  gesprek('op-het-gehoor',
    { over: 'ov', kenmerk: 'stok', titel: 'Reizen zonder te zien', leeftijd: ['volwassen',
      'jong', 'oud'], aard: ['nuchter', 'grappig', 'vriendelijk'] }, {
    begin: ['neutraal/luisteren', 'Jij hebt nieuwe schoenen. Of je loopt nog niet lekker.', {
     'Hoe hoor je dat?': 'hoor', 'Nieuw, ja. Ze knellen.': 'hoor', 'Kun je mij zien?': 'zien' }],
    zien: ['neutraal', 'Nee. Een beetje licht, links. De rest doe ik met oren en een stok. Je stond trouwens net op mijn ribbels.', {
     'O, sorry! Je ribbels?': 'ribbels', 'Wat hoor je allemaal?': 'hoor' }],
    hoor: ['neutraal',
      'Je hoort heel veel als je niet kijkt. Of een ruimte hoog is. Of iemand staat te twijfelen. Twijfelen klinkt als schuiven.', {
     'Dan hoor je mij vast de hele dag.': 'twijfel', 'Hoe vind je hier de weg?': 'ribbels' }],
    ribbels: ['neutraal', 'Die strepen op de grond. Dat is mijn stoep.',
      "Mensen zetten er hun koffer op, want het is zo'n mooie rechte lijn. Mijn stok vindt dan jouw koffer.", {
     'Ik ga erop letten. Echt.': 'letten', 'Wat was het gekste dat erop stond?': 'koffer' }],
    twijfel: ['blij', 'Jij schuift nu ook. Met links. Waar twijfel je over?', {
     'Of ik je iets mag vragen.': 'vragen', 'Over deze schoenen.': 'eindschoen' }],
    koffer: ['blij', 'Een man. Hij lag te slapen, met zijn hoofd op zijn rugzak, precies op de lijn.',
      'Ik tikte tegen zijn been en hij zei: vijf minuten nog, mam.', {
     'En gaf je hem die?': 'eindmam', 'Zeg dat het niet waar is.': 'eindmam2' }],
    vragen: ['neutraal', 'Alles mag. Behalve: hoeveel vingers steek ik op.', {
     'Hoe help ik iemand als jij goed?': 'helpen', 'Droom je in beelden?': 'droom' }],
    helpen: ['neutraal', 'Vraag het eerst. En pak me niet vast, bied je arm aan.',
      'Ooit heeft een aardige mevrouw me een trein in geduwd waar ik helemaal niet in wilde.', {
     'Nee! Waar kwam je terecht?': 'eindzwolle', 'Eerst vragen. Onthouden.': 'eindarm' }],
    droom: ['neutraal',
      'Vroeger wel, ik zag tot mijn negende. Nu vaker in stemmen. En in geuren. Mijn moeder is in mijn dromen altijd een gebakken ui.', {
     'Dat klinkt warm.': 'eindui2', 'Weet ze dat?': 'eindui' }],
    eindschoen: ['blij', 'Terugbrengen. Je kunt nog. Een schoen die je na een dag hoort, die hoor je over een jaar nog.',
      { weerzien: 'Hé, andere schoenen. Dit klinkt veel beter. Goed gedaan.' }],
    eindmam: ['neutraal', 'Ik zei: goed, maar dan opstaan. En hij zei: ja mam. Ik ben omgelopen.',
      { weerzien: 'Je bent het, van de koffers. Je staat er netjes naast vandaag. Ja, dat hoor ik.' }],
    eindzwolle: ['blij', 'In Zwolle. Ik moest naar de overkant van de straat, zeg maar. Leuke middag gehad, dat dan weer wel.',
      { weerzien: 'Ik ben nog eens naar Zwolle geweest. Nu expres. Het was minder spannend.' }],
    eindarm: ['neutraal',
      'Dan ben je beter dan driekwart van het land. En zeg even gedag als je wegloopt. Anders sta ik tegen een pilaar te praten.',
      { weerzien: 'Dag! Vorige keer zei je netjes gedag. Weet je hoeveel mensen dat vergeten? Ik heb goede vrienden onder de pilaren.' }],
    eindui: ['blij', 'Ze was eerst beledigd. En toen ging ze uien bakken. Zo is ze.',
      { weerzien: 'Mijn moeder vraagt nu bij elk telefoontje of ze nog een ui is. Ja mam.' }],
    eindui2: ['blij', 'Warm, ja, en een beetje bruin aan de rand. Er zijn mensen met een slechtere geur. Ik noem geen namen.',
      { weerzien:
        'Mijn moeder heeft het aan iedereen verteld, van die ui. Nu bakken al mijn tantes uien als ik langskom. Ik ruik de hele week.' }],
    eindmam2: ['neutraal',
      'Echt waar. Ik ben er zelf een beetje van geschrokken. Ik heb geen kinderen. En ik klonk precies als mijn eigen moeder.',
      { weerzien: 'Weet je nog, die jongen op de lijn? Hij heeft me herkend. Hij zei: hoi mam. Ik zei: jas dicht.' }],
    letten: ['neutraal', 'Dank je. Echt, dat zeggen meer mensen, en dan zetten ze hun koffer neer en zeggen ze: o. En dan zeg ik: ja. O.', {
     'Eén o te laat.': 'ozo', 'Wat was het gekste dat er lag?': 'koffer' }],
    ozo: ['blij',
      'Precies die! Ik verzamel ze. Een korte o is een rolkoffer. Een lange is een kinderwagen. En één keer was het: o god, mijn cello.', {
     'En die cello?': 'eindcello', 'Vond je weleens iets anders dan een koffer?': 'koffer' }],
    eindcello: ['blij', 'Ongedeerd. Hij heeft hem uitgepakt om het te laten horen.',
      'Zomaar, midden op het perron, één lange toon. Daar mag je van mij voor op de ribbels staan.',
      { weerzien: 'Ik heb een nieuwe o. Van een man met een taart. Heel hoog, heel kort, en daarna rook het naar mokka.' }],
  }),

  gesprek('wat-moet-ik-zien',
    { over: 'reisadvies', kenmerk: 'toerist', titel: 'Een toerist met één dag', leeftijd: ['volwassen',
      'jong', 'oud'], aard: ['vriendelijk', 'uitbundig', 'dromerig'] }, {
    begin: ['blij', 'Hallo! Ik kom uit Slovenië en ik heb één dag over. Eén! Waar moet ik heen? Maar niet wat in het boekje staat.', {
     'Wat vind je leuk?': 'leuk', 'Wat staat er in het boekje?': 'boekje', 'Blijf gewoon hier.': 'hier' }],
    boekje: ['neutraal',
      'Molens, kaas, een huis waar je drie uur in de rij staat. Dat heb ik gedaan. Het was mooi. Ik heb vooral veel ruggen gezien.', {
     'Wil je rust?': 'rust', 'Wil je iets geks?': 'gek' }],
    leuk: ['neutraal', 'Bij ons zijn bergen. Dus alles wat plat is, is voor mij exotisch.',
      'Ik stond gisteren bij een weiland en ik heb een half uur gekeken. Er was niks! Zo veel niks!', {
     'Dan weet ik er nog wel een paar.': 'rust', 'Wij vinden bergen juist bijzonder.': 'ruilen' }],
    hier: ['verbaasd', 'Hier? Op een station? … Hm. Wat kan ik hier zien dan?', {
     'Wie er op wie staat te wachten.': 'wachten',
      'Iedereen, eigenlijk.': ['wachten', 'Iedereen. Bij ons kom je naar een station en dan ga je weg. Jullie blijven staan.'] }],
    rust: ['neutraal', 'Ja, rust met water erbij. En iets warms te eten. Dat is hier moeilijk, heb ik gemerkt, warm eten voor zes uur.', {
     'Een veerpontje over een rivier.': 'pont', 'De duinen, en dan soep.': 'duin' }],
    gek: ['blij', 'Ja! Iets waarvan ze thuis zeggen: dat heb je verzonnen.', {
     'Een dorp met sloten als straat.': 'giet', 'Onder de zeespiegel staan.': 'zee' }],
    ruilen: ['blij', 'Dan moet jij bij ons komen. Dan zet ik jou op een berg, en jij zet mij in een weiland. En dan bellen we.', {
     'Afgesproken.': 'eindruil', 'Wie belt wie?': 'eindruil' }],
    wachten: ['neutraal', '… O ja. Er was hier net een vrouw met bloemen. Ze legde ze drie keer recht. Voor wie waren die, denk jij?', {
     'Haar dochter, na een lange reis.': 'eindbloem',
      'Iemand die ze niet goed kent. Nog niet.': ['eindbloem', 'Nog niet. Dat is een spannend woord, nog niet.'] }],
    pont: ['neutraal',
      'Een pontje! Met een man die de hele dag van de ene kant naar de andere kant gaat? En wat doet hij als er niemand komt?', {
     'Dan drinkt hij koffie.': 'eindpont',
      'Dan ga je hem dat vragen.': ['eindpont', 'In het Nederlands? Dan ga ik oefenen. Me-neer, bent u een-zaam?'] }],
    duin: ['blij', 'Duinen, dat zijn jullie bergen! Ik zal beleefd zijn als ik boven ben. Ik zal hijgen.', {
     'Dat waarderen we.': 'eindduin', 'Neem een trui mee.': 'eindtrui' }],
    giet: ['verbaasd', 'Dan komt de post met een boot? En als je ruzie hebt met de buren, dan moet je eerst varen? Dat is wijs geregeld.', {
     'Maar er zijn ook veel ruggen, in de zomer.': ['eindzee', 'Dan kijk ik naar ruggen. Ik ben niet moeilijk.'], 'Ga vroeg.': 'eindzee' }],
    zee: ['verbaasd', 'Onder de zee, maar dan droog? En jullie slapen gewoon? Mijn moeder zou met een zwemvest naar bed gaan.', {
     'We hebben goede pompen.': 'eindzee', 'We denken er niet te veel aan.': 'eindzee2' }],
    eindruil: ['blij', 'Jij, want jullie vinden bellen gezellig. Mijn berg staat achter het huis. Je vindt hem wel, hij is de hoge.',
      { weerzien: 'Ik ben terug! Met mijn zus. Ik heb haar in een weiland gezet. Ze is er nu nog.' }],
    eindbloem: ['neutraal',
      'Dan ga ik hier vandaag kijken wie er op wie wacht. Ik hoef nergens meer heen. Dit is een heel goede tip, weet je dat?',
      { weerzien:
        'Ik ben drie uur gebleven! Er kwam een man met een heel kleine koffer, en zij had bloemen. Ze huilden allebei. Ik ook.' }],
    eindpont: ['blij', 'Dan breng ik koek mee. En dan vaar ik de hele dag heen en weer. Thuis ga ik zeggen: ik heb gevaren in Nederland.',
      { weerzien: 'De pontman heet Cor. Ik ben zes keer overgevaren. Bij de zevende keer mocht ik de bel doen!' }],
    eindduin: ['blij', 'Trui, soep, hijgen. Ik heb een plan. Dank je, mens van het platte land!',
      { weerzien: 'Boven op het duin stond een bankje voor een prachtig uitzicht. Ik heb daar echt gehijgd. Van de wind.' }],
    eindzee: ['blij', 'Dit gelooft thuis dus niemand. Perfect. Dank je wel!',
      { weerzien: 'Ik zei het toch: ze geloofden me niet. Mijn oma vroeg of jullie kieuwen hebben. Ik heb gezegd dat ik het zou vragen.' }],
    eindtrui: ['blij', 'Een trui. Boven de drieëntwintig graden draag ik er thuis geen. Maar goed, ik geloof jullie met het weer.',
      { weerzien: 'Je had gelijk met die trui! Ik heb er nu een met een schaap. De wind ging dwars door het schaap heen.' }],
    eindzee2: ['verbaasd',
      'Niet aan denken. … Dus jullie zeggen het gewoon niet tegen de kinderen? Goed. Ik zeg het ook niet. Ik slaap boven.',
      { weerzien: 'Ik stond onder de zee, en ik was droog. Er stond een koe naast me. Die dacht er ook niet over na.' }],
  }),
];
