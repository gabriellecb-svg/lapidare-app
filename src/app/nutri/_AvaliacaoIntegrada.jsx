import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase.js';
import { abrirTimbrado, esc } from '../../lib/timbrado.js';
import { idadeEm, avaliar } from '../../lib/antropometria.js';
import { analisar } from '../../lib/farmacos.js';
import { lerLaudo } from '../../lib/laudos.js';
import { avisoRevisao, mostrarDose } from '../../lib/suplementacao.js';
import { useArea, Campo, tabelaHtml, Erro, Historico, hoje, numeros } from './_clinico.jsx';

const br = (d) => d.split('-').reverse().join('/');
const diaDe = (iso) => new Date(iso).toLocaleDateString('sv-SE');
const f = (n) => Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
const CAMPOS = [['diagnostico', 'Diagnóstico nutricional'], ['prioridades', 'Prioridades de agora'], ['metas', 'Metas combinadas'], ['conduta', 'Conduta'], ['proximo', 'Próximo passo']];
const curto = (t, n = 140) => { const s = String(t ?? '').replace(/[#*]/g, '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n) + '…' : s; };

/* Junta o que já existe na ficha. Não usa IA: só mostra e cruza o que foi registrado */
async function juntar(id, nutriId) {
  const q = (t, c, ordem, n = 1) => supabase.from(t).select(c).eq('paciente_id', id).order(ordem, { ascending: false }).limit(n);
  const [reg, an, co, pl, su, ma, ck, pe] = await Promise.all([
    supabase.from('registros_clinicos').select('id, tipo, titulo, data, dados').eq('paciente_id', id).eq('nutri_id', nutriId).order('data', { ascending: false }).order('created_at', { ascending: false }),
    q('anamneses', 'titulo, data', 'data'), q('consultas', 'data_hora, status', 'data_hora', 50), q('planos', 'publicado_em, validade', 'publicado_em'),
    supabase.from('suplementacao_prescricoes').select('nutriente, dose, unidade, status, data_revisao').eq('paciente_id', id).in('status', ['ativa', 'pausada']),
    q('manipulados_pacientes', 'nome, created_at', 'created_at', 5), supabase.from('checkin_envios').select('nome, respondido_em').eq('paciente_id', id).not('respondido_em', 'is', null).order('respondido_em', { ascending: false }).limit(1), q('peso_registros', 'kg, data, pgc', 'data', 2),
  ]);
  const erro = [reg, an, co, pl, su, ma, ck, pe].find(x => x.error)?.error;
  if (erro) throw erro;
  const R = reg.data, area = (a) => R.find(x => x.dados.area === a), L = [], atencao = [];
  const add = (nome, aba, data, texto) => L.push({ nome, aba, data, texto });
  const ha = (d) => (d ? Math.floor((new Date(hoje() + 'T12:00:00') - new Date(d + 'T12:00:00')) / 86400000) : null);

  const feita = co.data.find(c => c.status === 'realizada'), prox = co.data.filter(c => c.status === 'agendada' && c.data_hora > new Date().toISOString()).at(-1);
  add('Consultas', 'historico', feita && diaDe(feita.data_hora), feita ? 'Última consulta realizada' + (prox ? '. Próxima em ' + br(diaDe(prox.data_hora)) : '') : prox ? 'Próxima em ' + br(diaDe(prox.data_hora)) : '');
  if (!prox) atencao.push('Não há retorno agendado.');
  const ag = area('geral'), a0 = an.data[0], anam = ag && (!a0 || ag.data >= a0.data) ? ['geral', ag.data, ag.titulo + ': ' + curto(ag.dados.texto)] : a0 ? ['anamnese', a0.data, a0.titulo] : ['geral', null, ''];
  add('Anamnese', ...anam);
  if (!anam[1]) atencao.push('Falta a anamnese.');
  if (ck.data[0]) add('Último questionário', 'geral', diaDe(ck.data[0].respondido_em), ck.data[0].nome || 'Respondido');
  const ant = R.find(x => x.tipo === 'antropometria'), pp = pe.data.filter(x => x.kg);
  if (ant) {
    const n = numeros(ant.dados.v), r = avaliar(n, { sexo: ant.dados.sexo, idade: idadeEm(ant.dados.nasc, ant.data), protocolo: ant.dados.protocolo, equacao: ant.dados.equacao }), imc = r.linhas.find(l => l[0] === 'IMC');
    add('Antropometria', 'antropometria', ant.data, [n.peso && f(n.peso) + ' kg', imc && 'IMC ' + imc[1] + (imc[2] ? ' (' + imc[2].toLowerCase() + ')' : ''), r.n.pct && f(r.n.pct) + '% de gordura por dobras'].filter(Boolean).join(', '));
    if (ha(ant.data) > 90) atencao.push('A última antropometria tem ' + ha(ant.data) + ' dias.');
  } else { add('Antropometria', 'antropometria', null, ''); if (!pp.length) atencao.push('Falta a antropometria.'); }
  if (pp[0]) add('Peso acompanhado', 'evolucao', pp[0].data, f(pp[0].kg) + ' kg' + (pp[1] ? ' (antes ' + f(pp[1].kg) + ' kg, em ' + br(pp[1].data) + ')' : ''));
  for (const [k, nome] of [['bio', 'Bioimpedância'], ['cal', 'Calorimetria']]) { const x = R.find(y => y.dados.exame === k); if (x) add(nome, 'energia', x.data, lerLaudo(k, numeros(x.dados.v), { sexo: x.dados.sexo, idade: idadeEm(x.dados.nasc, x.data) }).resumo.join(' ')); }
  const en = R.find(x => x.tipo === 'energia' && !x.dados.exame && !x.dados.area); add('Cálculo energético', 'energia', en?.data, en ? en.titulo : '');
  const ex = R.find(x => x.tipo === 'exames'); if (ex) add('Exames pedidos', 'exames', ex.data, curto(ex.dados.itens.join(', ')));
  const ge = area('gestante'); if (ge) add('Gestação', 'gestante', null, 'Há acompanhamento registrado');
  const supl = su.data.map(x => x.nutriente), fa = area('farmaco');
  if (fa) {
    const r2 = analisar(fa.dados.meds, supl); add('Medicamentos', 'farmaco', fa.data, fa.dados.meds.map(m => m.nome).join(', '));
    for (const x of r2) if (x.cruzados.length) atencao.push(x.nome + ' e ' + x.cruzados.join(', ') + ': confira a interação.');
  } else add('Medicamentos', 'farmaco', null, '');
  add('Plano alimentar', 'plano', pl.data[0] && diaDe(pl.data[0].publicado_em), pl.data[0] ? 'Publicado' + (pl.data[0].validade ? ', válido até ' + br(pl.data[0].validade) : '') : '');
  if (!pl.data[0]) atencao.push('Nenhum plano alimentar publicado.'); else if (pl.data[0].validade && pl.data[0].validade < hoje()) atencao.push('O plano alimentar venceu em ' + br(pl.data[0].validade) + '.');
  if (su.data.length) add('Suplementação', 'suplementacao', null, su.data.map(x => [x.nutriente, mostrarDose(x.dose, x.unidade)].filter(Boolean).join(' ') + (x.status === 'pausada' ? ' (pausada)' : '')).join(', '));
  for (const x of su.data) { const v = avisoRevisao(x); if (v) atencao.push(x.nutriente + ': ' + v.toLowerCase() + '.'); }
  if (ma.data.length) add('Manipulados', 'manipulados', diaDe(ma.data[0].created_at), ma.data.map(x => x.nome).join(', '));
  const pr = R.find(x => x.dados.area === 'prontuario' && !x.dados.anulado); add('Prontuário', 'prontuario', pr?.data, pr ? pr.titulo + ': ' + curto(pr.dados.texto) : '');
  if (feita && (!pr || pr.data < diaDe(feita.data_hora))) atencao.push('A última consulta ainda não tem registro no prontuário.');
  return { linhas: L, atencao };
}

export default function AvaliacaoIntegrada({ paciente, nutriId, onAba }) {
  const [p, setP] = useState(null);
  const [erro, setErro] = useState(null);
  const [aviso, setAviso] = useState(null);
  const novo = () => ({ data: hoje(), t: {} });
  const [d, setD] = useState(novo);
  const reg = useArea('integrada', paciente.id, nutriId);
  useEffect(() => { let vivo = true; juntar(paciente.id, nutriId).then(x => vivo && setP(x), e => vivo && setErro('Não consegui juntar os dados: ' + e.message)); return () => { vivo = false; }; }, [paciente.id, nutriId]);
  const muda = (x) => { setAviso(null); setD(o => ({ ...o, ...x })); };
  const foto = () => d.foto ?? { linhas: p.linhas.filter(l => l.texto), atencao: p.atencao };
  async function salvar() {
    if (!CAMPOS.some(([k]) => d.t[k]?.trim())) return setAviso('Escreva pelo menos um campo da sua avaliação.');
    if (await reg.salvar({ id: d.id, titulo: 'Avaliação integrada', data: d.data || hoje(), dados: { t: d.t, foto: foto() } })) { setD(novo()); setAviso('Avaliação salva, com o retrato dos dados de hoje.'); }
  }
  const pdf = (t, ft, data) => abrirTimbrado({ titulo: 'Avaliação integrada', paciente: paciente.nome, meta: ['<b>Data:</b> ' + br(data)], corpo: '<section class="longa"><h2>Panorama</h2>' + tabelaHtml(ft.linhas.map(l => [l.nome, l.data ? br(l.data) : '', l.texto])) + '</section>' + CAMPOS.filter(([k]) => t[k]?.trim()).map(([k, n]) => '<section><h2>' + n + '</h2><div class="texto">' + esc(t[k]) + '</div></section>').join('') });
  return (
    <>
      <Erro texto={erro ?? reg.erro} />
      <div className="card" style={{ padding: 18 }}>
        <div className="card-title">Avaliação integrada</div>
        <div className="card-sub" style={{ marginBottom: 14 }}>Tudo o que já está na ficha, junto, para você fechar o raciocínio. Só você vê.</div>
        {!p && !erro && <div style={{ fontSize: 14 }}>Juntando os dados…</div>}
        {p?.atencao.length > 0 && <div style={{ background: 'var(--orange-bg)', color: 'var(--orange)', borderRadius: 10, padding: '12px 14px', fontSize: 14, marginBottom: 14 }}><strong>Vale olhar</strong><ul style={{ margin: '6px 0 0', paddingLeft: 18, lineHeight: 1.6 }}>{p.atencao.map(t => <li key={t}>{t}</li>)}</ul></div>}
        {p?.linhas.map(l => (
          <div key={l.nome} style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 12px', alignItems: 'center', borderTop: '0.5px solid var(--border)', padding: '9px 0', fontSize: 14 }}>
            <strong style={{ flex: '0 1 150px' }}>{l.nome}</strong><span style={{ flex: '2 1 240px', minWidth: 0, overflowWrap: 'anywhere', color: l.texto ? undefined : 'var(--text3)' }}>{l.texto || 'Sem registro'}{l.data && <span style={{ color: 'var(--text3)', fontSize: 13 }}> · {br(l.data)}</span>}</span>
            <button className="btn-outline" aria-label={'Abrir ' + l.nome} onClick={() => onAba(l.aba)}>{l.texto ? 'Abrir' : 'Preencher'}</button>
          </div>
        ))}
      </div>
      <div className="card" style={{ padding: 18 }}>
        <div className="card-title" style={{ marginBottom: 12 }}>{d.id ? 'Editar avaliação de ' + br(d.data) : 'Sua avaliação'}</div>
        <div style={{ maxWidth: 200, marginBottom: 12 }}><Campo rotulo="Data" tipo="date" valor={d.data} onMudar={data => muda({ data })} /></div>
        {CAMPOS.map(([k, n]) => <label key={k} style={{ display: 'block', marginBottom: 12 }}><span className="field-label">{n}</span><textarea className="input-field" rows={k === 'proximo' ? 2 : 3} value={d.t[k] ?? ''} onChange={e => muda({ t: { ...d.t, [k]: e.target.value } })} /></label>)}
        {aviso && <div role="status" style={{ fontSize: 14, marginBottom: 10 }}>{aviso}</div>}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><button className="btn" disabled={!p} onClick={salvar}>Salvar avaliação</button><button className="btn-outline" disabled={!p} onClick={() => pdf(d.t, foto(), d.data || hoje())}>Imprimir ou salvar PDF</button>{d.id && <button className="btn-outline" onClick={() => setD(novo())}>Cancelar edição</button>}</div>
      </div>
      <Historico titulo="Avaliações salvas" itens={reg.lista} onExcluir={reg.excluir} onPdf={x => pdf(x.dados.t, x.dados.foto, x.data)} onAbrir={x => { setAviso(null); setD({ id: x.id, data: x.data, ...x.dados }); }} resumo={x => curto(x.dados.t.diagnostico || x.dados.t.conduta || Object.values(x.dados.t)[0], 100)} />
    </>
  );
}
