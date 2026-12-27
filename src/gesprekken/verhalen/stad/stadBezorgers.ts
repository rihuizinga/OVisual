import { gesprek } from '@/lib/gesprek/schrijf';

/** Bezorgers onderweg, met net te weinig tijd en net te veel verhalen. */
export default [
  gesprek('bezorger-huisnummer', { over: 'werk', titel: 'Een huisnummer dat er niet is', rol: 'bezorger', als: { plek: ['stad'] } }, {
    begin: ['neutraal', 'Hé, woon jij hier? Ik zoek een huis tussen elf en dertien. Er is geen huis tussen elf en dertien.', {
     'Dan is het aan de overkant.': 'overkant', 'Bel eens bij elf aan.': 'elf', 'Misschien is het geheim.': 'geheim' }],
    overkant: ['neutraal', 'Daar ben ik geweest. Daar begint het bij tachtig. Wie bedenkt dat?', {
     'Iemand met haast.': 'haast',
      'Iemand die van puzzels houdt.': ['haast', 'Dan is het dezelfde als die van de bushaltes. Ik voel het.'] }],
    elf: ['blij', 'Gedaan. Een heel lieve mevrouw. Ze zei: "Dat is achterom, door de poort, langs de geit."', {
     'Een geit?': 'geit', 'En klopte dat?': ['geit', 'Voor de helft.'] }],
    geheim: ['blij', 'Dat dacht ik ook. Op je tenen, drie keer kloppen, en dan schuift er een muur open.', {
     'Heb je geklopt?': 'klop', 'Wat bezorg je eigenlijk?': 'pakje' }],
    haast: ['blij', 'Dat moet wel. En ik ben de klos. Mijn teller loopt, en ik loop de andere kant op.', {
     'Bel de klant.': 'bellen', 'Bel eens bij elf aan.': 'elf' }],
    geit: ['verbaasd', 'Die geit bestaat! Hij at van mijn vestje. Maar twaalf was er niet. Wel een schuurtje met een bel.', {
     'Heb je aangebeld?': 'klop', 'Wat zat er in het pakje?': 'pakje' }],
    klop: ['blij', 'Er deed een jongen open met verf in zijn haar. "Ben ik twaalf?" zei hij. "Ik wist het niet."', {
     'Wat een vondst.': ['eindtwaalf', 'Voor hem ook. En hij woont er al een tijd.'], 'Woonde hij daar al lang?': 'eindtwaalf' }],
    pakje: ['neutraal', 'Een huisnummer. Dat staat op de doos. Eén huisnummer, van messing. Ik zweer het je.', {
     'Dan kon je het niet vinden, nee.': 'eindnummer', 'Hang het zelf ergens op.': ['eindnummer', 'Dat is geen gek idee.'] }],
    bellen: ['blij', 'Ik heb gebeld. Hij zegt: "Ik zie je lopen." En dan hangt hij op.', {
     'Zwaai eens rond.': 'eindzwaai', 'Hij zit dus hoog.': ['eindzwaai', 'Even omhoog kijken.'] }],
    eindtwaalf: ['blij', 'Drie jaar. Hij dacht dat hij gewoon nooit post kreeg. Ik heb hem even vastgehouden.',
      { weerzien: 'Nummer twaalf krijgt nu elke week iets. Volgens mij bestelt hij het zodat ik langskom.' }],
    eindnummer: ['blij', 'Dat is dan mijn goede daad van vandaag. Hij krijgt het van me, en hij mag het zelf vastschroeven.',
      { weerzien: 'Ik reed er net langs. Nummer twaalf! In messing! Hij hangt ondersteboven, maar toch.' }],
    eindzwaai: ['blij', '… Ja! Daar! Een zolderraam, en een hand! Hé, ik kom eraan! Hou die geit vast!',
      { weerzien: 'Hij zwaait nu altijd als ik door de straat kom. Ook als er niks voor hem is.' }],
  }),

  gesprek('bezorger-scheve-pizza', { over: 'werk', titel: 'Eerst was het een ronde pizza', rol: 'bezorger', als: { plek: ['stad'] } }, {
    begin: ['verbaasd', 'Heb jij toevallig een geodriehoek? Ik heb een pizza die niet meer rond is.', {
     'Wat is er gebeurd?': 'gebeurd', 'Laat eens zien.': 'zien', 'Wat is hij nu dan?': 'vorm' }],
    gebeurd: ['neutraal', 'Een duik van een stoeprand. Ik bleef overeind. De pizza niet.', {
     'En de doos?': 'zien', 'Jij bent heel, dat telt.': 'heel' }],
    zien: ['blij', 'Kijk. Alle champignons wonen nu links. Rechts is het een heel leeg land.', {
     'Verdeel ze opnieuw.': 'eerlijk', 'Zeg dat het kunst is.': 'kunst' }],
    vorm: ['neutraal', 'Een halve maan. Met een baai erin. Als je hem kantelt, lijkt het op Texel.', {
     'Texel is duurder.': 'kunst', 'Draai de doos gewoon om.': 'eerlijk' }],
    heel: ['blij', 'Dat zegt mijn moeder ook. Dat zegt de klant alleen nooit. Die zegt: "Waar is de kaas?"', {
     'En waar is de kaas?': 'kaas', 'Vertel wat er gebeurd is.': ['eerlijk', 'Geen smoesjes, bedoel je?'] }],
    eerlijk: ['neutraal', 'Nee. Ik ga het gewoon zeggen. Eerlijk is eerlijk, en ik kan heel zielig kijken.', {
     'Doe eens voor.': 'eindzielig', 'Goed plan.': ['eindzielig', 'Vind je? Kijk, zo dan.'] }],
    kunst: ['blij', '"Texel bij avond. Tomaat op karton." Dan moet ik er ook nog mijn naam op zetten.', {
     'En fooi vragen.': ['eindkunst', 'Fooi! Daar had ik nog niet aan gedacht.'], 'Rechtsonder, in ketchup.': 'eindkunst' }],
    kaas: ['verbaasd', 'Die zit tegen het deksel. Hij heeft zich vastgehouden. Dat had ik ook gedaan.', {
     'Schraap hem er weer af.': ['eindkaas', 'Nee joh, dat laat ik mooi zo.'], 'Dan is het nu twee gerechten.': 'eindkaas' }],
    eindzielig: ['blij', 'Zo. Lip naar voren, hoofd een beetje scheef. Vorige keer kreeg ik er een punt van mee.',
      { weerzien: 'Ze lachten zo hard dat ik mee moest eten. Aan de linkerkant.' }],
    eindkunst: ['blij', 'Als dit lukt, open ik een museum. Alleen dozen. Entree via de keuken.',
      { weerzien: 'Ze hebben hem niet opgegeten. Ze hebben hem opgehangen! En toen toch maar wat besteld.' }],
    eindkaas: ['blij', 'Pizza, en daarbij een deksel met kaas. Dat is gewoon een voorgerecht. Dank je!',
      { weerzien: 'Ze vroegen vandaag of die losse deksel er weer bij kon. Die losse deksel!' }],
  }),

  gesprek('bezorger-bij-de-buren', { over: 'werk', titel: 'Altijd alles bij dezelfde buurman', rol: 'bezorger', als: { plek: ['stad'] } }, {
    begin: ['blij', 'Weet je wie de belangrijkste mens is van deze straat? Meneer op nummer vier. Die is altijd thuis.', {
     'Wat doet hij dan?': 'doet', 'Voor de pakjes?': 'pakjes', 'En als hij weg is?': 'weg' }],
    doet: ['blij', 'Opendoen. Dat is zijn vak. "Voor wie nu weer?" zegt hij. En dan straalt hij helemaal.', {
     'Heeft hij zelf wel post?': 'post', 'Een echt talent.': 'pakjes' }],
    pakjes: ['blij', 'Zijn gang is een magazijn. Er stond laatst een kajak. Hij zei: die is van drie hoog, die komt vanavond.', {
     'Hoe krijg je die naar boven?': 'kajak', 'Klaagt hij nooit?': 'klaagt' }],
    weg: ['verbaasd', 'Eén keer. Naar de kapper. De hele straat stond stil. Letterlijk, we stonden met vier busjes achter elkaar.', {
     'En toen kwam hij terug.': 'held',
      'Hij moet een reserve hebben.': ['held', 'Die is er niet. Dus we wachtten, tot hij de hoek om kwam.'] }],
    post: ['verdrietig', 'Nooit. Dat viel me op. Zeven jaar pakjes aannemen, en er was er niet één voor hem.', {
     'Dan sturen we hem iets.': 'sturen',
      'Weet de straat dat?': ['sturen', 'De straat wist van niks. Dus wie moest er iets sturen? Ik.'] }],
    kajak: ['blij', 'Dat vroeg hij ook. Ze gingen er samen mee naar buiten. Ze hebben hem toen maar in het water gelegd.', {
     'Slim. Dat scheelt sjouwen.': ['eindkajak', 'En het zag er ook nog mooi uit.'], 'Voer hij mee?': 'eindkajak' }],
    klaagt: ['neutraal', 'Hij zegt: "Dan zie ik nog eens iemand." Dat zegt hij zo gewoon dat je er thuis nog aan denkt.', {
     'Dat onthoud ik.': 'eindbel', 'Bel vaker aan dan nodig.': ['eindbel', 'Dat doe ik al.'] }],
    held: ['blij', 'Met heel kort haar, en met zijn armen al vooruit. We hebben geklapt. Hij werd er rood van. Overal.', {
     'Dat gun ik hem.': ['eindbel', 'Ik ook. Daarom ga ik er zo graag langs.'],
      'Ook op zijn hoofd.': ['eindbel', 'Vooral daar. Ik ga er sindsdien extra vaak langs.'] }],
    sturen: ['blij', 'Dat heb ik gedaan. Een doos. "Voor u," zei ik. Hij zei: "Voor wie?" "Voor ú." Hij moest even gaan zitten.', {
     'Wat zat erin?': 'einddoos', 'Nu moet ik ook even zitten.': ['einddoos', 'Wacht, je weet nog niet eens wat erin zat.'] }],
    eindkajak: ['blij', 'Hij zat voorop. Met een hoed. Hij schijnt heel goed te kunnen sturen. Met zijn stem dan.',
      { weerzien: 'Vier is weer weg. Peddelen. We hebben nu een briefje op de deur, en een vlag.' }],
    eindbel: ['blij', 'Soms heb ik niks voor hem en bel ik toch aan. Dan zeg ik: "Foutje!" Hij weet best hoe het zit.',
      { weerzien: 'Ik ben net langs geweest bij vier. Foutje. Het was twintig minuten.' }],
    einddoos: ['blij', 'Sloffen. Warme. Want hij loopt de hele dag naar die deur.',
      { weerzien: 'Hij doet nu open op zijn sloffen. Ze zijn bijna op. Er komen nieuwe aan. Niks zeggen.' }],
  }),

  gesprek('bezorger-tegenwind', { over: 'werk', titel: 'Altijd wind tegen', rol: 'bezorger', los: true, als: { plek: ['stad'] } }, {
    begin: ['neutraal', 'Leg mij eens uit: hoe kan het wind tegen zijn op de heenweg én op de terugweg?', {
     'Dat heet Nederland.': 'land', 'De wind draait mee.': 'mee', 'Trap wat harder.': 'hard' }],
    land: ['blij', 'Dan wil ik iemand spreken van de afdeling lucht.', {
     'Die is dicht vanwege de wind.': ['dicht', 'Typisch. Dan onderzoek ik het zelf.'], 'Wat zou je zeggen?': 'zeggen' }],
    mee: ['verbaasd', 'Met míj mee? Volgt hij mij? Dat verklaart waarom hij weet wanneer ik een grote doos heb.', {
     'Heb je dat vaak?': 'doos', 'Misschien vindt hij je leuk.': 'leuk' }],
    hard: ['neutraal', 'Als ik harder ga, waait het harder. Mijn collega zegt dat dat natuurkunde is. Ik vind het pesten.', {
     'Allebei kan.': ['zeggen', 'Dan ga ik er wat van zeggen. Hardop.'], 'Blijf dan eens stil.': 'dicht' }],
    dicht: ['blij', 'Ik deed het laatst: gewoon stilstaan. Windstil. Eén voet op de grond: niks. Voet eraf: BAM.', {
     'Dan is het persoonlijk.': 'leuk', 'Ga lopen.': ['doos', 'Heb ik ook gedaan. Met een heel grote doos.'] }],
    zeggen: ['blij', '"Beste wind. Je bent sterk, dat weten we nu. Ga eens duwen in plaats van trekken."', {
     'Heel beleefd.': 'eindbrief', 'Zeg het nu, hij luistert.': 'eindbrief' }],
    doos: ['blij', 'Een spiegel van anderhalve meter. Op mijn rug. Ik ben die dag achterstevoren een plein over gezeild.', {
     'Bleef hij heel?': 'eindzeil', 'Keek je mooi?': 'eindzeil' }],
    leuk: ['blij', 'Hij zit wel altijd aan mijn haar. En hij fluit. … O nee. Je hebt gelijk.', {
     'Zeg dat je bezet bent.': 'eindleuk', 'Dan duwt hij je morgen.': ['eindleuk', 'Dat risico neem ik.'] }],
    eindbrief: ['blij', 'Zo. Gezegd. Voel je dat? Niks! Hij denkt erover na. Ik ga gauw!',
      { weerzien: 'Hij heeft geantwoord. Hagel. Ik had er ook niet "beste" boven moeten zetten.' }],
    eindzeil: ['blij', 'Alles heel! De klant zei: wat bent u snel. Ik zei: ja. En toen kon ik niet meer terug.',
      { weerzien: 'Vandaag had ik wind mee. Echt waar. Ik ben voorbij het adres gevlogen, twee keer.' }],
    eindleuk: ['blij', 'Ik ga hem heel rustig laten merken dat ik alleen van zijn vriendin hou. De zon.',
      { weerzien: 'Kijk, hij doet het weer. Zo aan mijn capuchon. Wat een type.' }],
  }),
];
