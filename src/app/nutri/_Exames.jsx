import { useState } from 'react';
import { useSession } from '../../lib/session.jsx';
import { abrirTimbrado, esc } from '../../lib/timbrado.js';
import { limpa } from './_alimentos.jsx';
import { useRegistros, semArea, Campo, Erro, Historico, hoje } from './_clinico.jsx';

const EXAMES = {
  'Sangue e ferro': ['Hemograma completo', 'Ferro sérico', 'Ferritina', 'Transferrina', 'Índice de saturação de transferrina', 'Capacidade total de ligação do ferro', 'Receptor solúvel de transferrina', 'Hepcidina', 'Hemossiderina'],
  'Vitaminas e minerais': ['Vitamina A (retinol)', 'Vitamina B12', 'Ácido fólico', 'Vitamina D (25-hidroxivitamina D)', 'Homocisteína', 'Ácido metilmalônico', 'Zinco', 'Selênio', 'Cromo', 'Cálcio total', 'Cálcio iônico', 'Magnésio', 'Fósforo'],
  'Glicose e insulina': ['Glicemia de jejum', 'Glicemia após sobrecarga de glicose', 'Hemoglobina glicada (HbA1c)', 'Insulina', 'Índice HOMA', 'Peptídeo C', 'Frutosamina', 'Lactato'],
  'Gorduras do sangue': ['Colesterol total', 'HDL', 'LDL', 'VLDL', 'Triglicerídeos', 'Apolipoproteína A-1', 'Apolipoproteína B', 'Lipoproteína (a)'],
  'Fígado': ['AST (TGO)', 'ALT (TGP)', 'Gama GT', 'Fosfatase alcalina', 'Bilirrubinas', 'Tempo de protrombina (INR)'],
  'Rins e urina': ['Urina tipo 1', 'Ureia', 'Creatinina', 'Clearance de creatinina', 'Taxa de filtração glomerular estimada', 'Proteinúria de 24 horas', 'Microalbuminúria', 'Cistatina C', 'Ácido úrico', 'Oxalato', 'Citrato'],
  'Eletrólitos e gasometria': ['Sódio', 'Potássio', 'Cloro', 'Hiato aniônico', 'Gasometria arterial'],
  'Tireoide': ['TSH', 'T4 livre', 'T4 total', 'T3', 'Anti-TPO', 'TRAb', 'Tireoglobulina', 'Globulina ligadora de tiroxina (TBG)'],
  'Hormônios': ['Cortisol', 'Testosterona', 'IGF-1'],
  'Ossos': ['Paratormônio (PTH)', 'Calcitonina', 'Fosfatase alcalina óssea'],
  'Proteínas e estado nutricional': ['Proteínas totais', 'Albumina', 'Pré-albumina', 'Proteína transportadora de retinol', 'Eletroforese de proteínas', 'Balanço nitrogenado', 'Índice de creatinina-altura', 'Amônia'],
  'Inflamação': ['Proteína C-reativa (PCR)', 'PCR ultrassensível', 'VHS', 'Alfa-1-glicoproteína ácida', 'Interleucina 1', 'Interleucina 6', 'Fator de necrose tumoral alfa'],
  'Doença celíaca': ['Antitransglutaminase tecidual IgA', 'Antiendomísio IgA', 'Antigliadina IgA'],
  'Reumatologia': ['Fator antinuclear (FAN)', 'Fator reumatoide', 'Anticoagulante lúpico'],
  'Coração e músculo': ['Creatinoquinase (CK)', 'CK-MB', 'Mioglobina', 'Troponina', 'Desidrogenase láctica (LDH)'],
  'Pâncreas': ['Amilase', 'Amilase urinária', 'Relação depuração de amilase/creatinina', 'Lipase'],
  'Pulmão': ['Alfa-1-antitripsina', 'Dímero D'],
};

