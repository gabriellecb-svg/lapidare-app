import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase.js';
import { Campo, Escolha, Erro, Tabela, hoje, grade } from './_clinico.jsx';

const STATUS = [['realizada', 'Realizada'], ['agendada', 'Agendada'], ['cancelada', 'Cancelada']];
const TIPOS = [['primeira', '1ª consulta'], ...Array.from({ length: 11 }, (_, i) => ['consulta_' + (i + 2), 'Consulta ' + String(i + 2).padStart(2, '0')]), ['retorno', 'Retorno'], ['avaliacao', 'Avaliação']];
const nomeTipo = (t) => TIPOS.find(x => x[0] === t)?.[1] ?? t;
const dia = (iso) => new Date(iso).toLocaleDateString('sv-SE');
const hora = (iso) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

export default function HistoricoConsultas({ paciente, nutriId }) {
  const [lista, setLista] = useState(null);
  const [erro, setErro] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [d, setD] = useState(null);
  const [busy, setBusy] = useState(false);
  const muda = (x) => setD(o => ({ ...o, ...x }));
  async function carregar() {
    const { data, error } = await supabase.from('consultas').select('*').eq('paciente_id', paciente.id).order('data_hora', { ascending: false });
    setErro(error?.message ?? null); setLista(data ?? []);
  }
  useEffect(() => { carregar(); }, [paciente.id]);

  const feitas = (lista ?? []).filter(c => c.status === 'realizada'), agora = new Date().toISOString();
  const prox = (lista ?? []).filter(c => c.status === 'agendada' && c.data_hora >= agora).at(-1), passou = (lista ?? []).filter(c => c.status === 'agendada' && c.data_hora < agora).length;
  function novo(status) {
    const n = (lista ?? []).filter(c => c.status !== 'cancelada' && c.tipo !== 'avaliacao').length + 1;
    setAviso(null); setD({ data: status === 'realizada' ? hoje() : '', hora: status === 'realizada' ? hora(new Date()) : '14:00', status, tipo: n === 1 ? 'primeira' : 'consulta_' + Math.min(n, 12), duracao: 45, obs: '' });
  }
  async function salvar() {
    if (!d.data || !d.hora) return setAviso('Preencha data e hora.');
    const quando = new Date(d.data + 'T' + d.hora + ':00');
    if (d.status === 'realizada' && quando > new Date(Date.now() + 86400000)) return setAviso('Uma consulta realizada não pode ter data futura.');
    setBusy(true);
    const linha = { data_hora: quando.toISOString(), status: d.status, tipo: d.tipo, duracao_min: Number(d.duracao) || 45, obs: d.obs.trim() || null };
    const { error } = d.id ? await supabase.from('consultas').update(linha).eq('id', d.id) : await supabase.from('consultas').insert({ ...linha, paciente_id: paciente.id, nutri_id: nutriId });
    setBusy(false);
    if (error) return setErro(error.message);
    setD(null); setAviso('Consulta salva. Ela também aparece na Agenda.'); carregar();
  }
  async function mudar(c, status) { const { error } = await supabase.from('consultas').update({ status }).eq('id', c.id); if (error) setErro(error.message); else carregar(); }
  async function excluir(c) {
    if (!window.confirm('Excluir a consulta de ' + new Date(c.data_hora).toLocaleDateString('pt-BR') + '? Ela some também da Agenda.')) return;
    const { error } = await supabase.from('consultas').delete().eq('id', c.id);
    if (error) setErro(error.message); else carregar();
  }
  const desde = feitas[0] ? Math.floor((Date.now() - new Date(feitas[0].data_hora)) / 86400000) : null;
  return (
    <>
      <Erro texto={erro} />
      <div className="card" style={{ padding: 18 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 14 }}>
          <div style={{ flex: '1 1 240px' }}><div className="card-title">Histórico de consultas</div><div className="card-sub">É a mesma lista da Agenda.</div></div>
          <button className="btn" onClick={() => novo('realizada')}>Registrar consulta</button><button className="btn-outline" onClick={() => novo('agendada')}>Agendar retorno</button>
        </div>
        {d && (
          <div style={{ background: 'var(--bg2)', borderRadius: 10, padding: 14, marginBottom: 14 }}>
            <div style={grade}>
              <Campo rotulo="Data" tipo="date" valor={d.data} onMudar={data => muda({ data })} /><Campo rotulo="Hora" tipo="time" valor={d.hora} onMudar={hora => muda({ hora })} />
              <Escolha rotulo="Tipo" valor={d.tipo} onMudar={tipo => muda({ tipo })} opcoes={TIPOS} /><Escolha rotulo="Situação" valor={d.status} onMudar={status => muda({ status })} opcoes={STATUS} />
              <Campo rotulo="Duração (minutos)" valor={d.duracao} onMudar={duracao => muda({ duracao })} />
            </div>
            <label style={{ display: 'block', margin: '12px 0' }}><span className="field-label">Observação</span><textarea className="input-field" rows={2} value={d.obs} onChange={e => muda({ obs: e.target.value })} /><span style={{ fontSize: 12, color: 'var(--orange)' }}>A paciente tem acesso aos dados da consulta. Anotação clínica vai no Prontuário.</span></label>
            <div style={{ display: 'flex', gap: 8 }}><button className="btn" disabled={busy} onClick={salvar}>Salvar consulta</button><button className="btn-outline" onClick={() => setD(null)}>Cancelar</button></div>
          </div>
        )}
        {aviso && <div role="status" style={{ fontSize: 14, marginBottom: 10 }}>{aviso}</div>}
        {lista && <Tabela linhas={[['Consultas realizadas', String(feitas.length)], feitas.length && ['Primeira', new Date(feitas.at(-1).data_hora).toLocaleDateString('pt-BR')], feitas.length && ['Última', new Date(feitas[0].data_hora).toLocaleDateString('pt-BR'), desde > 0 ? 'Há ' + desde + (desde === 1 ? ' dia' : ' dias') : ''], ['Próxima', prox ? new Date(prox.data_hora).toLocaleDateString('pt-BR') + ' às ' + hora(prox.data_hora) : 'nenhuma agendada'], passou && ['Agendadas que já passaram', String(passou), 'Marque como realizada ou cancelada']].filter(Boolean)} />}
      </div>
      {lista === null ? <div className="card empty-card"><div className="empty-sub">Carregando…</div></div> : lista.length === 0 ? <div className="card empty-card"><div className="empty-sub">Nenhuma consulta registrada.</div></div> : (
        <div className="card" style={{ padding: 16 }}>
          {lista.map((c, i) => (
            <div key={c.id} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', borderTop: i ? '0.5px solid var(--border)' : 'none', padding: '10px 0' }}>
              <div style={{ flex: '1 1 220px', minWidth: 0 }}><div style={{ fontSize: 14, fontWeight: 500 }}>{new Date(c.data_hora).toLocaleDateString('pt-BR')} às {hora(c.data_hora)} · {nomeTipo(c.tipo)}</div><div style={{ fontSize: 13, color: 'var(--text3)', overflowWrap: 'anywhere' }}>{STATUS.find(s => s[0] === c.status)?.[1]}{c.obs ? ' · ' + c.obs : ''}</div></div>
              {c.status === 'agendada' && c.data_hora < agora && <button className="btn-outline" onClick={() => mudar(c, 'realizada')}>Foi realizada</button>}
              <button className="btn-outline" onClick={() => { setAviso(null); setD({ id: c.id, data: dia(c.data_hora), hora: hora(c.data_hora), status: c.status, tipo: c.tipo, duracao: c.duracao_min, obs: c.obs ?? '' }); window.scrollTo(0, 0); }}>Editar</button>
              <button className="btn-outline" style={{ color: 'var(--red)' }} onClick={() => excluir(c)}>Excluir</button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
