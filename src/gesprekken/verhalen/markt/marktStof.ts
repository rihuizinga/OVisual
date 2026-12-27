import { gesprek } from '@/lib/gesprek/schrijf';

export default [
  gesprek('stof-hoe-groot-is-je-raam',
    { over: 'dagelijks', rol: 'markt', titel: 'Hoe groot is je raam?', als: { plek: ['buiten'], bij: 'stofkraam' } }, {
    begin: ['blij', 'Laat me raden. Je zoekt iets voor een raam, en je hebt het raam niet opgemeten.', {
     'Hoe weet je dat?': 'weten', 'Ik heb het wél gemeten!': 'gemeten', 'Ik zoek helemaal geen raam.': 'geen' }],
    weten: ['neutraal', 'Je kijkt naar de stof, en dan spreid je je armen. Dat doen ze allemaal.', {
     'Het is ongeveer zó breed.': 'armen', 'Is dat dan fout?': 'fout' }],
    gemeten: ['verbaasd', 'Echt? Dat hoor ik één keer per jaar. En, wat was het?', {
     'Dat briefje ligt thuis.': 'briefje', 'Vier keer mijn schoen.': 'schoen' }],
    geen: ['blij', 'Gelukkig. Eindelijk iemand die gewoon komt voelen. Dat mag, daar is stof voor.', {
     'Wat voelt het zachtst?': 'zacht', 'Wat doen mensen er nog meer mee?': 'andere' }],
    armen: ['blij', 'Hou vast. Niet bewegen. En nu zo naar huis lopen, zonder je armen te laten zakken.', {
     'Door de poortjes van het station?': 'eindpoort', 'En in de trein?': 'eindtrein' }],
    fout: ['neutraal', 'Nee. Alleen worden armen onderweg langer. Zo heeft iemand nu gordijnen tot in de badkamer.', {
     'Dat is ook gezellig.': 'eindbad', 'Hoe moet het dan wel?': 'schoen' }],
    briefje: ['blij', 'Op de vensterbank, onder het raam dat je gemeten hebt. Daar ligt het altijd.', {
     'Precies daar.': 'eindbriefje', 'Ik kan iemand bellen.': 'bellen' }],
    schoen: ['blij', 'Een schoen is een prima maat. Als je maar steeds dezelfde neemt, en hem dan meebrengt.', {
     'Ik heb hem aan.': 'eindschoen', 'Ik draag meestal laarzen.': ['eindschoen', 'Laarzen! Dan wordt het een raam voor grote mensen.'] }],
    zacht: ['neutraal', 'Dat grijze. Er stond hier iemand die er met een wang op ging liggen. Tien tellen. Zei toen: dank je.', {
     'Dat snap ik wel.': 'eindwang', 'En jij liet dat zo?': ['eindwang', 'Natuurlijk. Ik heb de rij er even omheen geleid.'] }],
    andere: ['blij', 'Alles. Een cape. Een tent onder de tafel. Eén keer een pak voor een kat die ging trouwen.', {
     'Met wie?': 'kat', 'Die tent wil ik ook.': 'eindtent' }],
    bellen: ['neutraal/luisteren', 'Doe maar. Dan hoor je: welk raam? En dan zeg jij: dat ene. En dan wordt het stil.', {
     'We hebben er maar twee.': 'eindbriefje',
      'Je hebt dit vaker gehoord.': ['eindbriefje', 'Elke donderdag. Ik kan jullie allebei nadoen.'] }],
    kat: ['neutraal', 'Met de kat van de buren. Hij was op tijd. Zij lag op het schuurtje en deed alsof ze niks wist.', {
     'Arme kat.': 'eindkat', 'En het pak?': ['eindkat', 'Zat als gegoten. Dat maakte het erger.'] }],
    eindpoort: ['blij', 'Zijwaarts. Als een krab. En als er iemand vraagt wat je doet, zeg je: gordijnen.',
      { weerzien: 'Je armen hangen weer. Dan moeten we helemaal opnieuw beginnen.' }],
    eindtrein: ['blij', 'Dan heb je twee plaatsen nodig. Of je geeft links en rechts iemand een hand.',
      { weerzien: 'Heb je de maat nu? Of heb je er alleen vrienden aan overgehouden?' }],
    eindbad: ['blij', 'Dat zei die klant ook. Iedereen die nu binnenkomt denkt dat er een theater is.',
      { weerzien: 'Al gemeten? Met iets wat niet meegroeit?' }],
    eindbriefje: ['blij', 'Tot volgende week dus. Ik zeg altijd: de markt is er elke donderdag, en dat raam blijft ook wel zitten.',
      { weerzien: 'Heb je het briefje bij je? Nee. Ik zie het al aan je handen.' }],
    eindschoen: ['blij', 'Loop er dan voorzichtig mee. Als de hak slijt, worden je gordijnen te kort.',
      { weerzien: 'Zijn dat dezelfde schoenen? Goed zo. Wees er zuinig op.' }],
    eindwang: ['neutraal', 'Ja. Sommige mensen hoeven geen stof. Die moeten gewoon even ergens tegenaan.',
      { weerzien: 'Dat grijze ligt er nog. Ook als je niks zoekt.' }],
    eindtent: ['blij', 'Ben je nooit te oud voor. Lampje erin, koekje erbij, en niemand doet de deur open.',
      { weerzien: 'Staat de tent al? Wat is het wachtwoord?' }],
    eindkat: ['neutraal', 'Het pak ligt nu in zijn mand. Hij slaapt erop. Hij praat er niet over.',
      { weerzien: 'Je vraagt naar de kat. Hij is weer onder de katten. Dat is al heel wat.' }],
  }),

  gesprek('stof-aan-de-voldersgracht',
    { over: 'delft', rol: 'markt', titel: 'Een gracht voor de volders', als: { plek: ['buiten'], bij: 'stofkraam' } }, {
    begin: ['neutraal/praten', 'Hier vlak achter ligt de Voldersgracht. Weet je wat een volder deed?', {
     'Iets met volle emmers?': 'emmers', 'Papier vouwen?': 'vouwen', 'Iets met stof, als jij het vraagt.': 'stof' }],
    emmers: ['blij', 'Warm! Een volle kuip, met natte wol erin. En daar stond hij dan in te stampen.', {
     'Met zijn voeten?': 'voeten', 'Een hele dag?': 'dag' }],
    vouwen: ['blij', 'Mooi geprobeerd. Nee, een volder stampte op wol. Tot het dikke, stevige stof was.', {
     'Stampen? Waarmee?': 'voeten', 'En dat werd een jas?': 'jas' }],
    stof: ['blij', 'Betrapt. Hij maakte geweven wol dicht en stevig. Door erop te staan stampen, in een kuip.', {
     'In een kuip? Met zijn voeten?': 'voeten', 'Dat kan ik ook.': 'zelf' }],
    voeten: ['neutraal', 'Met zijn voeten, ja. In water met spul erin waar ik het tijdens het eten niet over heb.', {
     'Nu wil ik het weten.': 'spul', 'Laat maar.': 'eindlaat' }],
    dag: ['neutraal', 'Dag in, dag uit. Links, rechts, links, rechts. En nergens kwam je aan.', {
     'Net een loopband.': 'eindloopband', 'Kreeg je er wel mooie stof van?': 'jas' }],
    jas: ['blij', 'Zo dicht dat de regen er een tijdje over moest nadenken. Dat is nog steeds goede stof.', {
     'Die wil ik ook, in dit land.': 'eindregen', 'En nu wonen er mensen aan die gracht.': 'nu' }],
    zelf: ['blij', 'Als je ooit een wollen trui te heet hebt gewassen, heb je het al gedaan. Klein, dik en stevig.', {
     'Dus ik ben een volder.': 'eindtrui', 'Hij past nu een pop.': ['eindtrui', 'Dan heb je een heel warme pop. Dat is ook wat waard.'] }],
    spul: ['verbaasd', 'Klei, zeep… en plas. Echt waar. Dat maakte de wol schoon. Vraag me niet wie dat bedacht.', {
     'Bah! Schoon?': 'eindplas', 'Iemand moet de eerste zijn geweest.': ['eindplas', 'Iemand met een heel goed humeur. Of juist niet.'] }],
    nu: ['neutraal', 'Ja, en ze drinken er koffie aan het water. Op de plek waar iemand stond te stampen.', {
     'Weten zij dat?': ['eindkoffie', 'Ik denk het niet. Ze kijken vooral naar de eendjes.'],
      'Ik ga er straks even kijken.': 'eindkoffie' }],
    eindlaat: ['blij', 'Verstandig. Loop er straks gewoon langs. Het ruikt er nu naar koffie.',
      { weerzien: 'Je wilde het niet weten, en nu denk je er steeds aan. Ik zie het.' }],
    eindloopband: ['blij', 'Precies! Alleen had je er na afloop een jas van. Daar kan een sportschool niet tegenop.',
      { weerzien: 'Nog gesport? En, zit er al een jas in?' }],
    eindregen: ['neutraal', 'Dan moet je iemand zoeken met sterke benen en een kuip. Je ziet ze niet veel meer.',
      { weerzien: 'Nog droog? Dan heeft je jas het goed gedaan.' }],
    eindtrui: ['blij', 'Zeg dat voortaan ook thuis. Het is niet mislukt, het is gevold.',
      { weerzien: 'Heb je nog iets gevold deze week? Per ongeluk, bedoel ik?' }],
    eindplas: ['blij', 'En dan nu weer naar mijn stapels kijken. Die zijn gewoon gewassen. Met niks geks.',
      { weerzien: 'Je ruikt aan de stof. Het is echt alleen katoen, hoor. Ik beloof het.' }],
    eindkoffie: ['blij', 'Stamp anders even met je voeten als je daar zit. Zachtjes. Dan weet de gracht het weer.',
      { weerzien: 'Ben je op de gracht geweest? Heb je gestampt? Ik vraag het voor de volders.' }],
  }),

  gesprek('stof-welke-kleur-trui',
    { over: 'ontmoeting', rol: 'markt', titel: 'Welke kleur past bij jou?', als: { plek: ['buiten'], bij: 'stofkraam' } }, {
    begin: ['blij/kijken', 'Blijf eens zo staan. Ja. Ik zie een kleur bij jou.', {
     'Welke dan?': 'welke', 'Laat me raden: grijs.': 'grijs', 'Ik draag altijd hetzelfde.': 'zelfde' }],
    welke: ['neutraal', 'Dat hangt ervan af. Moet je opvallen vandaag, of juist niet?', {
     'Opvallen.': 'rood', 'Juist niet.': 'onzichtbaar', 'Wat raad je aan?': 'blauw' }],
    grijs: ['verbaasd', 'Grijs? Dat is voor maandagen en stoeptegels. Waarom denk je dat?', {
     'Het past overal bij.': 'overal', 'Dan zie je de vlekken niet.': 'vlek' }],
    zelfde: ['neutraal', 'Dan weet iedereen wie je bent. Al vergeten ze soms dat je er bent.', {
     'Dat is precies de bedoeling.': 'onzichtbaar', 'Dat klonk harder dan nodig.': 'sorry' }],
    rood: ['blij', 'Dan die rode. Daarmee ben je overal vijf minuten eerder dan je aankomt.', {
     'Dat scheelt met de trein.': 'eindtrein', 'Dat durf ik niet.': 'durf' }],
    onzichtbaar: ['neutraal', 'Donkerblauw. Daar kun je een heel feest mee overleven zonder dat iemand je vraagt te dansen.', {
     'Dat is de trui voor mij.': 'einddans', 'Een beetje dansen mag wel.': 'durf' }],
    blauw: ['blij', 'Gewoon blauw. We zijn in Delft. Je valt weg tegen de tegeltjes, en toch staat het je goed.', {
     'Blauw dus. Vanwege de stad.': 'eindblauw', 'En als ik geen tegeltje wil zijn?': 'rood' }],
    overal: ['neutraal', 'Ja. Maar jij hoeft niet overal bij te passen. Laat de rest maar eens bij jou passen.', {
     'Dat is mooi gezegd.': 'eindpassen', 'Ga je nu ook over levens?': 'levens' }],
    vlek: ['blij', 'Dat is waar. Dan moet je dat gele nemen. Dan is mosterd ineens een versiering.', {
     'Ik ken iemand die dat nodig heeft.': 'eindmosterd',
      'En koffie?': ['eindmosterd', 'Dan ga je met de koffie rond en zeg je dat het een patroon is.'] }],
    sorry: ['neutraal', 'Je hebt gelijk. Ik heb zelf thuis zeven keer dezelfde trui. Ik zei het tegen mezelf.', {
     'Zeven? Eentje per dag?': 'eindzeven', 'Dan zijn we met zijn tweeën.': ['eindzeven', 'Een club! En we hebben al een clubtrui.'] }],
    durf: ['blij', 'Begin met sokken. Niemand ziet ze. Alleen jij weet dat er onder die tafel een feestje is.', {
     'Rode sokken. Dat kan ik.': 'eindsok', 'En daarna?': 'daarna' }],
    levens: ['blij', 'Dat hoort erbij. Mensen komen voor een lap, en voor je het weet gaat het over een zwager.', {
     'Ik heb er ook een.': 'eindzwager', 'Dan hou ik het bij de lappen.': 'eindpassen' }],
    daarna: ['neutraal', 'Daarna een sjaal. En op een dag sta je in een gele broek op het perron en weet je niet hoe het kwam.', {
     'Daar ben ik een beetje bang voor.': 'eindsok', 'Daar kijk ik naar uit.': 'eindbroek' }],
    eindtrein: ['blij', 'De machinist ziet je ook beter staan. Al wacht hij er niet om. Dat heb ik geprobeerd.',
      { weerzien: 'Zie je, ik herkende je al van bij het standbeeld. Zonder rode trui.' }],
    einddans: ['blij', 'Bij de muur, bij de chips, en om elf uur een jas aan. Een perfecte avond.',
      { weerzien: 'Hoe was het feest? Heeft iemand je gezien? Nee? Gefeliciteerd.' }],
    eindblauw: ['blij', 'Eén raad: niet te lang stilstaan voor een souvenirwinkel. Straks zetten ze je in de etalage.',
      { weerzien: 'Je bent niet in een etalage beland. Dan liep je goed door.' }],
    eindpassen: ['neutraal', 'Zo is het. En als het toch niet past, is er altijd nog een zoom.',
      { weerzien: 'Pas je nog een beetje? In je trui, en in de rest?' }],
    eindmosterd: ['blij', 'Zo verkoop ik eigenlijk alles. Geen vlek, een patroon. Geen gat, een raampje.',
      { weerzien: 'Is dat een vlek? O nee. Een patroon. Staat je goed.' }],
    eindzeven: ['blij', 'Ja, en ik denk elke ochtend na over welke. Ik neem altijd de bovenste.',
      { weerzien: 'Kijk, dezelfde trui. Allebei. Wij hebben tijd over in ons leven.' }],
    eindsok: ['blij', 'Precies. En als het een zware dag is, trek je je broekspijp een stukje op en kijk je even.',
      { weerzien: 'Laat eens zien. Broekspijp omhoog. Nee? Volgende keer dan.' }],
    eindzwager: ['blij', 'Iedereen. En ergens op een andere markt staat hij nu over jou te vertellen.',
      { weerzien: 'Hoe is het met je zwager? Ik heb steeds het gevoel dat ik hem ken.' }],
    eindbroek: ['blij', 'Zwaai dan even als je langskomt. Ik zie je van ver genoeg.',
      { weerzien: 'Nog geen gele broek. Geeft niks. Zoiets moet rijpen.' }],
  }),

  gesprek('stof-blauw-was-eerst-grijs',
    { over: 'delft', rol: 'markt', titel: 'Delfts blauw begint niet blauw', als: { plek: ['buiten'], bij: 'stofkraam' } }, {
    begin: ['blij/praten', 'Iedereen vraagt hier om blauw. Weet je dat Delfts blauw niet blauw is als ze het schilderen?', {
     'Wat is het dan?': 'zwart', 'Dat verzin je.': 'verzin', 'Dan heb ik een nepbord.': 'bord' }],
    zwart: ['neutraal', 'Bijna zwart. Een grauw papje. Pas in de oven wordt het blauw.', {
     'Dus je ziet niet wat je doet?': 'blind', 'Net als bij brood.': 'brood' }],
    verzin: ['blij', 'Ik verzin veel, maar dit niet. De verf is grijs of zwart. De oven maakt er blauw van.', {
     'Hoe weet je dan wat je schildert?': 'blind', 'Wat verzin je dan wél?': 'wel' }],
    bord: ['blij', 'Welnee. Als het nu blauw is, is het in de oven geweest. Of het is een sticker.', {
     'Hoe zie ik het verschil?': 'verschil', 'Het was een cadeau. Ik vraag niks.': 'eindcadeau' }],
    blind: ['neutraal', 'Je moet erop vertrouwen. En gummen kan niet. Een foutje blijft staan, of je maakt er een vogeltje van.', {
     'Ik zou zo zenuwachtig zijn.': 'zenuw', 'Dat is mooi, eigenlijk.': 'mooi' }],
    brood: ['blij', 'Ja! Je doet er iets bleeks in en je hoopt. Moet je bij het brood vertellen, daar doen ze net zo.', {
     'En als het mislukt?': 'mislukt', 'En ze zien niet wat ze schilderen?': 'blind' }],
    wel: ['neutraal', 'Dat dit de laatste rol is. En dat ik niet moe ben. De rest is allemaal waar.', {
     'Dat van die laatste rol geloofde ik.': 'eindrol', 'Ga dan even zitten.': 'eindzit' }],
    verschil: ['neutraal', 'Kijk goed naar de lijntjes. Van een hand is er altijd eentje een beetje bibberig. Een sticker bibbert niet.', {
     'Dat foutje is dus het mooie.': 'mooi', 'Ik bibber zelf ook.': 'zenuw' }],
    zenuw: ['blij', 'Ik ook. Bij het knippen net zo. Als de schaar erin gaat, hou ik nog altijd mijn adem in.', {
     'Na al die jaren?': 'eindadem', 'Knip je weleens scheef?': 'mislukt' }],
    mooi: ['blij', 'Vind ik ook. Een bibber is een handtekening. Dan weet je dat er iemand gezeten heeft.', {
     'Zo ga ik naar alles kijken.': 'eindbibber', 'En als het echt misgaat?': 'mislukt' }],
    mislukt: ['neutraal', 'Bij hen een scherf, bij mij een lapje. En er is altijd wel iemand die precies dat stukje zoekt.', {
     'Dat is troostrijk.': 'eindlapje',
      'Zoek jij er vaak iemand bij?': ['eindlapje', 'Elke week. Ik ben een huwelijksbureau voor restjes.'] }],
    eindcadeau: ['blij', 'Zo hoort het. Van wie je het kreeg, dat is altijd echt.',
      { weerzien: 'Hangt het bord nog? Mooi. En we vragen niks.' }],
    eindrol: ['blij', 'Er ligt er nog een onder. Er ligt er altijd nog een onder. Dat heb je niet van mij.',
      { weerzien: 'Dit is echt de laatste rol! Waarom lach je?' }],
    eindzit: ['blij', 'Als ik ga zitten, zak ik in de stapel. En dan verkoopt iemand mij per ongeluk mee.',
      { weerzien: 'Ik sta nog. Dat is het hele verhaal van mijn dag.' }],
    eindadem: ['blij', 'Altijd. En dan die eerste knip. Dat geluid. Daar doe ik het voor.',
      { weerzien: 'Sst, ik ga knippen. Even samen de adem inhouden.' }],
    eindbibber: ['blij', 'Begin met jezelf. Dat scheelt een heleboel gedoe voor de spiegel.',
      { weerzien: 'Nog mooie bibbers gezien? Ik heb er net een in een zoom gezet.' }],
    eindlapje: ['blij', 'Niks is te klein. Van het laatste stukje maak je nog een zakje voor een sleutel.',
      { weerzien: 'Ik heb een restje liggen waar ik nog iemand bij zoek. Kijk er eens naar.' }],
  }),

  gesprek('stof-de-deken-van-overhemden',
    { over: 'hobby', rol: 'markt', titel: 'Een deken van overhemden', als: { plek: ['buiten'], bij: 'stofkraam' } }, {
    begin: ['neutraal/praten', 'Vorige week kwam hier een kleindochter met een tas vol overhemden. Allemaal van haar opa geweest.', {
     'Wat moest je daarmee?': 'vraag', 'Wilde ze die verkopen?': 'verkopen', 'Is opa er niet meer?': 'opa' }],
    vraag: ['neutraal', 'Ze wilde er een deken van maken. En vroeg of ik er een stof bij wist, voor de achterkant.', {
     'En wist je die?': 'achterkant', 'Kan dat, van overhemden?': 'kan' }],
    verkopen: ['neutraal', 'Dat dacht ik eerst ook. Maar ze hield die tas vast alsof er een kat in zat.', {
     'Wat wilde ze dan?': 'vraag', 'Dan geef je zoiets niet weg.': 'kan' }],
    opa: ['neutraal', 'Sinds de winter niet. Hij droeg elke dag een ruitje. Ook op het strand, zei ze.', {
     'Wat wilde ze ermee?': 'vraag', 'Op het strand!': 'strand' }],
    achterkant: ['blij', 'Ik pakte van alles. Te deftig, te druk, te bruin. En toen legde ze haar hand op dat blauw.', {
     'En dat was het?': 'hand', 'Waarom blauw?': 'waarom' }],
    kan: ['blij', 'Ja hoor. Je knipt er vierkantjes uit, en die naai je weer aan elkaar. Knoopjes mag je laten zitten.', {
     'Met knoopjes erin?': 'knoop', 'En de achterkant?': 'achterkant' }],
    strand: ['blij', 'Met de mouwen opgerold. Dat was zijn zwembroek, zei ze. Toen moesten we allebei lachen.', {
     'Mooi dat je nog kunt lachen.': 'eindlach', 'En nu heeft zij die hemden.': 'vraag' }],
    hand: ['neutraal', 'Ze zei niks meer. Ik ook niet. En dat gebeurt niet vaak, dat ik niks zeg.', {
     'Dan was het goed.': 'eindstil', 'Hoop je dat ze hem laat zien?': 'zien' }],
    waarom: ['blij', 'Het was de kleur van zijn fiets, zei ze. Dat had ik nooit kunnen raden.', {
     'Dat kan niemand raden.': 'hand', 'Een fiets aan de achterkant.': 'eindfiets' }],
    knoop: ['blij', 'Ja, dan kun je hem openknopen als je het warm krijgt. En het borstzakje blijft erop, voor je bril.', {
     'Een deken met een zakje!': 'eindzakje', 'Ik heb thuis ook nog zoiets liggen.': 'zelf' }],
    zien: ['blij', 'Ze heeft het beloofd. Dus kijk ik nu elke donderdag of er iemand met een deken aankomt.', {
     'Ik kijk met je mee.': 'eindkijk',
      'Dat duurt nog wel even, denk ik.': ['eindkijk', 'Dat geeft niet. Naaien is langzaam. Dat is er juist goed aan.'] }],
    zelf: ['neutraal', 'Bewaar het maar. Je hoeft er niks mee. En als je er ooit wel iets mee wilt, hoeft het niet recht.', {
     'Dank je.': 'eindbewaar', 'Ik kan niet eens een knoop aanzetten.': 'eindnaald' }],
    eindlach: ['blij', 'Ja. Er stonden mensen te wachten, maar niemand zei er iets van. Dat heb je op een markt.',
      { weerzien: 'Zag je dat? Er liep net iemand voorbij met een ruitje. Mouwen opgerold.' }],
    eindstil: ['neutraal', 'Ja. Dat was het. En toen moest er weer iemand een rits.',
      { weerzien: 'Ik denk nog weleens aan die tas. En dan leg ik dat blauw even recht.' }],
    eindfiets: ['blij', 'Dus als zij straks slaapt, rijdt hij een stukje mee. Zo zie ik het maar.',
      { weerzien: 'Ik zag net een blauwe fiets. Je gaat er vanzelf op letten.' }],
    eindzakje: ['blij', 'Voor een bril, of een zakdoek. Of een pepermuntje, zoals bij hem. Dat zat er nog in.',
      { weerzien: 'Ik kijk nu bij elk overhemd in het zakje. Je weet maar nooit.' }],
    eindkijk: ['blij', 'Fijn. Vier ogen. En een ruitje is niet te missen, zeker niet als het er veertig zijn.',
      { weerzien: 'Nog geen deken gezien. Maar het is pas donderdag.' }],
    eindbewaar: ['neutraal', 'Graag gedaan. En een kast ruikt er ook nog een tijdje lekker van.',
      { weerzien: 'Ligt het er nog? Goed. Haast hoeft er nooit bij.' }],
    eindnaald: ['blij', 'Dan begin je daar. Een draad, een naald, en een woord dat je oma niet mag horen.',
      { weerzien: 'Zit die knoop er al aan? En is het woord gevallen?' }],
  }),
];
