import { gesprek } from '@/lib/gesprek/schrijf';

/** Mensen die je al kent: kinderen, jongeren en collega's, een tijd later. */
export default [
  gesprek('drummen-voor-de-wit', { over: 'muziek', titel: 'De drummer en de danseres van beneden', als: { na: 'drumbuur/eindkies' } }, {
    begin: ['blij', 'Je krijgt mijn bekkens niet! Ik leef nog! En ik drum in walstempo, wist je dat dat bestaat?', {
     'Door mevrouw De Wit?': 'wit', 'Doe eens voor.': 'voor' }],
    voor: ['blij', 'Tum, tss tss. Tum, tss tss. En dan komt ze van beneden met haar stok op het plafond. Op de één! Altijd op de één!', {
     'Dus geen boze briefjes meer.': 'briefje', 'Danst ze dan nog?': 'danst' }],
    wit: ['blij', 'Ze heeft de hele wereld over gedanst. In een pak met pauwenveren.',
      'En ze woont al die tijd onder mij en ik dacht: dat is die van de liniaal.', {
     'Danst ze nog?': 'danst', 'Krijg je nog briefjes?': 'briefje' }],
    briefje: ['blij', 'Elke week. Met diezelfde liniaal. Er staat: maat zestien te vroeg. En dan is maat zestien ook echt te vroeg.', {
     'Streng.': 'streng', 'Hoor jij haar ook?': 'danst' }],
    danst: ['neutraal', 'Met haar handen. De benen willen niet meer.',
      'Ze zit in de stoel bij het raam en dan doen haar vingers alles. Als je kijkt, zie je de hele dans.', {
     'Heb je dat gefilmd?': 'film', 'Dat moet je onthouden.': 'onthoud' }],
    streng: ['neutraal',
      'Ja, maar ze is de enige die luistert. Mijn ouders zeggen: leuk hoor. Zij zegt: nog een keer. Dat is veel aardiger.', {
     'Ga je optreden?': 'optreden', 'Dat herken ik wel.': 'eindnog' }],
    film: ['verdrietig', 'Ik wilde het vragen. Maar ze gaat verhuizen. Naar een huis met zorg.',
      'Zonder iemand boven zich, zei ze, en ze keek alsof dat het ergste was.', {
     'Dan moet jij daarheen.': 'optreden', 'Wat ga je doen?': 'optreden' }],
    optreden: ['neutraal', 'Ik heb gebeld met dat huis. Of ze een zaal hebben.',
      'Ze hebben een eetzaal met een klein podium en veertig mensen met een gehoorapparaat.', {
     'Perfect publiek.': 'eindgehoor', 'Weet zij het al?': 'eindverrassing' }],
    eindnog: ['blij', 'Nog een keer. Als iemand dat tegen je zegt, moet je hem nooit meer laten gaan. Tum, tss tss. Dag!',
      { weerzien: 'Tum, tss tss! Maat zestien klopt nu. Ze heeft er een vinkje bij gezet. Met de liniaal.' }],
    eindgehoor: ['blij', 'Die kunnen ze uitzetten! Maar dat gaan ze niet doen, zegt mevrouw De Wit. Dat verbiedt ze.',
      { weerzien: 'Het zat vol! Veertig man, en alles bleef aan. Iemand riep: harder! Dat heeft nog nooit iemand geroepen.' }],
    eindverrassing: ['blij',
      'Nee! Donderdag. Ik kom daar binnen met zeven koffers en ze gaat zeggen dat ik te laat ben. Ik weet het zeker.',
      { weerzien: 'Ze zei: je bent te vroeg. Te vróég! En toen begonnen haar handen al.' }],
    onthoud: ['neutraal', 'Dat probeer ik. Ik teken het. Kijk, op de achterkant van mijn bladmuziek.',
      'Alleen handen. Dit is de draai, en dit is als haar partner te laat was.', {
     'Laat haar dat zien.': 'teken', 'Kun je haar niet filmen?': 'film' }],
    teken: ['neutraal', 'Heb ik gedaan. Ze keek heel lang.',
      'Toen pakte ze mijn potlood en tekende er een ring bij, aan de linkerhand. Ze zei: die had ik toen nog om.', {
     'En een filmpje erbij?': 'film', 'Laat haar meer tekenen.': 'eindteken' }],
    eindteken: ['blij', 'Ja! Haar handen en mijn ritme, op één blad. Dan kan iedereen het later nog dansen. Tum, tss tss.',
      { weerzien: 'We hebben elf bladen vol, mevrouw De Wit en ik. Met pijlen, en ringen, en kritiek in de kantlijn. Veel kritiek.' }],
  }),

  gesprek('annelies-in-de-trein', { over: 'ontmoeting', titel: 'Elke dinsdag tegenover Annelies', als: { na: 'vouwfiets/eindknik' } }, {
    begin: ['neutraal', 'Het is dinsdag. Dat zeg ik er alleen maar even bij.', {
     'De dag van Annelies?': 'ja', 'Is er iets op dinsdag?': 'iets' }],
    iets: ['neutraal', 'Nee. Niks. … Een mevrouw. Met een knijper. Jij was erbij, bij wijze van spreken.', {
     'Ze lachte om die knijper.': 'ja', 'O, díé dinsdag.': 'ja' }],
    ja: ['neutraal', 'Hm. Zij heeft nu ook een vouwfiets. Een groene. Ze doet hem in negen seconden. Negen. Zonder te kijken.', {
     'Dat doet pijn.': 'pijn', 'Dat is een teken.': 'teken' }],
    pijn: ['boos', 'Ik heb twee nachten slecht geslapen. En toen dacht ik: wie leert zichzelf zoiets, in haar eentje, in een keuken?', {
     'Iemand zoals jij.': 'zoals', 'Heb je het gevraagd?': 'gevraagd' }],
    teken: ['neutraal',
      'Een teken van wat? Ze heeft een fiets gekocht. Er rijden er duizenden. … Ze zei wel: dan kunnen we ook samen naar het werk.', {
     'En wat zei jij?': 'gevraagd', 'Hallo, wakker worden.': 'zoals' }],
    zoals: ['neutraal', '… Hm. Daar had ik nog niet aan gedacht. Dat er nog een van is.', {
     'Neem haar mee uit.': 'uit', 'Wat weet je van haar?': 'gevraagd' }],
    gevraagd: ['neutraal',
      'Ik zei: de banden moeten hard. Dat was het. Dat was wat ik zei. En zij zei: dat zijn ze. En toen was het Amersfoort.', {
     'Dat gaat eigenlijk best goed.': 'eindhard', 'Vandaag iets anders proberen?': 'uit' }],
    uit: ['neutraal', 'Waarheen dan. Ik heb een hekel aan restaurants. Je kunt er je fiets niet kwijt.', {
     'Gaan fietsen, dan.': 'eindfiets', 'Een broodje op een bankje.': 'eindbank' }],
    eindhard: ['neutraal', 'Vind je? … Dan zeg ik vandaag iets over de ketting. Rustig opbouwen.',
      { weerzien: 'We zijn bij de versnelling. Ze heeft verstand van kabels. Ik heb twee keer gelachen. Zij heeft het geteld.' }],
    eindfiets: ['neutraal', 'Fietsen. Op een vouwfiets. Zonder dat het ergens voor is. … Dat heb ik nog nooit gedaan.',
      { weerzien: 'Drieëndertig kilometer. Op die kleine wieltjes. We konden zondag allebei niet zitten. Heel fijne dag.' }],
    eindbank: ['neutraal', 'Met uitzicht op de fietsen. Dan heb je iets om over te praten, als het nodig is. Dat zou kunnen. Dinsdag.',
      { weerzien: 'We zaten op dat bankje. Niemand zei iets over de fietsen. Een uur lang. Dat is voor ons heel wat.' }],
  }),

  gesprek('mam-op-de-tribune', { over: 'dagelijks', titel: 'Een dag dat mam meeging', als: { na: 'zorgen-voor-mam' } }, {
    begin: ['blij', 'Zie je dit? Een schaafwond. Een échte. Die heb ik van een wedstrijd!', {
     'Wat voor wedstrijd?': 'wedstrijd', 'Doet het pijn?': 'pijn' }],
    pijn: ['blij', 'Best wel! Maar ik kijk er steeds naar, want het is een goeie. Mijn broertje wil er ook een.', {
     'Hoe kwam je eraan?': 'wedstrijd', 'Hoe is het thuis?': 'thuis' }],
    wedstrijd: ['blij', 'Skaten, op het plein. Ik werd elfde. Van de twaalf. Maar die twaalfde was echt goed, dus dat telt.', {
     'En wie keek er?': 'mam', 'Elfde is niet laatste.': 'elf' }],
    thuis: ['neutraal', 'Op en neer. Vorige week drie dagen gordijnen dicht.',
      'En zaterdag stond ze ineens in de keuken met haar jas aan. Ze zei: waar moeten we heen?', {
     'Naar de wedstrijd!': 'mam', 'Dat had je niet verwacht.': 'mam' }],
    mam: ['verdrietig', 'Mam was er. Met een klapstoel en een zonnebril en een kruik.',
      'Ze heeft er de dag ervoor en de dag erna voor in bed gelegen. Dat had ze zo uitgerekend.', {
     'Voor jou.': 'voorjou', 'Vind je dat lastig?': 'lastig' }],
    lastig: ['neutraal', 'Ja. Want ik dacht: het kost haar drie dagen. En het duurde maar anderhalve minuut. En ik viel ook nog.', {
     'Voor haar was het dat waard.': 'voorjou', 'Heb je het tegen haar gezegd?': 'gezegd' }],
    voorjou: ['neutraal', 'Dat zei ze zelf ook. Ze zei: ik mag zelf weten waar ik moe van word. En daar had ik niks op terug.', {
     'Goeie zin.': 'eindmoe', 'Je hoeft ook niet alles te regelen.': 'eindregel' }],
    gezegd: ['neutraal',
      'In de auto van mijn tante. En mam zei: ik heb het gefilmd. En toen ik keek, was het alleen maar lucht. En je hoorde haar gillen.', {
     'De beste film die er is.': 'eindfilm', 'Heb je hem bewaard?': 'eindfilm2' }],
    eindmoe: ['neutraal', 'Ik heb hem op mijn deur geplakt. Mijn broertje heeft erbij geschreven: BEHALVE VAN BONEN.',
      { weerzien: 'Hoi! Ze is moe van een museum, vandaag. Een góéd moe. Dat zie je aan haar haren.' }],
    eindregel: ['blij',
      'Dat zegt iedereen. Maar als jij het zegt, klinkt het niet als een folder. Oké. Vandaag regel ik niks. Alleen melk.',
      { weerzien: 'Ik heb een hele middag niks geregeld. We aten chips. Er is niemand omgevallen.' }],
    eindfilm: ['blij', 'Twee miljoen keer beter dan mijn kickflip. Ik ga hem laten zien aan mijn mentor. Die moet huilen, let op.',
      { weerzien: 'Mijn mentor moest huilen! Ik zei het toch. En toen wilde de hele klas de lucht zien.' }],
    eindfilm2: ['blij', 'Op drie plekken. En op een stickje, bij de verzekeringspapieren. Daar kijkt niemand anders in.',
      { weerzien: 'Tiende! Van de tien, maar toch. En mam had nu een statief.' }],
    elf: ['blij', 'Dat zeg ik! En elf is een mooi getal, want het zijn twee enen. Dus eigenlijk was ik twee keer eerste.', {
     'Zo moet je het thuis vertellen.': 'enen', 'En wie zat er te kijken?': 'mam' }],
    enen: ['blij',
      'Dat heb ik gedaan! Mijn broertje heeft een medaille gemaakt van een jampotdeksel. Er staat 1 1 op. Hij plakt nog een beetje.', {
     'Hing je hem meteen om?': 'eindjam', 'Wat vond je moeder ervan?': 'mam' }],
    eindjam: ['blij', 'Ja, en toen zat er jam op mijn schaafwond. Dat prikt! Maar je moet er iets voor overhebben, voor goud.',
      { weerzien:
        'Ik ben achtste geworden! Mijn broertje heeft geen goed deksel kunnen vinden. Nu heb ik een heel klein potje. Van mosterd.' }],
  }),

  gesprek('samen-soep', { over: 'ontmoeting', titel: 'Van soep naar samenwonen', als: { na: 'na-de-date' } }, {
    begin: ['verbaasd', 'Hoeveel pannen heeft een normaal mens? Zeg een getal. Snel.', {
     'Vier.': 'getal', 'Zeven.': 'getal', 'Gaan jullie samenwonen?': 'samen' }],
    getal: ['verbaasd', 'Zij heeft er negentien. Negentien! Ik heb een koekenpan en een steelpan zonder steel. Een pan dus.', {
     'Die gaan allemaal in één keuken?': 'keuken', 'Alles voor de soep.': 'samen' }],
    samen: ['blij', 'Ja! Vanaf de eerste! Ik ben heel blij, en ik heb vannacht gedroomd dat ik bedolven werd onder deksels.', {
     'Waar ben je bang voor?': 'bang', 'Wat zegt haar vader?': 'vader' }],
    vader: ['blij', 'Die kwam de keuken opmeten. Voor het afzuigen, zei hij.',
      'Hij heeft een kwartier op de plek gestaan waar het fornuis komt. Met zijn ogen dicht.', {
     'Dat is zijn zegen.': 'eindzegen', 'En jij, geen twijfels?': 'bang' }],
    bang: ['neutraal',
      'Ze weet nog niet hoe stil ik ben. Als ik thuiskom, zeg ik soms een uur niks. Alleen de printer. En de printer gaat mee.', {
     'Weet ze dat echt niet?': 'stil', 'Vertel het haar.': 'vertel' }],
    stil: ['neutraal', 'Ik heb het gisteren gezegd. Ik ben soms een uur stil. En ze zei: dat weet ik.',
      'In die wasserette heb je drie uur niks gezegd, en ik was nog nooit zo uitgerust.', {
     'Je opa zou trots zijn.': 'eindopa', 'Dan neem je haar.': 'eindneem' }],
    eindzegen: ['neutraal', 'Zijn neus deed ook mee. En toen knikte hij en zei: hier kan het. Ik geloof dat ik nu getrouwd ben.',
      { weerzien: 'We wonen samen! Haar vader heeft een sleutel. Soms ruik ik soep en dan is er verder niemand thuis.' }],
    eindopa: ['neutraal', 'Ja. Twee hengels, en verder niks. Ik ga haar meenemen naar die plek. Met een pan, dat dan weer wel.',
      { weerzien: 'We zijn wezen vissen, op opa zijn plek. Niks gevangen. Niks gezegd. We willen er volgend jaar weer heen.' }],
    eindneem: ['blij', 'Dat was ik wel van plan. Zo. Nu nog negentien haken in de muur, en één spijkertje voor een sok.',
      { weerzien: 'De sok hangt! Midden in de keuken. Er is inmiddels een tweede naast komen hangen. Ook niet van ons.' }],
    vertel: ['verbaasd', 'Dat heb ik geoefend. Voor de spiegel. Schat, ik ben straks heel stil.',
      'En toen was het stil. Toen keek zelfs de spiegel een beetje bezorgd.', {
     'Schrijf het op een briefje.': 'briefje', 'En heb je het haar toen gezegd?': 'stil' }],
    briefje: ['blij',
      'Met de printer! Die print alleen als niemand kijkt. Dan ligt daar ineens een vel: ik ben niet boos, ik ben gewoon Tijn.', {
     'Hang dat boven de pannen.': 'eindvel', 'Of zeg het gewoon een keer.': 'stil' }],
    eindvel: ['blij', 'Boven haak één tot negentien. Ik doe er plastic om, tegen de soep. Dit is het beste plan dat ik ooit heb gehad.',
      { weerzien: 'Ze heeft een vel ernaast gehangen. Er staat: ik ook niet, ik ben gewoon hard. De keuken is nu heel duidelijk.' }],
    keuken: ['verdrietig',
      'Nee! Dat is het hem juist! Ik heb het opgemeten. Als alle pannen erin staan, kan er nog één van ons naar binnen. Zijdelings.', {
     'Wie gaat er naar binnen?': 'zij', 'Dus jullie gaan samenwonen!': 'samen' }],
    zij: ['blij',
      'Zij. En ik geef dan dingen aan, door de deuropening. Een ui. Een lepel. Net een operatie. Daar ben ik eigenlijk best goed in.', {
     'Dat klinkt als een goed team.': 'eindteam', 'Wat vindt haar vader ervan?': 'vader' }],
    eindteam: ['blij', 'Lepel. Zout. Zoen. Ja, dat stond ook op de lijst. Dat ze van een afstandje kan.',
      { weerzien:
        'Ik sta nog steeds in de deuropening. Gisteren vroeg ze: wil jij eens binnen? Ik heb een hele ui gesneden. Alleen. Met publiek.' }],
  }),

  gesprek('ineke-neemt-afscheid', { over: 'werk', titel: 'Ineke gaat met pensioen', als: { na: 'nieuwe-baan' } }, {
    begin: ['neutraal', 'Hoe neem je afscheid van iemand die niet van afscheid houdt?', {
     'Gaat Ineke weg?': 'ineke', 'Stiekem.': 'stiekem' }],
    stiekem: ['blij', 'Zo denk ik ook. Ze gaat vrijdag. En ze heeft gezegd: als er een slinger hangt, ga ik donderdag.', {
     'Ineke, van het archief?': 'ineke', 'Dus geen slinger.': 'plan' }],
    ineke: ['verdrietig', 'Vrijdag is haar laatste dag. Achtendertig jaar. Ze heeft het in de agenda gezet als: vanaf maandag afwezig.', {
     'Wat ga je zonder haar doen?': 'zonder', 'Heb je een plan?': 'plan' }],
    zonder: ['neutraal', 'Verdwalen. Alles in haar hoofd staat nergens op papier.',
      'Ik vroeg of ze het wilde opschrijven. Ze zei: zoek maar, dan vind je nog eens wat.', {
     'Dat zei ze op je eerste dag ook.': 'eerste', 'En het afscheid?': 'plan' }],
    plan: ['blij', 'Ik maak een doos. Een gewone archiefdoos, met een nummer.',
      'Daarin zitten briefjes van iedereen die ze ooit geholpen heeft. En die zet ik op de verkeerde plek.', {
     'Zodat zij hem moet vinden.': 'vinden', 'Dat merkt ze binnen een minuut.': 'snel' }],
    eerste: ['neutraal',
      'Ja. En ik vond een liefdesbrief. Ze wist dat hij er lag. Ze had hem laten liggen tot er iemand kwam die ernaar zou zoeken.', {
     'Tot jij kwam.': 'eindtot', "Zo'n doos moet jij ook maken.": 'vinden' }],
    vinden: ['neutraal', 'Ze loopt vrijdagochtend haar rondje, met haar vinger langs de ruggen.',
      'En dan staat er één fout. Ik ga achter kast negen staan kijken.', {
     'En als ze hem niet opendoet?': 'eindopen', 'Schrijf jij ook een briefje?': 'eindbriefje' }],
    eindtot: ['neutraal', 'Denk je? … Dat had ik me nog niet zo bedacht.',
      'Nou moet ik even naar die kaartenbak kijken, hoor. Op het bord. Ik heb iets in mijn oog.',
      { weerzien: 'Ze belde gisteren. Ze zei: links, onderste plank, achter het gordijn. En ze hing op. Ik heb nog niet durven kijken.' }],
    eindopen: ['blij',
      'Dan staat hij op zijn plek voor over honderd jaar. Dan zegt iemand: kijk nou, die Ineke. Dat vindt ze eigenlijk nog mooier.',
      { weerzien: 'Ze zag hem meteen. Ze zette hem recht en liep door. Maar maandag was hij weg. En er lag een bonnetje: uitgeleend.' }],
    eindbriefje: ['neutraal', 'Met één zin. Ik heb gezocht en ik heb je gevonden. Is dat te veel? Dat is te veel, hè. Ik laat het erin.',
      { weerzien: 'Ineke is weg. Op mijn bureau stond een krat met al haar potloden. Geslepen. Dat is bij haar een liefdesbrief.' }],
    snel: ['blij', 'Een minuut? Eén keer had iemand een map omgekeerd teruggezet.',
      'Ze stond in de gang en ze zei: er is hier iets gebeurd. In de gáng!', {
     'Ze ruikt het.': 'ruik', 'Dan kijk jij hoe ze hem vindt.': 'vinden' }],
    ruik: ['neutraal', 'Ja. Ik ben zo bang dat ze het donderdag al ruikt. Ik heb die doos nu thuis staan.',
      'Onder mijn bed. Ik slaap boven achtendertig jaar bedankjes.', {
     'Slaapt dat lekker?': 'slaap', 'Zet hem vrijdag pas neer.': 'vinden' }],
    slaap: ['neutraal', 'Ik heb ze allemaal gelezen. Dat mocht niet, denk ik.',
      'Er zit er een bij van een man die dankzij haar zijn zus terugvond. Zij heeft daar nooit iets over gezegd.', {
     'Schrijf jij er ook een?': 'eindbriefje', 'Dat is precies Ineke.': 'eindineke' }],
    eindineke: ['neutraal', 'Ja. Alleen: gevonden, kast vier. Dat had ze in haar boekje gezet. Drie woorden en een hele zus.',
      { weerzien:
        'Ze vond de doos in elf tellen. Ze las er één, van die zus. Toen zei ze: dat was kast vijf. En toen moest ze gaan zitten.' }],
  }),

  gesprek('tweehonderdste-trein',
    { over: 'treinen', titel: 'De tweehonderdste trein', als: { na: 'kind-telt-treinen', plek: ['perron'] } }, {
    begin: ['blij', 'Niks zeggen! Ik ben bij honderdnegenennegentig! De volgende is hem!', {
     'De tweehonderdste?': 'twee', 'Oei. En dan?': 'dan', '…': ['twee', 'Goed zo, jij luistert. Maar nu mag je wel weer praten.'] }],
    twee: ['blij',
      'Ja! En papa heeft beloofd dat we dan een ijsje gaan eten, ook als het regent. Vooral als het regent. Dan is er geen rij.', {
     'Welke trein hoop je?': 'welke', 'Hoe lang wacht je al?': 'wacht' }],
    dan: ['neutraal', 'Dan weet ik het niet. Ik heb alleen maar tot tweehonderd bedacht. Daarna staat er niks in mijn schriftje.', {
     'Dan begin je een nieuw schriftje.': 'nieuw', 'Vind je dat eng?': 'wacht' }],
    welke: ['neutraal', 'Eerst wilde ik een speciale. Maar opa zei: als hij de tweehonderdste is, dan is hij vanzelf speciaal.',
      'Opa weet dat, want opa is honderd. Bijna. Zeventig.', { 'Slimme opa.': 'eindopa', 'En wat is daarna speciaal?': 'nieuw' }],
    wacht: ['neutraal', 'Al heel lang. Er kwam er net een, en toen moest ik niezen.',
      'Nu weten we niet of ik hem gezien heb. Papa zegt van wel. Maar papa wil ijs.', {
     'Niezen telt als half.': 'half', 'Dan tel je hem niet, voor de zekerheid.': 'eerlijk' }],
    nieuw: ['blij', 'Misschien ga ik vogels doen. Of mensen met een snor.',
      'Mijn juf zegt dat ik ook iets kan doen zonder tellen, maar ik zou niet weten wat.', {
     'Kijken, gewoon.': 'kijken', 'Snorren!': 'eindsnor' }],
    half: ['blij', 'Dan ben ik bij honderdnegenennegentig en een half! Dat kan! Wij hebben halven gehad op school!', {
     'Dan is het nu bijna zover.': 'eindhalf', 'En je papa?': 'eindijs' }],
    eerlijk: ['neutraal', 'Ja. Anders is het later een geheim en dan moet ik er steeds aan denken als ik in bad zit.', {
     'Heel eerlijk van je.': 'eindeerlijk', 'En dan het ijsje.': 'eindijs' }],
    kijken: ['verbaasd', 'Gewoon kijken? En dan niks opschrijven? En hoe weet je dan of je klaar bent?', {
     'Dan ben je nooit klaar.': 'eindnooit', 'Als je honger krijgt.': 'eindijs' }],
    eindopa: ['blij',
      'Hij heeft hem ook gezien, zijn tweehonderdste. Maar hij wist niet dat het hem was. Zielig, hè? Ik ga het hem vertellen.',
      { weerzien: 'Hij is geweest! Tweehonderd! Hij was geel! Ik heb gezwaaid en de meneer voorin zwaaide terug!' }],
    eindsnor: ['blij', 'Eén! Daar! Nee, dat was een sjaal. Dit wordt een heel moeilijke.',
      { weerzien: 'Ik heb al dertien snorren! Eentje was van een mevrouw. Mama zei dat ik niet moest wijzen.' }],
    eindhalf: ['blij', 'Sst! Hoor je dat? Ik hoor de rails zingen. Niet niezen. NIET NIEZEN!',
      { weerzien: 'Tweehonderd en een half. Ik ben overnieuw begonnen met ademen.' }],
    eindijs: ['blij', 'Aardbei. En papa zegt altijd: ik hoef niks. En dan eet hij de helft van de mijne. Die schrijf ik ook op.',
      { weerzien: 'We hebben ijs gehad in de regen! Er was echt geen rij! En papa heeft vier happen gestolen. Ik heb ze genoteerd.' }],
    eindeerlijk: ['neutraal', 'Papa kijkt nu heel verdrietig. Maar dat is van het ijs, niet van de eerlijkheid.',
      { weerzien: 'Weet je nog van dat niezen? Er kwam er vijf minuten later een die nog mooier was. Dat krijg je dan.' }],
    eindnooit: ['neutraal', 'Nooit klaar. … Dat is langer dan tweehonderd. Dat vind ik wel goed.',
      { weerzien: 'Hoi. Ik ben aan het kijken. Ik schrijf niks op. Kijk maar in mijn schriftje, er staat niks. Twee bladzijden al.' }],
  }),

  gesprek('agent-op-pad', { over: 'grappig', titel: 'Agenten met walkietalkies', als: { na: 'geheim-agent', plek: ['perron'] } }, {
    begin: ['blij', 'Agent Paal, hoort u mij? Over.', {
     'Luid en duidelijk. Over.': 'over', 'Wie, ik?': 'wie', 'Jij hebt een walkietalkie!': 'wie' }],
    over: ['blij', 'Paal zegt over! TANTE ELS, PAAL ZEGT OVER! … Sorry. Discretie. Fluister voortaan. Over.', {
     'Wat is de missie? Over.': 'missie', 'Waar is agent Els? Over.': 'els' }],
    wie: ['neutraal', 'Ja, jij. Je hebt toen heel goed niet naar mij gekeken. Dat staat in je dossier. Nu is er een nieuwe missie.', {
     'Ik luister. Over.': 'missie', 'Een dossier?': 'dossier' }],
    dossier: ['blij', 'Naam: Paal. Haar: ja. Kan: niks zeggen. Zwak punt: beweegt te veel.',
      'Dat heb ik van tante Els geleerd, dat je ook zwakke punten moet opschrijven.', {
     'Wat is jouw zwakke punt?': 'zwak', 'En de missie?': 'missie' }],
    els: ['neutraal',
      'Bij de prullenbak. Ze doet alsof ze een boterham eet. Ze ís ook een boterham aan het eten, maar dat is de dekmantel.', {
     'Briljant. Wat is de missie?': 'missie', 'Eet ze vaak undercover?': 'zwak' }],
    missie: ['neutraal', 'Er zit een mevrouw op bankje twee en die is verdrietig. Tante Els zag het.',
      'Wij gaan zorgen dat ze lacht, zonder dat ze weet dat wij het waren.', {
     'Dat is een zware. Hoe?': 'zwaar', 'Goede missie, agent.': 'hoe' }],
    zwak: ['neutraal', 'Dat ik het altijd wil vertellen. Alles. Ik heb het hele cadeau van mama al verteld. Aan mama.', {
     'Dat overkomt de besten.': 'eindzwak', 'Wat was de missie nou?': 'missie' }],
    hoe: ['blij', 'Plan A: ik loop heel gek voorbij. Plan B: tante Els loopt heel gek voorbij. Plan C is dropjes.', {
     'Plan A.': 'einda', 'Plan B!': 'eindb', 'Begin met dropjes.': 'eindc' }],
    eindzwak: ['blij', 'Je mag het tegen niemand zeggen, dat zwakke punt. O nee. Nu heb ik het verteld.',
      { weerzien: 'Ik heb een week lang een geheim bewaard! Een hele week! Wil je weten welk?' }],
    einda: ['blij', 'Goed. Ik ga als pinguïn. Als ze lacht, zeg ik: missie geslaagd. Als ze niet lacht, was ik nooit hier. Over en uit.',
      { weerzien: 'Agent Paal! Ze lachte bij de tweede pinguïn! En toen deed ze mee. Nu is zij agent Bankje. Over.' }],
    eindb: ['blij', 'TANTE ELS! PLAN B! … Ze schudt haar hoofd. Ze gaat het toch doen. Kijk. Kijk! Dat is dus mijn tante.',
      { weerzien: 'Tante Els kreeg applaus. Van het hele perron. Ze zei: nooit meer. En toen boog ze nog een keer. Over.' }],
    eindc: ['neutraal', 'Verstandig. Ik leg er eentje naast haar neer, en dan loop ik door. Niet kijken, Paal. Nou goed, heel even.',
      { weerzien: 'Ze heeft het dropje opgegeten en er een briefje teruggelegd. Er stond: dank u wel, agent. Hoe wist ze dat?! Over.' }],
    zwaar: ['neutraal', 'Ja. Ik heb al onderzoek gedaan. Ze heeft een zakdoek, een tas en natte schoenen. Eén van die drie is de oorzaak.',
      { 'De schoenen.': 'schoen', 'Misschien weet zij het zelf ook niet.': 'hoe' }],
    schoen: ['verbaasd',
      'Natte voeten! Daar word ik ook verdrietig van! Tante Els heeft altijd reservesokken in haar tas. Met kersen erop.', {
     'Dat is plan S. Van sokken.': 'eindsok', 'Eerst toch maar dropjes.': 'eindc' }],
    eindsok: ['blij', 'Plan S! Ik leg ze naast haar en ik zeg: deze zijn van niemand. En dan ga ik heel hard weg. Over en uit!',
      { weerzien:
        'Plan S is gelukt! Ze heeft de kersensokken aangedaan! Nu heeft tante Els koude voeten. Dat hoort bij het vak, zegt ze.' }],
  }),
];
