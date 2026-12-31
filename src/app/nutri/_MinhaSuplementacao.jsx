import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase.js';
import { dataBR } from '../../lib/utils.js';
import { lerDose, mostrarDose, marcasPreenchidas, marcasDiferentes, avisoRevisao } from '../../lib/suplementacao.js';
import { Janela } from './Manipulados.jsx';

const STATUS = { rascunho: ['Rascunho', 'var(--text3)'], ativa: ['Ativa', 'var(--green)'], pausada: ['Pausada', 'var(--orange)'], encerrada: ['Encerrada', 'var(--text3)'] };
const CAMPOS = ['nutriente', 'forma', 'unidade', 'horario', 'modo_uso', 'data_inicio', 'duracao', 'data_revisao', 'para_que_serve', 'observar_rotulo', 'quando_parar', 'justificativa_marca_unica'];
const marcaVazia = () => ({ k: Math.random().toString(36).slice(2), marca: '', produto: '', dose_porcao: '', equivalencia: '' });
const abrir = (p) => ({ ...Object.fromEntries(CAMPOS.map(c => [c, p?.[c] ?? ''])), dose: p?.dose ? mostrarDose(p.dose) : '', marcas: Array.from({ length: Math.max(3, p?.marcas?.length ?? 0) }, (_, i) => ({ ...marcaVazia(), ...p?.marcas?.[i] })) });
const Alerta = ({ children, cor = 'orange' }) => <div role="alert" style={{ background: 'var(--' + cor + '-bg)', color: 'var(--' + cor + ')', borderRadius: 8, padding: '8px 12px', fontSize: 13, margin: '8px 0' }}>{children}</div>;
const duas = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12, marginBottom: 12 };

