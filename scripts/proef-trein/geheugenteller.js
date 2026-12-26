/* eslint-disable */
// Draait in de pagina vóór de app: telt hoeveel bytes er op de grafische kaart staan. Een schatting uit maat en soort; echte stuurprogramma's
// ronden af en bewaren soms een kopie.
(() => {
  const BYTES = {
    0x8229: 1, 0x822b: 2, 0x8231: 1, 0x8058: 4, 0x8c43: 4, 0x8051: 3, 0x881a: 8, 0x8814: 16, 0x822d: 2, 0x822e: 4, 0x822f: 4, 0x8230: 8,
    0x8c3a: 4, 0x81a5: 2, 0x81a6: 4, 0x8cac: 4, 0x88f0: 4, 0x8cad: 8, 0x1908: 4, 0x1907: 3, 0x8236: 4, 0x8d7c: 4, 0x8d70: 16, 0x8059: 4,
  };
  const per = (soort) => BYTES[soort] ?? (window.gpu.onbekend.add(soort), 4);
  const nu = { buffers: 0, beelden: 0, scherm: 0 };
  window.gpu = { nu, top: 0, aantal: { buffers: 0, beelden: 0 }, onbekend: new Set(), totaal: () => nu.buffers + nu.beelden + nu.scherm };
  const maten = new WeakMap();
  // Per beeld waar het voor is: de maat, het aantal niveaus en de soort.
  const leeft = new Map();
  window.gpu.lijst = () => [...leeft.values()].sort((a, b) => b.bytes - a.bytes);
  const tel = (soort, ding, bytes) => {
    if (!ding) return;
    nu[soort] += bytes - (maten.get(ding) ?? 0);
    maten.set(ding, bytes);
    if (soort === 'beelden') bytes ? leeft.set(ding, { bytes, maat: tel.maat }) : leeft.delete(ding);
    window.gpu.top = Math.max(window.gpu.top, window.gpu.totaal());
  };
  const P = WebGL2RenderingContext.prototype;
  const om = (naam, vooraf) => {
    const echt = P[naam];
    P[naam] = function (...a) { vooraf.call(this, ...a); return echt.apply(this, a); };
  };
  const vast = { buffer: {}, eenheid: 0, beeld: {}, rb: null };
  om('bindBuffer', (doel, ding) => void (vast.buffer[doel] = ding));
  om('activeTexture', (e) => void (vast.eenheid = e));
  om('bindTexture', (doel, ding) => void (vast.beeld[`${vast.eenheid}|${doel}`] = ding));
  om('bindRenderbuffer', (_, ding) => void (vast.rb = ding));
  om('bufferData', (doel, data) => tel('buffers', vast.buffer[doel], typeof data === 'number' ? data : data?.byteLength ?? 0));
  const beeldBij = (doel) => vast.beeld[`${vast.eenheid}|${doel >= 0x8515 && doel <= 0x851a ? 0x8513 : doel}`];
  const lagen = (b, h, d, niveaus) => {
    let som = 0;
    for (let i = 0; i < niveaus; i++) som += Math.max(1, b >> i) * Math.max(1, h >> i) * d;
    return som;
  };
  om('texStorage2D', (doel, niveaus, soort, b, h) => (tel.maat = `${b}x${h} n${niveaus} ${soort.toString(16)}${doel === 0x8513 ? ' kubus' : ''}`, tel)('beelden', beeldBij(doel), lagen(b, h, doel === 0x8513 ? 6 : 1, niveaus) * per(soort)));
  om('texStorage3D', (doel, niveaus, soort, b, h, d) => (tel.maat = `${b}x${h}x${d} n${niveaus} ${soort.toString(16)}`, tel)('beelden', beeldBij(doel), lagen(b, h, d, niveaus) * per(soort)));
  om('texImage2D', (doel, niveau, soort, b, h) => {
    if (niveau === 0 && typeof b === 'number' && typeof h === 'number') (tel.maat = `${b}x${h} ${soort.toString(16)} los`, tel)('beelden', beeldBij(doel), b * h * per(soort) * (doel >= 0x8515 && doel <= 0x851a ? 6 : 1));
  });
  om('renderbufferStorage', (_, soort, b, h) => tel('scherm', vast.rb, b * h * per(soort)));
  om('renderbufferStorageMultisample', (_, keer, soort, b, h) => tel('scherm', vast.rb, b * h * per(soort) * Math.max(1, keer)));
  om('deleteBuffer', (ding) => tel('buffers', ding, 0));
  om('deleteTexture', (ding) => tel('beelden', ding, 0));
  om('deleteRenderbuffer', (ding) => tel('scherm', ding, 0));
})();
