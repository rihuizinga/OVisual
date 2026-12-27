import { gesprek } from '@/lib/gesprek/schrijf';

/** De eigenaar komt terug en ziet jou met de fiets. Nooit dreigend, wel duidelijk. */
export default [
  gesprek('eigenaar-herkent',
    { over: 'ontmoeting', titel: "Precies zo'n fiets als de mijne", leeftijd: ['jong',
      'volwassen', 'oud'], als: { gebeurt: 'fietsTerug' } }, {
    begin: ['verbaasd', "Hé! Hallo! Dat is grappig. Ik heb precies zo'n fiets.", "Met precies zo'n krasje.", {
     'Wat een toeval.': 'toeval', 'Dit is die van jou.': 'jou', 'Hoe kwam dat krasje erop?': 'kras' }],
    toeval: ['neutraal', 'Ja hè? En hij was ook op precies dezelfde plek. Tot net.', {
     'Dat is wel héél toevallig.': 'heel', 'Oké. Het is jouw fiets.': 'jou' }],
    jou: ['blij', 'Pfff. Goed. Ik dacht even dat ik gek werd. Ik heb drie keer onder dezelfde fiets gekeken.', {
     'Het spijt me echt.': 'spijt', 'Ik leende hem maar even.': 'leen' }],
    kras: ['neutraal', 'Een paaltje. Ik zwaaide naar iemand die ik kende. Het paaltje kende ik nog niet.', {
     'En die zwaaide terug?': 'zwaai', 'Ik zal hem teruggeven.': 'jou' }],
    heel: ['neutraal', 'Zal ik anders mijn sleuteltje proberen? Past hij, dan geloven we allebei niet meer in toeval.', {
     'Niet nodig. Hier.': 'teruggeven', 'Ik geloof nog in toeval. Dag!': 'doorfietsen' }],
    spijt: ['neutraal', 'Dat hoor ik wel. Sommige mensen zeggen sorry met hun mond. Jij doet het met je hele gezicht.', {
     'Hier, neem hem mee.': 'teruggeven',
      'Zal ik hem voor je terugzetten?': ['teruggeven', 'Op precies dezelfde plek graag. Dan klopt mijn wereld weer.'] }],
    leen: ['neutraal', 'Vraag het de volgende keer gewoon. Ik zeg heel vaak ja. Daar heb ik juist last van.', {
     'Mag ik hem dan nu lenen?': 'geleend', 'Dat had ik moeten doen.': 'teruggeven' }],
    zwaai: ['blij', 'Nee. Die dacht dat ik een wesp had.', {
     'Sorry. Je hebt al genoeg meegemaakt met die fiets.': 'spijt', 'Ik ga er nu maar vandoor.': 'doorfietsen' }],
    teruggeven: ['blij', 'Dank je wel. Ik ga hem nooit meer uit het oog verliezen. Of nou ja, tot morgen.',
      { weerzien: 'Hij is er nog! Ik kijk nu elke tien tellen. Het is vermoeiend, maar fijn.' }],
    geleend: ['blij', 'Eén keer het blok rond. En zwaai naar me als je langskomt, maar kijk uit voor paaltjes.',
      { weerzien: 'Je hebt netjes gezwaaid. En geen paaltje geraakt. Beter dan ik.' }],
    doorfietsen: ['verbaasd', 'Wacht! De versnelling! Je moet eerst terug naar… Nou zeg. Dat hoort hij straks zelf wel.',
      { weerzien: 'Jij was toch… O. Laat maar. Ik heb nu twee sloten. En een fluitje.' }],
  }),

  gesprek('eigenaar-citroen',
    { over: 'dagelijks', titel: 'Twee minuten binnen voor een citroen', leeftijd: ['volwassen', 'oud'], als: { gebeurt: 'fietsTerug' } }, {
    begin: ['neutraal', 'Ik was twee minuten binnen. Twee! Voor één citroen.', 'En toen had jij mijn fiets.', {
     'Hij stond daar zo mooi.': 'mooi', 'O nee. Is hij van jou?': 'jouw', 'Heb je de citroen wel?': 'citroen' }],
    mooi: ['neutraal', 'Mooi, ja. Dat vond ik ook. En ik dacht nog: wie pakt er nou een fiets in twee minuten? Nou. Hallo.', {
     'Hallo. Sorry.': 'jouw', 'Zie het als een les.': 'les' }],
    jouw: ['neutraal', 'Ja. Al elf jaar. We zijn samen verhuisd, twee keer. De tweede keer met een ficus achterop.', {
     'Dan geef ik hem snel terug.': 'teruggeven', 'Hij rijdt wel heerlijk.': 'heerlijk' }],
    citroen: ['blij', 'Ja, een mooie ook. Alleen had ik er nu liever een fiets bij.', {
     'Dan ruilen we.': 'ruil', 'Wat ga je ermee maken?': 'taart' }],
    les: ['verbaasd', 'Een les. Van degene met mijn fiets. Wil je dat nog een keer zeggen, en dan rustig luisteren?', {
     'Nee. Dat klonk niet goed.': 'teruggeven', 'Beter opletten, voortaan!': 'doorfietsen' }],
    heerlijk: ['blij', 'Dat is de zwaarste versnelling. Die zit vast. Je went eraan, en je krijgt er goede kuiten van.', {
     'Mag ik hem even lenen?': 'vraag', 'Ik voel het al. Hier is hij.': 'teruggeven' }],
    ruil: ['blij', 'Jij de citroen, ik de fiets? Dat is een heel slechte ruil voor jou. Doen we.', {
     'Afgesproken.': 'teruggeven', 'Ik lust geen citroen.': ['teruggeven', 'Dan hou ik ze allebei. Dit wordt een topdag.'] }],
    taart: ['neutraal', 'Citroentaart. Voor iemand die altijd te laat komt. En nu ben ik het zelf.', {
     'Dan moet je gauw gaan.': 'teruggeven', 'Mag ik hem na de taart eens lenen?': 'vraag' }],
    vraag: ['blij', 'Weet je wat zo gek is? Als je het gevraagd had, had ik niet eens gerend. Vraag het eens netjes.', {
     'Mag ik je fiets lenen?': 'geleend', 'Laat maar, ik loop wel.': 'teruggeven' }],
    teruggeven: ['blij', 'Dank je. En ik houd hem vast. Zelfs als ik alleen even omkijk.',
      { weerzien: 'Kijk, met één hand vast. Ook als ik moet niezen. Je weet maar nooit.' }],
    geleend: ['blij', 'Tot de hoek en terug dan. Ik wacht, en ik tel intussen de pitten in een citroen.',
      { weerzien: 'Er zaten zeven pitten in, die keer. En jij kwam gewoon terug. Dat vond ik mooier dan die taart.' }],
    doorfietsen: ['verdrietig', 'Daar gaan ze. Elf jaar samen. En er wordt niet eens omgekeken.',
      { weerzien: 'Mijn fiets en ik zijn weer samen, hoor. We praten er nog niet over.' }],
  }),

  gesprek('eigenaar-rijdt-beter',
    { over: 'hobby', titel: 'Bij jou zwabbert hij niet', leeftijd: ['volwassen', 'oud'], als: { gebeurt: 'fietsTerug' } }, {
    begin: ['blij', 'Kijk nou eens. Bij jou gaat hij gewoon rechtdoor.', 'Dat doet hij bij mij nooit.', {
     'Is dit jouw fiets?': 'jouw', 'Dank je wel?': 'dank', 'Ben je niet kwaad?': 'kwaad' }],
    jouw: ['blij', 'Ja, ja. Eigenlijk wilde ik roepen. Maar toen dacht ik: wat ziet dat er mooi uit.', {
     'Ik had het moeten vragen.': 'vragen', 'Bij jou zwabbert hij dus?': 'zwabber' }],
    dank: ['blij', 'Graag gedaan. Dat zeg ik nu wel, maar het is mijn fiets. Dus dat dankjewel klopt precies.', {
     'O! Dan ook nog sorry.': 'vragen', 'Hij is echt heel fijn.': 'zwabber' }],
    kwaad: ['neutraal', 'Een beetje, bij de brug. Toen moest ik lopen, en toen kwam ik een oude buurman tegen. Nu is het weg.', {
     'Hoe was het met hem?': 'buurman', 'Ik geef hem terug.': 'teruggeven' }],
    vragen: ['neutraal', 'Dat had gescheeld. Dan had ik gezegd: pas op voor de rem, die denkt altijd eerst even na.', {
     'Dat merkte ik, ja.': 'rem', 'Mag ik het nu nog vragen?': 'geleend' }],
    zwabber: ['blij', 'Altijd. Ik kijk naar gevels. En dan ga ik waar ik kijk. Thuis lopen ze liever.', {
     'Hier, zwabber maar verder.': 'teruggeven', 'Dan fiets ik wel voor jou rechtdoor.': 'doorfietsen' }],
    buurman: ['blij', 'Goed! Hij heeft een moestuin en een nieuwe heup. We hebben een hele tijd gekletst. Dankzij jou, eigenlijk.', {
     'Dan was het ergens goed voor.': 'goed', 'Neem je fiets maar mee.': 'teruggeven' }],
    rem: ['blij', 'Dan heb je dus ook die ene bocht gehad. Bij het water.', {
     'We praten er niet over.': 'goed', 'Hier heb je hem terug.': 'teruggeven' }],
    goed: ['blij', 'Ha! Je bent wel een fietsendief, hè. Maar een aardige.', {
     'Dat wil ik niet zijn. Hier.': 'teruggeven', 'Mag ik hem dan lenen?': 'geleend' }],
    teruggeven: ['blij', 'Fijn. En als je ooit een fiets zoekt die nadenkt: ik ken er een.',
      { weerzien: 'Ik zwabberde net langs, zag je dat? Het gaat weer helemaal zoals vroeger.' }],
    geleend: ['blij', 'Vooruit. Maar zet hem straks terug. Ik loop, en ik kijk wie ik tegenkom.',
      { weerzien: 'Ik kwam er nog twee tegen, die dag. Leen hem gerust nog eens.' }],
    doorfietsen: ['neutraal', 'Kijk, daar gaat hij. Kaarsrecht. Dat heeft hij bij mij nooit gewild.',
      { weerzien: 'Rijdt hij nog zo recht? Zeg maar dat ik niet jaloers ben. Alleen verbaasd.' }],
  }),

  gesprek('eigenaar-bliksem',
    { over: 'grappig', titel: 'De fiets heet Bliksem', leeftijd: ['kind', 'jong'], als: { gebeurt: 'fietsTerug' } }, {
    begin: ['verbaasd', 'Stop! Dat is Bliksem! Je hebt Bliksem!', {
     'Wie is Bliksem?': 'wie', 'Is dit jouw fiets?': 'jouw', 'Hij is niet zo snel.': 'snel' }],
    wie: ['neutraal', 'Mijn fiets! Het heeft ook op de bel gestaan, maar dat is eraf gesleten. Ik drukte te vaak.', {
     'Aangenaam, Bliksem.': 'aangenaam', 'Dan is hij dus van jou.': 'jouw' }],
    jouw: ['blij', "Ja. Zelf voor gespaard. Twee zomers auto's gewassen. Ook die onder de boom met al die vogels.", {
     'Dat wist ik niet. Sorry.': 'sorry', 'Dan heb je hem echt verdiend.': 'verdiend' }],
    snel: ['verbaasd', 'Niet zo snel? Dan moet je wel het geluid erbij maken!', {
     'Welk geluid?': 'geluid', 'Misschien ligt het aan mij.': 'jouw' }],
    aangenaam: ['neutraal', 'Hij zegt niks terug. Hij is verlegen bij mensen die hem zomaar meenemen.', {
     'Dat snap ik. Sorry, Bliksem.': 'sorry', 'Heeft hij een favoriete straat?': 'straat' }],
    sorry: ['neutraal', 'Het is wel oké. Maar ik dacht dat hij weg was. Ik had al een poster in mijn hoofd. Met een tekening.', {
     'Hier, neem hem maar gauw.': 'teruggeven', 'Wat kwam er op die poster?': 'poster' }],
    verdiend: ['blij', 'Ja. Soms droom ik dat hij kan vliegen. Maar dan moet hij wel van mij zijn, anders telt het niet.', {
     'Hij is van jou. Hier.': 'teruggeven', 'Ik ga proberen of het kan!': 'doorfietsen' }],
    geluid: ['blij', 'Zo: KSSSJJJ. En dan bij de bocht: WROEM. Zonder geluid is het gewoon een fiets.', {
     'KSSSJJJ!': ['geleend', 'Ja! Beter! Nu hoort hij je!'], 'Doe jij het maar. Hier is hij.': 'teruggeven' }],
    straat: ['neutraal', 'Die met de bobbels. Daar gaat zijn bel vanzelf.', {
     'Breng hem daar maar heen.': 'teruggeven', 'Mag ik één keer over de bobbels?': 'geleend' }],
    poster: ['blij', '"Gezocht: Bliksem. Lief. Bijt niet. Beloning: drie knikkers."', {
     'Drie knikkers is veel.': 'teruggeven', 'Dan verdien ik ze nu.': ['teruggeven', 'Goed. Maar die blauwe hou ik.'] }],
    teruggeven: ['blij', 'Dankjewel! Kom, Bliksem. Hij zei net iets. Hij zei: jij bent best oké.',
      { weerzien: 'Bliksem kijkt naar je. Dat is goed. Naar de meeste mensen kijkt hij niet.' }],
    geleend: ['blij', 'Eén keer dan. Maar wel met geluid, anders telt het niet. Ik tel tot twintig.',
      { weerzien: 'Ik was bij negentien toen je terugkwam. Bliksem vond het spannend.' }],
    doorfietsen: ['verbaasd', 'HÉ! Dat is de verkeerde kant! BLIKSEM, ONTHOU DE WEG!',
      { weerzien: 'Ik heb de poster toch maar opgehangen. Jij staat er ook op. Heel klein, met een vraagteken.' }],
  }),
];