function Editor({ p, onFechar, onSalvar }) {
  const [f, setF] = useState(() => abrir(p));
  const [erro, setErro] = useState(null);
  const [busy, setBusy] = useState(false);
  const muda = (x) => setF(o => ({ ...o, ...x }));
  const mudaMarca = (k, x) => setF(o => ({ ...o, marcas: o.marcas.map(m => (m.k === k ? { ...m, ...x } : m)) }));
  const c = (k, rotulo, props = {}) => {
    const { linhas, ...resto } = props, P = linhas ? 'textarea' : 'input';
    return <label key={k} style={{ display: 'block' }}><span className="field-label">{rotulo}</span><P className="input-field" value={f[k]} rows={linhas} onChange={e => muda({ [k]: e.target.value })} {...resto} /></label>;
  };
  const dose = f.dose.trim() ? lerDose(f.dose) : null, liberada = p && p.status !== 'rascunho', umaSo = marcasDiferentes(f.marcas) === 1;

  async function salvar() {
    if (!f.nutriente.trim()) return setErro('Preencha o nutriente.');
    if (f.dose.trim() && dose === null) return setErro('Não entendi a dose. Digite só o número, como 1,5 ou 1.000. A unidade vai no campo ao lado.');
    if (f.marcas.some(m => !m.marca.trim() && (m.produto?.trim() || m.dose_porcao?.trim() || m.equivalencia?.trim()))) return setErro('Há uma opção sem o nome da marca.');
    const dados = { ...Object.fromEntries(CAMPOS.map(k => [k, f[k].trim() || null])), dose };
    const marcas = marcasPreenchidas(f.marcas).map(m => ({ marca: m.marca.trim(), produto: m.produto?.trim() || null, dose_porcao: m.dose_porcao?.trim() || null, equivalencia: m.equivalencia?.trim() || null }));
    setErro(null); setBusy(true);
    const e = await onSalvar(dados, marcas);
    setBusy(false);
    if (e) setErro(e);
  }
  return (
    <Janela titulo={p ? 'Editar prescrição' : 'Nova prescrição'} onClose={() => { if (window.confirm('Fechar sem salvar?')) onFechar(); }}>
      {liberada && <Alerta>Esta prescrição já foi liberada. A paciente só vê a mudança depois que você conferir a dose e confirmar.</Alerta>}
      <div style={duas}>{c('nutriente', 'Nutriente')}{c('forma', 'Forma')}</div>
      <div style={duas}>{c('dose', 'Dose (só o número)', { inputMode: 'decimal' })}{c('unidade', 'Unidade')}</div>
      {dose !== null && <div style={{ fontSize: 13, margin: '-4px 0 12px' }}>Entendi: <strong>{mostrarDose(dose, f.unidade.trim())}</strong></div>}
      <div style={duas}>{c('horario', 'Horário')}{c('duracao', 'Duração')}</div>
      <div style={duas}>{c('data_inicio', 'Início', { type: 'date' })}{c('data_revisao', 'Revisão', { type: 'date' })}</div>
      <div style={{ display: 'grid', gap: 12 }}>
        {c('modo_uso', 'Modo de uso', { linhas: 2 })}{c('para_que_serve', 'Para que serve (linguagem simples)', { linhas: 2 })}{c('observar_rotulo', 'O que observar no rótulo', { linhas: 2 })}{c('quando_parar', 'Quando parar e me avisar', { linhas: 2 })}
      </div>
      <div style={{ fontWeight: 600, fontSize: 14, margin: '18px 0 4px' }}>Opções de marca</div>
      <div style={{ fontSize: 13, color: 'var(--text3)' }}>O ideal são 3, de marcas diferentes. A paciente vê em ordem alfabética.</div>
      {f.marcas.map((m, i) => (
        <fieldset key={m.k} style={{ border: '0.5px solid var(--border)', borderRadius: 10, padding: 12, margin: '10px 0 0' }}><legend style={{ fontSize: 12, color: 'var(--text3)', padding: '0 6px' }}>Opção {i + 1}</legend>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8 }}>
            {[['marca', 'Marca'], ['produto', 'Produto'], ['dose_porcao', 'Dose por porção'], ['equivalencia', 'Observação de equivalência']].map(([k, n]) => <label key={k}><span className="field-label">{n}</span><input className="input-field" value={m[k] ?? ''} onChange={e => mudaMarca(m.k, { [k]: e.target.value })} /></label>)}
          </div>
          <button className="btn-outline" style={{ marginTop: 8, padding: '4px 10px', fontSize: 12 }} onClick={() => muda({ marcas: f.marcas.filter(x => x.k !== m.k) })}>Tirar opção {i + 1}</button>
        </fieldset>
      ))}
      <button className="btn-outline" style={{ margin: '10px 0 12px' }} onClick={() => muda({ marcas: [...f.marcas, marcaVazia()] })}><i className="ti ti-plus" aria-hidden="true"></i> Outra opção</button>
      {(umaSo || f.justificativa_marca_unica) && c('justificativa_marca_unica', 'Justificativa para marca única (a paciente lê este texto)', { linhas: 2 })}
      {erro && <Alerta cor="red">{erro}</Alerta>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 14 }}>
        <button className="btn-outline" onClick={onFechar}>Cancelar</button>
        <button className="btn" disabled={busy} onClick={salvar}>{busy ? 'Salvando…' : liberada ? 'Conferir mudança' : 'Salvar rascunho'}</button>
      </div>
    </Janela>
  );
}

