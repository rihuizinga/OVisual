import { gesprek } from '@/lib/gesprek/schrijf';

/** Vaste dagen in het jaar, de sirene en de late avond. */
export default [
  gesprek('eerste-kerst-apart',
    { over: 'dagelijks', titel: 'De eerste kerst zonder de kinderen', leeftijd: ['volwassen'], als: { feest: 'kerst' } }, {
    begin: ['neutraal', 'Fijne kerst. Ik zeg het tegen iedereen vandaag. Dan ben ik er straks goed in.', {
     'Fijne kerst!': 'terug', 'Waar moet je goed in zijn?': 'goed' }],
    terug: ['blij', 'Kijk, jij doet het met een uitroepteken. Zo moet hij. Ik ben de hele tijd te laag.', {
     'Waarvoor oefen je?': 'goed', 'Doe nog eens.': 'nogeens' }],
    nogeens: ['blij', 'Fijne kerst! … Ja. Die was beter. Die komt bijna tot aan de deur.', { 'Welke deur?': 'goed', 'Prima zo.': 'goed' }],
    goed: ['verdrietig', 'Voor de deur van mijn ex. Om vier uur haal ik daar de kinderen op.',
      'Het is ons eerste jaar in twee huizen. Zij had de ochtend, ik krijg de avond.', {
     'Hoe was jouw ochtend?': 'ochtend', 'Wat ga je vanavond doen?': 'avond' }],
    ochtend: ['neutraal', 'Stil. Ik heb een ei gebakken en toen nog een ei. En ik heb alle cadeaus opnieuw ingepakt, want ik had tijd.', {
     'Twee keer papier.': 'avond', 'Dat klinkt eenzaam.': 'eenzaam' }],
    eenzaam: ['neutraal', 'Een uurtje wel. Toen belde mijn overbuurman aan.',
      "Hij is tachtig, hij had een kerststol en geen idee hoe je zo'n ding alleen op krijgt.", {
     'En toen?': 'stol', 'Vraag hem voor vanavond.': 'eindbuur' }],
    stol: ['blij',
      'We hebben naar zijn trein gekeken. Hij heeft er een, om de boom. Hij rijdt ook echt op tijd. Hij was daar heel trots op.', {
     'Dat moeten de kinderen zien.': 'eindbuur', 'En om vier uur?': 'avond' }],
    avond: ['neutraal', 'Pannenkoeken. Mijn zoon koos dat. Ik zei: met kerst?',
      'En hij zei: dan hebben we dat vanaf nu. Alsof hij al wist dat we iets nieuws nodig hadden.', {
     'Slim kind.': 'slim', 'Pannenkoeken met een kaars erop.': 'eindkaars' }],
    slim: ['neutraal', 'Hij is zeven. Ik wilde hem beschermen en hij heeft gewoon een plan. Ik loop er een beetje achteraan.', {
     'Dat is ook ouder zijn.': 'eindloop', 'En die deur, straks?': 'einddeur' }],
    eindbuur: ['blij', 'Ja. Ja! Met die trein. Dan zijn we met zijn vieren, dan is het een tafel. Dank je. Fijne kerst!',
      { weerzien: 'De buurman kwam! Hij heeft elf pannenkoeken gegeten. Tachtig! En de trein rijdt nu bij ons, op donderdag.' }],
    eindkaars: ['blij', 'En poedersuiker als sneeuw. Vanaf nu, elk jaar. Zo zei hij dat. Vanaf nu.',
      { weerzien: 'Er vloog een servet in de fik. Kleintje. De kinderen vonden het de beste kerst ooit. Vanaf nu dus zonder kaars.' }],
    eindloop: ['neutraal', 'Zou het? Dan doe ik het goed. Ik loop namelijk al maanden. … Fijne kerst. Hoor je dat? Die was goed.',
      { weerzien: 'Het ging. Om vier uur, die deur. Mijn zoon zei het harder dan ik: FIJNE KERST! En toen konden we allemaal lachen.' }],
    einddeur: ['neutraal', 'Adem in. Fijne kerst. Niet te laag. En ik heb een stol voor haar, van de buurman. Hij had er twee.',
      { weerzien:
        'Ze deed open en ze had voor mij ook iets. Een ei. In een servetje. Vroeger was dat een grap van ons. Dat was heel aardig.' }],
  }),

  gesprek('oliebollen-oudjaar', { over: 'dagelijks', titel: 'Oudjaar en het beslag', als: { feest: 'oudjaar', heeft: 'tas' } }, {
    begin: ['boos', 'Zesennegentig. Zesennegentig oliebollen, en weet je hoeveel er nog over zijn? Vier.', {
     'Wie heeft ze op?': 'wie', 'Heb je ze zelf gebakken?': 'bak', 'Mag ik er een?': 'mag' }],
    mag: ['neutraal', 'Dat is dus precies hoe het begon. Mag ik er een. Alsjeblieft. Drie.', {
     'Heerlijk. Wie at de rest?': 'wie', 'Eigen recept?': 'bak' }],
    wie: ['boos', 'Iedereen! Eerst de buren, even proeven. Toen de postbode.',
      'Toen kwam er een kind voor een handtekening. Ik weet nog steeds niet waarvoor.', {
     'Ze zijn dus goed.': 'goed', 'Je kunt geen nee zeggen.': 'nee' }],
    bak: ['neutraal',
      'In de schuur, in de kou, met een muts op. Mijn haar ruikt tot februari. Mijn moeder deed het ook zo. En die vloekte erbij.', {
     'Vloek jij ook?': 'vloek', 'Mis je haar, vandaag?': 'mis' }],
    vloek: ['blij', 'Alleen bij de eerste zes. Die mislukken altijd. Daarna bied ik ze mijn excuses aan en dan worden ze rond.', {
     'Dat lijkt mijn jaar wel.': 'jaar', 'Zou je moeder trots zijn?': 'mis' }],
    goed: ['neutraal', 'Tuurlijk zijn ze goed. Ik word er alleen zo moe van. En morgen zegt iedereen dat ze gaan lijnen.', {
     'En jij, nog voornemens?': 'jaar', 'Volgend jaar niet meer doen?': 'nee' }],
    nee: ['neutraal', 'Jawel. Ik zeg elk jaar: dit was de laatste keer.',
      "En dan zie ik zo'n kop voor de deur, met zo'n sjaal. En dan zeg ik: kom erin, het tocht.", {
     'Je vindt het heerlijk.': 'eindheerlijk', 'Dat zei je moeder ook, denk ik.': 'mis' }],
    mis: ['verdrietig', 'Ja. Vandaag wel. Ik hoor haar bij elke bol. Te donker. Te klein. Die is goed, geef die maar aan papa.', {
     'Geef er een aan papa.': 'eindpapa', 'Proost straks op haar.': 'eindproost' }],
    jaar: ['neutraal',
      'Het mijne was ook zo. De eerste helft plat en verbrand, en ergens in augustus werd het ineens een bol. Hoe was het jouwe?', {
     'Meer plat dan rond.': 'eindplat', 'Behoorlijk rond.': 'eindrond' }],
    eindheerlijk: ['boos', 'Niet zo hard. Straks hoort de straat het. … Hier. Neem er nog een. Voor onderweg.',
      { weerzien: 'Nee. Ze zijn op. Al maanden. Maar kom in december maar langs. Ik zal wel mopperen.' }],
    eindpapa: ['neutraal',
      'Dat doe ik. Hij woont om de hoek. Hij zegt nooit iets, hij likt de suiker van zijn duim en hij kijkt naar haar stoel.',
      { weerzien: 'Mijn vader wil het leren, dat bakken. Hij is vierentachtig. We zijn begonnen met het vloeken.' }],
    eindproost: ['neutraal', 'Om twaalf uur. Met een bol in de lucht in plaats van een glas. Goed idee. Pas op je vingers vanavond.',
      { weerzien:
        'We stonden om twaalf uur met zijn allen met een oliebol omhoog. Er viel er een in de goot. Dat was de hare, zeiden we.' }],
    eindplat: ['neutraal',
      'Dan zijn het de eerste zes. Meer niet. De olie moet nog warm worden, zei mijn moeder dan. Gelukkig nieuwjaar, straks.',
      { weerzien: 'En? Is de olie al warm? Bij mij pruttelt het. Voorzichtig.' }],
    eindrond: ['blij', 'Mooi zo! Dan poedersuiker erover en opeten, voor hij koud is. Gelukkig nieuwjaar, straks!',
      { weerzien: 'Jij van het ronde jaar! Hoe is het nieuwe? Nog rond? Niet te vroeg draaien, hoor.' }],
  }),

  gesprek('nieuwjaarsduik', { over: 'sport', titel: 'Op nieuwjaarsdag de zee in', als: { feest: 'nieuwjaar', uur: [7, 22] } }, {
    begin: ['blij', 'Gelukkig nieuwjaar! Voel eens aan mijn hand. IJskoud, hè? En vanbinnen brandt alles!', {
     'Heb je gedoken?': 'dook', 'Jij ook! Wat is er met jou?': 'rood' }],
    dook: ['blij',
      'Ik ben de zee in gerend! In mijn onderbroek! Met een rode muts, tussen honderden anderen met een rode muts! Ik kan alles!', {
     'Hoe koud was het?': 'koud', 'Waarom doe je zoiets?': 'waarom' }],
    koud: ['verbaasd', 'Ik weet het niet! Je hersenen gaan uit! Ik heb geschreeuwd in een taal die niet bestaat.',
      'En er stond een oude man naast me, die zei: valt mee, hè.', { 'Wie was dat?': 'man', 'En toen eruit?': 'soep' }],
    waarom: ['neutraal',
      'Vorig jaar zat ik op nieuwjaarsdag onder een deken en ik kwam er pas in maart onderuit. Dat ging me niet nog een keer gebeuren.', {
     'Wat was er toen?': 'deken', 'Dus nu begin je andersom.': 'andersom' }],
    man: ['blij', 'Zijn vijfendertigste keer. Hij doet het voor zijn vrouw, zei hij.',
      'Ik dacht: ach. Maar die stond gewoon op het strand met een handdoek!', {
     'Ha! Wat zei zij?': 'eindvrouw', 'En jij, wie had jouw handdoek?': 'handdoek' }],
    deken: ['verdrietig', 'Alles, en niks. Mensen vroegen wat er was, en ik had geen antwoord, dus vroegen ze het op den duur niet meer.',
      'Behalve één vriendin.', { 'Wat deed die?': 'handdoek', 'En nu?': 'andersom' }],
    soep: ['blij',
      'Erwtensoep, uit een bekertje, met een lepel die alle kanten op ging. Ik heb meer op mijn jas dan in mijn maag. Beste soep ooit.', {
     'Wie was er bij je?': 'handdoek', 'En nu naar huis?': 'eindbad' }],
    handdoek: ['neutraal', 'Femke. Zij heeft vorig jaar drie maanden lang elke zondag aangebeld.',
      'Als ik niet opendeed, dan riep ze door de brievenbus wat ze die week had gegeten.', {
     'Door de brievenbus!': 'eindbus', 'En vandaag stond ze op het strand.': 'eindstrand' }],
    andersom: ['blij', 'Eerst het koudste. Dan kan de rest alleen maar meevallen. Al regent het tot Pasen!', {
     'Dat ga ik onthouden.': 'eindonthoud', 'En als het toch weer zwaar wordt?': 'eindzwaar' }],
    eindvrouw: ['blij', 'Ze zei: hij doet het voor mij, omdat hij dan een halfuur zijn mond houdt.',
      { weerzien: 'Nog een hele tijd wachten tot het weer mag. Ik heb mijn muts al gewassen.' }],
    eindbad: ['blij', 'Naar bad! Een héét bad. En dan een dutje. En dan bel ik iedereen op om het nog een keer te vertellen.',
      { weerzien: 'Weet je nog, mijn hand? Voel nu. Warm! Ik ben sindsdien elke maand gegaan. Het wordt een probleem.' }],
    eindbus: ['neutraal', 'Macaroni, meestal. Ze kan niks anders.',
      'Ik lag in bed en ik dacht: het is zondag, ze heeft macaroni gehad. En dan was er weer een week om.',
      { weerzien: 'Ik heb voor Femke gekookt. Geen macaroni. Ze was er stil van, en dat is ze nooit.' }],
    eindstrand: ['neutraal', 'Met twee handdoeken. En ze riep, over het hele strand: IK HEB VANDAAG KROKETTEN!',
      { weerzien: 'Femke gaat volgend jaar mee de zee in. Ze weet het nog niet. Ik roep het wel door haar brievenbus.' }],
    eindonthoud: ['blij', 'Doen! En begin klein, begin met je polsen onder de kraan. Of ga gewoon rennen en gil. Gelukkig nieuwjaar!',
      { weerzien:
        'Wat was het koudste dat jij dit jaar gedaan hebt? Bij mij nog steeds de zee. Maar mijn vader bellen kwam in de buurt.' }],
    eindzwaar: ['neutraal', 'Dan doe ik open. Dat heb ik beloofd, aan haar. Ik hoef niet vrolijk te zijn. Alleen opendoen.',
      { weerzien: 'Het was een zware maand. Maar ik heb opengedaan. Elke keer. Dat wilde ik je even zeggen.' }],
    rood: ['blij', 'Ik ben paars, hè? Dat trekt weg. Bij mijn oren duurt het het langst. Raad eens waar ik net in heb gelegen.', {
     'De zee?': 'dook', 'Een vriezer?': 'vriezer' }],
    vriezer: ['blij', 'Bijna! Een heel grote, met golven! En honderden mensen met een rode muts die er vrijwillig in rennen!', {
     'Hoe hou je dat vol?': 'koud', 'Wie doet zoiets nou?': 'waarom' }],
  }),

  gesprek('jarig-op-koningsdag', { over: 'grappig', titel: 'Jarig op dezelfde dag als de koning', als: { feest: 'koningsdag' } }, {
    begin: ['blij', 'Al die mensen, al die vlaggen. En dat allemaal voor mij.', {
     'Ben jij de koning?': 'koning', 'Gefeliciteerd dan!': 'jarig' }],
    koning: ['blij', 'Was het maar waar, dan had ik een stoel gehad. Nee. Ik ben vandaag gewoon ook jarig. Dezelfde dag, ander huis.', {
     'Gefeliciteerd!': 'jarig', 'Merkt iemand dat wel?': 'merkt' }],
    jarig: ['blij', 'Dank je! De eerste! Ik liep vanmorgen drie uur in een kroon en iedereen zei: leuk, die kroon. Niemand vroeg waarom.', {
     'Hoe was dat als kind?': 'kind', 'Hoe oud ben je geworden?': 'oud' }],
    merkt: ['neutraal', 'Mijn moeder belt om acht uur. Daarna is het ieder voor zich.',
      'Vorig jaar feliciteerde ik een man met een oranje pruik, omdat hij mij niet feliciteerde.', {
     'En hoe was het als kind?': 'kind', 'Wat zei hij?': 'pruik' }],
    pruik: ['blij',
      'Hij zei: dank je, hoe wist je dat? Hij was óók jarig! We hebben samen een tompouce gegeten. Rechtop, dus alles zat op onze kin.', {
     'Zien jullie elkaar nog?': 'eindpruik', 'Er zijn er dus meer.': 'club' }],
    kind: ['blij', 'Toen was het feest nog op een andere dag, dus had ik mijn eigen dag.',
      'En ineens kreeg ik er een heel land bij. Niemand had het me gevraagd.', { 'Was je boos?': 'boos', 'Dat is toch prachtig?': 'oud' }],
    oud: ['neutraal', 'Vijftig. En ik wilde het klein houden. Ik keek uit het raam en er stond een fanfare. Dan heb je dus gewoon pech.', {
     'Geluk, bedoel je.': 'eindfanfare', 'Was dat voor jou?': 'eindfanfare2' }],
    boos: ['neutraal', 'Eventjes. Ik schreef een brief naar het paleis. Heel beleefd. Of we konden overleggen.', {
     'En kreeg je antwoord?': 'brief', 'Dat durf ik niet te geloven.': 'brief' }],
    brief: ['blij', 'Nee. Maar mijn vrienden wisten ervan, en nu krijg ik elk jaar op 27 april een kaart met een krul eronder: W.A.',
      'Het is het handschrift van Hans.', { 'Hans is een goede vriend.': 'eindhans', 'Zeg nooit dat je het weet.': 'eindzwijg' }],
    club: ['blij',
      "Zo'n één op de driehonderdvijfenzestig, als je het netjes uitrekent. Hier alleen al… Wacht. IS ER HIER NOG IEMAND JARIG?", {
     'Volgens mij riep er iemand ja.': 'eindhand', 'Je durft wel.': 'eindroep' }],
    eindpruik: ['neutraal', 'Elk jaar, zelfde kraam, zelfde tijd. Ik weet nog altijd niet welke kleur haar hij heeft.',
      { weerzien: 'Ik zag hem zonder pruik! Kaal! Ik liep hem bijna voorbij. Hij zei: hé, tweeling.' }],
    eindfanfare: ['blij', 'Geluk. Ja. Ik ben maar naar buiten gegaan, in mijn badjas, en ik heb gezwaaid. Zoals dat hoort.',
      { weerzien: 'Er staat een foto van mij in de wijkkrant. In badjas, zwaaiend. Er staat onder: onbekende vorst.' }],
    eindfanfare2: ['blij', 'Dat vraag ik me nog steeds af. Ze speelden één liedje te lang voor toeval. Mijn zus zit bij de trombones.',
      { weerzien: 'Mijn zus heeft bekend. Het wás voor mij. Ze had de hele fanfare omgekocht met bitterballen.' }],
    eindhans: ['neutraal', 'De beste. Hij kan alleen geen W maken. Die lijkt altijd op een tent.',
      { weerzien: 'Ik heb Hans een kaart gestuurd, op zíjn verjaardag. Ondertekend met: Wilhelmina. Hij belde meteen.' }],
    eindzwijg: ['blij', 'Nooit! Ik bedank hem elk jaar door te vertellen wat een aardige man de koning toch is. En dan wordt Hans rood.',
      { weerzien: 'Het paleis schreef dit jaar in het rijm. Hans wordt overmoedig.' }],
    eindhand: ['blij', 'Hoorde jij dat ook? GEFELICITEERD! Ik weet niet tegen wie ik het zeg, maar ik meen het. Ik ga zoeken. Dag!',
      { weerzien:
        'Ik heb haar gevonden, die andere jarige! Ze stuurde me een taartrecept. We zijn nu met vier. De Club van Zevenentwintig.' }],
    eindroep: ['neutraal',
      'Dat komt door die kroon van vanmorgen. Dat werkt nog even door. Hij past iedereen, trouwens. Dat is het flauwe van kronen.',
      { weerzien: 'Zonder kroon ben ik heel verlegen, dat merk je nu wel. Dag. Fijn je te zien.' }],
  }),

  gesprek('sirene-maandag', { over: 'dagelijks', titel: 'De sirene op maandag', leeftijd: ['jong', 'volwassen'], als: { sirene: true } }, {
    begin: ['neutraal', 'Het is maandag, twaalf uur. Ik zeg het hardop. Dan weet mijn lijf het ook.', {
     'Vanwege die sirene?': 'sirene', 'Gaat het?': 'gaat' }],
    gaat: ['neutraal', 'Ja. Ja, het gaat. Het is een test. De eerste maandag. Ik weet het. Ik moet het alleen elke keer opnieuw weten.', {
     'Van waar ben je?': 'waar', 'Zal ik even blijven staan?': 'blijf' }],
    sirene: ['neutraal',
      'De eerste keer hier zat ik onder de tafel. Mijn huisbaas at zijn boterham door. Ik dacht: die man is heel dapper of heel dom.', {
     'Wat zei hij?': 'huisbaas', 'Dat had niemand je verteld.': 'verteld' }],
    waar: ['neutraal',
      'Uit een land waar hij niet op maandag gaat. Waar hij gewoon gaat. Meer wil ik daar nu niet over zeggen, als dat goed is.', {
     'Dat is goed.': 'blijf', 'En hier, hoe was dat?': 'sirene' }],
    blijf: ['blij', 'Graag. Vertel maar iets. Maakt niet uit wat. Wat heb jij gisteren gegeten?', {
     'Macaroni.': 'eten', 'Restjes.': 'eten', 'Iets heel lekkers.': 'eten' }],
    huisbaas: ['blij', 'Hij keek onder de tafel. En hij zei alleen: ach. En toen kwam hij erbij zitten. Met zijn boterham.', {
     'Onder de tafel?': 'tafel', 'Aardige man.': 'tafel' }],
    verteld: ['neutraal', 'Nee. Ze hadden me alles uitgelegd over het afval. Vier bakken, op welke dag.',
      'Maar dit waren ze vergeten. Voor jullie is het gewoon maandag.', {
     'Sorry daarvoor.': 'sorry', 'Wat deed die huisbaas toen?': 'huisbaas' }],
    eten: ['neutraal', 'Goed. Dat is goed. Zie je, nu denk ik aan een pan. Een pan is veilig. In mijn hoofd is het nu etenstijd.', {
     'Wat maak jij het liefst?': 'eindpan', 'Dan ga ik nog even door.': 'einddoor' }],
    tafel: ['blij', 'Een halfuur. Zijn knieën kraakten. Hij gaf me de helft, met pindakaas.',
      'En vanaf toen klopte hij elke eerste maandag, om vijf voor twaalf.', {
     'Doet hij dat nog?': 'eindklop', 'Pindakaas helpt.': 'eindpinda' }],
    sorry: ['neutraal', 'Hoeft niet. Ik ben blij dat het hier een test is. Echt.',
      'Jullie hebben een sirene die alleen maar oefent. Dat is een heel rijk land.', {
     'Zo heb ik het nooit bekeken.': 'eindrijk', 'Oefen jij ook?': 'eindoefen' }],
    eindpan: ['blij', 'Soep van mijn tante. Zij gooit er alles in en dan zegt ze: nu niet meer kijken. …',
      'Is het al voorbij? Ik heb het niet eens gemerkt.',
      { weerzien: 'Ik heb die soep gemaakt, van mijn tante. Ik keek toch. Je moet echt niet kijken.' }],
    einddoor: ['neutraal', 'Dank je. Je hebt een goede stem voor maandag. Rustig, een beetje saai. Dat is een compliment.',
      { weerzien: 'Hoi! Die van de saaie stem! Ik ben blij je te zien. Zeg eens iets over je avondeten.' }],
    eindklop: ['neutraal',
      'Ik woon er niet meer. Maar hij belt. Om vijf voor twaalf. Hij zegt: over vijf minuten, hè. En dan praten we over zijn duiven.',
      { weerzien: 'Mijn oude huisbaas was het vergeten, vorige maand. Toen heb ik hém gebeld, om vijf voor twaalf. Hij was er stil van.' }],
    eindpinda: ['blij', 'Tegen bijna alles. Ik heb nu altijd een pot in huis, en ik lust het niet eens zo graag.',
      { weerzien: 'Er kwam een nieuwe buurvrouw. Zij wist het ook niet, van de maandag. Ik heb aangeklopt. Met de pot.' }],
    eindrijk: ['neutraal', 'Je hoeft het niet te bekijken. Eet jij maar gewoon je boterham door. Daar word ik ook rustig van.',
      { weerzien: 'Ik schrok deze keer pas ná de sirene. Omdat ik niet geschrokken was. Snap je dat?' }],
    eindoefen: ['neutraal',
      'Elke maand. Vroeger onder de tafel. Toen ernaast. En nu ben ik gewoon hier, met jou. Kijk maar. Geen tafel te zien.',
      { weerzien: 'Vorige keer stond ik in de rij bij de bakker toen hij ging. Ik zei: twee bruin, graag. Zonder te haperen.' }],
  }),

  gesprek('stem-kwijt', { over: 'muziek', titel: 'Na het concert is je stem weg', leeftijd: ['jong'], als: { uur: [22, 3] } }, {
    begin: ['blij', 'Hhh. Hhhoi. Ik heb geen stem meer. Kom dichterbij.', { 'Concert gehad?': 'concert', 'Ben je ziek?': 'ziek' }],
    ziek: ['blij', 'Nee! Geschreeuwd! Drie uur lang! Ik heb alles meegezongen, ook de gitaar!', {
     'Wie speelde er?': 'concert', 'Wat was het mooiste?': 'mooi' }],
    concert: ['blij',
      'Mijn lievelingsband! In het echt! Ze zijn kleiner dan op mijn poster, en harder. Veel harder. Hoor jij ook een piep?', {
     'Dat ben jij.': 'piep', 'Wat was het mooiste?': 'mooi' }],
    piep: ['neutraal',
      'O. Dan is het goed. Mijn vader had oordoppen in mijn jas gestopt. Met een briefje: doe het voor mij. Ik vond ze net pas.', {
     'Lieve vader.': 'vader', 'En het mooiste moment?': 'mooi' }],
    mooi: ['neutraal', 'Eén liedje deden ze zonder licht. Iedereen kende de woorden.',
      'En naast mij stond iemand te huilen die ik niet kende, en die pakte mijn hand.', { 'En toen?': 'hand', 'Kippenvel.': 'kip' }],
    vader: ['blij',
      'Hij wilde eerst mee. Ik zei: pap, nee. Toen zei hij: ik ga wel in de buurt een broodje eten. Vier uur lang! In de buurt!', {
     'Zit hij er nog?': 'broodje', 'Hij was bezorgd.': 'broodje' }],
    hand: ['neutraal',
      'Niks. Bij het laatste refrein lieten we los en zij zei: dat was van mijn broer, dit liedje. En toen was ze weg in de menigte.', {
     "Zo'n avond vergeet je niet.": 'eindavond', 'Had je iets willen zeggen?': 'eindzeg' }],
    broodje: ['blij', 'Nee, hij haalt me op. En ik weet nu al dat hij gaat vragen hoe het was, en ik kan alleen maar hhhh.', {
     'Dan zegt je gezicht het wel.': 'eindgezicht', 'Schrijf het op zijn hand.': 'eindschrijf' }],
    eindavond: ['blij', 'Hhh. Nee. Ik wil eigenlijk niet slapen. Als ik slaap, is het gisteren.',
      { weerzien: 'Kijk, stem terug! Ik heb een week gefluisterd. Mijn docenten vonden het de beste week van het jaar.' }],
    eindzeg: ['neutraal', 'Ja. Iets. Maar ik had toen al geen stem. Dus ik heb geknepen. Ik hoop dat dat telde.',
      { weerzien: 'Ze heeft me gevonden! Op internet! Ze schreef: ben jij die van het knijpen? We gaan samen naar de volgende.' }],
    eindgezicht: ['blij', 'Is het zo erg? Glitters ook nog? Hhhaha. Au. Niet lachen. Dag!',
      { weerzien: 'Mijn vader heeft niks gevraagd. Hij keek en hij zei: ja, hè. En hij zette de band op. In de auto. Keihard.' }],
    eindschrijf: ['blij', 'BESTE AVOND OOIT, op zijn stuurhand. Dan heeft hij er morgen op zijn werk ook nog wat aan.',
      { weerzien: 'Hij heeft er twee dagen omheen gewassen, om die hand. Mijn moeder vond het niet hygiënisch.' }],
    kip: ['blij', 'Hhh! Ik ook! Tot in mijn oren! Kijk, als ik het vertel, komt het terug. Voel maar aan mijn arm.', {
     'Net een geplukte kip.': 'kipje', 'Wat gebeurde er met die hand?': 'hand' }],
    kipje: ['blij', 'Hhhahaha. Au. Au! Niet doen. Alles boven een fluistering kost een week.',
      'Dat zei de man bij de garderobe, en die heeft er verstand van.', {
     'Dan praat ik wel.': 'eindstil', 'En zei die ander nog iets?': 'hand' }],
    eindstil: ['blij', 'Hhhm. Vertel jij maar iets. Iets saais. Dan knik ik. Dat is precies wat ik nu nodig heb.',
      { weerzien: 'Hallo! Hoor je dat? HALLO! Hij is terug! Je bent de eerste tegen wie ik schreeuw. Sorry. Dank je. SORRY!' }],
  }),
];
