import { useEffect, useRef, useState } from 'react';
import { supabase } from '../../lib/supabase.js';
import { useSession } from '../../lib/session.jsx';
import { abrirTimbrado, esc } from '../../lib/timbrado.js';
import { formatarResposta } from '../../lib/checkinDefault.js';
import { ORIENTACOES, PRONTUARIO, DOCUMENTOS, ANAMNESES } from '../../lib/modelosTextos.js';
import { limpa } from './_alimentos.jsx';
import { useArea, useModelos, Campo, Erro, hoje } from './_clinico.jsx';

const AREAS = {
  orientacoes: { titulo: 'Orientações nutricionais', sub: 'Escolha um modelo, adapte e gere o PDF no seu timbrado. A paciente não vê esta aba.', novo: 'Nova orientação', um: 'Orientação', modelos: ORIENTACOES, ph: 'Escreva a orientação' },
  prontuario: { titulo: 'Prontuário', sub: 'Registro oficial. Escreva de forma técnica e objetiva. Só você vê.', novo: 'Novo registro', um: 'Registro', modelos: PRONTUARIO, ph: 'Escreva o registro', oficial: true, assina: true },
  geral: { titulo: 'Anamnese geral', sub: 'Texto livre. Para o questionário com perguntas prontas, use a aba Atendimento. Só você vê.', novo: 'Nova anamnese', um: 'Anamnese', modelos: ANAMNESES, ph: 'Escreva a anamnese', importa: true },
  documentos: { titulo: 'Atestados e receituários', sub: 'Atestado, encaminhamento, receituário e relatório no seu timbrado, com linha de assinatura.', novo: 'Novo documento', um: 'Documento', modelos: DOCUMENTOS, ph: 'Escreva o documento', assina: true, campos: true },
};
const br = (d) => d.split('-').reverse().join('/');

