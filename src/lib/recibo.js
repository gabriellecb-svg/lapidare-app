const U = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
const D = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
const C = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];
const ate999 = (n) => {
  if (n === 100) return 'cem';
  const r = n % 100;
  return [C[Math.floor(n / 100)], r < 20 ? U[r] : [D[Math.floor(r / 10)], U[r % 10]].filter(Boolean).join(' e ')].filter(Boolean).join(' e ');
};
const inteiro = (n) => {
  const m = Math.floor(n / 1000), r = n % 1000;
  if (!m) return ate999(r);
  return (m === 1 ? 'mil' : ate999(m) + ' mil') + (r ? (r <= 100 || r % 100 === 0 ? ' e ' : ' ') + ate999(r) : '');
};
/* Valores até 999.999,99 */
export function porExtenso(v) {
  const t = Math.round(v * 100), reais = Math.floor(t / 100), cent = t % 100;
  return [reais && inteiro(reais) + (reais === 1 ? ' real' : ' reais'), cent && ate999(cent) + (cent === 1 ? ' centavo' : ' centavos')].filter(Boolean).join(' e ');
}
/* "1.250,00", "1250,5", "1.250" e "250" */
export function lerValor(t) {
  const s = String(t ?? '').replace(/[R$\s]/g, '');
  const n = Number(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : /^\d{1,3}(\.\d{3})+$/.test(s) ? s.replace(/\./g, '') : s);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0;
}
export const cpfOk = (t) => {
  const d = String(t ?? '').replace(/\D/g, '');
  if (d.length !== 11 || /^(\d)\1+$/.test(d)) return false;
  return [9, 10].every(n => { let s = 0; for (let i = 0; i < n; i++) s += d[i] * (n + 1 - i); return (s * 10 % 11) % 10 === Number(d[n]); });
};
