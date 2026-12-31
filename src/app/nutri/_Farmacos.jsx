import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase.js';
import { abrirTimbrado, esc } from '../../lib/timbrado.js';
import { analisar } from '../../lib/farmacos.js';
import { useArea, Campo, Erro, Historico, hoje } from './_clinico.jsx';

const vazio = () => ({ k: Math.random().toString(36).slice(2), nome: '', dose: '', posologia: '', fim: '' });
const br = (d) => d.split('-').reverse().join('/');
const PARTES = [['nutrientes', 'Nutrientes e estado nutricional'], ['alimentos', 'Alimentos e suplementos'], ['conduta', 'O que acompanhar ou orientar']];

export default function Farmacos({ paciente, nutriId }) {
  const novo = () => ({ titulo: 'Análise fármaco-nutriente', data: hoje(), meds: [vazio()], obs: '', parecer: '', sup: null });
  const [d, setD] = useState(novo);
  const [supl, setSupl] = useState([]);
  const [aviso, setAviso] = useState(null);
  const reg = useArea('farmaco', paciente.id, nutriId);
  const muda = (x) => { setAviso(null); setD(o => ({ ...o, ...x })); };
  const mudaMed = (k, x) => muda({ meds: d.meds.map(m => (m.k === k ? { ...m, ...x } : m)) });
  useEffect(() => { supabase.from('suplementacao_prescricoes').select('nutriente').eq('paciente_id', paciente.id).in('status', ['ativa', 'pausada']).then(({ data }) => setSupl((data ?? []).map(x => x.nutriente))); }, [paciente.id]);
  const ler = (x) => analisar(x.meds, x.sup ?? supl), r = ler(d), preenchidos = d.meds.filter(m => m.nome.trim());

  async function salvar() {
    if (!preenchidos.length) return setAviso('Escreva pelo menos um medicamento.');
    if (await reg.salvar({ id: d.id, titulo: d.titulo.trim() || 'Análise fármaco-nutriente', data: d.data || hoje(), dados: { meds: preenchidos, obs: d.obs, parecer: d.parecer, sup: supl } })) { setD(novo()); setAviso('Análise salva.'); }
  }
  const pdf = (x) => abrirTimbrado({
    titulo: x.titulo, paciente: paciente.nome, meta: ['<b>Data:</b> ' + br(x.data)],
    corpo: '<section class="longa"><h2>Medicamentos em uso</h2><ul>' + x.meds.filter(m => m.nome.trim()).map(m => '<li>' + esc([m.nome, m.dose, m.posologia, m.fim && 'até ' + br(m.fim)].filter(Boolean).join(', ')) + '</li>').join('') + '</ul></section>'
      + ler(x).filter(a => a.achados.length).map(a => '<section class="longa"><h2>' + esc(a.nome) + '</h2>' + a.achados.map(f => PARTES.filter(([k]) => f[k]).map(([k, n]) => '<p><b>' + n + ':</b> ' + esc(f[k]) + '</p>').join('')).join('') + (a.cruzados.length ? '<p><b>Conferir com o que está prescrito:</b> ' + esc(a.cruzados.join(', ')) + '</p>' : '') + '</section>').join('')
      + [['Observações', x.obs], ['Conduta nutricional', x.parecer]].filter(y => y[1]?.trim()).map(([a, b]) => '<section><h2>' + a + '</h2><div class="texto">' + esc(b) + '</div></section>').join('')
      + '<p><small>Não mude nem pare nenhum medicamento sem falar com quem prescreveu.</small></p>',
  });
  return (
    <>
      <Erro texto={reg.erro} />
      <div className="card" style={{ padding: 18 }}>
        <div className="card-title">Interação fármaco-nutriente</div>
        <div className="card-sub" style={{ marginBottom: 14 }}>Digite os medicamentos em uso, pelo nome genérico ou de marca. A leitura aparece na hora. Só você vê.</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}><Campo rotulo="Título" valor={d.titulo} onMudar={titulo => muda({ titulo })} inputMode="text" /><Campo rotulo="Data" tipo="date" valor={d.data} onMudar={data => muda({ data })} /></div>
        {d.meds.map((m, i) => (
          <fieldset key={m.k} style={{ border: '0.5px solid var(--border)', borderRadius: 10, padding: 12, margin: '12px 0 0' }}><legend style={{ fontSize: 12, color: 'var(--text3)', padding: '0 6px' }}>Medicamento {i + 1}</legend>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10 }}><Campo rotulo="Nome" inputMode="text" valor={m.nome} onMudar={nome => mudaMed(m.k, { nome })} /><Campo rotulo="Dosagem" inputMode="text" valor={m.dose} onMudar={dose => mudaMed(m.k, { dose })} /><Campo rotulo="Posologia" inputMode="text" valor={m.posologia} onMudar={posologia => mudaMed(m.k, { posologia })} /><Campo rotulo="Usa até" tipo="date" valor={m.fim} onMudar={fim => mudaMed(m.k, { fim })} /></div>
            {d.meds.length > 1 && <button className="btn-outline" style={{ marginTop: 8 }} onClick={() => muda({ meds: d.meds.filter(x => x.k !== m.k) })}>Tirar medicamento {i + 1}</button>}
          </fieldset>
        ))}
        <button className="btn-outline" style={{ margin: '10px 0 14px' }} onClick={() => muda({ meds: [...d.meds, vazio()] })}><i className="ti ti-plus" aria-hidden="true"></i> Adicionar medicamento</button>
        {r.length > 0 && (
          <div style={{ background: 'var(--bg2)', borderRadius: 10, padding: 16, marginBottom: 14, fontSize: 14, lineHeight: 1.55 }}>
            <div style={{ fontWeight: 600, fontSize: 15 }}>Leitura</div>
            {r.map((a, i) => (
              <div key={i} style={{ borderTop: '0.5px solid var(--border)', paddingTop: 10, marginTop: 10 }}>
                <strong>{a.nome}</strong>
                {!a.achados.length && <div>Não está na base do app. Isso não quer dizer que não interage: confira a bula.</div>}
                {a.achados.map(f => <div key={f.nome}><div style={{ fontSize: 12, color: 'var(--text3)' }}>{f.nome}</div>{PARTES.filter(([k]) => f[k]).map(([k, n]) => <div key={k} style={{ marginTop: 4 }}><b>{n}:</b> {f[k]}</div>)}</div>)}
                {a.cruzados.length > 0 && <div role="alert" style={{ background: 'var(--orange-bg)', color: 'var(--orange)', borderRadius: 8, padding: '8px 12px', marginTop: 8 }}>Conferir com o que está na Suplementação: {a.cruzados.join(', ')}.</div>}
              </div>
            ))}
            <div style={{ fontSize: 12, color: 'var(--text3)', marginTop: 12 }}>Base com as interações mais comuns. Ela não cobre tudo nem substitui a bula, o médico ou o farmacêutico.</div>
          </div>
        )}
        <label style={{ display: 'block', marginBottom: 12 }}><span className="field-label">Observações</span><textarea className="input-field" rows={2} value={d.obs} onChange={e => muda({ obs: e.target.value })} /></label>
        <label style={{ display: 'block', marginBottom: 14 }}><span className="field-label">Sua conduta nutricional</span><textarea className="input-field" rows={3} value={d.parecer} onChange={e => muda({ parecer: e.target.value })} /></label>
        {aviso && <div role="status" style={{ fontSize: 14, marginBottom: 10 }}>{aviso}</div>}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><button className="btn" onClick={salvar}>Salvar análise</button><button className="btn-outline" disabled={!preenchidos.length} onClick={() => pdf({ ...d, data: d.data || hoje() })}>Imprimir ou salvar PDF</button>{(d.id || preenchidos.length > 0) && <button className="btn-outline" onClick={() => { if (window.confirm('Limpar os campos? O que não foi salvo se perde.')) setD(novo()); }}>Limpar</button>}</div>
      </div>
      <Historico titulo="Análises salvas" itens={reg.lista} onExcluir={reg.excluir} onPdf={x => pdf({ ...x.dados, titulo: x.titulo, data: x.data })} onAbrir={x => { setAviso(null); setD({ ...x.dados, sup: null, id: x.id, titulo: x.titulo, data: x.data, meds: x.dados.meds.map(m => ({ ...vazio(), ...m })) }); window.scrollTo(0, 0); }} resumo={x => x.dados.meds.map(m => m.nome).join(', ')} />
    </>
  );
}
