import { gesprek } from '@/lib/gesprek/schrijf';

/** Mensen die koffie schenken. */
export default [
  gesprek('vaste-klant',
    { over: 'dagelijks', rol: 'koffie', titel: 'Achter de toonbank ken je iedereen', als: { plek: ['winkel', 'hal', 'perron'] } }, {
    begin: ['blij', 'Zeg niks. Jij bent… thee. Met iets erbij, maar dat zeg je pas op het laatst.', {
     'Bijna. Koffie.': 'bijna', 'Hoe doe je dat?': 'hoe',
      'Klopt precies.': ['hoe', 'Ha! Acht goed vandaag, vijf fout, en een meneer die wegliep.'] }],
    bijna: ['blij', 'Natuurlijk. Koffie. Ik zei het ook met twijfel in mijn stem, hoorde je dat?', {
     'Raad je het vaak goed?': 'hoe', 'Wat neem je zelf?': 'zelf' }],
    hoe: ['neutraal', 'Aan de portemonnee. Wie hem al open heeft, wil hetzelfde als gisteren.',
      'Wie naar boven kijkt, weet niks en wordt een broodje kaas.', { 'Heb je veel vaste klanten?': 'vast', 'Wat neem je zelf?': 'zelf' }],
    zelf: ['neutraal', 'Kraanwater. Als je de hele dag tussen de koekjes staat, dan ruik je ze niet meer. Dat is best een verlies, hoor.', {
     'Wat ruik je nog wel?': 'eindregen', 'En de klanten, wen je daaraan?': 'vast' }],
    vast: ['blij', 'Een stuk of dertig. Ik weet geen enkele naam. Voor mij heten ze Croissant, Dubbele Suiker en Mevrouw Met De Muntjes.', {
     'Mis je er weleens een?': 'mis', 'Weten ze dat van elkaar?': 'stel' }],
    stel: ['blij', 'Croissant en Dubbele Suiker stonden drie jaar achter elkaar in de rij.',
      'En vorige maand lieten ze ineens elkáár voorgaan. Heel lang.', {
     'En toen?': 'eindrij', 'Jij hebt daar een duwtje gegeven.': 'eindduw' }],
    mis: ['verdrietig', 'Mevrouw Met De Muntjes. Elke ochtend, drie jaar lang, tot op de cent gepast. En toen twee weken niet.', {
     'Wist je waar ze was?': 'muntjes', 'Dat blijft dan hangen.': 'muntjes',
      'Kon je iemand bellen?': ['muntjes', 'Met welke naam? Mevrouw Met De Muntjes? Daar zit je dan.'] }],
    muntjes: ['neutraal', 'Ik had haar krentenbol elke dag apart gelegd.',
      'En op een dinsdag stond ze er weer, met een arm in het gips. Ze kon niet bij haar muntjes.', {
     'Heb jij ze geteld?': 'eindtel', 'Weet je nu hoe ze heet?': 'eindnaam' }],
    eindregen: ['neutraal', 'Regen. Als er iemand binnenkomt met natte wol.',
      'Dan ben ik meteen op de boerderij van mijn oom. Voor niks, en je hoeft niet af te rekenen.',
      { weerzien: 'Hé, koffie met iets erbij! Of was het thee? Niet zeggen!' }],
    eindrij: ['blij', 'Ze zeiden allebei: nee, jij. Ik had zeven man staan. En niemand klaagde, want iedereen zat te kijken.',
      { weerzien: 'Croissant neemt er nu twee. Eén met dubbele suiker ernaast. Meer zeg ik niet, ik ben discreet.' }],
    eindduw: ['blij', 'Ik heb alleen een keer gezegd dat er nog maar één tafeltje vrij was. Er waren er vier. Ik ben slecht in tellen.',
      { weerzien: 'Er is weer maar één tafeltje vrij. Kijk niet zo. Ik ben nou eenmaal slecht in tellen.' }],
    eindtel: ['neutraal', 'Zij hield de portemonnee open en ik mocht erin. Dat doe je niet bij iedereen, hè. Dat voelde ik wel.',
      { weerzien: 'Het gips is eraf. Ze telt weer zelf. Ik moet zeggen: ik mis het een beetje.' }],
    eindnaam: ['blij', 'Corrie. En zij zei: en jij bent dus Met De Vlecht. Zo noemde ze mij, thuis. Drie jaar lang.',
      { weerzien: 'Corrie doet je de groeten. Nou, ik heb over je verteld. Jij heet bij ons Die Van Bijna.' }],
  }),

  gesprek('naam-op-beker', { over: 'grappig', rol: 'koffie', titel: 'Namen op koffiebekers', als: { uur: [6, 17] } }, {
    begin: ['blij', 'Mag ik je naam? Voor op de beker. Ik beloof dat ik hem verkeerd schrijf.', {
     'Verras me.': 'verras', 'Dat maakt mij niet uit.': 'uit', 'Is dat expres?': 'expres' }],
    verras: ['blij', 'Dan schrijf ik Gerben. Niet omdat je eruitziet als een Gerben. Omdat ik er vandaag nog geen heb gehad.', {
     'Ik voel me meteen anders.': 'eindgerben', 'Doe je dit altijd zo?': 'expres' }],
    uit: ['neutraal', 'Dat zeggen er meer. En dan schrijf ik iets fout en dan zijn ze gekwetst tot aan Zwolle.', {
     'Wat was de ergste?': 'ergste', 'Dus je doet het expres.': 'expres' }],
    expres: ['neutraal', "Nee! Het is gewoon hard, zo'n melkstomer. Iemand zegt Sjoerd en ik hoor Stoel.",
      'Dan schrijf ik Stoel. Je twijfelt niet, met een rij van negen.', {
     'Heeft Stoel geklaagd?': 'stoel', 'Wat was de ergste?': 'ergste' }],
    ergste: ['verdrietig',
      'Een man zei een naam en ik schreef hem op. Goed gespeld en alles. En hij keek ernaar en zei: zo heette mijn zoon.', {
     'O nee.': 'zoon', 'Had hij zich versproken?': 'zoon' }],
    stoel: ['blij',
      "Hij komt nog elke dag. Hij bestelt nu als Stoel. En zijn collega's doen mee. Ik heb een Tafel, een Kruk en een Bijzettafel.", {
     'Een hele zithoek.': 'eindhoek', 'Is het ooit écht misgegaan?': 'ergste' }],
    zoon: ['neutraal',
      'Hij zei: ik wilde hem weer eens hardop zeggen, en dat iemand hem dan roept. Dus ik heb hem geroepen. Zo duidelijk als ik kon.', {
     'Dat was goed van je.': 'eindroep', 'Komt hij nog?': 'eindbeker' }],
    eindgerben: ['blij', 'Mooi. Gerben is iemand die nooit iets vergeet en altijd een schroevendraaier bij zich heeft. Doe er wat mee.',
      { weerzien: 'Gerben! Heb je de schroevendraaier bij je? De koelkast hangt namelijk scheef.' }],
    eindhoek: ['blij', 'Compleet, op een lamp na. Als je zin hebt, dan ben je vanaf morgen Lamp. Je krijgt korting op niks.',
      { weerzien: 'Lamp! Eindelijk. Tafel vroeg al naar je.' }],
    eindroep: ['neutraal', 'Ik hoop het. Ik ben daarna even de melk gaan bijvullen. Die was al vol.',
      { weerzien: 'Sindsdien let ik op, bij namen. Iemand heeft er ooit over nagedacht, hè. Ook bij Stoel.' }],
    eindbeker: ['neutraal',
      'Op dinsdag. En dan zegt hij die naam, en dan roep ik hem, en dan zegt hij: hier. Verder niks. Meer hoeft niet.',
      { weerzien: 'Het is een dinsdagding gebleven, van die naam. De hele rij is dan even stil. Niemand heeft het afgesproken.' }],
  }),
];
