import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase.js';
import { useSession } from '../../lib/session.jsx';
import { abrirTimbrado, esc } from '../../lib/timbrado.js';
import { gerarParcelas, statusParcela, labelFormaPgto, FORMAS_PGTO_LIST } from '../../lib/utils.js';
import { lerValor, porExtenso, cpfOk } from '../../lib/recibo.js';
import { useArea, Campo, Escolha, Tabela, Erro, hoje, grade } from './_clinico.jsx';

const br = (d) => d.split('-').reverse().join('/');
const brl = (n) => Number(n).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const SIT = { pago: ['Pago', 'var(--green)'], pendente: ['A receber', 'var(--text3)'], atrasado: ['Atrasado', 'var(--red)'] };

export default function FinanceiroPaciente({ paciente, nutriId }) {
  const { profile } = useSession();
  const [vendas, setVendas] = useState(null);
  const [servicos, setServicos] = useState([]);
  const [erro, setErro] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [d, setD] = useState(null);
  const [rec, setRec] = useState(null);
  const [busy, setBusy] = useState(false);
  const recibos = useArea('recibo', paciente.id, nutriId);
  const muda = (x) => { setAviso(null); setD(o => ({ ...o, ...x })); }, mudaRec = (x) => { setAviso(null); setRec(o => ({ ...o, ...x })); };
  async function carregar() {
    const { data, error } = await supabase.from('vendas').select('*, parcelas(*)').eq('paciente_id', paciente.id).eq('nutri_id', nutriId).order('data_venda', { ascending: false });
    setErro(error?.message ?? null); setVendas(data ?? []);
  }
  useEffect(() => { carregar(); supabase.from('servicos').select('id, nome, ticket').eq('nutri_id', nutriId).eq('ativo', true).order('nome').then(({ data }) => setServicos(data ?? [])); }, [paciente.id, nutriId]);

  const todas = (vendas ?? []).flatMap(v => v.parcelas ?? []), soma = (s) => todas.filter(p => statusParcela(p) === s).reduce((t, p) => t + Number(p.valor), 0);
  const novo = () => { setAviso(null); setRec(null); setD({ servico_id: '', servico: '', valor: '', data: hoje(), forma: 'pix', n: 2, dia: 15, pago: true, obs: '' }); };
  const valor = d ? lerValor(d.valor) : 0, varias = d && ['parcelado', 'asaas'].includes(d.forma);
  const previa = d && valor && d.data ? gerarParcelas({ forma_pgto: d.forma, valor_total: valor, data_venda: d.data, n_parcelas: d.n, dia_venc: d.dia }) : [];
  async function salvar() {
    if (!d.servico.trim() || !valor || !d.data) return setAviso('Preencha serviço, valor e data.');
    setBusy(true);
    const { data: v, error } = await supabase.from('vendas').insert({ nutri_id: nutriId, paciente_id: paciente.id, servico_id: d.servico_id || null, servico: d.servico.trim(), valor_total: valor, forma_pgto: d.forma, data_venda: d.data, obs: d.obs.trim() || null }).select('id').single();
    let e = error;
    if (!e) {
      const quita = d.pago && !varias;
      ({ error: e } = await supabase.from('parcelas').insert(previa.map(p => ({ ...p, venda_id: v.id, nutri_id: nutriId, status: quita ? 'pago' : 'pendente', data_pgto: quita ? d.data : null }))));
      if (e) await supabase.from('vendas').delete().eq('id', v.id);
    }
    setBusy(false);
    if (e) return setErro('Não consegui salvar: ' + e.message);
    setD(null); setAviso('Lançamento salvo. Ele também aparece no Financeiro geral.'); carregar();
  }
  async function pagar(p, pago) {
    const { error } = await supabase.from('parcelas').update({ status: pago ? 'pago' : 'pendente', data_pgto: pago ? hoje() : null }).eq('id', p.id);
    if (error) setErro(error.message); else carregar();
  }
  async function excluir(v) {
    if (!window.confirm('Excluir "' + v.servico + '" de ' + brl(v.valor_total) + ' e todas as parcelas? Some também do Financeiro geral.')) return;
    const { error } = await supabase.from('vendas').delete().eq('id', v.id);
    if (error) setErro(error.message); else carregar();
  }
  const abrirRecibo = (v, p) => { setAviso(null); setD(null); const ult = recibos.lista[0]?.dados; setRec({ pagador: ult?.pagador ?? paciente.nome, cpf: ult?.cpf ?? '', valor: p ? String(p.valor).replace('.', ',') : '', data: p?.data_pgto ?? hoje(), referente: v ? v.servico + ((v.parcelas?.length ?? 0) > 1 ? ', parcela ' + p.numero + ' de ' + v.parcelas.length : '') : 'consulta de nutrição', forma: v ? labelFormaPgto(v.forma_pgto) : 'Pix' }); window.scrollTo(0, 0); };
  async function emitir() {
    const n = lerValor(rec.valor);
    if (!rec.pagador.trim() || !n || !rec.data || !rec.referente.trim()) return setAviso('Preencha quem pagou, valor, data e a que se refere.');
    if (rec.cpf.trim() && !cpfOk(rec.cpf)) return setAviso('O CPF não confere. Corrija ou deixe em branco.');
    setBusy(true);
    const { data: ult, error } = await supabase.from('registros_clinicos').select('dados').eq('nutri_id', nutriId).eq('dados->>area', 'recibo').order('created_at', { ascending: false }).limit(1);
    if (error) { setBusy(false); return setErro(error.message); }
    const dados = { ...rec, valor: n, numero: (ult?.[0]?.dados.numero ?? 0) + 1 };
    const ok = await recibos.salvar({ titulo: 'Recibo nº ' + dados.numero, data: rec.data, dados });
    setBusy(false);
    if (ok) { setRec(null); setAviso('Recibo nº ' + dados.numero + ' salvo. Use o botão PDF na lista para imprimir ou enviar.'); }
  }
  const pdf = (x) => abrirTimbrado({
    titulo: 'Recibo nº ' + x.numero, meta: ['<b>Valor:</b> ' + esc(brl(x.valor))],
    corpo: '<section><p>Recebi de <b>' + esc(x.pagador) + '</b>' + (x.cpf?.trim() ? ', CPF ' + esc(x.cpf) : '') + ', a quantia de <b>' + esc(brl(x.valor)) + '</b> (' + esc(porExtenso(x.valor)) + '), referente a ' + esc(x.referente) + (x.pagador.trim() !== paciente.nome ? ', prestado a ' + esc(paciente.nome) : '') + '.</p><p>Forma de pagamento: ' + esc(x.forma) + '.</p><p>Data do pagamento: ' + br(x.data) + '.</p></section><div class="ass"><span>' + esc(profile?.nome) + '<br>Nutricionista' + (profile?.crn ? ' · CRN ' + esc(profile.crn) : '') + '</span></div>',
  });
  return (
    <>
      <Erro texto={erro ?? recibos.erro} />
      <div className="card" style={{ padding: 18 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 14 }}><div style={{ flex: '1 1 240px' }}><div className="card-title">Recibos e financeiro</div><div className="card-sub">Usa os mesmos lançamentos do Financeiro geral. A paciente não vê.</div></div><button className="btn" onClick={novo}>Novo lançamento</button><button className="btn-outline" onClick={() => abrirRecibo()}>Recibo avulso</button></div>
        {d && (
          <div style={{ background: 'var(--bg2)', borderRadius: 10, padding: 14, marginBottom: 14 }}>
            <div style={grade}>
              {servicos.length > 0 && <Escolha rotulo="Serviço cadastrado" valor={d.servico_id} onMudar={id => { const s = servicos.find(x => x.id === id); muda({ servico_id: id, ...(s && { servico: s.nome, valor: String(s.ticket).replace('.', ',') }) }); }} opcoes={[['', 'Outro'], ...servicos.map(s => [s.id, s.nome])]} />}
              <Campo rotulo="Nome do lançamento" inputMode="text" valor={d.servico} onMudar={servico => muda({ servico })} /><Campo rotulo="Valor (R$)" valor={d.valor} onMudar={valor => muda({ valor })} /><Campo rotulo="Data" tipo="date" valor={d.data} onMudar={data => muda({ data })} />
              <Escolha rotulo="Forma de pagamento" valor={d.forma} onMudar={forma => muda({ forma })} opcoes={FORMAS_PGTO_LIST.map(x => [x.id, x.label])} />
              {varias && <Escolha rotulo="Parcelas" valor={d.n} onMudar={n => muda({ n: Number(n) })} opcoes={Array.from({ length: 11 }, (_, i) => [i + 2, (i + 2) + ' vezes'])} />}{d.forma === 'asaas' && <Campo rotulo="Dia do vencimento" valor={d.dia} onMudar={dia => muda({ dia })} />}
            </div>
            {!varias && <label style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 14, margin: '12px 0' }}><input type="checkbox" style={{ width: 20, height: 20, flex: 'none' }} checked={d.pago} onChange={e => muda({ pago: e.target.checked })} /> Já foi pago</label>}
            <label style={{ display: 'block', margin: '12px 0' }}><span className="field-label">Observação</span><input className="input-field" value={d.obs} onChange={e => muda({ obs: e.target.value })} /></label>
            {previa.length > 0 && <div style={{ fontSize: 13, marginBottom: 12 }}>Entendi: <strong>{brl(valor)}</strong>{previa.length > 1 && ' em ' + previa.map(p => brl(p.valor) + ' (' + br(p.vencimento) + ')').join(', ')}</div>}
            <div style={{ display: 'flex', gap: 8 }}><button className="btn" disabled={busy} onClick={salvar}>Salvar lançamento</button><button className="btn-outline" onClick={() => setD(null)}>Cancelar</button></div>
          </div>
        )}
        {rec && (
          <div style={{ background: 'var(--bg2)', borderRadius: 10, padding: 14, marginBottom: 14 }}>
            <div style={{ fontWeight: 600, marginBottom: 10 }}>Novo recibo</div>
            <div style={grade}><Campo rotulo="Quem pagou" inputMode="text" valor={rec.pagador} onMudar={pagador => mudaRec({ pagador })} /><Campo rotulo="CPF de quem pagou" valor={rec.cpf} onMudar={cpf => mudaRec({ cpf })} /><Campo rotulo="Valor (R$)" valor={rec.valor} onMudar={valor => mudaRec({ valor })} /><Campo rotulo="Data do pagamento" tipo="date" valor={rec.data} onMudar={data => mudaRec({ data })} /><Campo rotulo="Referente a" inputMode="text" valor={rec.referente} onMudar={referente => mudaRec({ referente })} /><Campo rotulo="Forma de pagamento" inputMode="text" valor={rec.forma} onMudar={forma => mudaRec({ forma })} /></div>
            {lerValor(rec.valor) > 0 && <div style={{ fontSize: 13, margin: '10px 0' }}>{brl(lerValor(rec.valor))}: {porExtenso(lerValor(rec.valor))}</div>}
            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}><button className="btn" disabled={busy} onClick={emitir}>Salvar recibo</button><button className="btn-outline" onClick={() => setRec(null)}>Cancelar</button></div>
          </div>
        )}
        {aviso && <div role="status" style={{ fontSize: 14, marginBottom: 10 }}>{aviso}</div>}
        {vendas && <Tabela linhas={[['Recebido', brl(soma('pago'))], ['A receber', brl(soma('pendente'))], soma('atrasado') > 0 && ['Atrasado', brl(soma('atrasado'))]].filter(Boolean)} />}
      </div>
      {vendas === null ? <div className="card empty-card"><div className="empty-sub">Carregando…</div></div> : vendas.length === 0 ? <div className="card empty-card"><div className="empty-sub">Nenhum lançamento desta paciente.</div></div> : vendas.map(v => (
        <div key={v.id} className="card" style={{ padding: 16 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}><div style={{ flex: '1 1 220px' }}><div style={{ fontSize: 15, fontWeight: 600 }}>{v.servico}</div><div style={{ fontSize: 13, color: 'var(--text3)' }}>{[br(v.data_venda), brl(v.valor_total), labelFormaPgto(v.forma_pgto), v.obs].filter(Boolean).join(' · ')}</div></div><button className="btn-outline" style={{ color: 'var(--red)' }} onClick={() => excluir(v)}>Excluir</button></div>
          {[...(v.parcelas ?? [])].sort((a, b) => a.numero - b.numero).map(p => { const s = statusParcela(p); return (
            <div key={p.id} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', borderTop: '0.5px solid var(--border)', padding: '8px 0', marginTop: 8, fontSize: 14 }}>
              <span style={{ flex: '1 1 200px' }}>{v.parcelas.length > 1 ? 'Parcela ' + p.numero + ': ' : ''}{brl(p.valor)} <span style={{ color: SIT[s][1], fontWeight: 600 }}>{SIT[s][0]}</span> <span style={{ color: 'var(--text3)', fontSize: 13 }}>{s === 'pago' && p.data_pgto ? 'em ' + br(p.data_pgto) : 'vence em ' + br(p.vencimento)}</span></span>
              {s === 'pago' ? <><button className="btn-outline" onClick={() => abrirRecibo(v, p)}>Fazer recibo</button><button className="btn-outline" onClick={() => pagar(p, false)}>Desfazer pagamento</button></> : <button className="btn-outline" onClick={() => pagar(p, true)}>Marcar como pago hoje</button>}
            </div>); })}
        </div>
      ))}
      <Recibos itens={recibos.lista} onPdf={x => pdf(x.dados)} onExcluir={recibos.excluir} />
    </>
  );
}
const Recibos = ({ itens, onPdf, onExcluir }) => itens.length > 0 && (
  <div className="card" style={{ padding: 16 }}><div className="card-title" style={{ marginBottom: 8 }}>Recibos emitidos</div>
    {itens.map(x => <div key={x.id} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', borderTop: '0.5px solid var(--border)', padding: '10px 0' }}><div style={{ flex: '1 1 220px' }}><div style={{ fontSize: 14, fontWeight: 500 }}>{x.titulo} · {brl(x.dados.valor)}</div><div style={{ fontSize: 13, color: 'var(--text3)' }}>{br(x.data)} · {x.dados.pagador} · {x.dados.referente}</div></div><button className="btn-outline" onClick={() => onPdf(x)}>PDF</button><button className="btn-outline" style={{ color: 'var(--red)' }} onClick={() => onExcluir(x)}>Excluir</button></div>)}
  </div>
);
