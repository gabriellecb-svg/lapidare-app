/* Regras e textos da área Minha suplementação, usados pela nutri e pela paciente */
export const TEXTO_MARCAS = 'Estas são opções equivalentes. Você pode escolher qualquer uma delas ou me perguntar sobre outra. Não recebo comissão por nenhuma.';
export const RODAPE = 'Esta orientação é só sua. Não compartilhe nem mude a dose por conta própria. Se engravidar, começar um remédio novo ou sentir algo diferente, me avise antes de continuar. Em caso de reação forte, procure atendimento de urgência.';

const marca = (m) => String(m.marca ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
export const marcasPreenchidas = (l) => (l ?? []).filter(m => marca(m));
export const marcasDiferentes = (l) => new Set(marcasPreenchidas(l).map(marca)).size;

/* Lê a dose digitada: "1.000" é mil, "1,5" e "1.5" são um e meio. Qualquer outra coisa devolve null. */
export function lerDose(t) {
  const s = String(t ?? '').trim();
  if (/^[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(s)) return Number(s.replace(/\./g, '').replace(',', '.'));
  return /^\d+([.,]\d+)?$/.test(s) && Number(s.replace(',', '.')) > 0 ? Number(s.replace(',', '.')) : null;
}
export const mostrarDose = (d, u) => (d === null || d === undefined || d === '' ? '' : Number(d).toLocaleString('pt-BR', { maximumFractionDigits: 6 }) + (u ? ' ' + u : ''));

/* Dias até a revisão, só quando falta 7 ou menos */
export function avisoRevisao(p) {
  if (!p.data_revisao || !['ativa', 'pausada'].includes(p.status)) return null;
  const hoje = new Date(new Date().toLocaleDateString('sv-SE') + 'T12:00:00');
  const dias = Math.round((new Date(p.data_revisao + 'T12:00:00') - hoje) / 86400000);
  if (dias > 7) return null;
  return dias < 0 ? 'Revisão vencida há ' + -dias + (dias === -1 ? ' dia' : ' dias') : dias === 0 ? 'Revisão é hoje' : 'Revisão em ' + dias + (dias === 1 ? ' dia' : ' dias');
}
