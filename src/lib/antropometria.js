/* Contas da avaliação antropométrica. Entradas: peso kg, medidas cm, dobras mm. sexo 'F' ou 'M'. */
export const DOBRAS = [['tr', 'Tricipital'], ['bi', 'Bicipital'], ['se', 'Subescapular'], ['ax', 'Axilar média'], ['pt', 'Torácica'], ['ab', 'Abdominal'], ['si', 'Suprailíaca'], ['sp', 'Supraespinhal'], ['cx', 'Coxa'], ['pm', 'Panturrilha']];
export const CIRC = [['pescoco', 'Pescoço'], ['ombro', 'Ombro'], ['torax', 'Tórax'], ['cintura', 'Cintura'], ['abdomen', 'Abdômen'], ['quadril', 'Quadril']];
export const CIRC2 = [['braco', 'Braço relaxado'], ['bracoc', 'Braço contraído'], ['antebraco', 'Antebraço'], ['coxap', 'Coxa proximal'], ['coxam', 'Coxa medial'], ['coxad', 'Coxa distal'], ['pant', 'Panturrilha']];

const log = Math.log10;
export const PROTOCOLOS = {
  pollock3: { nome: 'Jackson e Pollock, 3 dobras', ref: 'Jackson e Pollock, 1978; Jackson, Pollock e Ward, 1980', dobras: s => (s === 'F' ? ['tr', 'si', 'cx'] : ['pt', 'ab', 'cx']),
    dc: (x, i, s) => (s === 'F' ? 1.0994921 - 0.0009929 * x + 0.0000023 * x * x - 0.0001392 * i : 1.10938 - 0.0008267 * x + 0.0000016 * x * x - 0.0002574 * i) },
  pollock7: { nome: 'Jackson e Pollock, 7 dobras', ref: 'Jackson e Pollock, 1978; Jackson, Pollock e Ward, 1980', dobras: () => ['tr', 'se', 'ax', 'pt', 'ab', 'si', 'cx'],
    dc: (x, i, s) => (s === 'F' ? 1.097 - 0.00046971 * x + 0.00000056 * x * x - 0.00012828 * i : 1.112 - 0.00043499 * x + 0.00000055 * x * x - 0.00028826 * i) },
  petroski: { nome: 'Petroski', ref: 'Petroski, 1995', dobras: s => (s === 'F' ? ['ax', 'si', 'cx', 'pm'] : ['tr', 'se', 'si', 'pm']),
    dc: (x, i, s) => (s === 'F' ? 1.1954713 - 0.07513507 * log(x) - 0.00041072 * i : 1.10726863 - 0.00081201 * x + 0.00000212 * x * x - 0.00041761 * i) },
  guedes: { nome: 'Guedes', ref: 'Guedes, 1994', dobras: s => (s === 'F' ? ['se', 'si', 'cx'] : ['tr', 'ab', 'si']), dc: (x, i, s) => (s === 'F' ? 1.1665 - 0.07063 * log(x) : 1.1714 - 0.0671 * log(x)) },
  durnin: { nome: 'Durnin e Womersley', ref: 'Durnin e Womersley, 1974', dobras: () => ['tr', 'bi', 'se', 'si'], dc: (x, i, s) => (s === 'F' ? 1.1567 - 0.0717 * log(x) : 1.1765 - 0.0744 * log(x)) },
  faulkner: { nome: 'Faulkner', ref: 'Faulkner, 1968', dobras: () => ['tr', 'se', 'ab', 'si'], pct: x => x * 0.153 + 5.783 },
};

const entre = (v, cortes, nomes) => nomes[cortes.filter(c => v >= c).length];
const acima = (v, cortes, nomes) => nomes[cortes.filter(c => v > c).length];
const faixa = (idade, inicios) => inicios.filter(i => idade >= i).length - 1;

