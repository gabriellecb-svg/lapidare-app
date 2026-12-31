/* Equações de gasto energético. c = { p: kg, a: cm, h: m, mlg: kg, i: anos completos, d: anos decimais, m: meses, s: 'F'|'M', nv: nível 1 a 4, fa: fator, sem: semanas, est, lac } */
const FAIXAS = [0, 3, 10, 18, 30, 60];
const porFaixa = (i, t) => t[FAIXAS.filter(x => i >= x).length - 1];
const reta = (t, c) => { const r = porFaixa(c.i, t[c.s]); return r ? r[0] * c.p + r[1] : null; };
const PADRAO = [[1, 'Não utilizar'], [1.2, 'Sedentário'], [1.375, 'Leve'], [1.55, 'Moderado'], [1.725, 'Intenso'], [1.9, 'Muito intenso']];
const FAO = [[1.55, 'Leve'], [1.85, 'Moderado'], [2.2, 'Intenso']];
const NIVEL = [[1, 'Inativo'], [2, 'Pouco ativo'], [3, 'Ativo'], [4, 'Muito ativo']];
const AF05 = { adulto: { M: [1, 1.11, 1.25, 1.48], F: [1, 1.12, 1.27, 1.45] }, infantil: { M: [1, 1.13, 1.26, 1.42], F: [1, 1.16, 1.31, 1.56] } };
const nivel05 = (g, s) => AF05[g][s].map((x, n) => [x, ['Sedentário', 'Pouco ativo', 'Ativo', 'Muito ativo'][n]]);

const OMS = { M: [[59.512, -30.4], [22.706, 504.3], [17.686, 658.2], [15.057, 692.2], [11.472, 873.1], [11.711, 587.7]], F: [[58.317, -31.1], [20.315, 485.9], [13.384, 692.6], [14.818, 486.6], [8.126, 845.6], [9.082, 658.5]] };
const HENRY = { M: [null, [0.113, 1.689], [0.084, 2.122], [0.056, 2.8], [0.046, 3.16], [0.046, 3.16]], F: [null, [0.063, 2.466], [0.047, 2.951], [0.048, 2.562], [0.048, 2.448], [0.048, 2.448]] };
const linha = (t, c, i) => { const [k, b, x, y] = t[c.s][c.nv - 1]; return k + b * i + x * c.a + y * c.p; };
const EER23A = { M: [[753.07, -10.83, 6.5, 14.1], [581.47, -10.83, 8.3, 14.94], [1004.82, -10.83, 6.52, 15.91], [-517.88, -10.83, 15.61, 19.11]], F: [[584.9, -7.01, 5.72, 11.71], [575.77, -7.01, 6.6, 12.14], [710.25, -7.01, 6.54, 12.34], [511.83, -7.01, 9.07, 12.56]] };
const EER23C = { M: [[-447.51, 3.68, 13.01, 13.15], [19.12, 3.68, 8.62, 20.28], [-388.19, 3.68, 12.66, 20.46], [-671.75, 3.68, 15.38, 23.25]], F: [[55.59, -22.25, 8.43, 17.07], [-297.54, -22.25, 12.77, 14.73], [-189.55, -22.25, 11.74, 18.34], [-709.59, -22.25, 18.22, 14.25]] };
const EER23G = [[1131.2, 0.34, 12.15], [693.35, 5.73, 10.2], [-223.84, 13.23, 8.15], [-779.72, 18.45, 8.73]];
export const ESTADO = [[300, 'Baixo peso'], [200, 'Eutrofia'], [150, 'Sobrepeso'], [-50, 'Obesidade']];

function eer23Infantil(c) {
  const f = c.s === 'F';
  if (c.i < 3) {
    const cresce = c.m < 3 ? (f ? 180 : 200) : c.m < 6 ? (f ? 60 : 50) : f ? (c.m < 12 ? 20 : 15) : 20;
    return (f ? -69.15 + 80 * c.d + 2.65 * c.a + 54.15 * c.p : -716.45 - c.d + 17.82 * c.a + 15.06 * c.p) + cresce;
  }
  return linha(EER23C, c, c.d) + (c.i === 3 ? (f ? 15 : 20) : c.i < 9 ? 15 : c.i < 14 ? (f ? 30 : 25) : 20);
}
function eer05Infantil(c) {
  if (c.i < 3) return 89 * c.p - 100 + (c.m <= 3 ? 175 : c.m <= 6 ? 56 : c.m <= 12 ? 22 : 20);
  return (c.s === 'M' ? 88.5 - 61.9 * c.d + c.fa * (26.7 * c.p + 903 * c.h) : 135.3 - 30.8 * c.d + c.fa * (10 * c.p + 934 * c.h)) + (c.i < 9 ? 20 : 25);
}

