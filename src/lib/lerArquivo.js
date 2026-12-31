/* Lê PDF ou foto no próprio navegador. O arquivo não é enviado a nenhum serviço de leitura. */
const juntar = (palavras) => {
  const linhas = [];
  for (const p of palavras.filter(p => p.t.trim()).sort((a, b) => a.y - b.y)) {
    const l = linhas.findLast(l => Math.abs(l.y - p.y) < Math.max(2, Math.min(l.h, p.h) * 0.5));
    if (l) l.p.push(p); else linhas.push({ y: p.y, h: p.h, p: [p] });
  }
  return linhas.map(l => l.p.sort((a, b) => a.x0 - b.x0));
};

async function lerImagens(telas, avisar) {
  const [{ createWorker }, worker, core, por] = await Promise.all([import('tesseract.js'), import('tesseract.js/dist/worker.min.js?url'), import('tesseract.js-core/tesseract-core-simd-lstm.wasm.js?url'), import('../../node_modules/@tesseract.js-data/por/4.0.0_best_int/por.traineddata.gz?url')]);
  const url = (x) => new URL(x.default, location.href).href;
  const w = await createWorker('por', 1, { langPath: url(por).replace(/\/[^/]*$/, ''), workerPath: url(worker), corePath: url(core), workerBlobURL: false, cacheMethod: 'none', logger: m => m.status === 'recognizing text' && avisar('Lendo a imagem: ' + Math.round(m.progress * 100) + '%') });
  try {
    let linhas = [], largura = 1;
    for (const t of telas) {
      const { data: d } = await w.recognize(t, {}, { blocks: true });
      const ps = (d.blocks ?? []).flatMap(b => b.paragraphs).flatMap(p => p.lines).flatMap(l => l.words).map(x => ({ t: x.text, x0: x.bbox.x0, x1: x.bbox.x1, y: (x.bbox.y0 + x.bbox.y1) / 2, h: x.bbox.y1 - x.bbox.y0 }));
      linhas = linhas.concat(juntar(ps)); largura = Math.max(largura, t.width);
    }
    return { linhas, largura, foto: true };
  } finally { await w.terminate(); }
}
const tela = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.round(w), height: Math.round(h) });

async function lerPdf(arquivo, avisar) {
  const [pdfjs, worker] = await Promise.all([import('pdfjs-dist/legacy/build/pdf.min.mjs'), import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const tarefa = pdfjs.getDocument({ data: new Uint8Array(await arquivo.arrayBuffer()) }), doc = await tarefa.promise;
  try {
    let linhas = [], largura = 1; const total = Math.min(doc.numPages, 6);
    for (let n = 1; n <= total; n++) {
      const pg = await doc.getPage(n), vp = pg.getViewport({ scale: 1 }), { items } = await pg.getTextContent();
      linhas = linhas.concat(juntar(items.filter(i => i.str).map(i => { const [x, y] = vp.convertToViewportPoint(i.transform[4], i.transform[5]); return { t: i.str.trim(), x0: x, x1: x + i.width, y, h: i.height || 8 }; })));
      largura = Math.max(largura, vp.width);
    }
    if (linhas.flat().reduce((t, p) => t + p.t.length, 0) > 80) return { linhas, largura };
    const telas = [];
    for (let n = 1; n <= Math.min(total, 3); n++) {
      const pg = await doc.getPage(n), base = pg.getViewport({ scale: 1 }), vp = pg.getViewport({ scale: 2000 / base.width }), t = tela(vp.width, vp.height);
      await pg.render({ canvas: t, viewport: vp }).promise; telas.push(t);
    }
    return await lerImagens(telas, avisar);
  } finally { await tarefa.destroy(); }
}

/* Se a leitura travar, desiste em 2 minutos e deixa digitar */
export function lerArquivo(arquivo, avisar) {
  let t;
  return Promise.race([ler(arquivo, avisar), new Promise((_, nao) => { t = setTimeout(() => nao(new Error('tempo esgotado')), 120000); })]).finally(() => clearTimeout(t));
}
async function ler(arquivo, avisar) {
  avisar('Lendo o laudo…');
  if (arquivo.type === 'application/pdf' || /\.pdf$/i.test(arquivo.name)) return lerPdf(arquivo, avisar);
  const img = await createImageBitmap(arquivo), esc = Math.min(3, 2000 / img.width), t = tela(img.width * esc, img.height * esc);
  t.getContext('2d').drawImage(img, 0, 0, t.width, t.height);
  return lerImagens([t], avisar);
}