/* Resumo para conferir dose e unidade antes de a paciente ver */
function Conferir({ p, antes, paciente, onFechar, onConfirmar }) {
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState(null);
  const marcas = marcasPreenchidas(p.marcas), n = marcasDiferentes(marcas), mudou = antes && (Number(antes.dose) !== Number(p.dose) || antes.unidade !== p.unidade);
  const impede = [!p.dose && 'Falta a dose.', !p.unidade && 'Falta a unidade.', n === 1 && !p.justificativa_marca_unica && 'Com uma só marca, preencha a justificativa para marca única.'].filter(Boolean);
  const avisos = [n < marcas.length && 'Há marcas repetidas.', marcas.length < 2 && (marcas.length ? 'Há só 1 opção de marca.' : 'Nenhuma opção de marca.')].filter(Boolean);
  return (
    <Janela titulo={antes ? 'Conferir a mudança' : 'Conferir antes de liberar'} onClose={onFechar}>
      <div style={{ fontSize: 14 }}>{paciente}</div>
      <div style={{ background: 'var(--bg2)', borderRadius: 10, padding: 16, margin: '10px 0' }}>
        <div style={{ fontSize: 15 }}>{p.nutriente}{p.forma ? ', ' + p.forma : ''}</div>
        <div style={{ fontSize: 28, fontWeight: 700, margin: '4px 0' }}>{mostrarDose(p.dose, p.unidade) || 'Sem dose'}</div>
        {mudou && <div style={{ color: 'var(--orange)', fontSize: 14 }}>Antes: {mostrarDose(antes.dose, antes.unidade)}</div>}
        <div style={{ fontSize: 14, lineHeight: 1.6, marginTop: 6 }}>
          {[['Horário', p.horario], ['Modo de uso', p.modo_uso], ['Início', p.data_inicio && dataBR(p.data_inicio)], ['Duração', p.duracao], ['Revisão', p.data_revisao && dataBR(p.data_revisao)], ['Marcas', marcas.map(m => [m.marca, m.produto, m.dose_porcao].filter(Boolean).join(', ')).join(' / ')]].map(([a, b]) => <div key={a}><strong>{a}:</strong> {b || 'não preenchido'}</div>)}
        </div>
      </div>
      {impede.map(x => <Alerta key={x} cor="red">{x}</Alerta>)}
      {avisos.map(x => <Alerta key={x}>{x} Você pode liberar assim ou voltar e ajustar.</Alerta>)}
      {!impede.length && <label style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 14, margin: '12px 0', cursor: 'pointer' }}><input type="checkbox" style={{ width: 20, height: 20, flex: 'none' }} checked={ok} onChange={e => setOk(e.target.checked)} /> Conferi a dose e a unidade</label>}
      {erro && <Alerta cor="red">{erro}</Alerta>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 14 }}>
        <button className="btn-outline" onClick={onFechar}>Voltar</button>
        <button className="btn" disabled={!ok || !!impede.length || busy} onClick={async () => { setBusy(true); const e = await onConfirmar(); setBusy(false); if (e) setErro(e); }}>{busy ? 'Salvando…' : antes ? 'Atualizar para a paciente' : 'Liberar para a paciente'}</button>
      </div>
    </Janela>
  );
}