/* # título, - lista, **negrito** */
const negrito = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
export function textoHtml(t) {
  let h = '', lista = false, aberto = false;
  const abre = () => { if (!aberto) { h += '<section class="longa">'; aberto = true; } }, fecha = () => { if (lista) { h += '</ul>'; lista = false; } };
  for (const l of String(t ?? '').split('\n')) {
    if (/^# /.test(l)) { fecha(); if (aberto) h += '</section>'; h += '<section class="longa"><h2>' + negrito(l.slice(2)) + '</h2>'; aberto = true; }
    else if (/^- /.test(l)) { abre(); if (!lista) { h += '<ul>'; lista = true; } h += '<li>' + negrito(l.slice(2)) + '</li>'; }
    else { fecha(); if (l.trim()) { abre(); h += '<p>' + negrito(l) + '</p>'; } }
  }
  fecha();
  return h + (aberto ? '</section>' : '');
}

export default function Textos({ area, paciente, nutriId }) {
  const A = AREAS[area], { profile } = useSession();
  const reg = useArea(area, paciente.id, nutriId), mod = useModelos(area, nutriId);
  const [d, setD] = useState(null);
  const [busca, setBusca] = useState('');
  const [cpf, setCpf] = useState('');
  const [aviso, setAviso] = useState(null);
  const [busy, setBusy] = useState(false);
  const [sujo, setSujo] = useState(false);
  const [envios, setEnvios] = useState([]);
  const caixa = useRef(null);
  const muda = (x) => { setAviso(null); setSujo(true); setD(o => ({ ...o, ...x })); };
  const largar = () => !sujo || window.confirm('Há texto que não foi salvo. Descartar?');

  useEffect(() => {
    if (!A.importa) return;
    supabase.from('checkin_envios').select('id, nome, perguntas, respostas, respondido_em').eq('paciente_id', paciente.id).not('respondido_em', 'is', null).order('respondido_em', { ascending: false }).then(({ data }) => setEnvios(data ?? []));
  }, [paciente.id, A.importa]);

  const troca = (t, data) => t.replaceAll('{{nome}}', paciente.nome).replaceAll('{{cpf}}', cpf.trim() || '____________________').replaceAll('{{data}}', br(data)).replaceAll('{{nutri}}', profile?.nome ?? '').replaceAll('{{crn}}', profile?.crn ?? '');
  function abrirNovo(m) {
    if (!largar()) return;
    setAviso(null); setSujo(!!m); setD({ titulo: m?.t ?? '', data: hoje(), texto: m ? troca(m.x, hoje()) : '' });
  }
  function usarModelo(m) {
    if (!d) return abrirNovo(m);
    if (d.texto.trim() && !window.confirm('Juntar este modelo ao fim do texto atual?')) return;
    muda({ titulo: d.titulo || m.t, texto: (d.texto.trim() ? d.texto.trimEnd() + '\n\n' : '') + troca(m.x, d.data || hoje()) });
  }
  function inserir(antes, depois = '') {
    const c = caixa.current, a = c.selectionStart, b = c.selectionEnd, t = d.texto;
    const ini = antes === '**' ? a : t.lastIndexOf('\n', a - 1) + 1, meio = t.slice(ini, b);
    const novo = antes === '**' ? '**' + meio + '**' : (meio ? meio.split('\n').map(l => antes + l).join('\n') : antes) + depois;
    muda({ texto: t.slice(0, ini) + novo + t.slice(b) });
    setTimeout(() => { c.focus(); const p = ini + novo.length - (antes === '**' && !meio ? 2 : 0); c.setSelectionRange(p, p); });
  }
  async function salvar() {
    if (!d.titulo.trim() || !d.texto.trim()) return setAviso('Preencha o nome e o texto.');
    setBusy(true);
    const antigo = d.id && reg.lista.find(x => x.id === d.id), mudou = antigo && (antigo.dados.texto !== d.texto || antigo.titulo !== d.titulo.trim() || antigo.data !== d.data);
    const versoes = A.oficial && antigo ? [...(antigo.dados.versoes ?? []), ...(mudou ? [{ em: new Date().toISOString(), titulo: antigo.titulo, data: antigo.data, texto: antigo.dados.texto }] : [])] : undefined;
    const ok = await reg.salvar({ id: d.id, titulo: d.titulo.trim(), data: d.data || hoje(), dados: { ...antigo?.dados, texto: d.texto, ...(versoes && { versoes }) } });
    setBusy(false);
    if (ok) { setD(null); setSujo(false); setAviso(A.um + (area === 'documentos' || area === 'prontuario' ? ' salvo.' : ' salva.')); }
  }
  async function guardarModelo() {
    if (!d.texto.trim()) return setAviso('Escreva o texto antes de guardar como modelo.');
    const nome = window.prompt('Nome do modelo. Tire do texto o que for só desta paciente.', d.titulo);
    if (nome?.trim() && await mod.salvar({ titulo: nome.trim(), dados: { texto: d.texto.replaceAll(paciente.nome, '{{nome}}').replace(/\d{3}\.?\d{3}\.?\d{3}-?\d{2}(?!\d)/g, '{{cpf}}') } })) setAviso('Modelo guardado.');
  }
  async function anular(x) {
    const motivo = window.prompt('O registro continua no prontuário, marcado como sem efeito. Qual o motivo?');
    if (motivo?.trim()) await reg.salvar({ id: x.id, titulo: x.titulo, data: x.data, dados: { ...x.dados, anulado: { motivo: motivo.trim(), em: new Date().toISOString() } } });
  }
  const assinatura = () => (A.assina ? '<div class="ass"><span>' + esc(profile?.nome) + '<br>Nutricionista' + (profile?.crn ? ' · CRN ' + esc(profile.crn) : '') + '</span></div>' : '');
  const pdf = (x) => abrirTimbrado({ titulo: x.titulo || A.um, paciente: paciente.nome, meta: ['<b>Data:</b> ' + br(x.data)], corpo: textoHtml(x.texto) + assinatura() });
  const pdfTudo = () => abrirTimbrado({ titulo: 'Prontuário', paciente: paciente.nome, meta: ['<b>Emitido em:</b> ' + br(hoje())], corpo: [...reg.lista].reverse().map(x => '<section class="longa"><h2>' + br(x.data) + ' · ' + esc(x.titulo) + '</h2>' + (x.dados.anulado ? '<p><b>Sem efeito.</b> Motivo: ' + esc(x.dados.anulado.motivo) + '</p>' : '') + '</section>' + textoHtml(x.dados.texto)).join('') + assinatura() });
  async function copiar(t) { try { await navigator.clipboard.writeText(t.replace(/^# /gm, '').replace(/\*\*/g, '')); setAviso('Texto copiado.'); } catch { setAviso('Não consegui copiar. Selecione o texto e copie.'); } }
  const importar = (e) => abrirNovo({ t: e.nome || 'Respostas da paciente', x: (e.perguntas ?? []).map(p => '**' + p.pergunta + '**\n' + formatarResposta(p, (e.respostas ?? {})[p.id])).join('\n\n') });

  const q = limpa(busca), acha = (t) => !q || limpa(t).includes(q);
  const meus = mod.lista.filter(m => acha(m.titulo)), prontos = A.modelos.filter(m => acha(m.c + ' ' + m.t));
  const item = { display: 'block', width: '100%', textAlign: 'left', padding: '9px 10px', border: 'none', borderBottom: '0.5px solid var(--border)', background: 'none', cursor: 'pointer', fontSize: 14, fontFamily: 'var(--font-sans)', color: 'inherit' };
  return (
    <>
      <Erro texto={reg.erro ?? mod.erro} />
      <div className="card" style={{ padding: 18 }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginBottom: 14 }}>
          <div style={{ flex: '1 1 260px' }}><div className="card-title">{A.titulo}</div><div className="card-sub">{A.sub}</div></div>
          {!d && <button className="btn" onClick={() => abrirNovo()}><i className="ti ti-plus" aria-hidden="true"></i> {A.novo}</button>}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18 }}>
          <div style={{ flex: '1 1 220px', maxWidth: d ? 320 : 'none', minWidth: 0 }}>
            <input className="input-field" aria-label="Buscar modelo" placeholder="Buscar modelo" value={busca} onChange={e => setBusca(e.target.value)} />
            <div style={{ maxHeight: d ? 420 : 300, overflowY: 'auto', marginTop: 8 }}>
              {envios.length > 0 && <><div className="field-label" style={{ marginTop: 8 }}>Respostas de {paciente.nome.split(' ')[0]}</div>{envios.map(e => <button key={e.id} style={item} onClick={() => importar(e)}>{e.nome || 'Questionário'} · {new Date(e.respondido_em).toLocaleDateString('pt-BR')}</button>)}</>}
              {meus.length > 0 && <><div className="field-label" style={{ marginTop: 8 }}>Seus modelos</div>{meus.map(m => <div key={m.id} style={{ display: 'flex' }}><button style={item} onClick={() => usarModelo({ t: m.titulo, x: m.dados.texto })}>{m.titulo}</button><button className="btn-outline" aria-label={'Excluir modelo ' + m.titulo} onClick={() => mod.excluir(m)}><i className="ti ti-x" aria-hidden="true"></i></button></div>)}</>}
              {prontos.length > 0 && <div className="field-label" style={{ marginTop: 8 }}>Modelos prontos, para você revisar</div>}
              {prontos.map(m => <button key={m.t} style={item} onClick={() => usarModelo(m)}>{m.t}<span style={{ display: 'block', fontSize: 12, color: 'var(--text3)' }}>{m.c}</span></button>)}
              {!meus.length && !prontos.length && <div style={{ fontSize: 13, color: 'var(--text3)', padding: 10 }}>Nenhum modelo com esse nome.</div>}
            </div>
          </div>
          {d && (
            <div style={{ flex: '3 1 360px', minWidth: 0 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
                <Campo rotulo="Nome" valor={d.titulo} onMudar={titulo => muda({ titulo })} inputMode="text" />
                <Campo rotulo="Data" tipo="date" valor={d.data} onMudar={data => muda({ data })} />
                {A.campos && <Campo rotulo="CPF da paciente" valor={cpf} onMudar={x => { setCpf(x); if (x.replace(/\D/g, '').length === 11) setD(o => ({ ...o, texto: o.texto.replace('CPF ____________________', 'CPF ' + x.trim()) })); }} />}
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', margin: '10px 0 6px' }}>
                <button className="btn-outline" onClick={() => inserir('# ')}>Título</button><button className="btn-outline" onClick={() => inserir('- ')}>Lista</button><button className="btn-outline" onClick={() => inserir('**')}><b>Negrito</b></button>
              </div>
              <textarea ref={caixa} className="input-field" aria-label="Texto" rows={18} value={d.texto} placeholder={A.ph} onChange={e => muda({ texto: e.target.value })} style={{ resize: 'vertical', lineHeight: 1.6 }} />
              <div style={{ fontSize: 12, color: 'var(--text3)', margin: '4px 0 12px' }}>No PDF, "# " vira título, "- " vira lista e **assim** vira negrito.</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button className="btn" disabled={busy} onClick={salvar}>{busy ? 'Salvando…' : 'Salvar'}</button>
                <button className="btn-outline" onClick={() => pdf({ ...d, data: d.data || hoje() })}>Imprimir ou salvar PDF</button>
                <button className="btn-outline" onClick={() => copiar(d.texto)}>Copiar texto</button>
                <button className="btn-outline" onClick={guardarModelo}>Guardar como modelo</button>
                <button className="btn-outline" onClick={() => { if (largar()) { setD(null); setSujo(false); } }}>Fechar</button>
              </div>
            </div>
          )}
        </div>
        {aviso && <div role="status" style={{ fontSize: 14, marginTop: 12 }}>{aviso}</div>}
      </div>
      {reg.lista.length > 0 && (
        <div className="card" style={{ padding: 16 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 8 }}><div className="card-title" style={{ flex: 1 }}>Salvos ({reg.lista.length})</div>{A.oficial && <button className="btn-outline" onClick={pdfTudo}>PDF do prontuário completo</button>}</div>
          {reg.lista.map(x => (
            <div key={x.id} style={{ borderTop: '0.5px solid var(--border)', padding: '10px 0' }}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <div style={{ flex: '1 1 220px', minWidth: 0 }}><div style={{ fontSize: 14, fontWeight: 500, textDecoration: x.dados.anulado ? 'line-through' : 'none' }}>{br(x.data)} · {x.titulo}</div><div style={{ fontSize: 12, color: 'var(--text3)', overflowWrap: 'anywhere' }}>{x.dados.anulado ? 'Sem efeito: ' + x.dados.anulado.motivo : x.dados.texto.replace(/[#*]/g, '').replace(/\s+/g, ' ').trim().slice(0, 110)}</div></div>
                {!x.dados.anulado && <button className="btn-outline" onClick={() => { if (!largar()) return; setAviso(null); setSujo(false); setD({ id: x.id, titulo: x.titulo, data: x.data, texto: x.dados.texto }); window.scrollTo(0, 0); }}>Abrir</button>}
                <button className="btn-outline" onClick={() => pdf({ titulo: x.titulo, data: x.data, texto: (x.dados.anulado ? '**Sem efeito.** Motivo: ' + x.dados.anulado.motivo + '\n' : '') + x.dados.texto })}>PDF</button>
                {A.oficial ? !x.dados.anulado && <button className="btn-outline" onClick={() => anular(x)}>Tornar sem efeito</button> : <button className="btn-outline" style={{ color: 'var(--red)' }} onClick={() => reg.excluir(x)}>Excluir</button>}
              </div>
              {x.dados.versoes?.length > 0 && <details style={{ fontSize: 13, marginTop: 6 }}><summary style={{ cursor: 'pointer' }}>Versões anteriores ({x.dados.versoes.length})</summary>{x.dados.versoes.map((v, i) => <div key={i} style={{ whiteSpace: 'pre-wrap', background: 'var(--bg2)', borderRadius: 8, padding: 10, marginTop: 6 }}><b>{v.titulo}</b>, até {new Date(v.em).toLocaleString('pt-BR')}{'\n'}{v.texto}</div>)}</details>}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
