import { gesprek } from "@/lib/gesprek/schrijf";

/** Hoe het verderging met mensen die iets op gang hadden gebracht. */
export default [
  gesprek('fiets-met-pensioen', { over: 'dagelijks', titel: 'Twee fietsen in één gang', als: { na: 'fiets-kwijt/eindelek' } }, {
    begin: ['neutraal', 'Ze staan samen in de gang. De elektrische met zijn schermpje, en de blauwe met zijn lamp naar de muur.', {
     'Doe je de blauwe weg?': 'weg', 'Praten ze met elkaar?': 'praten', 'Hoe rijdt die nieuwe?': 'nieuw' }],
    weg: ['neutraal',
      'Ik had hem te koop gezet. Er kwam een meisje kijken, elf jaar, met haar vader. Ze liep eromheen en vroeg: waarom kijkt hij zo?', {
     'Zij zag het ook!': 'zag', 'En wat vroeg haar vader?': 'remmen' }],
    praten: ['blij', 'De elektrische zegt piep. De blauwe zegt kraak. Ik lig in bed en ik denk: dit gaat over mij.', {
     'Dat denk ik ook.': ['nieuw', 'Ja. Ze hebben allebei een kant van het verhaal.'], 'Doe je de blauwe weg?': 'weg' }],
    nieuw: ['neutraal', 'Als een roltrap. Je gaat zitten en je bent er. Alleen weet ik na afloop niet meer waar ik langs ben gekomen.', {
     'Dat wist je met de blauwe wel?': 'hobbel', 'Heerlijk toch, nooit meer trappen.': 'wangen' }],
    hobbel: ['blij', 'Elke kuil! Bij de bakker sliep mijn linkerhand altijd even in. Dan wist ik: nog vier minuten.', {
     'Hou hem voor de zondag.': 'eindzondag', 'Vertel hem dat eens.': 'eindvertel' }],
    wangen: ['neutraal',
      'Dat dacht ik ook. Tot ik droog en bleek op kantoor kwam en iemand vroeg of ik ziek was. Ik had altijd rode wangen.', {
     'Om de dag de blauwe dan.': 'eindzondag', 'Wrijf er even over in de lift.': 'eindlift' }],
    zag: ['neutraal', 'Ik zei: hij is gauw beledigd. En zij zei: dan ga ik in het begin heel rustig op hem zitten.',
      'Ik kreeg er een brok van. Om een fiets.', { 'Heb je hem meegegeven?': 'eindmee', 'Je hebt hem toch niet verkocht?': 'eindhou' }],
    remmen: ['blij', 'Of de remmen het deden. Goede vraag, voor een vader. Maar die van haar was beter.', {
     'Omdat zij hem echt zag.': 'zag', 'En, deden ze het?': 'eindrem' }],
    eindzondag: ['blij', 'Zondagen zijn van de blauwe. Dat klinkt eerlijk. Ik ga het ze vanavond vertellen. Allebei tegelijk.',
      { weerzien: 'Zondag gefietst, op de blauwe. Kuil, kuil, bakker, slapende hand. Ik was zo gelukkig.' }],
    eindvertel: ['blij', 'In de gang, bij het licht van zijn eigen lamp. Mijn huisgenoot gaat zich afvragen wat er aan de hand is.',
      { weerzien: 'Ik heb het gezegd, van de bakker. Zijn lamp staat nu iets omhoog. Mijn huisgenoot zegt dat zij ertegenaan liep.' }],
    eindlift: ['blij', 'Nep-gefietst. Ik doe het. Als iemand het vraagt: wind tegen, de hele weg.',
      { weerzien: 'Een collega zei dat ik er zo gezond uitzag. Ik heb in die lift staan wrijven als een gek.' }],
    eindmee: ['neutraal', 'Ja. Ze liep ernaast, de hele straat uit. Ze durfde er nog niet op. Ik heb nagekeken tot ze de hoek om waren.',
      { weerzien: 'Ik zag hem rijden, de blauwe! Met haar erop. Er zat een bloem aan zijn lamp. Hij keek recht vooruit.' }],
    eindhou: ['neutraal', 'Nee. Ik zei dat hij al vergeven was. Vergeven! Ik bedoelde: aan iemand anders. Maar eigenlijk klopte het zo.',
      { weerzien: 'Dat meisje heeft een andere fiets gevonden. Een groene. Ze is hem komen laten zien. Die lacht. Echt waar.' }],
    eindrem: ['blij', 'Ze piepen, maar ze houden. Dat zei ik ook tegen hem. En toen zei hij: net als ik. Aardige man.',
      { weerzien: 'Die vader belde. Of ik nog wist waar je remblokjes koopt. We hebben een uur aan de telefoon gezeten.' }],
  }),

  gesprek('orde-in-de-hal', { over: 'hobby', titel: 'Vier ridders in het echt', als: { na: 'gamende-oma/eindooit' } }, {
    begin: ['blij', 'En ik heb niks verzonnen! Ik ben gewoon gegaan. Goede tas, roos op mijn jas, zodat ze wisten wie ze zochten.', {
     'En? Wie was wie?': 'wie', 'Hoe keken ze?': 'keken', 'Was je zenuwachtig?': 'zenuw' }],
    wie: ['blij', 'Twee zusjes met dezelfde lach. Een heel lange jongen met een taart. En Sloopkogel had zijn moeder bij zich.', {
     'Wat vond die moeder ervan?': 'moeder', 'En herkenden ze jou?': 'keken' }],
    keken: ['blij', 'Langs me heen! Ze zochten iemand van de rechtbank, met een aktetas. Dus toen riep ik: ORDE!', {
     'Door de hele hal?': 'hal',
      'En toen viel het kwartje.': ['orde', 'Meerdere. Er stopte ook een meneer die er niks mee te maken had.'] }],
    zenuw: ['neutraal', 'Ik heb drie keer mijn lippen gestift. Voor een stel ridders. Mijn kleinzoon zei: dit is een date met vier mensen.',
      { 'En toen zag je ze staan.': 'keken', 'Wat voor mensen waren het?': 'wie' }],
    orde: ['blij', 'Vijf tellen niks. En toen zette die lange zijn taart op de grond, en hij boog. Tot aan zijn knieën.', {
     'En Sloopkogel?': 'kogel', 'Wat voor taart was het?': 'taart' }],
    moeder: ['neutraal',
      'Zij wilde weleens zien wie die toren was. Ze nam me apart, en ze zei: hij gaat weer gewoon naar school. Fluitend, soms.', {
     'Dat heb jij gedaan.': 'eindschool', 'Toen moest je even zitten.': 'eindzit' }],
    kogel: ['neutraal', 'Hij gaf me een hand, heel netjes. En hij zei: bent u de toren? Ja, zei ik. Ik ben de toren.', {
     'Dat bén je ook.': 'eindtoren', 'Had hij een knikker bij zich?': 'eindknikker' }],
    taart: ['blij', 'Met maanzaad. Na afloop had ik een gebit als een vogelkooi. Niemand durfde het te zeggen, op één na.', {
     'Sloopkogel zeker.': 'kogel', 'Wat vreselijk. Was hij lekker?': 'eindtaart' }],
    eindschool: ['neutraal', 'Nee hoor, hij is zelf gegaan. Ik heb alleen gezegd dat hij zijn zwaard even kon neerleggen.',
      { weerzien: 'Zijn moeder speelt nu ook mee. Ze is vreselijk slecht. We bouwen een muurtje om haar heen.' }],
    eindzit: ['blij',
      'Op de rand van een bloembak. Zij kwam ernaast zitten. We hebben samen naar die vier staan kijken alsof we ze hadden gebreid.',
      { weerzien: 'Die moeder belt me soms, zomaar. Dan gaat het tien tellen over hem en een halfuur over haar.' }],
    eindtoren: ['blij', 'Drieëntachtig en een toren. Dat laat ik op mijn deur zetten, onder de bel.',
      { weerzien: 'De toren groet u! Vanavond spelen we weer. Iedereen weet nu hoe ik lach, dat maakt het gezelliger.' }],
    eindknikker: ['neutraal', 'Twee. Eén voor hem en één voor mij. Hij zei: voor als u eens niet durft. Hij zit nu in mijn handschoen.',
      { weerzien: 'Ik moest naar het ziekenhuis, voor een foto. Ik had de knikker in mijn hand. Alles goed, hoor. Met ons allebei.' }],
    eindtaart: ['blij', 'Zo lekker dat ik het er allemaal voor overhad. Zelfs de groepsfoto.',
      { weerzien: 'De lange heeft het recept gestuurd. In het Pools. Ik ben er nu achter dat ik een kilo maanzaad heb gekocht.' }],
    hal: ['blij', 'Tot aan de overkant! Een conducteur deed zijn pet recht.',
      'Een kind hield op met huilen. En er ging een meneer in de houding staan.', {
     'Jij hebt echt een stem.': 'stem', 'En jouw ridders?': 'orde' }],
    stem: ['blij',
      'Van vier kinderen en een portiek met echo. Mijn dochter zegt dat ze er nu nog van rechtop gaat zitten, aan de telefoon.', {
     'Wisten ze meteen dat jij het was?': 'orde', 'En je kleinzoon, was die er ook bij?': 'eindkleinzoon' }],
    eindkleinzoon: ['blij', 'Achter een pilaar. Voor de zekerheid, zei hij.',
      'Toen hij iedereen zag kijken, kwam hij tevoorschijn. Hij zei: oma, je bent beroemd.',
      { weerzien: 'Mijn kleinzoon speelt weer mee, met zijn vriendin. Ik heb hem eerst een week laten wachten. Voor de vorm.' }],
  }),

  gesprek('brieven-in-bad', { over: 'ontmoeting', titel: 'Bij een ander aan tafel', als: { na: 'rekening-betaald/eindtwee' } }, {
    begin: ['neutraal', 'Gisteren was ik bij een man met een badkuip vol enveloppen. Hij douchte al een jaar bij zijn zus.', {
     'Een badkuip vol?': 'bad', 'Waar begin je dan?': 'datum', 'Schrok je?': 'schrok' }],
    bad: ['neutraal', 'Tot aan de rand. Niemand kijkt in je bad, zei hij. Dat vond ik knap bedacht. Ik had zelf alleen maar laden.', {
     'Waar begin je dan?': 'datum', 'Kon hij erom lachen?': 'lach' }],
    datum: ['neutraal', 'Bij de datum. Hij las voor en ik maakte stapeltjes, op de wasmachine. Na een uur zei hij: hé, de kraan.', {
     'Hij zag de kraan weer!': 'kraan', 'En wat stond er in die brieven?': 'inhoud' }],
    schrok: ['neutraal', 'Nee. Ik herkende de geur. Papier waar iemand bang voor is, ruikt een beetje naar kelder.', {
     'Wat zei je tegen hem?': 'zei', 'En waar begin je dan?': 'datum' }],
    zei: ['neutraal', 'Hoi, ik had er honderdzesentachtig. En jij? Toen zakten zijn schouders een heel stuk.', {
     'Mooier kun je niet beginnen.': 'eindhoi',
      'Hoeveel had hij er?': ['kraan', 'Dat wilde hij niet weten. Maar halverwege zag hij wel iets anders.'] }],
    lach: ['blij',
      'Eerst niet. Toen zei ik: dus jij zat letterlijk tot je nek in de post. En hij moest zo lachen dat hij op de wc ging zitten.', {
     'Op een dichte, hoop ik.': 'einddicht', 'Mag jij zulke grapjes maken?': 'eindmag' }],
    kraan: ['blij', 'We hebben hem opengedraaid. Gewoon, om te horen. Eerst kwam er bruin water. En toen helder.', {
     'Zo gaat het met meer dingen.': 'eindhelder', 'Dus hij kan weer in bad?': 'eindbad' }],
    inhoud: ['neutraal',
      'Dat hoef ik niet te weten. Daar komt later iemand bij die er verstand van heeft. Ik ben alleen van het openmaken.', {
     'Dat is het moeilijkste stuk.': 'eindopen', 'Krijgt hij ook een kaart van je?': 'eindkaart' }],
    eindhoi: ['neutraal', 'Ik wilde dat iemand het tegen mij had gezegd. Dus nu zeg ik het. Zo simpel is het eigenlijk.',
      { weerzien: 'Hij heeft gebeld, van het bad. Hij zei: hoi, ik heb er nog negentig. Hij klonk bijna vrolijk.' }],
    einddicht: ['blij', 'Ja! Gelukkig wel. En daar heeft hij de rest van de ochtend gezeten, met een stapel op schoot. Als een koning.',
      { weerzien: 'Hij is nu aan de keukentafel gaan zitten, met zijn post. Hij zei: de wc was ook maar een fase.' }],
    eindmag: ['neutraal', 'Alleen omdat ik er zelf ook in heb gelegen. Een ander moet ermee oppassen, denk ik.',
      { weerzien: 'Hij maakt nu zelf grappen over dat bad. Slechte. Ik lach om allemaal.' }],
    eindhelder: ['neutraal', 'Je moet hem alleen wel even laten lopen, en niet te vroeg de kraan dichtdoen. Dank je. Die onthoud ik.',
      { weerzien: 'Bruin water vandaag, bij een nieuwe. Dat zegt niks. Ik heb haar van die kraan verteld.' }],
    eindbad: ['blij', "Morgen, zei hij. Eerst nog even kijken naar zo'n leeg bad. Dat had hij in geen jaar gezien.",
      { weerzien: 'Hij is in bad geweest! Hij belde vanuit het schuim. Ik hoorde het klotsen. We hebben bijna niks gezegd.' }],
    eindopen: ['neutraal', "Bij mij duurde de eerste drie dagen. De tweede nog een dag. En daarna gingen ze als doppinda's.",
      { weerzien: 'Vanmorgen kreeg ik zelf een dikke envelop. Heel even had ik kelder in mijn neus. Toen heb ik hem opengemaakt.' }],
    eindkaart: ['blij', 'Als hij op nul staat. Hij ligt klaar. Ik heb er een badeend op getekend.',
      { weerzien: 'Er liggen nu drie kaarten klaar, bij mij thuis. Drie mensen die nog niet weten dat ze feest krijgen.' }],
  }),

  gesprek('vier-tonen',
    { over: 'muziek', titel: 'Leren blazen als je klaar bent met werken', als: { na: 'laatste-werkdag/eindtrompet' } }, {
    begin: ['blij', 'Eén goede, bedoel ik. Het zijn er nu vier, maar de rest komt vanzelf mee. En er lag een kaart van de buren op de mat.',
      { 'Een boze kaart?': 'kaart', 'Welke vier?': 'vier', 'Hoe bevalt het, zonder werk?': 'zonder' }],
    kaart: ['blij',
      'Er stond: tussen vier en vijf graag, dan doen wij boodschappen. Netjes toch? Ik heb er meteen een formulier van gemaakt.', {
     'Natuurlijk heb je dat.': 'formulier', 'Hou je je eraan?': 'uur' }],
    vier: ['blij', 'Pom. Pom. Pum. En een hoge, maar die komt alleen als ik schrik.', {
     'En wie laat jou dan schrikken?': 'schrik', 'Is dat al een liedje?': 'lied' }],
    zonder: ['verdrietig', 'De maandag is het ergst. Dan hoor ik de hele straat vertrekken. En dan sta ik daar, met een theedoek.', {
     'En dan pak je de trompet.': 'uur', 'Mis je de formulieren?': 'formulier' }],
    formulier: ['blij',
      'Dag, tijd, en ruimte voor opmerkingen. Met genoeg vakjes voor elke achternaam. De buurvrouw schreef: graag iets vrolijks.', {
     'Kun je iets vrolijks?': 'lied', 'Dit is vast je beste ooit.': 'eindbeste' }],
    uur: ['neutraal', 'Vier tot vijf, op de minuut. Ik verheug me er al vanaf twee uur op. Op kantoor verheugde ik me alleen op vijf uur.',
      { 'Dan is het gelukt, dat pensioen.': 'eindgelukt', 'Zit er al iets herkenbaars bij?': 'lied' }],
    schrik: ['blij', 'Mijn vrouw. Die sluipt naar binnen en roept: de pan! En dan komt hij, zo helder als wat.', {
     'En was er iets met de pan?': 'eindpan', 'Dan is zij de dirigent.': 'einddirigent' }],
    lied: ['neutraal', 'Het gaat richting Lang zal ze leven. Alleen het leven zelf lukt nog niet. En mijn vrouw is volgende week jarig.', {
     'Dan heb je nog een week.': 'eindweek', 'Gewoon doen, ook als het misgaat.': 'eindmis' }],
    eindbeste: ['blij', 'Eén kantje. Alles past. Bos, drie letters, en dan blijven er zeventien vakjes over. Een zee van ruimte.',
      { weerzien: 'Er kwam een formulier terug met een klacht. In het goede vakje! Ik was zo blij dat ik een dag niet geblazen heb.' }],
    eindgelukt: ['verbaasd', 'Goh. Dat had ik nog aan niemand gemeld. Is daar ook een formulier voor? Nee? Dan ga ik dat maken.',
      { weerzien: 'Het is maandag en ik heb niet met een theedoek gestaan. Ik wilde het even doorgeven.' }],
    eindpan: ['neutraal', 'Eén keer wel. Toen heb ik prachtig staan spelen terwijl de bloemkool verbrandde.',
      { weerzien: 'Ik kan die hoge nu ook zonder schrik! Mijn vrouw roept nog steeds van de pan. Uit gewoonte, zegt ze.' }],
    einddirigent: ['blij', 'Al eenenveertig jaar. Alleen had ik toen nog geen instrument.',
      { weerzien: 'Mijn vrouw heeft een echt stokje gekregen. Van de buren. Die komen nu op dinsdag luisteren, met stoelen.' }],
    eindweek: ['blij', 'Zeven keer een uur. En alleen dat ene stukje. De buren gaan héél veel boodschappen doen.',
      { weerzien: 'Het lukte! Alle tonen! In de verkeerde volgorde, maar ze kwamen alle vier langs, om haar te feliciteren.' }],
    eindmis: ['blij', 'Met een toeter die blijft steken in het leven. Ze zal het kunnen waarderen. Ze is met mij getrouwd.',
      { weerzien: 'Het ging mis. Precies waar ik dacht. En toen zong de hele kamer het stuk dat ik niet kon. Prachtig.' }],
  }),
];