export default function MinhaSuplementacao({ pacienteId, pacienteNome }) {
  const [lista, setLista] = useState(null);
  const [erro, setErro] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [editor, setEditor] = useState(null);
  const [conferir, setConferir] = useState(null);
  const [verEncerradas, setVerEncerradas] = useState(false);

  async function carregar() {
    const { data, error } = await supabase.from('suplementacao_prescricoes').select('*, marcas:suplementacao_marcas(*), historico:suplementacao_historico(*)').eq('paciente_id', pacienteId).order('created_at', { ascending: false });
    setErro(error ? error.message : null); setLista(data ?? []);
  }
  useEffect(() => { carregar(); }, [pacienteId]);

  async function gravar(id, dados, marcas) {
    const { error } = await supabase.rpc('suplementacao_salvar', { p_id: id, p_paciente: pacienteId, p_dados: dados, p_marcas: marcas });
    return error ? error.message : null;
  }
  async function salvarEditor(dados, marcas) {
    const p = editor.p;
    if (p && p.status !== 'rascunho') { setConferir({ p: { ...dados, marcas }, antes: p, confirmar: () => gravar(p.id, dados, marcas) }); return null; }
    const e = await gravar(p?.id ?? null, dados, marcas);
    if (!e) { setEditor(null); setAviso('Rascunho salvo. A paciente ainda não vê.'); carregar(); }
    return e;
  }
  async function mudarStatus(p, status) {
    const { data, error } = await supabase.from('suplementacao_prescricoes').update({ status }).eq('id', p.id).select('id');
    return error ? error.message : data?.length ? null : 'Nada foi alterado. Atualize a página.';
  }
  async function acao(p, status, pergunta, texto) {
    if (pergunta && !window.confirm(pergunta)) return;
    const e = await mudarStatus(p, status);
    setErro(e); if (!e) { setAviso(texto); carregar(); }
  }
  async function duplicar(p) {
    const e = await gravar(null, { ...Object.fromEntries(CAMPOS.map(k => [k, p[k]])), dose: p.dose, data_inicio: null, data_revisao: null }, p.marcas);
    setErro(e); if (!e) { setAviso('Cópia criada como rascunho, sem as datas.'); carregar(); }
  }
  async function excluir(p) {
    if (!window.confirm('Excluir o rascunho de "' + p.nutriente + '"?')) return;
    const { error } = await supabase.from('suplementacao_prescricoes').delete().eq('id', p.id);
    setErro(error?.message ?? null); if (!error) { setAviso('Rascunho excluído.'); carregar(); }
  }

  const todas = lista ?? [], ordem = ['rascunho', 'ativa', 'pausada', 'encerrada'], encerradas = todas.filter(p => p.status === 'encerrada').length;
  const vis = todas.filter(p => verEncerradas || p.status !== 'encerrada').sort((a, b) => ordem.indexOf(a.status) - ordem.indexOf(b.status));
  return (
    <>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 }}>
        <div style={{ flex: '1 1 240px' }}><div className="card-title">Minha suplementação</div><div className="card-sub">{pacienteNome.split(' ')[0]} só vê o que você liberar.</div></div>
        <button className="btn" onClick={() => setEditor({})}><i className="ti ti-plus" aria-hidden="true"></i> Nova prescrição</button>
      </div>
      {erro && <Alerta cor="red">{erro}</Alerta>}
      {aviso && <div role="status" style={{ color: 'var(--green)', fontSize: 14, marginBottom: 12 }}>{aviso}</div>}
      {lista === null ? <div className="card empty-card"><div className="empty-sub">Carregando…</div></div> : !vis.length && <div className="card empty-card"><div className="empty-sub">Nenhuma prescrição {encerradas ? 'em andamento' : 'ainda'}.</div></div>}
      {vis.map(p => {
        const rev = avisoRevisao(p), b = (rotulo, onClick, principal) => <button key={rotulo} className={principal ? 'btn' : 'btn-outline'} onClick={onClick}>{rotulo}</button>;
        return (
          <div key={p.id} className="card" style={{ padding: 16 }}>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'baseline' }}>
              <div style={{ flex: 1, minWidth: 180, fontSize: 15, fontWeight: 600 }}>{p.nutriente}{p.forma ? ', ' + p.forma : ''}</div>
              <span style={{ fontSize: 13, fontWeight: 600, color: STATUS[p.status][1] }}>{STATUS[p.status][0]}</span>
            </div>
            <div style={{ fontSize: 14, margin: '4px 0' }}>{[mostrarDose(p.dose, p.unidade) || 'Sem dose', p.horario, p.duracao].filter(Boolean).join(' · ')}</div>
            <div style={{ fontSize: 12, color: 'var(--text3)' }}>{[p.data_inicio && 'Início ' + dataBR(p.data_inicio), p.data_revisao && 'Revisão ' + dataBR(p.data_revisao), p.marcas.length + (p.marcas.length === 1 ? ' opção de marca' : ' opções de marca'), 'Criada em ' + dataBR(p.created_at), 'Atualizada em ' + dataBR(p.updated_at)].filter(Boolean).join(' · ')}</div>
            {rev && <Alerta>{rev}</Alerta>}
            {p.historico.length > 0 && (
              <details style={{ fontSize: 13, marginTop: 8 }}><summary style={{ cursor: 'pointer' }}>Histórico de dose ({p.historico.length}), só você vê</summary>
                <ul style={{ margin: '6px 0 0', paddingLeft: 18, lineHeight: 1.7 }}>{[...p.historico].sort((x, y) => y.alterado_em.localeCompare(x.alterado_em)).map(h => <li key={h.id}>{dataBR(h.alterado_em)}: de {mostrarDose(h.dose_anterior, h.unidade_anterior)} para {mostrarDose(h.dose_nova, h.unidade_nova)}</li>)}</ul>
              </details>
            )}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
              {p.status === 'rascunho' && b('Liberar', () => setConferir({ p, confirmar: () => mudarStatus(p, 'ativa') }), true)}
              {p.status !== 'encerrada' && b('Editar', () => setEditor({ p }))}
              {p.status === 'ativa' && b('Pausar', () => acao(p, 'pausada', null, 'Prescrição pausada. A paciente vê o aviso de pausa.'))}
              {p.status === 'pausada' && b('Retomar', () => acao(p, 'ativa', null, 'Prescrição ativa de novo.'))}
              {['ativa', 'pausada'].includes(p.status) && b('Encerrar', () => acao(p, 'encerrada', 'Encerrar "' + p.nutriente + '"? Ela some para a paciente e não pode ser reaberta, só duplicada.', 'Prescrição encerrada.'))}
              {b('Duplicar', () => duplicar(p))}
              {p.status === 'rascunho' && b('Excluir rascunho', () => excluir(p))}
            </div>
          </div>
        );
      })}
      {encerradas > 0 && <button className="btn-outline" style={{ marginBottom: 16 }} onClick={() => setVerEncerradas(!verEncerradas)}>{verEncerradas ? 'Esconder encerradas' : 'Ver encerradas (' + encerradas + ')'}</button>}
      {editor && <Editor p={editor.p} onFechar={() => setEditor(null)} onSalvar={salvarEditor} />}
      {conferir && <Conferir p={conferir.p} antes={conferir.antes} paciente={pacienteNome} onFechar={() => setConferir(null)} onConfirmar={async () => { const e = await conferir.confirmar(); if (!e) { setAviso(conferir.antes ? 'Mudança publicada para a paciente.' : 'Prescrição liberada.'); setConferir(null); setEditor(null); carregar(); } return e; }} />}
    </>
  );
}