const GORDURA = {
  F: [[13, 16, 19, 22, 25, 28, 31], [14, 16, 20, 23, 25, 29, 33], [16, 19, 23, 26, 29, 32, 36], [17, 21, 25, 28, 31, 34, 38], [18, 22, 26, 29, 32, 35, 38]],
  M: [[4, 6, 10, 13, 16, 20, 24], [8, 11, 15, 18, 20, 22, 24], [10, 14, 18, 21, 23, 25, 29], [12, 16, 20, 23, 25, 27, 30], [13, 18, 21, 23, 25, 27, 30]],
};
const NG = ['Muito baixa', 'Excelente', 'Adequada', 'Elevada', 'Moderadamente alta', 'Alta', 'Muito alta', 'Excessivamente alta'];
export function classeGordura(pct, idade, sexo) {
  if (idade < 16 || idade > 65) return null;
  const t = GORDURA[sexo][faixa(idade, [16, 26, 36, 46, 56])];
  return { classe: acima(pct, t, NG), alvo: t[0] + '% a ' + t[2] + '%' };
}
const RCQ = { F: [[0.71, 0.78, 0.82], [0.72, 0.79, 0.84], [0.73, 0.8, 0.87], [0.74, 0.82, 0.88], [0.76, 0.84, 0.9]], M: [[0.83, 0.89, 0.94], [0.84, 0.91, 0.96], [0.88, 0.96, 1], [0.9, 0.97, 1.02], [0.91, 0.99, 1.03]] };
/* Percentil 50 da circunferência muscular do braço, em cm (Frisancho, 1981) */
const CMB = {
  F: [12.4, 12.6, 13.2, 13.6, 14.2, 14.5, 15.1, 16, 16.7, 17, 18.1, 19.1, 19.8, 20.1, 20.2, 20.2, 20.5, 20.2, 20.7, 21.2, 21.8, 22, 22.5, 22.5],
  M: [12.7, 13, 13.7, 14.1, 14.7, 15.1, 16, 16.2, 17, 18, 18.3, 19.5, 21.1, 22.3, 23.7, 24.9, 25.8, 26.4, 27.3, 27.9, 28.6, 28.1, 27.8, 26.8],
};

/* Idade em anos completos, meses completos e anos decimais */
export function idadeEm(nasc, data) {
  const a = new Date(nasc + 'T12:00:00'), b = new Date(data + 'T12:00:00');
  if (!nasc || !data || isNaN(a) || isNaN(b) || b < a) return null;
  const meses = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth() - (b.getDate() < a.getDate() ? 1 : 0);
  return { anos: Math.floor(meses / 12), meses, dec: (b - a) / 31557600000 };
}

/* Chumlea e colaboradores, 1985 e 1988: pessoas acamadas ou que não ficam em pé */
export const estimarAltura = (joelho, idade, s) => (s === 'F' ? 84.88 - 0.24 * idade + 1.83 * joelho : 64.19 - 0.04 * idade + 2.02 * joelho);
export const estimarPeso = (d, s) => (s === 'F' ? 0.98 * d.braco + 1.27 * d.pant + 0.4 * d.se + 0.87 * d.joelho - 62.35 : 1.73 * d.braco + 0.98 * d.pant + 0.37 * d.se + 1.16 * d.joelho - 81.69);

/* v: números (0 = vazio). Devolve linhas [rótulo, valor, classificação] e os números para comparar */
export function avaliar(v, { sexo: s, idade, protocolo, equacao }) {
  const L = [], n = {}, i = idade?.anos, h = v.altura / 100, f = (x, c = 1) => x.toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c });
  const adulto = i >= 19;
  if (v.peso && h) {
    n.imc = v.peso / (h * h);
    L.push(['IMC', f(n.imc) + ' kg/m²', !adulto ? '' : i >= 60 ? entre(n.imc, [22, 27.0001], ['Baixo peso', 'Peso adequado', 'Sobrepeso']) : entre(n.imc, [18.5, 25, 30, 35, 40], ['Baixo peso', 'Eutrofia', 'Sobrepeso', 'Obesidade grau 1', 'Obesidade grau 2', 'Obesidade grau 3'])]);
    if (adulto) L.push(['Faixa de peso para a altura', f((i >= 60 ? 22 : 18.5) * h * h) + ' a ' + f((i >= 60 ? 27 : 24.9) * h * h) + ' kg', '']);
  }
  if (v.cintura && v.quadril) {
    n.rcq = v.cintura / v.quadril;
    L.push(['Relação cintura/quadril', f(n.rcq, 2), i >= 20 && i < 70 ? entre(n.rcq, RCQ[s][faixa(i, [20, 30, 40, 50, 60])], ['Risco baixo', 'Risco moderado', 'Risco alto', 'Risco muito alto']) : '']);
  }
  const braco = v.braco_d || v.braco_e;
  if (braco && v.tr) {
    n.cmb = braco - 0.314 * v.tr;
    const p50 = i >= 1 ? CMB[s][i <= 18 ? i - 1 : 17 + faixa(i, [18, 19, 25, 35, 45, 55, 65])] : 0, ad = p50 ? n.cmb / p50 * 100 : 0;
    L.push(['Circunferência muscular do braço', f(n.cmb) + ' cm', ad ? f(ad, 0) + '% do esperado: ' + entre(ad, [70, 80, 90], ['desnutrição grave', 'desnutrição moderada', 'desnutrição leve', 'eutrofia']) : '']);
  }
  const p = PROTOCOLOS[protocolo];
  if (p) {
    const ds = p.dobras(s), faltam = ds.filter(d => !v[d]);
    n.soma = ds.reduce((t, d) => t + v[d], 0);
    if (!faltam.length && i !== undefined) {
      if (p.dc) { n.dc = p.dc(n.soma, i, s); n.pct = equacao === 'brozek' ? (4.57 / n.dc - 4.142) * 100 : (4.95 / n.dc - 4.5) * 100; } else n.pct = p.pct(n.soma);
      const c = classeGordura(n.pct, i, s);
      L.push(['Soma das dobras', f(n.soma) + ' mm', p.nome]);
      if (n.dc) L.push(['Densidade corporal', f(n.dc, 4) + ' g/ml', '']);
      L.push(['Gordura corporal (dobras)', f(n.pct) + '%', c ? c.classe + ' (referência: ' + c.alvo + ')' : '']);
      if (v.peso) { n.mg = v.peso * n.pct / 100; n.mlg = v.peso - n.mg; L.push(['Massa de gordura', f(n.mg) + ' kg', ''], ['Massa livre de gordura', f(n.mlg) + ' kg', '']); }
    } else if (n.soma) L.push(['Gordura corporal (dobras)', 'faltam dados', 'Preencha: ' + faltam.map(d => DOBRAS.find(x => x[0] === d)[1].toLowerCase()).join(', ')]);
  }
  if (h && v.punho && v.femur) { n.osso = 3.02 * (h * h * v.punho / 100 * v.femur / 100 * 400) ** 0.712; L.push(['Massa óssea', f(n.osso) + ' kg', 'von Döbeln, Rocha']); }
  if (v.peso && n.osso && n.mg) { n.residual = v.peso * (s === 'F' ? 0.209 : 0.241); n.musculo = v.peso - n.mg - n.osso - n.residual; L.push(['Massa residual', f(n.residual) + ' kg', 'Würch'], ['Massa muscular', f(n.musculo) + ' kg', 'Por diferença']); }
  if (v.bio_pct) {
    const c = classeGordura(v.bio_pct, i, s);
    n.bio_pct = v.bio_pct;
    L.push(['Gordura corporal (bioimpedância)', f(v.bio_pct) + '%', c ? c.classe + ' (referência: ' + c.alvo + ')' : '']);
    if (v.peso) L.push(['Massa de gordura (bioimpedância)', f(v.peso * v.bio_pct / 100) + ' kg', ''], ['Massa livre de gordura (bioimpedância)', f(v.peso * (1 - v.bio_pct / 100)) + ' kg', '']);
  }
  return { linhas: L, n };
}

