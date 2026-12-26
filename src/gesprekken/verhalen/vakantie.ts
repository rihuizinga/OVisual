import { gesprek } from '@/lib/gesprek/schrijf';

/** Bestemmingen, vakanties en thuiskomen. */
export default [
  gesprek('terug-van-de-wereld',
    { over: 'vakantie', titel: 'Terug na een jaar reizen', leeftijd: ['jong'], aard: ['dromerig', 'uitbundig', 'vriendelijk'] }, {
    begin: ['verbaasd', 'Alles ligt hier zo recht. Is dat altijd zo geweest? De sloten ook.', {
     'Hoelang was je weg?': 'weg', 'Je went er weer aan.': 'wennen', 'Vind je dat erg?': 'wennen' }],
    weg: ['neutraal',
      'Een jaar en negen dagen. Sinds dinsdag terug. Mijn rugzak staat nog in de gang en ik slaap ernaast, want het bed is te zacht.', {
     'Waar ben je geweest?': 'waar', 'Hoe is het om thuis te zijn?': 'wennen' }],
    waar: ['neutraal', 'Van Georgië naar het oosten, zoveel mogelijk over land.',
      'Maar vraag niet wat het mooiste was. Iedereen vraagt het, en dan zeg ik maar een berg.', {
     'Wat was het saaiste?': 'saai', 'Oké. Wat was de berg?': 'berg' }],
    wennen: ['neutraal',
      'Gisteren stond ik in de supermarkt bij de yoghurt. Er zijn er wel zestig. Ik ben weggegaan zonder yoghurt. Heb jij een vaste?', {
     'Ja, altijd dezelfde.': 'vaste',
      'Ik pak de dichtstbijzijnde.': ['vaste', 'De dichtstbijzijnde! Dat je dat durft. Ik stond er met een mandje en zweet.'] }],
    saai: ['blij', 'O, goede! Twee dagen aan een grens, met een gesloten loket en één stoel.',
      'We gingen om de beurt zitten. Daar denk ik dus het vaakst aan terug.', {
     'Aan die stoel?': ['stoel', 'Aan die stoel. Blauw, met een brandgat. Ik kan hem tekenen.'], 'Met wie zat je daar?': 'stoel' }],
    berg: ['neutraal', 'Ik weet niet eens hoe hij heet. Hij zat drie dagen in de wolken.',
      'Toen ging het open, tien minuten, en ik stond net mijn tanden te poetsen.', {
     'Met schuim op je kin.': 'eindberg',
      'Tien minuten is genoeg.': ['eindberg', 'Dat zei de gids ook. Die had hem drie weken niet gezien en hij klapte.'] }],
    stoel: ['neutraal', 'Een vrachtwagenchauffeur, een moeder met een oven, en een monnik.',
      'We hadden geen enkele taal samen. De oven werd uiteindelijk de tafel.', {
     'Zo leer je mensen kennen.': 'eindmensen', 'En wie kreeg de stoel, op het eind?': 'eindstoel' }],
    vaste: ['neutraal', 'Dat is misschien wat thuis is. Dat je niet hoeft te kiezen.',
      'Mijn vader zet elke ochtend een kop koffie voor me neer, precies zoals ik hem een jaar geleden dronk.', {
     'En drink je hem nog zo?': 'koffie', 'Hij heeft je gemist.': 'eindgemist' }],
    koffie: ['verdrietig', 'Nee. Zonder melk nu. Ik durf het niet te zeggen. Hij heeft dat een jaar lang onthouden, snap je?', {
     'Drink hem nog even zo.': 'eindmelk', 'Zeg het, dan kent hij je weer van nu.': 'eindnu' }],
    eindberg: ['neutraal', 'Ja. Ik heb geen foto. Alleen de smaak van pepermunt, en dan zie ik hem weer.',
      { weerzien: 'Ik weet nu hoe die berg heet! Ik ben het alweer vergeten. Hij heet pepermunt.' }],
    eindstoel: ['blij', 'De monnik. Hij wilde niet. Toen heeft de moeder met de oven gewoon gewezen. Overal ter wereld dezelfde vinger.',
      { weerzien: 'Ik heb een brief gekregen van de moeder met de oven. In het Russisch. Volgens mij staat er een recept in.' }],
    eindmelk: ['neutraal', 'Tot zondag dan. En dan zet ik een keer koffie voor hém. Zwart. Kijken of hij het snapt.',
      { weerzien: 'Mijn vader snapte het meteen, van die zwarte koffie. Hij zei: o, zo. Nu drinkt hij hem zelf ook zwart.' }],
    eindnu: ['blij', 'Van nu. Ja. Hij heeft dus eigenlijk een beetje een nieuwe zoon gekregen, met minder melk. Ik ga het zeggen.',
      { weerzien: 'Hallo! Ik slaap weer in het bed. En de sloten vind ik inmiddels gewoon weer mooi recht.' }],
    eindmensen: ['neutraal',
      "Ja. Beter dan sommige collega's. Ik weet van hen geen naam. Maar ik zou ze op straat meteen herkennen, aan hun handen.",
      { weerzien: 'Ik droomde van die monnik. Hij zat op de blauwe stoel en vroeg of het hier druk was. Ik zei: elke dag.' }],
    eindgemist: ['verdrietig',
      'Dat denk ik. Hij had de vlaggetjes nog niet weggehaald. Er hing nog eentje aan de lamp, van een jaar geleden.',
      { weerzien: 'Ik heb een keer melk in zijn koffie gedaan, ongevraagd. Hij dronk het. We lijken op elkaar.' }],
  }),

  gesprek('tandem',
    { over: 'vakantie', titel: 'Op vakantie met de tandem', leeftijd: ['volwassen',
      'oud'], aard: ['grappig', 'nuchter', 'uitbundig'], als: { maand: [4, 10] } }, {
    begin: ['blij', 'Zeg jij het maar, want wij komen er niet uit: wie doet er meer op een tandem, de voorste of de achterste?', {
     'De voorste, die stuurt.': 'voor', 'De achterste, die trapt.': 'achter', 'Waar is de ander nu?': 'ander' }],
    voor: ['boos', 'O, gezellig. Ik ben de achterste.', { 'Dan doe jij vast het meeste.': 'achter', 'Wat zie je dan, daarachter?': 'rug' }],
    achter: ['blij', 'Dank je! Ik ga dat straks letterlijk zo overbrengen. Hij zegt al sinds Zeeland dat hij mij niet voelt trappen.', {
     'En trapte je?': 'trapte', 'Waar gingen jullie heen?': 'route' }],
    ander: ['neutraal', 'Bij de tandem. Iemand moet erbij blijven en iemand moest even alleen zijn. Zo doen we dat, na dag vier.', {
     'Vier dagen al?': 'route', 'Wat gebeurde er op dag vier?': 'bord' }],
    rug: ['neutraal',
      'Een rug. Zeshonderd kilometer lang één rug. Ik ken elk pluisje van die trui. Zou jij blind achter iemand aan durven?', {
     'Hangt van de rug af.': 'eindrug', 'Nooit, ik wil sturen.': 'eindruil' }],
    route: ['neutraal', 'Langs de kust naar boven, en dan over de Afsluitdijk terug.',
      'Tweeëndertig kilometer rechtdoor met wind tegen. Daar leer je elkaar kennen.', {
     'Wat zeg je dan tegen elkaar?': 'dijk',
      'Dat klinkt als straf.': ['dijk', 'Voor de knieën wel. Voor de rest is het best fijn, zo achter iemand.'] }],
    trapte: ['blij',
      '… Niet altijd. Als het zo lekker rolt, laat ik mijn voeten meedraaien. Dat is geen liegen. Dat is genieten in beweging.', {
     'Ik zeg niks tegen hem.': 'eindgeheim',
      'Hij weet het allang.': ['eindgeheim', 'Denk je? … Dan is hij dus al vijftien jaar heel lief. Dat verpest mijn hele geheim.'] }],
    bord: ['neutraal',
      'Een bord. Ik zei links, hij zag rechts, en een tandem kan maar één ding. Dus toen stonden we in een weiland, met een ezel erbij.', {
     'Wie had er gelijk?': 'ezel',
      'Een ezel past er wel bij.': ['ezel', 'Hij keek precies zoals mijn man als hij de weg niet wil vragen.'] }],
    dijk: ['blij', 'Eerst mopper je. Dan zing je.',
      'Dan zeg je een half uur niks, en dan zegt hij ineens zonder om te kijken: ik ben blij dat jij het bent.', {
     'Dat is het hele huwelijk.': 'eindhuwelijk', 'Dan is die rug het wel waard.': 'eindrug' }],
    ezel: ['blij', 'De ezel. Die stond al goed. We moesten zo hard lachen dat we vergaten wie er boos was.', {
     'Dan zijn jullie een goed team.': 'eindruil', 'Hoe kwamen jullie eruit?': 'eindkaart' }],
    eindrug: ['neutraal', 'Ja. Nou, ik ga hem maar weer eens opzoeken, die rug. Hij heeft de broodjes.',
      { weerzien: 'De tandem staat weer in de schuur. Ik loop thuis nu nog steeds een halve meter achter hem.' }],
    eindruil: ['blij', 'Morgen wisselen we. Ik voor, hij achter. Hij weet het nog niet. Het wordt óf heel mooi, óf heel kort.',
      { weerzien: 'We hebben gewisseld! Hij had na tien minuten al door dat je achterin gewoon kunt meedraaien.' }],
    eindgeheim: ['blij', 'Goed dat we elkaar begrijpen. Jij bent duidelijk een achterste, dat zie ik meteen.',
      { weerzien: 'Hij heeft een spiegeltje op het stuur gezet. Om mij te zien, zegt hij. Ik zwaai nu maar veel.' }],
    eindkaart: ['blij', 'Er kwam een boer aan. Die keek naar ons en zei: jullie staan goed. Het is het bord dat scheef hangt.',
      { weerzien:
        'We hebben die boer een kaart gestuurd. Er kwam er een terug met een foto van de ezel. Achterop stond: links, volgende keer.' }],
    eindhuwelijk: ['neutraal', 'Hem en een rug. … Ja. Je moet een beetje mazzel hebben met de rug, dat is waar.',
      { weerzien:
        'We zijn negenentwintig jaar getrouwd vandaag. Op een tandem. Hij zei: ik ben blij dat jij het bent. Met wind mee deze keer.' }],
  }),

  gesprek('eindpunten',
    { over: 'bestemmingen', titel: 'Altijd tot het eindpunt', leeftijd: ['volwassen',
      'jong', 'oud'], aard: ['dromerig', 'nuchter', 'verlegen'] }, {
    begin: ['neutraal', 'Ik stap nooit halverwege uit. Principekwestie. Ik ga altijd tot waar de rails ophouden.', {
     'Waarom?': 'waarom', 'Waar houden ze op?': 'waar', 'En dan?': 'endan' }],
    waarom: ['neutraal', 'Alle andere mensen zijn onderweg naar iets.',
      'Op een eindpunt zijn alleen mensen die er echt moeten zijn. Dat voelt anders. Rustiger.', {
     'Waar bijvoorbeeld?': 'waar', 'En jij, moet jij er zijn?': 'moet' }],
    waar: ['blij', 'Den Helder. Enkhuizen, daar loopt het spoor zowat het water in.',
      'Vlissingen, daar kun je vanaf het perron de zee ruiken. Welke zou jij nemen?', {
     'Enkhuizen.': 'enk', 'Vlissingen.': 'vlis', 'Den Helder.': 'held' }],
    endan: ['neutraal', 'Dan loop ik naar het stootblok. Ik leg er even mijn hand op. En dan zoek ik koffie.', {
     'Je hand op het stootblok?': 'moet', 'Welk eindpunt is je favoriet?': 'waar' }],
    enk: ['blij', 'Mooie keus. Je loopt eruit en er liggen schepen, meteen, alsof je kunt overstappen.',
      'Vroeger was dat ook zo: de boot naar Stavoren sloot aan op de trein.', {
     'Dat wil ik doen.': 'eindboot',
      'De boot als overstap. Prachtig.': ['eindenk', 'Ja, hè? Je loopt over een kade in plaats van een perron. Zelfde haast.'] }],
    vlis: ['blij', 'De grote zeeschepen komen daar zo dicht langs de boulevard dat je de mensen aan boord kunt zien.',
      'Ik heb eens gezwaaid naar een kok.', {
     'Zwaaide hij terug?': 'eindkok', 'Waar ging hij naartoe?': ['eindkok', 'Dat riep ik ook. Hij riep iets terug met een A.'] }],
    held: ['neutraal',
      'Voor de rauwe wind. En als je dan nog verder wilt, is er de boot naar Texel. Maar dat vind ik een beetje valsspelen.', {
     'Omdat het dan niet het eind is?': 'moet', 'Ik zou de boot nemen.': 'eindtexel' }],
    moet: ['neutraal', 'Goede vraag. Ik was lang iemand die nergens aankwam.',
      'Banen, huizen, steeds halverwege weg. Dit is begonnen als oefening, denk ik.', {
     'En lukt het al, aankomen?': 'aankomen',
      'Mooie oefening.': ['aankomen', 'Je oefent hem per keer maar een kwartier. Dan gaat de trein weer terug.'] }],
    aankomen: ['blij', 'Ik woon nu zes jaar in hetzelfde huis. Er is een plant die ik nog ken van toen hij klein was.', {
     'Dan ben je er dus.': 'eindblij', 'Hoe heet de plant?': 'eindplant' }],
    eindenk: ['blij', 'Neem het laatste stuk een plek aan het raam. Het maakt eigenlijk niet uit welke kant, het wordt vanzelf water.',
      { weerzien: 'Al in Enkhuizen geweest? Leg je hand even op het stootblok. Niemand kijkt.' }],
    eindkok: ['blij', 'Hij zwaaide met een pollepel. Hij ging naar Antwerpen, en daarna wie weet. Ik ging naar de snackbar.',
      { weerzien: 'Ik was weer in Vlissingen. Geen kok. Wel een loods die op zijn dooie gemak een boterham zat te eten.' }],
    eindtexel: ['blij', 'Ja. Jij bent er zo een. Doe de schapen de groeten.',
      { weerzien: 'En, heb je de boot genomen? Dat dacht ik wel. Jij houdt niet van een eind.' }],
    eindplant: ['blij', 'Hij heet Halte. Nee, ik bedenk het nu pas. Maar zo heet hij vanaf vandaag.',
      { weerzien: 'Halte doet het goed. Hij heeft een nieuw blad. En ik heb mijn huurcontract verlengd.' }],
    eindboot: ['blij',
      'Dan nog een geheim: ga als het grijs is. Dan heb je het dek voor jezelf, en lijkt het of je ergens heel ver heen gaat.',
      { weerzien: 'Ik was weer op die boot. Tachtig minuten grijs, met een krentenbol. Ik heb heel aandachtig naar niks gekeken.' }],
    eindblij: ['neutraal', 'Ik ben er dus. … Dat zeg jij zo, op een perron. Dan moet ik dat thuis eens gaan zeggen, tegen die plant.',
      { weerzien: 'Ik heb het gezegd tegen de plant. Hij kreeg een nieuwe pot. Dat is bij mij: ik blijf.' }],
  }),

  gesprek('verkeerde-koffer',
    { over: 'vakantie', titel: 'De koffer van een ander', leeftijd: ['volwassen', 'jong'], aard: ['grappig', 'uitbundig', 'verlegen'] }, {
    begin: ['verbaasd',
      'Deze is niet van mij. Hij lijkt op de mijne, hij rijdt als de mijne, maar er zitten zes zwembroeken in en een trouwboekje.', {
     'Van wie zijn die?': 'wie', 'Je hebt erin gekeken!': 'gekeken', 'Waar is die van jou dan?': 'jouwe' }],
    gekeken: ['neutraal', 'Ik dacht: wat ben ik toch ineens netjes ingepakt. Toen begon het te dagen.', {
     'Staat er een naam in het boekje?': 'wie', 'En nu?': 'jouwe' }],
    wie: ['neutraal', 'Frank en Desirée. Getrouwd in 1996. Ik weet nu ook zijn maat zwembroek, en dat hij van palmbomen houdt.',
      'Op elke broek. Zou jij bellen of langsgaan?', { 'Bellen.': 'bellen', 'Langsgaan. Met de palmbomen.': 'langs' }],
    jouwe: ['verdrietig', 'Die heeft Frank. En in de mijne zit… nou ja. Mijn gitaarpedaal, vuile was, en een dagboek.',
      'Met een slotje. Maar Frank ziet eruit als iemand met een tang.', {
     'Hoe weet je hoe hij eruitziet?': 'foto', 'Hij leest het vast niet.': 'dagboek' }],
    foto: ['blij', 'Er zit een foto in. Hij staat voor een barbecue en hij wijst ernaar, alsof hij hem gevangen heeft.',
      'Ik begin hem eigenlijk best aardig te vinden.', { 'Bel Frank.': 'bellen', 'Misschien leest hij nu jouw dagboek.': 'dagboek' }],
    dagboek: ['neutraal', 'Als hij het leest, weet hij dat ik verliefd ben op iemand van mijn werk. Dan weet Frank meer dan die persoon.', {
     'Dan moet je het zelf vertellen. Snel.': 'eindlief', 'Frank zwijgt. Frank is een heer.': 'eindfrank' }],
    bellen: ['verbaasd',
      'Er staat een nummer in. Oké. Hij gaat over. … Hallo, met… ja. JA. Nee, die van u is ook heel mooi ingepakt. … Hij lacht!', {
     'Wat zegt hij?': 'zegt', 'Heeft hij je dagboek gezien?': 'zegt' }],
    langs: ['neutraal',
      'Het is twee uur reizen. En dan sta ik voor de deur met zijn trouwboekje in mijn hand. Dan denkt de buurt er het zijne van.', {
     'Geweldig. Doen.': 'eindbbq', 'Bel dan toch maar eerst.': 'bellen' }],
    zegt: ['blij', 'Hij zegt dat Desirée mijn was heeft gedaan. Ze kon het niet aanzien. En of ik zaterdag kom barbecueën.', {
     'Wat een mensen.': 'eindbbq', 'En het slotje?': 'eindfrank' }],
    eindlief: ['neutraal', 'Eerder dan Frank. Dat is wel een heel rare race. Maar je hebt gelijk. Maandag. Bij het koffieapparaat.',
      { weerzien: 'Ik heb het gezegd, bij het koffieapparaat. Ze wist het al, ik zucht als ze langsloopt. We gaan zaterdag wandelen!' }],
    eindfrank: ['blij', 'Hij heeft er een extra slotje op gedaan, zegt hij. Omdat het eerste niet veel voorstelde. Wat een man.',
      { weerzien: 'Frank stuurt me nu soms een foto van zijn barbecue. Zonder tekst. Ik stuur een duim.' }],
    eindbbq: ['blij', 'Dan neem ik een zwembroek mee. Een van hem, en misschien een van mij. Eindelijk weer een zomer met plannen.',
      { weerzien: 'De barbecue was fantastisch. Ze hebben mij aan iedereen voorgesteld als: de andere koffer.' }],
  }),

  gesprek('wadlopen',
    { over: 'bestemmingen', titel: 'Lopend naar een eiland', leeftijd: ['volwassen',
      'jong', 'oud'], aard: ['nuchter', 'vriendelijk', 'kortaf'] }, {
    begin: ['neutraal', 'Heb jij schoenen waar je afstand van kunt doen? Zonder verdriet?', {
     'Oude gympen, ja.': 'gympen', 'Hoezo?': 'wad', 'Ik hecht me aan alles.': 'hecht' }],
    hecht: ['neutraal', 'Dan niet doen. Het wad neemt altijd iets. Meestal de linker.', { 'Het wad?': 'wad', 'Alleen de linker?': 'slik' }],
    gympen: ['blij', 'Hoog model? Veters goed strak? Dan ben je er klaar voor.', {
     'Waarvoor?': 'wad',
      'Klinkt als een geheim genootschap.': ['wad',
        'Met modder. Wij groeten elkaar aan de kuiten. Je kunt zo van de kust naar een eiland lopen.'] }],
    wad: ['neutraal', 'Wadlopen. Als het eb is, loop je van Friesland of Groningen zo naar een eiland.',
      'Over de bodem van de zee. Altijd met een gids, dat zeg ik er meteen bij.', {
     'Waarom met een gids?': 'gids', 'Hoe voelt dat, over de zeebodem?': 'slik' }],
    gids: ['neutraal', 'Omdat het water niet van voren terugkomt. Het komt door de geulen, achter je langs.',
      'Je merkt niks en dan sta je op een eilandje dat steeds kleiner wordt.', { 'Ben jij gids?': 'jijgids', 'Oké. Met gids.': 'slik' }],
    slik: ['neutraal', 'Eerst is het pudding, tot je knieën. En dan ineens hard zand, met ribbels, en in de verte ligt een streep.',
      'Dat is dan je bestemming, een streep.', {
     'En hoelang loop je?': 'lang',
      'Wordt het nog wat, met die streep?': ['lang', 'Het duurt even voor er een kerktoren uit groeit. Dan ga je vanzelf harder lopen.'] }],
    lang: ['neutraal', 'Een uur of vier. In het midden sta je op een plek waar vanavond een vis zwemt.',
      'Dan wordt iedereen altijd stil. Zelfs de groepen van kantoor.', { 'Dat wil ik meemaken.': 'eindmee', 'Zelfs kantoren?': 'kantoor' }],
    jijgids: ['neutraal',
      'Twintig jaar. Ik kijk naar de lucht, naar de vogels, en naar de langzaamste van de groep. In die volgorde. Vooral die laatste.', {
     'En als die niet meer kan?': 'kantoor', 'Ik zou de langzaamste zijn.': 'eindlang' }],
    kantoor: ['blij',
      'Er was een directeur bij, die zat vast tot hier. Hij riep zijn afdeling. En de stagiaire zei: heeft u al een ticket aangemaakt?', {
     'Die stagiaire gaat het ver schoppen.': 'eindstagiaire', 'En kwam hij los?': 'eindstag' }],
    eindmee: ['neutraal', 'Mooi. Neem droge sokken mee, en iets te eten, en laat je haast aan de dijk staan. Die past er niet bij.',
      { weerzien: 'Heb je je oude gympen nog? Ze worden er niet nieuwer op. Het wad ligt er nog.' }],
    eindlang: ['blij',
      'Dan loop je bij mij vooraan. De langzaamste hoort vooraan, dan komt iedereen aan. Dat geldt trouwens niet alleen daar.',
      { weerzien: 'Jij was toch de langzaamste? Ik hou nog steeds een plek voor je vrij. Vooraan.' }],
    eindstag: ['blij', 'Na een kwartier, zonder broekspijp. En weet je wat? Hij heeft haar later aangenomen. Zegt genoeg over het wad.',
      { weerzien: 'Het seizoen loopt goed. Zes schoenen verloren deze maand. Alle zes links.' }],
    eindstagiaire: ['blij', 'Dat is ze al. Ze loopt nu in het weekend mee als hulpgids. En directeuren laat ze altijd voorop.',
      { weerzien: 'De stagiaire had laatst een wethouder bij zich. Hij zakte weg als ieder ander. Dat vond ze fijn om te zien.' }],
  }),

  gesprek('vakantie-met-dobbelsteen',
    { over: 'bestemmingen', titel: 'Een dagje weg met een dobbelsteen', leeftijd: ['volwassen',
      'jong'], aard: ['uitbundig', 'grappig', 'vriendelijk'] }, {
    begin: ['blij', 'Gooi jij even? Ja, jij. Hier is de dobbelsteen. Wij mogen het zelf niet, dat zijn de regels.', {
     'Vier!': 'vier', 'Wat gebeurt er als ik gooi?': 'uitleg', 'Wie heeft die regels bedacht?': 'regels' }],
    uitleg: ['neutraal',
      'Dat getal is hoeveel haltes we verder gaan. En dan stappen we uit, wat er ook is. Zo doen we dit jaar vakantie, mijn zoon en ik.', {
     'Goed dan. … Vier!': 'vier', 'Waarom zo?': 'waarom' }],
    regels: ['blij', 'Mijn zoon Tygo, die is tien. Regel één: niet mopperen.',
      'Regel twee: in elke plaats eet je iets wat je nog nooit gegeten hebt. Regel drie gaat over plassen.', {
     'Regel drie lijkt me belangrijk.': 'uitleg', 'Wat hebben jullie al gegeten?': 'eten' }],
    waarom: ['neutraal', 'Eerlijk? Dit jaar was er geen geld om weg te gaan.',
      'En ik zag op tegen dat gesprek. Toen kwam hij zelf met een dobbelsteen aanzetten.', {
     'Slim kind.': ['slim', 'Slimmer dan ik. Ik zat al een week met een schrift vol sommen.'], 'En werkt het?': 'slim' }],
    vier: ['verbaasd',
      'Vier! O, dan weet ik al waar dat is. Of nee, ik zeg niks. Heb jij weleens ergens uitgestapt waar je niks te zoeken had?', {
     'Ja, en het was prachtig.': 'prachtig', 'Ja, en er was niks.': 'niks', 'Nooit.': 'nooit' }],
    eten: ['blij', 'Zure haring, een rijpe kaki, en iets uit een automaat dat grijs was.',
      'Dat laatste telt niet als eten, vindt hij, maar wel als ervaring.', {
     'Streng maar eerlijk.': 'waarom', 'Wat staat er vandaag op het menu?': 'vier' }],
    prachtig: ['neutraal', 'Wat was het dan? Nee, wacht, zeg maar niet. Dan ga ik ernaar zoeken, en zoeken mag niet.', {
     'Er was water bij. Meer zeg ik niet.': 'eindwater',
      'Laat het toeval zijn werk doen.': ['eindwater', 'Het toeval heeft ons vorig jaar naar een rotonde gebracht. Maar goed. Vooruit.'] }],
    niks: ['blij', 'Dat hadden we vorige week! Eén bankje en een bushokje. Tygo heeft er een spreekbeurt over gehouden.', {
     'Een spreekbeurt over niks.': 'eindvragen', 'Dat is de beste vakantie.': 'eindniks' }],
    nooit: ['verbaasd',
      'Nooit? Dan moet jij de volgende keer zelf gooien. Hier, neem hem maar. Wij hebben er nog een, voor als deze op is.', {
     'Echt? Dank je!': 'eindsteen',
      'Kan een dobbelsteen op?': ['eindsteen', 'Deze is al tweeëntwintig vakantiedagen oud. De zes is bijna glad.'] }],
    slim: ['neutraal',
      'Gisteren vroeg hij of we dit volgend jaar weer kunnen doen, ook als er wel geld is. Ik moest even heel hard naar buiten kijken.', {
     'Dat is het mooiste wat je kon horen.': 'eindraam', 'En wat zei je?': 'eindgezegd' }],
    eindwater: ['blij', 'Water! Dat helpt niks, dit is Nederland. Kom, Tygo, tel de haltes. Hardop!',
      { weerzien: 'Jouw vier bracht ons bij een haventje. Tygo heeft met een sluiswachter gepraat tot het donker werd.' }],
    eindniks: ['blij', 'Hij kreeg een acht. De juf is er zelf gaan kijken. Er was nu een duif bij, zei ze.',
      { weerzien: 'We zijn terug geweest bij dat bushokje. Tygo zegt dat het gegroeid is.' }],
    eindsteen: ['blij', 'Zo voelt het soms. Veel plezier ermee. En niet mopperen, dat is regel één.',
      { weerzien: 'Heb je al gegooid? Laat eens zien of hij nog zes kanten heeft.' }],
    eindraam: ['neutraal', 'Ik zei: ja, tuurlijk. Met twee dobbelstenen, dan komen we verder. En nu op naar vier.',
      { weerzien: 'We hebben een kaart aan de muur met alle plekken. Er zit een speld bij waar we jou tegenkwamen.' }],
    eindvragen: ['blij', 'Een kwartier lang, met een foto van het bankje. En er kwamen vragen! Of het bankje ook een achterkant had.',
      { weerzien: 'Hij wil nu elk jaar één keer naar niks. Met een thermoskan. Dan is het luxe, zegt hij.' }],
    eindgezegd: ['verdrietig', 'Ik zei niks. Ik deed alsof er iets in mijn oog zat, en hij gaf me zijn zakdoek. Hij is tien.',
      { weerzien: 'Hij heeft een schoolreisje gehad, met alles erop en eraan. Hij zei: leuk, maar je wist waar je heen ging.' }],
  }),

  gesprek('vaste-plek-camping',
    { over: 'vakantie', titel: 'Veertig jaar dezelfde camping', leeftijd: ['oud',
      'volwassen'], aard: ['nuchter', 'kortaf', 'vriendelijk'], als: { maand: [3, 9] } }, {
    begin: ['neutraal', 'Mensen vragen: ga je dit jaar nou eens ergens anders heen? En dan vraag ik: waarom, is er wat mis?', {
     'Waar ga je altijd heen?': 'plek', 'Een keer wat nieuws kan leuk zijn.': 'nieuw', 'Er is niks mis.': 'plek' }],
    nieuw: ['neutraal', 'Hebben we gedaan. In 2003. Italië. Prachtig, hoor.',
      'Mijn man heeft veertien dagen naar een meer gekeken en toen gezegd: mooi. Zullen we?', {
     'En toen terug naar de oude plek.': 'plek',
      'Dat arme meer.': ['plek', 'Dat meer kon er ook niks aan doen. We hebben het nog een kaartje gestuurd.'] }],
    plek: ['neutraal',
      'Plaats 41, in Drenthe, achter de berk. We hebben die berk nog gekend als stok. Waar zou jij veertig keer naartoe kunnen?', {
     'Mijn eigen balkon.': 'balkon', 'Nergens. Ik word onrustig.': 'onrust', 'Naar zee, denk ik.': 'onrust' }],
    balkon: ['blij',
      'Kijk, jij begrijpt het. Dan ken je elk geluid. En als er iets nieuws is, een vogel, een buurman, dan zie je het tenminste.', {
     'Gebeurt er weleens iets op plaats 41?': 'gebeurt', 'Wie staan er naast jullie?': 'buren' }],
    onrust: ['neutraal', 'Dat was mijn dochter ook. Die moest naar Peru.',
      'En toen ze dertig was, en haar hart gebroken, waar zat ze? Onder de luifel. Met een deken.', {
     'Dan is het goed dat plaats 41 er is.': ['eindluifel', 'Dat zeg ik ook tegen mensen die vinden dat we eens iets anders moeten.'],
      'Bleef ze lang?': 'eindluifel' }],
    buren: ['neutraal', 'Op 40 de familie Brandsma. We zien elkaar drie weken per jaar en nooit daarbuiten.',
      'Maar ik ken zijn hoest. Vorig jaar klonk die anders.', {
     'Heb je er iets van gezegd?': 'hoest',
      'Hoe gaat het nu met hem?': ['hoest', 'Goed. Hij klaagt weer over de haringen, dus heel goed.'] }],
    gebeurt: ['blij', 'In 1994 is er een koe in onze voortent gaan staan.',
      'Daar hebben we nog tien zomers op geteerd. Ze keek naar binnen alsof ze gereserveerd had.', {
     'Misschien had ze plaats 41.': ['eindkoe', 'Dat zou verklaren waarom ze zo beledigd keek.'], 'Wat deden jullie?': 'eindbezoek' }],
    hoest: ['neutraal', 'Ik zei: Brandsma, laat jij daar eens naar kijken. Hij bromde wat.',
      'En met Kerst kwam er een kaart. De eerste ooit. Er stond op: goed gehoord, buurvrouw.', {
     'Je hebt hem misschien gered.': 'eindhulp', 'Drie weken per jaar, en dan dit.': 'eindhoest' }],
    eindluifel: ['neutraal', 'Tot de afwas leuk werd. Dat is bij ons het teken dat het weer gaat. Nou, ik moet haringen kopen. De metalen.',
      { weerzien: 'Alles staat weer. De berk ook. Mijn dochter komt een week, gewoon voor de lol deze keer.' }],
    eindkoe: ['blij',
      'Koffie aangeboden. Wat doe je anders? Ze heeft het tafelkleed meegenomen. Het was een lelijk kleed, dus dat was netjes van haar.',
      { weerzien: 'Er lag een tafelkleed bij de receptie, gevonden voorwerp. Dertig jaar later. Ik zeg niet dat het de koe was.' }],
    eindhoest: ['neutraal', 'Ach. Je let gewoon op. Daar moet je dan wel vaak voor op dezelfde plek zitten.',
      { weerzien: 'Brandsma was er weer. Hij hoest niet meer. Nu snurkt hij, dus ik slaap slecht, maar tevreden.' }],
    eindbezoek: ['blij', 'Ik heb goedemorgen gezegd. Dat doe je, bij bezoek. Mijn man zei: boe. En toen ging ze weg, beledigd.',
      { weerzien:
        'Er is een foto van die koe opgedoken! Brandsma had hem. Al die jaren niks gezegd. Hij dacht dat we het pijnlijk vonden.' }],
    eindhulp: ['neutraal', 'Ach, ga weg. Hij is zelf naar de dokter gegaan, op zijn eigen benen. Ik lag daar maar een beetje te luisteren.',
      { weerzien: 'Brandsma groet me nu ook buiten de camping. In een bouwmarkt! Ik wist niet waar ik kijken moest.' }],
  }),
];
