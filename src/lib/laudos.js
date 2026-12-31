/* Acha os valores no texto do laudo e faz a leitura. Nada aqui sai do navegador. */
import { calcularEnergia, FORMULAS } from './energia.js';

const PESO = { k: 'peso', n: 'Peso (kg)', min: 2, max: 350, re: [/\bpeso( corporal| atual| total)?\b(?! (ideal|alvo|desejad|de gordura|sem gordura|da gordura|recomendad|seco))/, /\b(body )?weight\b(?! control)/], nao: /controle de peso|target weight|ideal weight/ };
const ALTURA = { k: 'altura', n: 'Altura (cm)', min: 40, max: 230, metro: 1, re: [/\b(altura|estatura|height)\b/] };
export const CAMPOS = {
  bio: [PESO, ALTURA,
    { k: 'pct', n: 'Gordura corporal (%)', min: 2, max: 75, re: [/(percentual|porcentagem|percentagem|taxa|%) ?(de )?gordura( corporal)?( \(?pgc\)?)?/, /percent(age)? (of )?body fat|body fat (percentage|percent|rate|\(?%\)?)/, /\b(pgc|pbf)\b/, /gordura corporal( total)? ?\(?%\)?/, /\bgordura corporal\b/], nao: /visceral/ },
    { k: 'gordura', n: 'Massa de gordura (kg)', min: 0.5, max: 250, semPct: 1, re: [/massa (de |da )?(gordura|gorda)( corporal)?/, /\b(body )?fat mass\b/, /peso (de|da) gordura/], nao: /visceral|indice/ },
    { k: 'mlg', n: 'Massa livre de gordura (kg)', min: 1, max: 150, semPct: 1, re: [/massa (corporal )?livre de gordura|massa isenta de gordura/, /fat[ -]free mass/, /\b(mlg|ffm)\b/, /\bmassa magra\b/, /\blean body mass\b/], nao: /indice|index/ },
    { k: 'mme', n: 'Massa muscular (kg)', min: 1, max: 100, semPct: 1, re: [/massa (de )?musculo esqueletico|massa muscular( esqueletica)?/, /skeletal muscle mass/, /\b(mme|smm)\b/, /\bmuscle mass\b/], nao: /indice|index/ },
    { k: 'ims', n: 'Índice de massa muscular (kg/m²)', min: 2.5, max: 16, re: [/indice (de )?(massa )?muscul\w+( esquelet\w+)?( apendicular)?/, /skeletal (muscle )?(mass )?index/, /\b(smi|imme|asmi)\b/] },
    { k: 'visc', n: 'Gordura visceral (nível)', min: 1, max: 59, re: [/(nivel|grau|indice) (de |da )?gordura visceral/, /visceral fat (level|rating)/, /gordura visceral/], nao: /area|cm2|cm²|\bkg\b/ },
    { k: 'visca', n: 'Gordura visceral (área, cm²)', min: 5, max: 450, re: [/area (de |da )?gordura visceral/, /visceral fat area/, /\b(vfa|agv)\b/] },
    { k: 'act', n: 'Água corporal total (L)', min: 5, max: 90, semPct: 1, re: [/agua corporal( total)?|agua total/, /total body water/, /\btbw\b(?! ?\/)/], nao: /ecw ?\/|aec ?\// },
    { k: 'aec', n: 'Água extracelular / total', min: 0.3, max: 0.55, re: [/\b(aec|ecw) ?\/ ?(act|tbw)\b/, /(taxa|razao|relacao|proporcao) (de |da )?(aec|agua extracelular)/, /ecw ratio/] },
    { k: 'fase', n: 'Ângulo de fase (graus)', min: 1.5, max: 14, re: [/angulo de fase/, /phase angle/] },
    { k: 'tmb', n: 'TMB estimada (kcal)', min: 400, max: 5000, mil: 1, re: [/taxa (de )?metabol\w+ basal|metabolismo basal/, /basal metabolic rate/, /\b(tmb|bmr)\b/] },
  ],
  cal: [PESO, ALTURA,
    { k: 'ger', n: 'Gasto em repouso medido (kcal/dia)', min: 300, max: 7000, mil: 1, re: [/(gasto|dispendio) (energetico |metabolico |calorico )?(de|em|do) repouso/, /(taxa metabolica|metabolismo) (de|em|do) repouso/, /resting (energy expenditure|metabolic rate)/, /\b(ger|gmr|tmr|ree|rmr|geb)\b/], entre: /previst|predit|estimad|pred\b|predicted|harris|mifflin/ },
    { k: 'vo2', n: 'VO₂ (mL/min)', min: 30, max: 1200, litro: 1, re: [/\bv['’.]?o2\b/, /consumo de o(xigenio|2)/, /oxygen (consumption|uptake)/], nao: /max|pico|peak/ },
    { k: 'vco2', n: 'VCO₂ (mL/min)', min: 25, max: 1200, litro: 1, re: [/\bv['’.]?co2\b/, /producao de (co2|gas carbonico|dioxido de carbono)/, /carbon dioxide production/] },
    { k: 'qr', n: 'Quociente respiratório', min: 0.4, max: 1.8, re: [/(quociente|coeficiente) respiratorio/, /respiratory (quotient|exchange ratio)/, /\b(qr|rq|rer)\b/] },
  ],
};

const simples = (t) => [...t].map(c => { const x = c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace('₂', '2'); return x.length === 1 ? x : c; }).join('');
const montar = (palavras) => { let t = ''; const pos = []; for (const p of palavras) { if (t) t += ' '; pos.push({ ini: t.length, fim: t.length + p.t.length, x: (p.x0 + p.x1) / 2, x0: p.x0, larg: p.x1 - p.x0 }); t += p.t; } return { t, s: simples(t), pos }; };
const xDe = (l, i) => { const p = l.pos.find(p => i < p.fim) ?? l.pos.at(-1); return p.x0 + p.larg * Math.max(0, i - p.ini) / Math.max(1, p.fim - p.ini); };

/* Números de um trecho que podem ser resultado: tira faixas de referência (a ~ b), réguas de gráfico e unidades */
function candidatos(l, de, campo) {
  const re = /(?<![a-z\d.,/])(\d{1,3}(?:[.,]\d{3})+(?![\d.,]*\d)|\d+(?:[.,]\d+)?)(?![\d²]|\/\d|[.,]\d)/g;
  re.lastIndex = de;
  let l1 = []; for (let m; (m = re.exec(l.s));) l1.push({ t: m[1], i: m.index, f: m.index + m[1].length });
  l1 = l1.filter(c => !/^\s*(~|–|-|a|ate|to)\s*\d/.test(l.s.slice(c.f)) && !/\d\s*(~|–|-|\ba|\bate|\bto)\s*$/.test(l.s.slice(0, c.i)));
  const val = (t) => (campo.mil && /^\d{1,3}([.,]\d{3})+$/.test(t) ? Number(t.replace(/[.,]/g, '')) : Number(t.replace(',', '.')));
  l1 = l1.map(c => ({ ...c, v: val(c.t) }));
  const regua = new Set();
  for (let a = 0; a < l1.length;) { let b = a; while (l1[b + 1] && l1[b + 1].v > l1[b].v && /^\s*$/.test(l.s.slice(l1[b].f, l1[b + 1].i))) b++; if (b - a >= 4) for (let k = a; k <= b; k++) regua.add(k); a = b + 1; }
  return l1.filter((c, k) => !regua.has(k)).map(c => {
    const depois = l.s.slice(c.f, c.f + 10), un = /^\s*l(\/| por )/.test(depois);
    let v = c.v;
    if (campo.metro && v < 3) v *= 100;
    if (campo.litro && (un || v < 2)) v *= 1000;
    const pct = /^\s*%/.test(depois);
    return { ...c, v, ok: v >= campo.min && v <= campo.max && !(campo.semPct && pct) && !(campo.mil && /^\s*(%|kj|kcal\/kg)/.test(depois)) && !/^\s*(ml|kcal)\/kg/.test(depois) };
  });
}

/* linhas: [[{ t, x0, x1 }]] com largura = largura da página */
export function extrair(tipo, linhas, largura = 600) {
  const L = linhas.map(montar), campos = CAMPOS[tipo], v = {}, trechos = {};
  const outros = (c, s) => campos.some(o => o !== c && o.re.some(r => r.test(s)));
  for (const c of campos) busca: for (const r of c.re) for (let n = 0; n < L.length; n++) {
    const l = L[n], m = r.exec(l.s);
    if (!m) continue;
    const perto = l.s.slice(Math.max(0, m.index - 12), m.index + m[0].length + 22);
    if (c.nao?.test(perto)) continue;
    const fim = m.index + m[0].length;
    let achou = candidatos(l, fim, c).find(x => x.ok && !outros(c, l.s.slice(fim, x.i)) && !c.entre?.test(l.s.slice(fim, x.i))), onde = l;
    if (!achou && !/\d/.test(l.s.slice(fim).replace(/(kg\/)?c?m2|[co]2/g, '')) || (!achou && outros(c, l.s.slice(fim)))) {
      const x = (xDe(l, m.index) + xDe(l, fim - 1)) / 2;
      for (const ab of [L[n + 1], L[n + 2]]) {
        if (!ab) break;
        const p = candidatos(ab, 0, c).filter(q => q.ok).map(q => ({ ...q, d: Math.abs((xDe(ab, q.i) + xDe(ab, q.f - 1)) / 2 - x) })).sort((a, b) => a.d - b.d)[0];
        if (p && p.d < largura * 0.09) { achou = p; onde = ab; break; }
        if (/\d/.test(ab.s)) break;
      }
    }
    if (achou) {
      v[c.k] = String(Math.round(achou.v * 1000) / 1000).replace('.', ',');
      trechos[c.k] = onde === l ? l.t.slice(m.index, achou.f + 12).trim() : l.t.slice(m.index, fim) + ' … ' + onde.t.slice(achou.i, achou.f + 8).trim();
      break busca;
    }
  }
  const hoje = new Date().toLocaleDateString('sv-SE');
  const datas = [...L.map(l => l.s).join('\n').matchAll(/(?<!\d)(\d{2})[/.-](\d{2})[/.-](20\d{2})(?!\d)|(?<!\d)(20\d{2})[/.-](\d{2})[/.-](\d{2})(?!\d)/g)].map(m => (m[3] ? [m[3], m[2], m[1]] : [m[4], m[5], m[6]]).join('-')).filter(d => d <= hoje && !isNaN(new Date(d + 'T12:00:00')));
  return { v, trechos, data: datas.sort().at(-1) ?? null };
}

const f = (n, c = 1) => n.toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c });
const kcal = (n) => Math.round(n).toLocaleString('pt-BR') + ' kcal';
/* Gallagher e colaboradores, 2000 */
const GORDURA = { F: [[21, 33, 39], [23, 34, 40], [24, 36, 42]], M: [[8, 20, 25], [11, 22, 28], [13, 25, 30]] };

/* n: números (0 = vazio). Devolve linhas [exame, valor, leitura, fonte, atenção?], resumo e conferências */
export function lerLaudo(tipo, n, { sexo: s, idade }) {
  const i = idade?.anos, adulto = i >= 18, h = n.altura / 100, linhas = [], conferir = [], resumo = [];
  const add = (nome, valor, leitura = '', fonte = '', atencao = false) => linhas.push([nome, valor, leitura, fonte, atencao]);
  if (i === undefined) conferir.push('Falta a data de nascimento. Sem a idade, parte da leitura não pode ser classificada.');
  if (tipo === 'bio') {
    const gord = n.gordura || (n.peso && n.pct ? n.peso * n.pct / 100 : 0), pct = n.pct || (n.peso && gord ? gord / n.peso * 100 : 0), mlg = n.mlg || (n.peso && gord ? n.peso - gord : 0);
    if (n.peso && n.gordura && n.pct && Math.abs(n.gordura / n.peso * 100 - n.pct) > 1.5) conferir.push('O percentual de gordura não bate com a massa de gordura e o peso. Confira os três.');
    if (n.peso && gord && n.mlg && Math.abs(n.peso - gord - n.mlg) > Math.max(1, n.peso * 0.015)) conferir.push('Massa de gordura mais massa livre de gordura não dá o peso. Confira (alguns aparelhos mostram a massa magra sem os ossos).');
    const imc = n.peso && h ? n.peso / (h * h) : 0;
    let gAlta = false, mBaixa = false;
    if (imc) {
      const k = !adulto ? '' : i >= 60 ? (imc < 22 ? 'Baixo peso' : imc <= 27 ? 'Peso adequado' : 'Sobrepeso') : imc < 18.5 ? 'Baixo peso' : imc < 25 ? 'Eutrofia' : imc < 30 ? 'Sobrepeso' : imc < 35 ? 'Obesidade grau 1' : imc < 40 ? 'Obesidade grau 2' : 'Obesidade grau 3';
      add('IMC', f(imc) + ' kg/m²', k || 'Abaixo de 18 anos, classifique pela curva em Antropometria', adulto ? (i >= 60 ? 'Lipschitz, 1994' : 'OMS') : '', !!k && !/Eutrofia|adequado/.test(k));
    }
    if (pct) {
      const c = adulto && i < 80 ? GORDURA[s][i < 40 ? 0 : i < 60 ? 1 : 2] : null, q = c && (pct < c[0] ? 'Abaixo da referência' : pct < c[1] ? 'Dentro da referência' : pct < c[2] ? 'Acima da referência' : 'Muito acima da referência');
      gAlta = !!c && pct >= c[1];
      add('Gordura corporal', f(pct) + '%' + (gord ? ' (' + f(gord) + ' kg)' : ''), c ? q + ' (' + c[0] + '% a ' + f(c[1] - 0.1) + '%)' : 'Sem referência para esta idade aqui', c ? 'Gallagher, 2000' : '', !!c && q !== 'Dentro da referência');
      if (c && q !== 'Dentro da referência') resumo.push('Gordura corporal ' + q.toLowerCase() + ' para sexo e idade' + (gAlta && imc && imc < 25 && i < 60 ? ', mesmo com IMC abaixo de 25' : '') + '.');
      else if (c) resumo.push('Gordura corporal dentro da referência para sexo e idade.');
    }
    if (mlg) {
      const x = h ? mlg / (h * h) : 0, lim = s === 'F' ? 15 : 17, baixa = adulto && x && x < lim;
      add('Massa livre de gordura', f(mlg) + ' kg' + (x ? ' (' + f(x) + ' kg/m²)' : ''), !x || !adulto ? '' : baixa ? 'Índice reduzido (abaixo de ' + lim + ')' : 'Índice preservado (a partir de ' + lim + ')', x && adulto ? 'GLIM, 2019' : '', !!baixa);
      if (baixa) { mBaixa = true; resumo.push('Índice de massa livre de gordura reduzido.'); }
    }
    if (n.mme) add('Massa muscular', f(n.mme) + ' kg', 'Acompanhe a evolução no mesmo aparelho');
    if (n.ims) {
      const lim = s === 'F' ? 5.5 : 7, baixa = adulto && n.ims < lim;
      add('Índice de massa muscular dos braços e pernas', f(n.ims) + ' kg/m²', !adulto ? '' : baixa ? 'Baixo (abaixo de ' + f(lim) + ')' : 'Preservado (a partir de ' + f(lim) + ')', adulto ? 'EWGSOP2, 2019' : '', baixa);
      if (baixa) { mBaixa = true; resumo.push('Índice de massa muscular baixo. Para falar em sarcopenia, falta medir a força (preensão ou sentar e levantar).'); }
    }
    if (gAlta && mBaixa) resumo.push('Gordura alta junto com massa magra baixa: vale investigar obesidade sarcopênica.');
    if (n.visc) {
      const q = n.visc < 10 ? 'Dentro do esperado' : n.visc < 13 ? 'Depende do aparelho: alto em InBody e Omron, dentro do esperado em Tanita' : 'Alto';
      add('Gordura visceral', 'nível ' + f(n.visc, n.visc % 1 ? 1 : 0), adulto ? q : '', adulto ? 'Escala dos fabricantes' : '', adulto && n.visc >= 10);
      if (adulto && n.visc >= 10) resumo.push('Gordura visceral ' + (n.visc < 13 ? 'no limite, confira a escala do aparelho.' : 'alta.'));
    }
    if (n.visca) { const a = n.visca >= 100; add('Área de gordura visceral', f(n.visca) + ' cm²', !adulto ? '' : a ? 'Alta (a partir de 100 cm²)' : 'Dentro do esperado (abaixo de 100 cm²)', adulto ? 'InBody' : '', adulto && a); if (adulto && a) resumo.push('Área de gordura visceral alta.'); }
    if (n.act) add('Água corporal total', f(n.act) + ' L', n.peso ? f(n.act / n.peso * 100, 0) + '% do peso' : '');
    if (n.aec) { const a = n.aec > 0.39, b = n.aec < 0.36; add('Água extracelular / total', f(n.aec, 3), a ? 'Acima da faixa (0,360 a 0,390)' : b ? 'Abaixo da faixa (0,360 a 0,390)' : 'Dentro da faixa (0,360 a 0,390)', 'InBody', a || b); if (a) resumo.push('Água extracelular aumentada: pode haver retenção de líquido, o que também distorce gordura e massa magra neste exame.'); }
    if (n.fase) add('Ângulo de fase', f(n.fase) + '°', 'Sem corte único: compare com a referência do aparelho e com os próximos exames');
    if (n.tmb) add('TMB estimada pelo aparelho', kcal(n.tmb), 'É estimativa por fórmula, não medida');
    return { linhas, resumo, conferir, mlg };
  }
  const infantil = i !== undefined && i < 18, form = FORMULAS.find(x => x.id === (infantil ? 'schofield' : 'mifflin'));
  const prev = i === undefined || !n.peso || !n.altura ? 0 : calcularEnergia(form, { p: n.peso, a: n.altura, h, i, s, fa: 1 }).tmb ?? 0;
  const qr = n.qr || (n.vo2 && n.vco2 ? n.vco2 / n.vo2 : 0), weir = n.vo2 && n.vco2 ? (3.941 * n.vo2 + 1.106 * n.vco2) * 1.44 : 0, ger = n.ger || weir, suspeito = qr && (qr < 0.67 || qr > 1.3);
  if (n.qr && n.vo2 && n.vco2 && Math.abs(n.vco2 / n.vo2 - n.qr) > 0.03) conferir.push('O quociente respiratório não bate com VCO₂ dividido por VO₂. Confira os três.');
  if (n.ger && weir && Math.abs(weir / n.ger - 1) > 0.07) conferir.push('O gasto medido não bate com VO₂ e VCO₂ pela equação de Weir (' + kcal(weir) + '). Confira os valores.');
  if (ger && !prev) conferir.push('Para comparar com o previsto, preencha peso, altura e nascimento.');
  if (ger) {
    add('Gasto energético de repouso medido', kcal(ger), [n.peso && f(ger / n.peso) + ' kcal/kg', !n.ger && 'calculado por VO₂ e VCO₂'].filter(Boolean).join(', '), n.ger ? '' : 'Weir, 1949');
    if (prev) {
      const p = ger / prev * 100, q = p < 90 ? 'Gasto abaixo do previsto (hipometabolismo)' : p <= 110 ? 'Gasto dentro do previsto (normometabolismo)' : 'Gasto acima do previsto (hipermetabolismo)';
      add('Previsto por fórmula', kcal(prev), form.nome);
      add('Medido em relação ao previsto', f(p, 0) + '%', q, 'Faixa de 90% a 110%', p < 90 || p > 110);
      if (!suspeito) resumo.push(q + ': ' + f(p, 0) + '% do calculado por ' + form.nome + '.');
    }
  }
  if (qr) {
    const q = suspeito ? 'Fora da faixa fisiológica (0,67 a 1,30): suspeite de erro e repita o exame' : qr <= 0.75 ? 'Predomínio de gordura como combustível' : qr < 0.9 ? 'Uso misto de gordura e carboidrato' : qr <= 1 ? 'Predomínio de carboidrato como combustível' : 'Acima de 1: confira jejum, hiperventilação e excesso de energia ou carboidrato';
    add('Quociente respiratório', f(qr, 2), q, suspeito ? 'Academy of Nutrition and Dietetics' : 'Leitura aproximada', !!suspeito || qr > 1);
    resumo.push(suspeito ? 'Quociente respiratório fora da faixa fisiológica. Não use este gasto antes de repetir o exame.' : q + '.');
  }
  if (n.vo2) add('VO₂', f(n.vo2, 0) + ' mL/min');
  if (n.vco2) add('VCO₂', f(n.vco2, 0) + ' mL/min');
  return { linhas, resumo, conferir, ger, suspeito };
}
