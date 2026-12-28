/**
 * Wat de gids op de rondvaartboot vertelt. `langs` is hoeveel meter na de steiger het verhaal begint,
 * zodat de gids wijst naar wat je dan ziet.
 * Alles over de stad is nagezocht; de bronnen staan in `docs/boottocht.md`. De stadsgids te voet vertelt andere dingen.
 */
export const RONDVAART = {
  welkom: [
    'Welkom aan boord van de Hugo de Groot! Ik ben je gids. De schipper vaart, jij mag rondkijken.',
    'Let op bij de bruggen. Ze zijn laag, dus houd je hoofd en je handen binnen.',
  ],
  verhalen: [
    { langs: 78, zinnen: [
      'Recht vooruit ligt de Hippolytusbuurt. Daar woonde Antoni van Leeuwenhoek, een handelaar in stoffen.',
      'Hij maakte zijn eigen lensjes, en keek ermee naar alles wat hij kon vinden.',
      'In 1674 zag hij in een druppel water kleine beestjes bewegen. Die had nog nooit iemand gezien.',
    ] },
    { langs: 134, zinnen: [
      'Nu varen we onder de straat door. Dit is de Boterbrug: een gracht met een dak erop.',
      'Hierboven verkochten ze vroeger boter van buiten de stad. Vandaar de naam.',
    ] },
    { langs: 207, zinnen: [
      'Dit is de Oude Delft. Achter ons, aan dezelfde gracht, woonde Willem van Oranje in het Prinsenhof.',
      'Hij wilde in Breda begraven worden. Maar toen hij in 1584 stierf, was die stad in Spaanse handen.',
      'Zo kreeg hij een graf in Delft. Sindsdien liggen bijna alle Oranjes hier.',
    ] },
    { langs: 312, zinnen: [
      'In de zeventiende eeuw brachten schepen blauw met wit porselein mee uit China. Dat wilde iedereen wel.',
      'De pottenbakkers in Delft maakten het na, van gewone klei met een wit laagje. Dat werd Delfts blauw.',
      'Op het hoogtepunt telde de stad meer dan dertig van die fabrieken.',
      'Eén ervan bestaat nog steeds: de Porceleyne Fles, uit 1653.',
    ] },
    { langs: 465, zinnen: [
      'Weet je naar wie deze boot heet? Hugo de Groot, geboren in Delft in 1583.',
      'Hij schreef dat de zee van niemand is, en dat iedereen er mag varen. Dat is nog altijd belangrijk.',
      'Hij belandde in de gevangenis, in Slot Loevestein. Zijn vrouw Maria bedacht een plan.',
      'In 1621 kroop hij in een boekenkist, en droegen de bewakers hem zelf naar buiten.',
    ] },
    { langs: 640, zinnen: [
      'Straks zie je rechts het Oost-Indisch Huis, op nummer 39. Dat was het Delftse kantoor van de VOC.',
      'Het ontstond in 1631, uit een paar oudere huizen samen.',
      'De schepen van de VOC haalden porselein en andere waren uit Azië.',
      'Daar hoort ook een donkere kant bij. De handel ging samen met geweld en slavernij.',
    ] },
    { langs: 752, zinnen: [
      'Hier houdt de oude stad op. Vlakbij, vanaf het zuiden, schilderde Johannes Vermeer zijn Gezicht op Delft.',
      'Dat was rond 1660. Het schilderij hangt nu in het Mauritshuis in Den Haag.',
      'Vermeer woonde zijn hele leven in Delft. We kennen maar ongeveer 36 schilderijen van hem.',
    ] },
    { langs: 868, zinnen: [
      'Links ligt het Armamentarium. Daar bewaarde Holland zijn wapens, zoals kanonnen en geweren.',
      'Het oudste deel is van 1602. Daarna werd het steeds groter.',
    ] },
    { langs: 1112, zinnen: [
      'Verderop rechts ligt de Markt. Daar had de familie van Vermeer een herberg. Die heette Mechelen.',
      'Kijk ook eens omhoog. Geen dak is hier hetzelfde.',
    ] },
    { langs: 1205, zinnen: ['We zijn bijna terug bij de steiger. Blijf nog even zitten tot we stilliggen.'] },
  ],
  afscheid: ['Dank je wel voor het meevaren! Je mag uitstappen, of nog een rondje mee.'],
} as const;
export type Rondvaartteksten = typeof RONDVAART;
