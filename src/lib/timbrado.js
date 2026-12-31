/* Papel timbrado da Gabrielle: todo PDF que o app gera passa por aqui.
   Arte em public/timbrado.svg. Cores da marca: #5F7277 #89A5B1 #F8F5F4 #CEB9A6 #BC9D80. */
const CONTATOS = ['(84) 99651-7605', '@gabybarbosal', 'nutrigabybarbosa@gmail.com'];

export const esc = (t) => String(t ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

const CSS = `
@page { size: A4; margin: 0 }
* { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact }
body { font: 400 11.5pt/1.5 Urbanist, Arial, sans-serif; color: #333c3f; width: 210mm; margin: 0 auto; position: relative }
.fundo { position: absolute; top: 0; left: 0; width: 210mm; height: 297mm; z-index: -1 }
.fundo img { width: 100%; height: 100%; display: block }
.fundo span { position: absolute; top: 283.3mm; font-size: 10pt; line-height: 5mm; color: #5F7277 }
@media print { .fundo { position: fixed } }
.folha { width: 100%; border-collapse: collapse }
.folha > * > tr > td { padding: 0 18mm }
.topo { height: 49mm } .pe { height: 21mm }
h1 { font-size: 21pt; line-height: 1.2; font-weight: 600; color: #5F7277; margin: 0 }
.meta { margin: 2mm 0 6mm; padding-bottom: 4mm; border-bottom: 1.5px solid #BC9D80 }
h2 { font-size: 14pt; line-height: 1.3; font-weight: 600; color: #5F7277; margin: 0 0 2mm; break-after: avoid }
section { padding: 4mm 0; border-bottom: 1px solid #CEB9A6; break-inside: avoid }
section.longa { break-inside: auto }
section:last-of-type { border-bottom: 0 }
ul { margin: 0; padding-left: 5mm } li { margin: 1mm 0 } li::marker { color: #BC9D80 }
p { margin: 2mm 0 0 } small { display: block; font-size: 10pt; color: #5F7277 }
.texto { white-space: pre-wrap; overflow-wrap: anywhere }
.pergunta { break-inside: avoid; margin: 0 0 4mm } .pergunta b { font-weight: 600 }
.resposta { white-space: pre-wrap; background: #F8F5F4; border-radius: 2mm; padding: 2mm 3mm; margin-top: 1mm }
.ass { margin-top: 20mm; text-align: center; break-inside: avoid } .ass span { display: inline-block; border-top: 1px solid #5F7277; padding: 2mm 12mm 0 }`;

/* meta e corpo chegam em HTML já com esc() aplicado */
export function abrirTimbrado({ titulo, paciente, meta = [], corpo }) {
  const w = window.open('', '_blank');
  if (!w) return window.alert('O navegador bloqueou a janela. Permita pop-ups para gerar o PDF.');
  w.document.write('<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>' + esc([titulo, paciente].filter(Boolean).join(' - ')) + '</title>'
    + '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Urbanist:wght@400;600&display=swap"><style>' + CSS + '</style></head><body>'
    + '<div class="fundo"><img src="' + window.location.origin + '/timbrado.svg" alt="">' + CONTATOS.map((c, i) => '<span style="left:' + [24.5, 74.5, 130][i] + 'mm">' + c + '</span>').join('') + '</div>'
    + '<table class="folha"><thead><tr><td><div class="topo"></div></td></tr></thead><tfoot><tr><td><div class="pe"></div></td></tr></tfoot><tbody><tr><td>'
    + '<h1>' + esc(titulo) + '</h1><div class="meta">' + [paciente && '<b>Paciente:</b> ' + esc(paciente), ...meta].filter(Boolean).join('<br>') + '</div>'
    + corpo + '</td></tr></tbody></table></body></html>');
  w.document.close(); w.focus();
  /* imprime quando a arte e a fonte chegarem, ou em 4 s */
  let foi = false;
  const imprimir = () => { if (!foi && !w.closed) { foi = true; w.print(); } };
  const img = w.document.querySelector('.fundo img');
  const arte = img.complete ? Promise.resolve() : new Promise(r => { img.onload = r; img.onerror = r; });
  const letra = new Promise(r => { const l = w.document.querySelector('link'); if (l.sheet) r(); else { l.onload = r; l.onerror = r; } })
    .then(() => Promise.all([w.document.fonts.load('400 12pt Urbanist'), w.document.fonts.load('600 12pt Urbanist')])).catch(() => {});
  Promise.all([arte, letra]).then(() => setTimeout(imprimir, 150));
  setTimeout(imprimir, 4000);
}

/* Perguntas e respostas (questionários) */
export const perguntaHtml = (p, r) => '<div class="pergunta"><b>' + esc(p) + '</b><div class="resposta">' + esc(r) + '</div></div>';
export function respostasTimbradas({ perguntas, paciente, meta, formatar }) {
  const blocos = [];
  for (const p of perguntas ?? []) { const s = p.secao || 'Respostas'; if (blocos.at(-1)?.s !== s) blocos.push({ s, h: '' }); blocos.at(-1).h += perguntaHtml(p.pergunta, formatar(p)); }
  abrirTimbrado({ titulo: 'Questionário', paciente, meta, corpo: blocos.map(b => '<section class="longa"><h2>' + esc(b.s) + '</h2>' + b.h + '</section>').join('') });
}