/* Visão geral: revisões a 7 dias ou vencidas */
export function RevisoesSuplementacao() {
  const navigate = useNavigate();
  const [lista, setLista] = useState([]);
  useEffect(() => {
    const limite = new Date(Date.now() + 8 * 86400000).toLocaleDateString('sv-SE');
    supabase.from('suplementacao_prescricoes').select('id, nutriente, status, data_revisao, paciente:pacientes(id, nome)').in('status', ['ativa', 'pausada']).lte('data_revisao', limite).order('data_revisao').then(({ data }) => setLista((data ?? []).filter(avisoRevisao)));
  }, []);
  if (!lista.length) return null;
  return (
    <>
      <div className="section-label" style={{ marginTop: 8 }}>Revisão de suplementação</div>
      <div className="card" style={{ padding: '4px 16px', marginBottom: 18 }}>
        {lista.map(p => <button key={p.id} onClick={() => navigate('/nutri/pacientes/' + p.paciente?.id)} style={{ width: '100%', display: 'flex', gap: 10, flexWrap: 'wrap', padding: '10px 0', border: 'none', background: 'none', textAlign: 'left', cursor: 'pointer', color: 'inherit', fontFamily: 'var(--font-sans)', fontSize: 14 }}><span style={{ flex: '1 1 200px' }}><strong>{p.paciente?.nome}</strong> · {p.nutriente}</span><span style={{ color: 'var(--orange)' }}>{avisoRevisao(p)}</span></button>)}
      </div>
    </>
  );
}
