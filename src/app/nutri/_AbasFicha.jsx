/* Menu da ficha da paciente: grupos em cima, abas do grupo embaixo */
const GRUPOS = [
  ['Consulta', 'stethoscope', [['historico', 'Histórico de consultas', 'calendar-time'], ['prontuario', 'Prontuário', 'folder'], ['geral', 'Anamnese geral', 'clipboard-list'], ['anamnese', 'Atendimento', 'clipboard-text'], ['integrada', 'Avaliação integrada', 'layout-dashboard']]],
  ['Avaliação', 'ruler-measure', [['antropometria', 'Antropometria', 'ruler-measure'], ['energia', 'Cálculo energético', 'flame'], ['exames', 'Exames', 'test-pipe'], ['farmaco', 'Fármaco-nutriente', 'pills'], ['gestante', 'Gestacional', 'baby-carriage'], ['avaliacao', 'Avaliação', 'scale']]],
  ['Prescrição', 'salad', [['plano', 'Plano', 'salad'], ['substituicoes', 'Substituições', 'switch-horizontal'], ['compras', 'Compras', 'shopping-cart'], ['orientacoes', 'Orientações', 'notes'], ['suplementacao', 'Suplementação', 'pill'], ['manipulados', 'Manipulados', 'flask'], ['prescricoes', 'Prescrições', 'file-text'], ['ebooks', 'E-books', 'book-2']]],
  ['Acompanhamento', 'chart-line', [['evolucao', 'Evolução', 'chart-line'], ['followup', 'Follow-up', 'notebook'], ['habitos', 'Hábitos', 'checklist'], ['checkin', 'Check-in', 'clipboard-check']]],
  ['Documentos e financeiro', 'receipt', [['documentos', 'Atestados e receituários', 'certificate'], ['financeiro', 'Recibos e financeiro', 'cash']]],
];
export default function AbasFicha({ tab, onAba }) {
  const atual = GRUPOS.find(g => g[2].some(a => a[0] === tab)) ?? GRUPOS[0];
  const pilha = { display: 'flex', flexWrap: 'wrap', gap: 4 };
  const b = (ativo) => ({ padding: '8px 12px', fontSize: 13, fontWeight: 500, borderRadius: 8, border: 'none', cursor: 'pointer', fontFamily: 'var(--font-sans)', display: 'inline-flex', alignItems: 'center', gap: 6, color: ativo ? 'var(--dark)' : 'var(--text3)', background: ativo ? 'var(--white)' : 'transparent', boxShadow: ativo ? 'var(--shadow-sm, 0 1px 2px rgba(0,0,0,.05))' : 'none' });
  return (
    <div style={{ background: 'var(--bg2)', borderRadius: 10, padding: 6, marginBottom: 16 }}>
      <nav aria-label="Áreas da ficha" style={{ ...pilha, borderBottom: '1px solid var(--border)', paddingBottom: 6, marginBottom: 6 }}>
        {GRUPOS.map(g => <button key={g[0]} aria-current={g === atual ? 'true' : undefined} style={{ ...b(false), fontWeight: g === atual ? 700 : 500, color: g === atual ? 'var(--dark)' : 'var(--text3)' }} onClick={() => g !== atual && onAba(g[2][0][0])}><i className={'ti ti-' + g[1]} aria-hidden="true"></i>{g[0]}</button>)}
      </nav>
      <nav aria-label={atual[0]} style={pilha}>
        {atual[2].map(([id, nome, ic]) => <button key={id} aria-current={tab === id ? 'page' : undefined} style={b(tab === id)} onClick={() => onAba(id)}><i className={'ti ti-' + ic} style={{ fontSize: 14 }} aria-hidden="true"></i>{nome}</button>)}
      </nav>
    </div>
  );
}