/* tmb: multiplica pelo fator de atividade; get: já é o gasto total. de/ate: idade em anos */
export const FORMULAS = [
  { id: 'harris84', g: 'Adultos', nome: 'Harris-Benedict revisada (1984)', de: 18, fa: PADRAO, tmb: c => (c.s === 'M' ? 88.362 + 13.397 * c.p + 4.799 * c.a - 5.677 * c.i : 447.593 + 9.247 * c.p + 3.098 * c.a - 4.33 * c.i) },
  { id: 'harris19', g: 'Adultos', nome: 'Harris-Benedict (1919)', de: 18, fa: PADRAO, tmb: c => (c.s === 'M' ? 66.473 + 13.7516 * c.p + 5.0033 * c.a - 6.755 * c.i : 655.0955 + 9.5634 * c.p + 1.8494 * c.a - 4.6756 * c.i) },
  { id: 'fao', g: 'Adultos', nome: 'FAO/OMS (2004)', de: 18, fa: FAO, tmb: c => reta(OMS, c) },
  { id: 'mifflin', g: 'Adultos', nome: 'Mifflin-St Jeor (1990)', de: 18, fa: PADRAO, tmb: c => 9.99 * c.p + 6.25 * c.a - 4.92 * c.i + (c.s === 'M' ? 5 : -161) },
  { id: 'eer05', g: 'Adultos', nome: 'EER/IOM (2005)', de: 19, fa: s => nivel05('adulto', s), get: c => (c.s === 'M' ? 662 - 9.53 * c.i + c.fa * (15.91 * c.p + 539.6 * c.h) : 354 - 6.91 * c.i + c.fa * (9.36 * c.p + 726 * c.h)) },
  { id: 'eer23', g: 'Adultos', nome: 'EER/NASEM (2023)', de: 19, nivel: 1, fa: NIVEL, get: c => linha(EER23A, c, c.i) },
  { id: 'henry', g: 'Adultos', nome: 'Henry e Rees (1991)', de: 3, fa: PADRAO, tmb: c => { const x = reta(HENRY, c); return x === null ? null : x * 239; } },
  { id: 'tinsley', g: 'Adultos', nome: 'Tinsley, por peso (2018)', de: 18, fa: PADRAO, tmb: c => 24.8 * c.p + 10 },
  { id: 'katch', g: 'Por massa livre de gordura', nome: 'Katch-McArdle (1996)', de: 18, mlg: 1, fa: PADRAO, tmb: c => 370 + 21.6 * c.mlg },
  { id: 'cunningham', g: 'Por massa livre de gordura', nome: 'Cunningham (1980)', de: 18, mlg: 1, fa: PADRAO, tmb: c => 500 + 22 * c.mlg },
  { id: 'mifflinmlg', g: 'Por massa livre de gordura', nome: 'Mifflin-St Jeor, por MLG (1990)', de: 18, mlg: 1, fa: PADRAO, tmb: c => 413 + 19.7 * c.mlg },
  { id: 'tinsleymlg', g: 'Por massa livre de gordura', nome: 'Tinsley, por MLG (2018)', de: 18, mlg: 1, fa: PADRAO, tmb: c => 25.9 * c.mlg + 284 },
  { id: 'eer23i', g: 'Crianças e adolescentes', nome: 'EER/NASEM infantil (2023)', ate: 19, nivel: 1, fa: NIVEL, get: eer23Infantil },
  { id: 'eer05i', g: 'Crianças e adolescentes', nome: 'EER/IOM infantil (2005)', ate: 19, fa: s => nivel05('infantil', s), get: eer05Infantil },
  { id: 'faoi', g: 'Crianças e adolescentes', nome: 'FAO/OMS infantil (2004)', ate: 18, fa: PADRAO, tmb: c => reta(OMS, c) },
  { id: 'schofield', g: 'Crianças e adolescentes', nome: 'Schofield, peso e altura (1985)', ate: 18, fa: PADRAO, tmb: c => { const [x, y, z] = { M: [[0.167, 1517.4, -617.6], [19.59, 130.3, 414.9], [16.25, 137.2, 515.5]], F: [[16.252, 1023.2, -413.5], [16.969, 161.8, 371.2], [8.365, 465, 200]] }[c.s][c.i < 3 ? 0 : c.i < 10 ? 1 : 2]; return x * c.p + y * c.h + z; } },
  { id: 'eer23g', g: 'Gestante e lactante', nome: 'EER/NASEM gestante (2023)', so: 'F', de: 14, nivel: 1, fa: NIVEL, pede: 'gestante', get: c => { const [k, x, y] = EER23G[c.nv - 1]; return k - 2.04 * c.i + x * c.a + y * c.p + 9.16 * c.sem + c.est; } },
  { id: 'eer23l', g: 'Gestante e lactante', nome: 'EER/NASEM lactante (2023)', so: 'F', de: 14, nivel: 1, fa: NIVEL, pede: 'lactante', get: c => (c.i >= 19 ? linha(EER23A, c, c.i) : linha(EER23C, c, c.d)) + (c.lac <= 6 ? 400 : 380) },
  { id: 'msg', g: 'Gestante e lactante', nome: 'Ministério da Saúde, gestante (2005)', so: 'F', de: 10, fa: [[1.56, 'Leve'], [1.64, 'Moderada'], [1.82, 'Intensa']], tmb: c => { const [x, y] = c.i < 18 ? [12.2, 746] : c.i < 30 ? [14.7, 496] : [8.7, 829]; return x * c.p + y; } },
  { id: 'bolso', g: 'Direto', nome: 'Fórmula de bolso (kcal/kg)', pede: 'bolso', get: c => c.kcalkg * c.p },
  { id: 'macros', g: 'Direto', nome: 'Por macronutrientes (g/kg)', pede: 'macros', get: c => (c.gp * 4 + c.gc * 4 + c.gl * 9) * c.p },
  { id: 'tmbmanual', g: 'Direto', nome: 'Informar a TMB', pede: 'tmb', fa: PADRAO, tmb: c => c.valor },
  { id: 'getmanual', g: 'Direto', nome: 'Informar o GET', pede: 'get', get: c => c.valor },
];

