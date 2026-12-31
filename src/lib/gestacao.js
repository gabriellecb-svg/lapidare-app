/* Ganho de peso na gestação. Feto único: curvas brasileiras adotadas pelo Ministério da Saúde em 2022 (Kac e Carrilho, 2021), adultas de baixo risco.
   Gêmeos: recomendação provisória do Institute of Medicine, 2009, só o total ao fim da gestação. */
const DIA = 86400000;
const meio = (d) => new Date(d + 'T12:00:00');
const iso = (d) => d.toLocaleDateString('sv-SE');
export const CLASSES = ['Baixo peso', 'Eutrofia', 'Sobrepeso', 'Obesidade'];
const UNICA = [[[0.2, 1.2], [5.6, 7.2], [9.7, 12.2]], [[-1.8, 0.7], [3.1, 6.3], [8, 12]], [[-1.6, -0.05], [2.3, 3.7], [7, 9]], [[-1.6, -0.05], [1.1, 2.7], [5, 7.2]]];
const GEMEOS = [null, [16.8, 24.5], [14.1, 22.7], [11.3, 19.1]];

/* Aceita a data da última menstruação ou as semanas contadas em uma data */
export function inicioGestacao({ dum, semanas, dias, em }) {
  if (dum) return dum;
  return semanas && em ? iso(new Date(meio(em) - (Number(semanas) * 7 + (Number(dias) || 0)) * DIA)) : null;
}
export function idadeGestacional(inicio, data) {
  if (!inicio || !data) return null;
  const n = Math.round((meio(data) - meio(inicio)) / DIA);
  return n < 0 || n > 310 ? null : { semanas: Math.floor(n / 7), dias: n % 7, dec: n / 7 };
}
export const partoPrevisto = (inicio) => (inicio ? iso(new Date(+meio(inicio) + 280 * DIA)) : null);
export const trimestre = (s) => (s < 14 ? 1 : s < 28 ? 2 : 3);
export function classeImc(peso, alturaCm) {
  if (!peso || !alturaCm) return null;
  const imc = peso / (alturaCm / 100) ** 2;
  return { imc, k: imc < 18.5 ? 0 : imc < 25 ? 1 : imc < 30 ? 2 : 3 };
}
/* Faixa acumulada em kg. Os valores publicados são os de 13, 27 e 40 semanas; entre eles, interpolação em linha reta */
export function faixa(k, sem, gemeos) {
  if (gemeos) return null;
  const t = UNICA[k];
  if (sem <= 13) return t[0];
  const [a, b, x, y] = sem <= 27 ? [13, 27, t[0], t[1]] : [27, 40, t[1], t[2]], p = Math.min(1, (sem - a) / (b - a));
  return [x[0] + (y[0] - x[0]) * p, x[1] + (y[1] - x[1]) * p];
}
export const faixaTotal = (k, gemeos) => (gemeos ? GEMEOS[k] : UNICA[k][2]);
export const marcos = (k) => UNICA[k];
export function lerGanho(k, sem, ganho, gemeos) {
  const f = faixa(k, sem, gemeos);
  if (!f) return '';
  return ganho < f[0] ? 'Abaixo da faixa' : ganho > f[1] ? 'Acima da faixa' : 'Dentro da faixa';
}