export default function Exames({ paciente, nutriId }) {
  const { profile } = useSession();
  const [itens, setItens] = useState([]);
  const [obs, setObs] = useState('');
  const [data, setData] = useState(hoje);
  const [busca, setBusca] = useState('');
  const [id, setId] = useState(null);
  const [aviso, setAviso] = useState(null);
  const reg = useRegistros('exames', paciente.id, nutriId);
  const todos = useRegistros('modelo_exames', null, nutriId), mod = { ...todos, lista: semArea(todos.lista) };
  const marcar = (x) => { setAviso(null); setItens(l => (l.includes(x) ? l.filter(y => y !== x) : [...l, x])); };
  const q = limpa(busca), grupos = Object.entries(EXAMES).map(([g, l]) => [g, l.filter(x => limpa(g + ' ' + x).includes(q))]).filter(([, l]) => l.length);
  const existe = Object.values(EXAMES).flat().some(x => limpa(x) === q) || itens.some(x => limpa(x) === q);

  async function salvar() {
    if (!itens.length) return setAviso('Escolha pelo menos um exame.');
    if (await reg.salvar({ id, titulo: itens.length + (itens.length === 1 ? ' exame' : ' exames'), data, dados: { itens, obs } })) { setId(null); setItens([]); setObs(''); setAviso('Pedido salvo.'); }
  }
  async function guardarModelo() {
    const nome = window.prompt('Nome do modelo:');
    if (nome?.trim() && await mod.salvar({ titulo: nome.trim(), dados: { itens } })) setAviso('Modelo guardado.');
  }
  const pdf = (d, dia) => abrirTimbrado({
    titulo: 'Solicitação de exames', paciente: paciente.nome, meta: ['<b>Data:</b> ' + dia.split('-').reverse().join('/')],
    corpo: '<section class="longa"><h2>Solicito os exames abaixo</h2><ul' + (d.itens.length > 14 ? ' style="columns:2;column-gap:10mm"' : '') + '>' + d.itens.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></section>' + (d.obs?.trim() ? '<section><h2>Observações</h2><div class="texto">' + esc(d.obs) + '</div></section>' : '')
      + '<div class="ass"><span>' + esc(profile?.nome) + '<br>Nutricionista' + (profile?.crn ? ' · CRN ' + esc(profile.crn) : '') + '</span></div>',
  });

  return (
    <>
      <Erro texto={reg.erro ?? mod.erro} />
      <div className="card" style={{ padding: 18 }}>
        <div className="card-title">{id ? 'Editar pedido de exames' : 'Novo pedido de exames'}</div>
        <div className="card-sub" style={{ marginBottom: 14 }}>Marque os exames, confira a lista e gere o PDF no seu timbrado.</div>
        {mod.lista.length > 0 && <div style={{ marginBottom: 14 }}><span className="field-label">Seus modelos</span><div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {mod.lista.map(m => <span key={m.id} style={{ display: 'inline-flex' }}><button className="btn-outline" onClick={() => setItens(l => [...new Set([...l, ...m.dados.itens])])}>{m.titulo} ({m.dados.itens.length})</button><button className="btn-outline" aria-label={'Excluir modelo ' + m.titulo} title="Excluir modelo" onClick={() => mod.excluir(m)}><i className="ti ti-x" aria-hidden="true"></i></button></span>)}
        </div></div>}
        <input className="input-field" aria-label="Buscar exame" placeholder="Buscar exame ou grupo: ferritina, tireoide..." value={busca} onChange={e => setBusca(e.target.value)} />
        {q && !existe && <button className="btn-outline" style={{ marginTop: 8 }} onClick={() => { marcar(busca.trim()); setBusca(''); }}><i className="ti ti-plus" aria-hidden="true"></i> Incluir "{busca.trim()}"</button>}
        <div style={{ maxHeight: 420, overflowY: 'auto', margin: '12px 0', border: '0.5px solid var(--border)', borderRadius: 10, padding: '4px 14px' }}>
          {grupos.map(([g, l]) => (
            <fieldset key={g} style={{ border: 'none', padding: '10px 0', margin: 0 }}><legend style={{ fontWeight: 600, fontSize: 13, padding: 0 }}>{g}</legend>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '2px 12px' }}>
                {l.map(x => <label key={x} style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 14, padding: '6px 0', cursor: 'pointer' }}><input type="checkbox" style={{ width: 18, height: 18, flex: 'none' }} checked={itens.includes(x)} onChange={() => marcar(x)} /> {x}</label>)}
              </div>
            </fieldset>
          ))}
          {!grupos.length && <div style={{ padding: 12, fontSize: 13, color: 'var(--text3)' }}>Nenhum exame com esse nome na lista.</div>}
        </div>
        <span className="field-label">No pedido ({itens.length})</span>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', minHeight: 34, marginBottom: 12 }}>
          {itens.map(x => <button key={x} className="btn-outline" style={{ padding: '4px 10px', fontSize: 13 }} aria-label={'Tirar ' + x} onClick={() => marcar(x)}>{x} <i className="ti ti-x" aria-hidden="true"></i></button>)}
          {!itens.length && <span style={{ fontSize: 13, color: 'var(--text3)' }}>Nenhum exame marcado.</span>}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 14 }}>
          <Campo rotulo="Data" tipo="date" valor={data} onMudar={setData} />
          <label style={{ display: 'block' }}><span className="field-label">Observações (preparo, motivo)</span><textarea className="input-field" rows={2} value={obs} onChange={e => setObs(e.target.value)} /></label>
        </div>
        {aviso && <div role="status" style={{ fontSize: 14, marginBottom: 10 }}>{aviso}</div>}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn" onClick={salvar}>Salvar pedido</button>
          <button className="btn-outline" disabled={!itens.length} onClick={() => pdf({ itens, obs }, data)}>Imprimir ou salvar PDF</button>
          <button className="btn-outline" disabled={!itens.length} onClick={guardarModelo}>Guardar como modelo</button>
          {itens.length > 0 && <button className="btn-outline" onClick={() => { setItens([]); setObs(''); setId(null); }}>Limpar</button>}
        </div>
      </div>
      <Historico titulo="Pedidos salvos" itens={reg.lista} onExcluir={reg.excluir} onPdf={x => pdf(x.dados, x.data)} onAbrir={x => { setId(x.id); setItens(x.dados.itens); setObs(x.dados.obs ?? ''); setData(x.data); setAviso(null); window.scrollTo(0, 0); }}
        resumo={x => x.dados.itens.slice(0, 4).join(', ') + (x.dados.itens.length > 4 ? '…' : '')} />
    </>
  );
}