/* Curvas da OMS (2006 e 2007), do nascimento aos 19 anos: public/oms.csv = indicador|sexo|mês|L|M|S */
let oms = null;
export const carregarOMS = () => (oms ??= fetch('/oms.csv').then(r => { if (!r.ok) throw new Error('oms'); return r.text(); }).then(t => new Map(t.trim().split('\n').map(l => { const [k, s, m, ...x] = l.split('|'); return [k + s + m, x.map(Number)]; }))).catch(e => { oms = null; throw e; }));
export function escoreZ(tab, ind, sexo, meses, x) {
  const p = tab.get(ind + sexo + meses);
  if (!p || !x) return null;
  const [l, m, s] = p, z = l ? ((x / m) ** l - 1) / (l * s) : Math.log(x / m) / s;
  if (ind === 'e' || Math.abs(z) <= 3) return z;
  const sd = k => m * (1 + l * s * k) ** (1 / l); // ajuste da OMS nas pontas da curva
  return z > 0 ? 3 + (x - sd(3)) / (sd(3) - sd(2)) : -3 + (x - sd(-3)) / (sd(-2) - sd(-3));
}
export function avaliarCrianca(tab, v, sexo, meses) {
  const h = v.altura / 100, L = [], add = (nome, ind, x, cortes, nomes) => { const z = escoreZ(tab, ind, sexo, meses, x); if (z !== null) L.push([nome, 'escore-z ' + z.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), cortes(z, nomes)]); };
  const c = (z, nomes) => (z < -3 ? nomes[0] : z < -2 ? nomes[1] : z <= 1 ? nomes[2] : z <= 2 ? nomes[3] : z <= 3 ? nomes[4] : nomes[5]);
  if (v.peso && h) add('IMC para a idade', 'i', v.peso / (h * h), c, meses <= 60 ? ['Magreza acentuada', 'Magreza', 'Eutrofia', 'Risco de sobrepeso', 'Sobrepeso', 'Obesidade'] : ['Magreza acentuada', 'Magreza', 'Eutrofia', 'Sobrepeso', 'Obesidade', 'Obesidade grave']);
  add('Peso para a idade', 'p', v.peso, c, ['Muito baixo peso para a idade', 'Baixo peso para a idade', 'Peso adequado para a idade', 'Peso adequado para a idade', 'Peso elevado para a idade', 'Peso elevado para a idade']);
  add('Estatura para a idade', 'e', v.altura, c, ['Muito baixa estatura para a idade', 'Baixa estatura para a idade', ...Array(4).fill('Estatura adequada para a idade')]);
  return L;
}