export const INJURIA = [[1, 'Não utilizar'], [1.1, 'Cirurgia eletiva'], [1.2, 'Pequena cirurgia'], [1.25, 'Pós-operatório geral'], [1.35, 'Pós-operatório torácico'], [1.35, 'Pós-operatório de cirurgia cardíaca'], [1.1, 'Pós-operatório de câncer'], [1.27, 'Câncer'], [1.5, 'Desnutrição grave'], [1.2, 'Fratura'], [1.27, 'Fraturas múltiplas'], [1.25, 'Pequeno trauma de tecido'], [1.5, 'Multitrauma com reabilitação'], [1.6, 'Multitrauma com sepse'], [1.3, 'Sepse'], [1.6, 'Sepse'], [1.32, 'Infecção grave'], [1.4, 'Peritonite'], [1.55, 'Pancreatite'], [1.4, 'Insuficiência cardíaca'], [1.42, 'Insuficiência hepática'], [1.3, 'Insuficiência renal aguda'], [0.9, 'Doença cardiopulmonar'], [1.42, 'Doença cardiopulmonar com cirurgia'], [0.9, 'Jejum'], [1.25, 'Queimadura até 20%'], [1.7, 'Queimadura de 30% a 50%'], [1.8, 'Queimadura de 50% a 70%'], [2, 'Queimadura de 70% a 90%'], [2.1, 'Queimadura de 100%'], [1.35, 'Transplante de fígado'], [1.25, 'Transplante de medula óssea']];

/* Devolve { tmb, base, get } ou { falta: 'o que preencher' } */
export function calcularEnergia(f, c, { injuria = 1, met = 0, minutos = 0, adicional = 0, pesoAlvo = 0, dias = 0 } = {}) {
  const falta = [];
  const direto = f.g === 'Direto';
  if (!c.p && !['tmb', 'get'].includes(f.pede)) falta.push('peso');
  if (!direto && !f.mlg && !c.a && !['tinsley', 'fao', 'faoi', 'henry', 'msg'].includes(f.id)) falta.push('altura');
  if (f.mlg && !c.mlg) falta.push('massa livre de gordura');
  if (!direto && c.i === undefined) falta.push('nascimento');
  if (f.pede === 'gestante' && !(c.sem >= 14 && c.sem <= 42)) falta.push('semanas de gestação (de 14 a 42; no 1º trimestre use a fórmula de não gestante)');
  if (f.pede === 'lactante' && !(c.lac > 0 && c.lac <= 12)) falta.push('meses de amamentação (1 a 12)');
  if (f.pede === 'bolso' && !c.kcalkg) falta.push('kcal/kg');
  if (f.pede === 'macros' && !(c.gp || c.gc || c.gl)) falta.push('g/kg dos macronutrientes');
  if (['tmb', 'get'].includes(f.pede) && !c.valor) falta.push('valor em kcal');
  if (falta.length) return { falta: 'Preencha: ' + falta.join(', ') + '.' };
  if (!direto && (c.i < (f.de ?? 0) || c.i >= (f.ate ?? 200) || (f.so && f.so !== c.s))) return { falta: 'Esta fórmula não se aplica a esta idade ou sexo.' };
  const tmb = f.tmb ? f.tmb(c) : null;
  if (f.tmb && tmb === null) return { falta: 'Esta fórmula não se aplica a esta idade.' };
  const base = f.tmb ? tmb * c.fa * injuria : f.get(c);
  const exercicio = met && minutos && c.p ? met * c.p * minutos / 60 / 7 : 0;
  const ajuste = pesoAlvo && dias && c.p ? (pesoAlvo - c.p) * 7700 / dias : 0;
  return { tmb, base, exercicio, ajuste, get: base + exercicio + adicional + ajuste };
}
