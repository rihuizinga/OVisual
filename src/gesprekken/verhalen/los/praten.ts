import { gesprek } from '@/lib/gesprek/schrijf';

/** Nog meer dat bij iedereen past, en twee keer hoe het verderging met iemand die je al kent. */
export default [
  gesprek('liedje-in-je-hoofd',
    { over: 'muziek', titel: 'Een liedje dat niet weggaat', los: true, leeftijd: ['jong', 'volwassen', 'oud'] }, {
    begin: ['verdrietig', 'Er zit al sinds vanmorgen een liedje in mijn hoofd en ik ken er maar vier woorden van.', {
     'Welke vier?': 'welke', 'Neurie het eens.': 'neurie', 'Niet doorgeven, alsjeblieft.': 'niet' }],
    welke: ['neutraal', 'La, la, en toen. Dat zijn er vier als je de komma meetelt.', {
     'Neurie het dan.': 'neurie', 'Je moet het afmaken, dan gaat het weg.': 'afmaken' }],
    niet: ['blij', 'Te laat, je hebt eraan gedacht. Je hebt er nu zelf een. Welke is het?', {
     'Een kinderliedje. Verdorie.': 'kinder', 'Een reclame.': 'reclame' }],
    neurie: ['neutraal', 'Mm-mm-mmm, mm. … En dan gaat het omhoog, of juist niet, en precies daar raak ik het kwijt.', {
     'Het gaat omlaag.': 'omlaag', 'Verzin er zelf een eind aan.': 'afmaken' }],
    afmaken: ['neutraal',
      'Dat schijnt echt te helpen, ja. Je hoofd houdt niet van dingen die half zijn. Wat voor eind geven we het? Groots of zacht?', {
     'Groots. Met trompetten.': 'eindgroot', 'Zacht. Het gaat gewoon naar bed.': 'eindzacht' }],
    kinder: ['blij', 'O, dat zijn de ergste. Die hebben veertig coupletten en dan komt de koe pas. Hoe kom je er dan weer van af?', {
     'Een ander liedje eroverheen.': 'over', 'Nooit. Je leert ermee leven.': 'eindleven' }],
    reclame: ['boos', 'Nee. Nee! Niet zingen. Dan koop ik straks een matras en ik heb al een matras.', {
     'Mm-mm-mmm…': 'eindmatras', 'Mijn lippen zijn verzegeld.': 'eindleven' }],
    omlaag: ['verbaasd', 'Omlaag! Mm-mm-mmm, mm… mmm. JA. Dat is het. Wie ben jij, een radio?', {
     'Kanaal vier.': ['eindradio', 'Zijn er tussendoor ook nieuwsberichten?'], 'Nu heb ik het ook.': 'eindradio' }],
    over: ['neutraal', 'Dat is een kat vangen met een hond. Dan heb je daarna een hond.', {
     'Honden zijn gezellig.': 'eindleven', 'Dan maken we de eerste af.': 'afmaken' }],
    eindgroot: ['blij', 'Taaa, ta-daaa! … Zo. Een paar mensen kijken om. Maar het is stil hier binnen. Heerlijk.',
      { weerzien: 'Die trompetten van ons hebben drie dagen geholpen. Nu heb ik een nieuw liedje. Er zit een fluit in.' }],
    eindzacht: ['neutraal', '… mmm. Welterusten, liedje. … Volgens mij slaapt het. Niet aan mij schudden.',
      { weerzien: 'Het liedje slaapt nog steeds. Niet neuriën, hè. Je kijkt alsof je gaat neuriën.' }],
    eindleven: ['neutraal', 'Je hebt gelijk. Dan is het maar een huisgenoot. Als hij maar niet zijn voeten op tafel legt.',
      { weerzien: 'Mijn huisgenoot, je weet wel, uit mijn hoofd, is verhuisd. Heb jij hem nu?' }],
    eindmatras: ['boos', 'Verrader! … En lekker zuiver ook nog. Ik ga hier weg, voor ik iets bestel.',
      { weerzien: 'Door jou weet ik nu de prijs van een matras. Uit mijn hoofd. In een melodietje.' }],
    eindradio: ['blij', "Dan draag jij hem een stukje. Dank je, ik voel me kilo's lichter.",
      { weerzien: 'Kanaal vier! Speel je ook verzoekjes? Ik heb er weer een zonder eind.' }],
  }),

  gesprek('hagelslag-debat',
    { over: 'dagelijks', titel: 'Hoeveel hagelslag is normaal', los: true, leeftijd: ['jong',
      'volwassen', 'oud'], aard: ['kortaf', 'nuchter', 'grappig', 'uitbundig'] }, {
    begin: ['neutraal', 'Even een meting. Boter onder de hagelslag: ja of nee?', {
     'Ja, natuurlijk.': 'ja', 'Nee, waarom zou je?': 'nee', 'Ik eet geen brood.': 'geen' }],
    ja: ['blij', 'Goed. Dan de vervolgvraag. Smeer je tot aan de rand, of hou je een stoepje vrij?', {
     'Tot de rand.': 'rand', 'Een stoepje.': 'stoep' }],
    nee: ['boos', 'Waarom? Omdat het dan blijft plakken! Anders rolt het, en dan zit je om half negen je ontbijt van de vloer te rapen.', {
     'Dat is ook een soort ochtendgymnastiek.': 'gym', 'Ik lik mijn bord af.': 'bord' }],
    geen: ['verbaasd', 'Wat doe je dan met hagelslag? Zeg niet: niks.', { 'Uit de hand.': 'hand', 'Op yoghurt.': 'hand', 'Niks.': 'niks' }],
    rand: ['blij', 'Een vakman. Dan zit er dus altijd wat op je duim, en dat is geen fout, dat is het toetje.', {
     'Precies.': 'eindduim', 'En jij, puur of melk?': 'soort' }],
    stoep: ['neutraal', 'Een stoepje. Om hem vast te houden. Netjes. Beheerst. Ik heb daar bewondering voor en ik vertrouw het niet.', {
     'Ik heb gewoon graag schone handen.': 'eindstoep', 'En jij, puur of melk?': 'soort' }],
    gym: ['blij', 'Ik zie het voor me. Bukken, strekken, korrel. Bukken, strekken, korrel.', {
     'Je wordt er lenig van.': 'eindgym', 'En jij, puur of melk?': 'soort' }],
    bord: ['neutraal', 'Aflikken. In gezelschap?', {
     'Alleen als ze me goed kennen.': 'eindbord',
      'Altijd. Ik schaam me niet.': ['eindbord', 'Mooi. Schaamte en hagelslag gaan ook slecht samen.'] }],
    hand: ['blij', 'Dan ben je van de vrije stijl. Geen brood, geen boter, geen regels. Hoe laat op de dag?', {
     'Als niemand kijkt.': 'eindhand', 'Rond middernacht.': ['eindhand', 'Het beste uur. Dan telt het bij geen van beide dagen.'] }],
    niks: ['verdrietig', '… Goed. Dat moet ook kunnen. Ik moet hier alleen even van bijkomen.', {
     'Sterkte.': 'eindniks', 'Ik hou wel van kaas.': 'eindniks' }],
    soort: ['neutraal', 'Gemengd. Halve boterham puur, halve melk, en in het midden een grensgebied. Daar gebeurt het.', {
     'Dat is geniaal.': 'eindgrens', 'Dat is vals spelen.': 'eindvals' }],
    eindduim: ['blij', 'Goed gesprek. Zo leer je iemand kennen, en niet met: wat doe je voor werk.',
      { weerzien: 'Jij smeerde tot de rand! Ik weet je naam niet, maar dat weet ik nog wel.' }],
    eindstoep: ['neutraal', 'Schone handen. Ja. Er moeten ook zulke mensen zijn. Anders zat alles onder.',
      { weerzien: 'Nog steeds een stoepje? Ik heb het geprobeerd. Ik vond het een eenzame rand.' }],
    eindgym: ['blij', 'Morgen doe ik mee. Zonder boter. Voor de rug.',
      { weerzien: 'Ik heb het zonder boter gedaan. Er ligt er nog steeds een onder de koelkast. Ik zie hem liggen.' }],
    eindbord: ['blij', 'Dan ben je thuis bij jezelf. Meer kun je van een ontbijt niet vragen.',
      { weerzien: 'Bordenlikker! Dat bedoel ik met alle respect. Smaakte het vanmorgen?' }],
    eindhand: ['blij', 'Staand, in het donker, met alleen het lampje van de koelkast. Ik zeg niks. Ik ken het.',
      { weerzien: 'Ik stond gisteravond in de keuken en ik dacht: daar staat er vast nog een, ergens. Proost.' }],
    eindniks: ['neutraal', 'Kaas is ook goed. Kaas is heel goed. Zo komen we er wel weer uit, samen.',
      { weerzien: 'Jij was van de kaas. Ik ben er inmiddels overheen.' }],
    eindgrens: ['neutraal', 'Dat zeggen ze allebei tegen me. Vaak dezelfde mensen. Eet smakelijk, straks.',
      { weerzien: 'Het grensgebied is verschoven. Er is nu ook wit bij. Ik ga er verder niet op in.' }],
    eindvals: ['boos',
      'Vals? Vals! Iemand die niet kan kiezen heeft het al moeilijk genoeg. Ga jij maar lekker recht in de leer staan strooien.',
      { weerzien: 'Jij noemde mij vals. Ik heb een week alleen melk gegeten, uit koppigheid. Het was een lange week.' }],
  }),

  gesprek('drie-goede-dingen',
    { over: 'dagelijks', titel: 'Wat er vandaag wél lukte', los: true, leeftijd: ['jong',
      'volwassen', 'oud'], aard: ['vriendelijk', 'nuchter', 'dromerig', 'verlegen'] }, {
    begin: ['neutraal', 'Noem eens iets wat er vandaag goed ging. Het mag heel klein zijn. Kleiner is beter zelfs.', {
     'Ik heb mijn bed opgemaakt.': 'bed', 'Niks. Rotdag.': 'rot', 'Jij eerst.': 'jij' }],
    jij: ['blij', 'Goed. Er lag een blaadje op mijn schouder en ik had het pas na een uur door. Al die tijd was ik een beetje versierd.', {
     'Mooi. Ik heb mijn bed opgemaakt.': 'bed', 'Bij mij was het een rotdag.': 'rot' }],
    bed: ['neutraal', 'Met instoppen, of het grote gladstrijken?', {
     'Gladstrijken en doorlopen.': 'glad', 'Instoppen, met hoekjes.': 'hoek' }],
    rot: ['neutraal', 'O. Wil je zeggen waarom, of zullen we er even naast gaan zitten?', {
     'Ernaast.': 'naast', 'Alles duurde te lang en iedereen wilde wat.': 'alles' }],
    glad: ['blij', 'Dan ziet het er vanaf de deur goed uit. En de deur is waar je staat. Dus het is goed.', {
     'Zo doe ik mijn hele huis.': 'eindhuisje', 'Iemand die het snapt.': 'eindglad' }],
    hoek: ['verbaasd', 'Met hoekjes! Dan kruip je er vanavond in als een brief in een envelop. Voor wie doe je dat?', {
     'Voor mezelf, vanavond.': 'eindhoek',
      'Dat heb ik zo geleerd.': ['eindhoek', 'Van iemand die het goed met je meende. Dat zie je aan een hoek.'] }],
    naast: ['neutraal', '…', 'Zie je die lichtvlek daar op de grond? Die beweegt heel langzaam. Meer hoeft er nu even niet te gebeuren.', {
     'Dit helpt wel.': 'eindnaast', '…': 'eindstil2' }],
    alles: ['neutraal', 'En toch sta je hier. Met je jas aan. Je hebt dus in elk geval die knopen gehaald.', {
     'Het is een rits.': 'rits', 'Zo had ik het niet geteld.': 'eindjas' }],
    rits: ['blij', 'Een rits! Die moet je precies in dat blokje krijgen. Op een rotdag. Dat is topsport.', {
     'Je moet echt overal iets van maken, hè.': 'eindrits', 'Oké. Eén ding ging goed.': 'eindrits' }],
    eindglad: ['blij', 'Wij van de deur. Een fijne dag nog, en niet onder het kleed kijken.',
      { weerzien: 'Hé, jij van de deur. En, wat ging er goed vandaag? Klein beginnen.' }],
    eindhoek: ['neutraal', 'Dan is er vandaag iemand die goed voor je heeft gezorgd. Dat was je zelf, maar het telt.',
      { weerzien: 'Ik heb het geprobeerd, met die hoekjes. Ik kwam er niet meer uit. Maar ik lag wel netjes.' }],
    eindnaast: ['neutraal', '… Zo. Ik zeg verder niks. Ik hoop dat morgen wat korter is voor je.',
      { weerzien: 'Ha, jij. Was de volgende dag korter? Ik heb nog aan je gedacht, daar bij die lichtvlek.' }],
    eindjas: ['neutraal', 'Je mag het altijd anders tellen. Dan kom je vaker op één uit, en één is al niet nul.',
      { weerzien: 'Jas weer dicht, zie ik. Dat is er één. Wat had je er nog meer?' }],
    eindrits: ['blij', 'Ja, dat moet. Anders blijft er zo weinig over. Dag! Houd hem dicht, het is frisser dan je denkt.',
      { weerzien: 'Topsporter! Hoe is het met de rits?' }],
    eindhuisje: ['blij', 'Het hele huis! Dan is er dus ook een kast die niet meer open mag. Je hoeft niks te zeggen, ik heb er ook een.',
      { weerzien: 'De kast is opengegaan. Vanzelf, om drie uur in de nacht. Alles ligt er nu uit. Ik stap eroverheen.' }],
    eindstil2: ['neutraal', '…',
      { weerzien: 'Wij hebben ooit samen naar een lichtvlek gekeken. Ik zou je naam niet weten, maar ik zou je altijd weer herkennen.' }],
  }),

  gesprek('duif-op-het-perron', { over: 'grappig', titel: 'De duif die hier werkt', los: true, als: { plek: ['perron', 'hal'] } }, {
    begin: ['neutraal/kijken', 'Kijk eens naar die duif daar. Niet te lang. Volgens mij werkt hij hier.', {
     'Als wat?': 'functie', 'Hoe zie je dat?': 'zie', 'Hij heeft pauze.': 'pauze' }],
    functie: ['neutraal', 'Toezicht. Hij loopt een vaste ronde. Prullenbak, bankje, prullenbak. En bij het bankje blijft hij het langst.', {
     'Daar zit iemand met een broodje.': 'broodje', 'Is hij streng?': 'streng' }],
    zie: ['neutraal', 'Handen op de rug. Nou ja, vleugels. En dat knikken. Zo lopen alleen mensen die ergens over gaan.', {
     'Wat is zijn functie?': 'functie', 'Zou hij carrière willen maken?': 'carriere' }],
    pauze: ['blij', 'Hij heeft al de hele tijd pauze. Dan zit je dus heel hoog in de organisatie.', {
     'De directeur.': 'carriere', 'Of hij is de zoon van.': 'carriere' }],
    broodje: ['neutraal',
      'Controle dus. Hij komt vast vragen: is dat kaas? Heeft u daar een bon van? Dan moet ik een stukje in beslag nemen.', {
     'En dan laat hij een korst vallen.': 'eindkorst', 'Corruptie!': 'eindkorrupt' }],
    streng: ['neutraal', 'Tegen kinderen niet. Die mogen achter hem aan rennen.',
      'Dan loopt hij net iets harder, maar vliegen doet hij niet. Dat vindt hij aanstellerij.', {
     'Hij heeft zijn trots.': 'eindtrots', 'Hoe zou hij heten?': 'naam' }],
    carriere: ['neutraal', 'Er is een meeuw die op zijn plek aast. Dat hoor je weleens, boven op het dak. Dat gekrijs, dat is vergaderen.',
      { 'Ik ben voor de duif.': 'eindstem', 'Een frisse wind kan geen kwaad.': 'eindmeeuw' }],
    naam: ['neutraal', 'Wat denk jij? Je mag één naam geven, en die houdt hij dan.', {
     'Kees.': 'eindkeesje', 'Meneer Van Veeren.': ['eindkees', "Méneer. Ja. Je moet ook geen Kees zeggen tegen iemand met zo'n borst."] }],
    eindkorst: ['blij', 'Zie je dat? Hij stapt eroverheen. Hij doet of hij hem niet ziet. En nu… ja. Weg korst. Professional.',
      { weerzien: 'Hij werkt er nog, onze toezichthouder. Hij is wat dikker. Het gaat goed met de afdeling.' }],
    eindkorrupt: ['verbaasd',
      'Sst! Hij kijkt! Doe gewoon. Ik kende iemand die iets zei en die is nu… nou ja. Die heeft vlekken op zijn jas.',
      { weerzien: 'Weet jij nog wat we over die duif zeiden? Ik heb sindsdien twee keer mijn jas moeten wassen.' }],
    eindtrots: ['blij',
      'Een duif die loopt terwijl hij kan vliegen. Hij heeft het dus echt voor het uitzoeken en dan kiest hij voor ons perron.',
      { weerzien: 'Onze duif vloog, laatst! Heel even. Toen keek hij om zich heen of iemand het had gezien. Ik keek naar mijn schoenen.' }],
    eindstem: ['neutraal', 'Dan zijn we met zijn tweeën. En met die mevrouw daar, die gooit altijd zaad. Dat is een meerderheid.',
      { weerzien: 'De duif zit er nog! De meeuw is weer naar zee. Wij hebben gewonnen, en niemand weet het.' }],
    eindmeeuw: ['boos', 'Een meeuw pakt je hele broodje. En het zakje.',
      'En dan kijkt hij je aan alsof jij hém iets schuldig bent. Denk daar maar eens over na.',
      { weerzien: 'De meeuw heeft mijn friet gepakt. Ik hoop dat je tevreden bent, met je frisse wind.' }],
    eindkees: ['blij', 'Dat staat hem. Hij knikte ook, zag je dat? Al knikt hij altijd. Maar nu meende hij het.',
      { weerzien: 'Ik groette hem laatst bij zijn naam. Hij liep door. Maar anders, vond ik. Met meer verantwoordelijkheid.' }],
    eindkeesje: ['blij', 'Kees. Gewoon Kees. Een man van het volk. Hij krabt aan zijn oor, zie je, dat doet een Kees.',
      { weerzien: 'Ik riep laatst Kees over het perron en er keken twee mannen om. De duif niet. Die was aan het werk.' }],
  }),

  gesprek('laatste-hap', { over: 'dagelijks', titel: 'Wie krijgt het laatste stuk', los: true, leeftijd: ['jong', 'volwassen', 'oud'] }, {
    begin: ['neutraal', 'Er ligt nog één stuk pizza. Jullie zijn met zijn vieren. Wat doe je?', {
     'Ik kijk ernaar.': 'kijk', 'Ik pak het.': 'pak', 'Ik snij het in vieren.': 'vier' }],
    kijk: ['blij',
      'De Nederlandse methode. Iedereen kijkt, iemand zegt: neem jij hem, en dan zegt de ander: nee joh. Hoelang hou je dat vol?', {
     'Tot hij koud is.': 'koud', 'Tot iemand de doos dichtdoet.': 'doos' }],
    pak: ['verbaasd', 'Zo! Zonder iets te zeggen? Of vraag je dan nog wel even heel snel: wil-iemand-anders-nog?', {
     'Met volle mond, ja.': 'mond', 'Ik zeg niks. Honger is honger.': ['mond', 'Kijk. Geen woorden, geen spijt.'] }],
    vier: ['neutraal',
      'Dan krijgt iedereen een hap die nergens op lijkt. Maar niemand kan boos zijn. Ben jij toevallig de middelste thuis?', {
     'Hoe weet je dat?': ['middelste', 'Wie anders heeft er altijd een mes bij de hand?'], 'Nee, gewoon eerlijk.': 'middelste' }],
    koud: ['neutraal',
      'En dan ligt hij daar. In zijn eentje. Met dat ene stukje paprika. Uiteindelijk eet iemand hem staand, bij de afwas.', {
     'Dat is altijd dezelfde persoon.': 'eindafwas', 'De winnaar.': 'eindwinnaar' }],
    doos: ['blij', 'De doosdichtdoener! Dat is iemand met macht. En de volgende ochtend is de doos leeg. En niemand weet iets.', {
     'Ik weet wel iets.': 'eindontbijt',
      'Koude pizza is ontbijt.': ['eindontbijt', 'Met een vork of uit de hand? Laat maar. Uit de hand.'] }],
    mond: ['blij', 'Eigenlijk is dat het eerlijkste. De anderen zijn opgelucht. Dan is het voorbij en kunnen ze jou de schuld geven.', {
     'Dat doe ik graag voor ze.': 'eindgraag', 'Dus ik ben een held.': ['eindschuld', 'Met saus op je kin, maar een held.'] }],
    middelste: ['neutraal',
      'Snijden is een karaktertrek. Er is er ook altijd eentje die dan nog zegt: die van hem is groter. Wat doe je daarmee?', {
     'Die krijgt de korst.': 'eindkorst', 'Ruilen met die van mij.': 'eindruil' }],
    eindafwas: ['neutraal', 'Met natte handen, en niemand die het ziet. Volgens mij smaakt hij nergens zo goed.',
      { weerzien: 'Stond je nog bij de afwas? Er zit iets op je kin. Nee, grapje.' }],
    eindontbijt: ['blij', 'Goed, dit blijft tussen ons. Mij heb je niet gesproken, en ik heb geen kaas geroken.',
      { weerzien: 'Goedemorgen, pizzadief. Ik heb nog steeds niks gezegd.' }],
    eindschuld: ['blij', 'Ergens zit nu een tafel vol mensen die iemand zoals jij missen. Daar ligt dat stuk al een uur.',
      { weerzien: 'Ik moest laatst aan je denken. Er lag één loempia. Ik dacht: wat zou die van de pizza doen? Dus ik pakte hem.' }],
    eindkorst: ['blij', 'Hard maar rechtvaardig. Jij zou een klein land kunnen leiden.',
      { weerzien: 'Hoe gaat het met het verdelen? Nog iemand een korst moeten geven?' }],
    eindruil: ['neutraal', 'Dan heb jij dus het kleinste stuk, en iedereen is stil. Dat is wel duur, voor één hap. Maar je hebt gelijk.',
      { weerzien: 'Jij bent van het ruilen. Ik heb het gedaan, van de week, met het laatste kroepoek. Het werd er inderdaad stil van.' }],
    eindwinnaar: ['blij', 'De winnaar! Alleen wint hij dan paprika. Je moet er niet te lang over nadenken, over winnen.',
      { weerzien: 'Gisteren had ik gewonnen. Een half loempiaatje, koud, om elf uur. Ik voelde me er niet beter door.' }],
    eindgraag: ['neutraal',
      'Graag nog wel. Dan ben je dus zo iemand die ook als eerste opstaat om te gaan. Daar zijn mensen heel dankbaar voor.',
      { weerzien: 'Jij nam de schuld op je, dat weet ik nog. Ik heb het vorige week geprobeerd. Het voelt inderdaad best licht.' }],
  }),

  gesprek('nieuwe-baan', { over: 'werk', titel: 'De eerste weken in het archief', als: { na: 'sollicitatie' } }, {
    begin: ['blij', 'Ik heb in de derde week iets gevonden waar ik eigenlijk met niemand over mag praten. Heb je even?', {
     'Als je niet mag, waarom dan?': 'mag', 'Vertel!': 'vondst', 'Hoe is het werk verder?': 'werk' }],
    mag: ['neutraal', 'Mogen is een groot woord. Er is geen verbod. Er is alleen een collega, Ineke, en die kijkt dan zo.', {
     'Vertel het zachtjes.': 'vondst', 'Wie is Ineke?': 'ineke' }],
    werk: ['neutraal', 'Stil. Heel stil. Als iemand niest, praten we er tijdens de lunch over. Ik hou ervan.', {
     'En die vondst?': 'vondst', "Heb je leuke collega's?": 'ineke' }],
    ineke: ['blij', 'Ineke werkt er al sinds de kaartenbak. Zij weet waar alles ligt en ze zegt nooit waar.',
      'Ze zegt: zoek maar, dan vind je nog eens wat.', { 'En dat klopte dus.': 'vondst', 'Een orakel met een vest.': 'vondst' }],
    vondst: ['blij', 'Een doos met verloren brieven. Nooit bezorgd, uit 1911.',
      'Er zit er een bij van een meisje aan een bakkersknecht. Ze zegt ja. Ja, op een vraag die we niet hebben.', {
     'En hij heeft het nooit geweten.': 'geweten', 'Kun je uitzoeken wie hij was?': 'zoek' }],
    geweten: ['verdrietig',
      'Dat dacht ik ook. Ik kon er niet van eten. Ik dacht: hij heeft daar zijn hele leven gelopen met een nee die een ja was.', {
     'Zoek hem op.': 'zoek', 'Misschien heeft ze het nog gezegd.': ['zoek', 'Dat hoop je. Maar hopen is geen bron, zegt Ineke.'] }],
    zoek: ['neutraal',
      'Ik ben gaan zoeken, na werktijd. En Ineke legde zonder iets te zeggen een trouwregister op mijn bureau. Opengeslagen.', {
     'En? Staan ze erin?': 'eindtrouw', 'Wat zei ze erbij?': 'eindineke', 'Lang leve Ineke.': 'eindlunch' }],
    eindtrouw: ['blij', 'Maart 1912. Zij, en hij. Bakkersknecht. Hij heeft het dus gewoon nóg een keer gevraagd.',
      'Zonder brief. Ik heb staan juichen, heel zachtjes.',
      { weerzien: 'Ik heb de achterkleindochter gevonden van die bakkersknecht! Ze heeft een bakkerij. Natuurlijk.' }],
    eindineke: ['blij', 'Ik heb gekeken, en ze stonden erin. Allebei. Ineke zei: ik vond hem in 1987 al.',
      'Ik wachtte tot er iemand was om het tegen te zeggen.',
      { weerzien: 'Ineke en ik lunchen nu samen. We zeggen niks, we schuiven af en toe een papiertje naar elkaar toe.' }],
    eindlunch: ['blij', 'Lang leve Ineke. Ik heb haar een bos bloemen gegeven. Ze zette hem in de kast, onder de B. Van bloemen.',
      { weerzien: 'De bloemen zijn verdroogd en Ineke heeft er een nummer aan gegeven. Ze zijn nu officieel bewaard.' }],
  }),

  gesprek('koken-met-wim', { over: 'dagelijks', titel: 'Eten met de hele galerij', als: { na: 'spreekwoorden' } }, {
    begin: ['blij', 'Ah, mijn leraar! Ik heb een probleem met een spreekwoord en met een buurman. Het is hetzelfde probleem.', {
     'Wat is er met Wim?': 'wim', 'Welk spreekwoord?': 'spreek' }],
    spreek: ['neutraal', 'Goede buren zijn beter dan verre vrienden. Mijn docente zegt: het is een compliment voor de buren.',
      'Mijn moeder zegt: het is een belediging voor de vrienden.', { 'Je moeder heeft een punt.': 'moeder', 'En Wim?': 'wim' }],
    wim: ['neutraal', 'Ik kook nu elke zondag, en Wim komt. Hij vertelde het aan de galerij.',
      'Vorige week stonden er acht stoelen voor mijn deur. Alleen de stoelen. De mensen kwamen later.', {
     'Ze reserveren.': 'reserveer', 'Kun je dat aan?': ['stoelen', 'Met één pan? Ik kookte in de emmer. Een schone emmer!'] }],
    moeder: ['blij',
      'Zij heeft altijd een punt. Zij is verre vriend nummer één. Ik zet haar op zondag op de tafel, op het scherm, naast het brood.', {
     'Dan eet ze mee.': 'tafel', 'Praat ze met Wim?': 'tafel' }],
    stoelen: ['neutraal',
      'Ik heb maar vier borden. Hoe zegt een Nederlander: kom graag, maar neem een bord mee? Zonder dat het gierig klinkt?', {
     'Precies zo. Dat is hier heel normaal.': 'bord', 'Iedereen neemt iets te eten mee.': 'mee' }],
    tafel: ['blij', 'Zij spreken geen woord van elkaars taal.',
      'Vorige week hebben ze een kwartier samen naar een aubergine gewezen. En daarna waren ze het eens.', {
     'Waarover?': 'eindaub', 'Zo leer je een taal.': ['eindaub', 'Zo leer je een aubergine.'] }],
    bord: ['verbaasd', 'Normaal? Bij ons sterft mijn moeder van schaamte als een gast zijn eigen bord meeneemt.', {
     'Vertel het haar niet.': 'eindbord', 'Laat het haar zien. Ze went eraan.': 'eindbel' }],
    mee: ['blij', 'Iedereen iets? Dan krijg ik van Wim tomaten, van nummer twaalf appelmoes, en van nummer negen zegt niemand wat het is.',
      'Het beweegt een beetje.', {
     'Gelatinepudding.': 'eindpud', 'Dapper proeven.': ['eindpud', 'Heb ik gedaan. Het terugproeven duurde lang.'] }],
    eindaub: ['neutraal', 'Dat er meer knoflook in moet. Dat is geen spreekwoord, maar het is wel altijd waar.',
      { weerzien: 'Mijn moeder heeft een woord geleerd van Wim: lekker. Zij zegt het nu tegen alles. Ook tegen de dokter.' }],
    eindbord: ['blij', 'Goed. Dan zeg ik: neem een bord mee, en zet het zo neer dat mijn moeder het niet ziet. Dank je, leraar.',
      { weerzien: 'Dertien borden, geen twee gelijk. Mijn moeder zag het toch. Zij zei: wat een mooi servies heb jij!' }],
    eindpud: ['blij', 'Pudding. Ik eet het met respect. En dan zeg ik: niet verkeerd. Zie je? Ik ben al helemaal van hier.',
      { weerzien: 'De pudding was niet verkeerd. Echt niet! Nummer negen huilde bijna. Zij maakt hem nu elke week. Help mij.' }],
    eindbel: ['blij',
      'Goed! Ik zeg haar: Mama, bij ons eet de gast van de buur, en bij hen van zichzelf. Zij gaat bellen met al haar zussen.',
      { weerzien: 'De zussen van mijn moeder willen nu allemaal een foto van Wim met zijn bord. Hij heeft een overhemd gekocht.' }],
    reserveer: ['blij',
      'Reserveren! Met een stoel! Dat is heel Nederlands en niet Nederlands. Op één stoel lag een kussentje met een naam. Trudie.', {
     'Wie is Trudie?': 'trudie', 'Red je dat, met al die stoelen?': 'stoelen' }],
    trudie: ['neutraal',
      'Nummer veertien. Zij komt nooit buiten, zei Wim. Zij heeft eerst haar kussen gestuurd om te kijken of het veilig was.', {
     'En kwam ze zelf ook?': 'eindtrudie', 'Laat haar ook een bord sturen. Heel normaal hier.': 'bord' }],
    eindtrudie: ['blij', 'De laatste zondag. Eén minuut. Zij nam een hap, stond op, en zei: volgende week weer.',
      'Wim heeft gehuild. Hij zei dat het de ui was.',
      { weerzien: 'Trudie bleef vandaag tot de afwas! Zij heeft gezegd dat ik te weinig zout gebruik. Wim zegt: nu ben je geslaagd.' }],
  }),
];
