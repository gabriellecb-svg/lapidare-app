import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase.js';
import { useSession } from '../../lib/session.jsx';
import { dataBR } from '../../lib/utils.js';

const semAcento = (t) => (t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const chave = (t) => semAcento(t).replace(/\s+/g, '');
const mono = { fontFamily: 'ui-monospace, Consolas, monospace', fontSize: 13, lineHeight: 1.6, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' };
const filtrar = (lista, busca, cat) => {
  const q = semAcento(busca);
  return lista.filter(f => (!cat || f.categoria === cat) && (!q || semAcento(f.nome + ' ' + (f.categoria ?? '') + ' ' + f.texto).includes(q)));
};

export function Aviso({ texto }) {
  if (!texto) return null;
  return (
    <div style={{ background: 'var(--orange-bg)', color: 'var(--orange)', borderRadius: 8, padding: '8px 12px', fontSize: 13, margin: '8px 0' }}>
      <strong>Conferir antes de usar:</strong> {texto}
    </div>
  );
}

export function Janela({ titulo, onClose, children }) {
  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(28,23,18,.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
      <div role="dialog" aria-label={titulo} onClick={e => e.stopPropagation()} style={{ background: 'var(--white)', borderRadius: 12, padding: 22, width: 600, maxWidth: '92vw', maxHeight: '92vh', overflowY: 'auto' }}>
        <div style={{ fontFamily: 'var(--font-serif)', fontSize: 19, marginBottom: 14 }}>{titulo}</div>
        {children}
      </div>
    </div>
  );
}

function Editor({ inicial, titulo, categorias, onClose, onSalvar }) {
  const [f, setF] = useState({ nome: '', categoria: '', texto: '', revisar: '', ...inicial });
  const [erro, setErro] = useState(null);
  const [busy, setBusy] = useState(false);
  const campo = (k) => ({ value: f[k] ?? '', onChange: e => setF({ ...f, [k]: e.target.value }) });
  async function salvar() {
    if (!f.nome.trim() || !f.texto.trim()) return setErro('Preencha o nome e a composição.');
    setBusy(true);
    const e = await onSalvar({ nome: f.nome.trim(), categoria: f.categoria?.trim() || null, texto: f.texto.trim(), revisar: f.revisar || null });
    setBusy(false);
    if (e) setErro(e);
  }
  return (
    <Janela titulo={titulo} onClose={onClose}>
      <label className="field" style={{ display: 'block' }}><span className="field-label">Nome</span><input className="input-field" {...campo('nome')} /></label>
      {categorias && (
        <label className="field" style={{ display: 'block' }}><span className="field-label">Objetivo</span>
          <input className="input-field" list="cat-manip" {...campo('categoria')} />
          <datalist id="cat-manip">{categorias.map(c => <option key={c} value={c} />)}</datalist>
        </label>
      )}
      <Aviso texto={f.revisar} />
      <label className="field" style={{ display: 'block' }}><span className="field-label">Composição e modo de uso</span>
        <textarea className="input-field" rows={14} style={{ ...mono, resize: 'vertical' }} {...campo('texto')} />
      </label>
      {f.revisar && categorias && (
        <button className="btn-outline" onClick={() => setF({ ...f, revisar: '' })}>Já conferi, tirar o aviso</button>
      )}
      {erro && <div role="alert" style={{ color: 'var(--red)', fontSize: 13, marginTop: 8 }}>{erro}</div>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 14 }}>
        <button className="btn-outline" onClick={onClose}>Cancelar</button>
        <button className="btn" disabled={busy} onClick={salvar}>{busy ? 'Salvando…' : 'Salvar'}</button>
      </div>
    </Janela>
  );
}

function Importar({ existentes, nutriId, onClose, onPronto }) {
  const [txt, setTxt] = useState('');
  const [erro, setErro] = useState(null);
  const [busy, setBusy] = useState(false);
  async function importar() {
    let lista;
    try { lista = JSON.parse(txt); } catch { return setErro('Não consegui ler essa lista.'); }
    if (!Array.isArray(lista) || !lista.length || lista.some(f => !f?.nome || !f?.texto)) return setErro('Cada fórmula precisa de nome e texto.');
    const ja = new Set(existentes.map(f => chave(f.nome + f.texto)));
    const novas = lista.filter(f => !ja.has(chave(f.nome + f.texto)))
      .map(f => ({ nutri_id: nutriId, nome: String(f.nome), categoria: f.categoria || null, texto: String(f.texto), revisar: f.revisar || null }));
    if (!novas.length) return setErro('Todas essas fórmulas já estão salvas.');
    setBusy(true);
    const { error } = await supabase.from('manipulados').insert(novas);
    setBusy(false);
    if (error) return setErro(error.message);
    onPronto(novas.length);
  }
  return (
    <Janela titulo="Importar fórmulas" onClose={onClose}>
      <div style={{ fontSize: 13, color: 'var(--text3)', marginBottom: 10 }}>Cole a lista em JSON, com nome, categoria e texto. As que já existem são puladas.</div>
      <textarea className="input-field" aria-label="Lista de fórmulas" rows={10} value={txt} onChange={e => setTxt(e.target.value)} />
      {erro && <div role="alert" style={{ color: 'var(--red)', fontSize: 13, marginTop: 8 }}>{erro}</div>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 14 }}>
        <button className="btn-outline" onClick={onClose}>Cancelar</button>
        <button className="btn" disabled={busy || !txt.trim()} onClick={importar}>{busy ? 'Importando…' : 'Importar'}</button>
      </div>
    </Janela>
  );
}

const SEM_TABELA = 'A área de manipulados ainda não foi criada no banco. Rode o arquivo supabase/delta-manipulados.sql no Supabase.';
const msgErro = (e) => (/manipulados/.test(e.message) && /find|exist/.test(e.message) ? SEM_TABELA : e.message);

/* ── Menu Manipulados: todas as fórmulas salvas ── */
export default function Manipulados() {
  const { user } = useSession();
  const [lista, setLista] = useState(null);
  const [erro, setErro] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [busca, setBusca] = useState('');
  const [cat, setCat] = useState('');
  const [soRevisar, setSoRevisar] = useState(false);
  const [aberta, setAberta] = useState(null);
  const [editor, setEditor] = useState(null);
  const [importar, setImportar] = useState(false);

  async function carregar() {
    const { data, error } = await supabase.from('manipulados').select('*').eq('nutri_id', user.id).order('nome');
    if (error) { setErro(msgErro(error)); setLista([]); return; }
    setErro(null); setLista(data);
  }
  useEffect(() => { if (user) carregar(); }, [user]);

  async function salvar(dados) {
    const q = editor.id
      ? supabase.from('manipulados').update({ ...dados, updated_at: new Date().toISOString() }).eq('id', editor.id)
      : supabase.from('manipulados').insert({ ...dados, nutri_id: user.id });
    const { error } = await q;
    if (error) return msgErro(error);
    setEditor(null); setAviso('Fórmula salva.'); carregar();
  }
  async function excluir(f) {
    if (!window.confirm('Excluir a fórmula "' + f.nome + '"? As já prescritas continuam no perfil das pacientes.')) return;
    const { error } = await supabase.from('manipulados').delete().eq('id', f.id);
    if (error) return setErro(error.message);
    setAviso('Fórmula excluída.'); carregar();
  }

  const todas = lista ?? [];
  const cats = [...new Set(todas.map(f => f.categoria).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const nRev = todas.filter(f => f.revisar).length;
  const vis = filtrar(todas, busca, cat).filter(f => !soRevisar || f.revisar);

  return (
    <>
      <div className="page-title">Manipulados</div>
      <div className="page-sub">Suas fórmulas salvas. Para prescrever, abra a paciente e use a aba Manipulados.</div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
        <input className="input-field" style={{ flex: '1 1 220px', width: 'auto' }} aria-label="Buscar fórmula" placeholder="Buscar por nome ou componente" value={busca} onChange={e => setBusca(e.target.value)} />
        <select className="select-field" style={{ flex: '0 1 200px', width: 'auto' }} aria-label="Objetivo" value={cat} onChange={e => setCat(e.target.value)}>
          <option value="">Todos os objetivos</option>
          {cats.map(c => <option key={c}>{c}</option>)}
        </select>
        <button className="btn-outline" onClick={() => setImportar(true)}><i className="ti ti-upload" aria-hidden="true"></i> Importar</button>
        <button className="btn" onClick={() => setEditor({})}><i className="ti ti-plus" aria-hidden="true"></i> Nova fórmula</button>
      </div>
      {nRev > 0 && (
        <button className="btn-outline" aria-pressed={soRevisar} onClick={() => setSoRevisar(!soRevisar)} style={{ marginBottom: 14, color: 'var(--orange)', borderColor: 'var(--orange)' }}>
          <i className="ti ti-alert-triangle" aria-hidden="true"></i> {soRevisar ? 'Mostrar todas' : nRev + (nRev === 1 ? ' fórmula para conferir' : ' fórmulas para conferir')}
        </button>
      )}
      {erro && <div role="alert" style={{ color: 'var(--red)', fontSize: 14, marginBottom: 12 }}>{erro}</div>}
      {aviso && <div role="status" style={{ color: 'var(--green)', fontSize: 14, marginBottom: 12 }}>{aviso}</div>}
      {lista === null ? <div className="card empty-card"><div className="empty-sub">Carregando…</div></div>
        : vis.length === 0 ? <div className="card empty-card"><div className="empty-sub">{todas.length ? 'Nenhuma fórmula com essa busca.' : 'Nenhuma fórmula salva ainda.'}</div></div>
        : (
          <div className="card" style={{ padding: 0 }}>
            {vis.map((f, i) => (
              <div key={f.id} style={{ borderBottom: i === vis.length - 1 ? 'none' : '0.5px solid #f5f0e8', padding: '10px 16px' }}>
                <button aria-expanded={aberta === f.id} onClick={() => setAberta(aberta === f.id ? null : f.id)}
                  style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, border: 'none', background: 'none', textAlign: 'left', cursor: 'pointer', color: 'inherit', fontFamily: 'var(--font-sans)', padding: '4px 0' }}>
                  <span style={{ flex: 1 }}>
                    <span style={{ display: 'block', fontSize: 14, fontWeight: 500 }}>{f.nome}</span>
                    <span style={{ display: 'block', fontSize: 12, color: 'var(--text3)' }}>{f.categoria ?? 'Sem objetivo'}</span>
                  </span>
                  {f.revisar && <i className="ti ti-alert-triangle" style={{ color: 'var(--orange)' }} title="Conferir" aria-label="Conferir"></i>}
                  <i className={'ti ti-chevron-' + (aberta === f.id ? 'up' : 'down')} style={{ color: 'var(--text3)' }} aria-hidden="true"></i>
                </button>
                {aberta === f.id && (
                  <div style={{ padding: '4px 0 8px' }}>
                    <Aviso texto={f.revisar} />
                    <div style={{ ...mono, background: 'var(--bg2)', borderRadius: 8, padding: 14 }}>{f.texto}</div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
                      <button className="btn-outline" onClick={() => setEditor(f)}>Editar</button>
                      <button className="btn-outline" onClick={() => setEditor({ nome: f.nome + ' (cópia)', categoria: f.categoria, texto: f.texto, revisar: f.revisar })}>Duplicar</button>
                      <button className="btn-outline" style={{ color: 'var(--red)' }} onClick={() => excluir(f)}>Excluir</button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      {editor && <Editor inicial={editor} titulo={editor.id ? 'Editar fórmula' : 'Nova fórmula'} categorias={cats} onClose={() => setEditor(null)} onSalvar={salvar} />}
      {importar && <Importar existentes={todas} nutriId={user.id} onClose={() => setImportar(false)} onPronto={n => { setImportar(false); setAviso(n + ' fórmulas importadas.'); carregar(); }} />}
    </>
  );
}

/* ── Impressão: abre a folha pronta para imprimir ou salvar em PDF ── */
function imprimir(itens, paciente, nutri) {
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const w = window.open('', '_blank');
  if (!w) return window.alert('O navegador bloqueou a janela. Permita pop-ups para imprimir.');
  w.document.write('<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Prescrição - ' + esc(paciente) + '</title><style>'
    + 'body{font:15px/1.6 Arial,sans-serif;color:#222;max-width:700px;margin:40px auto;padding:0 24px}h1{font-size:20px;margin:0}h2{font-size:16px;margin:26px 0 6px}pre{font:14px/1.6 Consolas,monospace;white-space:pre-wrap;margin:0}section{break-inside:avoid}.ass{margin-top:80px;text-align:center}.ass span{border-top:1px solid #222;padding:6px 40px 0;display:inline-block}</style></head><body>'
    + '<h1>' + esc(nutri?.nome) + '</h1><div>Nutricionista' + (nutri?.crn ? ' · CRN ' + esc(nutri.crn) : '') + '</div><p><b>Paciente:</b> ' + esc(paciente) + '<br><b>Data:</b> ' + new Date().toLocaleDateString('pt-BR') + '</p>'
    + itens.map(f => '<section><h2>' + esc(f.nome) + '</h2><pre>' + esc(f.texto) + '</pre></section>').join('')
    + '<div class="ass"><span>' + esc(nutri?.nome) + '</span></div></body></html>');
  w.document.close(); w.focus(); setTimeout(() => w.print(), 300);
}

/* ── Aba Manipulados no perfil da paciente ── */
export function ManipuladosPaciente({ pacienteId, nutriId, pacienteNome }) {
  const { profile } = useSession();
  const [salvas, setSalvas] = useState([]);
  const [itens, setItens] = useState(null);
  const [busca, setBusca] = useState('');
  const [marcados, setMarcados] = useState([]);
  const [editor, setEditor] = useState(null);
  const [erro, setErro] = useState(null);

  async function carregar() {
    const [a, b] = await Promise.all([
      supabase.from('manipulados').select('*').eq('nutri_id', nutriId).order('nome'),
      supabase.from('manipulados_pacientes').select('*').eq('paciente_id', pacienteId).order('created_at', { ascending: false }),
    ]);
    const e = a.error ?? b.error;
    setErro(e ? msgErro(e) : null);
    setSalvas(a.data ?? []); setItens(b.data ?? []);
  }
  useEffect(() => { carregar(); }, [pacienteId, nutriId]);

  async function salvar({ nome, texto }) {
    const { error } = editor.id
      ? await supabase.from('manipulados_pacientes').update({ nome, texto }).eq('id', editor.id)
      : await supabase.from('manipulados_pacientes').insert({ nome, texto, nutri_id: nutriId, paciente_id: pacienteId });
    if (error) return msgErro(error);
    setEditor(null); setBusca(''); carregar();
  }
  async function remover(f) {
    if (!window.confirm('Remover "' + f.nome + '" de ' + pacienteNome + '?')) return;
    const { error } = await supabase.from('manipulados_pacientes').delete().eq('id', f.id);
    if (error) return setErro(error.message);
    setMarcados(marcados.filter(x => x !== f.id)); carregar();
  }

  const achadas = busca.trim() ? filtrar(salvas, busca) : [];
  const lista = itens ?? [];
  const escolhidos = lista.filter(f => marcados.includes(f.id));

  return (
    <>
      {erro && <div role="alert" style={{ color: 'var(--red)', fontSize: 14, marginBottom: 12 }}>{erro}</div>}
      <div className="card">
        <div className="card-header"><div>
          <div className="card-title">Colocar manipulado</div>
          <div className="card-sub">Busque nas suas {salvas.length} fórmulas, ajuste para {pacienteNome.split(' ')[0]} e salve.</div>
        </div></div>
        <div className="card-body">
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input className="input-field" style={{ flex: '1 1 220px', width: 'auto' }} aria-label="Buscar fórmula" placeholder="Nome, objetivo ou componente" value={busca} onChange={e => setBusca(e.target.value)} />
            <button className="btn-outline" onClick={() => setEditor({})}>Escrever do zero</button>
          </div>
          {busca.trim() && achadas.length === 0 && <div style={{ fontSize: 13, color: 'var(--text3)', marginTop: 10 }}>Nenhuma fórmula com essa busca.</div>}
          {achadas.slice(0, 10).map(f => (
            <div key={f.id} style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 10 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 500 }}>{f.nome} {f.revisar && <i className="ti ti-alert-triangle" style={{ color: 'var(--orange)' }} aria-label="Conferir"></i>}</div>
                <div style={{ fontSize: 12, color: 'var(--text3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.texto.replace(/\s*\n+\s*/g, ', ')}</div>
              </div>
              <button className="btn" onClick={() => setEditor({ nome: f.nome, texto: f.texto, revisar: f.revisar })}>Colocar</button>
            </div>
          ))}
          {achadas.length > 10 && <div style={{ fontSize: 12, color: 'var(--text3)', marginTop: 10 }}>Mais {achadas.length - 10}. Continue digitando para achar.</div>}
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', margin: '20px 0 10px' }}>
        <div style={{ flex: 1, fontSize: 15, fontWeight: 600 }}>Manipulados de {pacienteNome.split(' ')[0]} ({lista.length})</div>
        {lista.length > 0 && (
          <button className="btn" disabled={!escolhidos.length} onClick={() => imprimir(escolhidos, pacienteNome, profile)}>
            <i className="ti ti-printer" aria-hidden="true"></i> {escolhidos.length ? 'Imprimir ou salvar PDF (' + escolhidos.length + ')' : 'Marque para imprimir'}
          </button>
        )}
      </div>
      {itens !== null && lista.length === 0 && <div className="card empty-card"><div className="empty-sub">Nenhum manipulado para esta paciente ainda.</div></div>}
      {lista.map(f => (
        <div key={f.id} className="card" style={{ padding: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
            <label style={{ flex: 1, minWidth: 180, display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
              <input type="checkbox" style={{ width: 18, height: 18, flex: 'none' }} checked={marcados.includes(f.id)}
                onChange={() => setMarcados(marcados.includes(f.id) ? marcados.filter(x => x !== f.id) : [...marcados, f.id])} />
              <span><span style={{ display: 'block', fontSize: 14, fontWeight: 600 }}>{f.nome}</span><span style={{ fontSize: 12, color: 'var(--text3)' }}>{dataBR(f.created_at)}</span></span>
            </label>
            <button className="btn-outline" onClick={() => setEditor(f)}>Editar</button>
            <button className="btn-outline" style={{ color: 'var(--red)' }} onClick={() => remover(f)}>Remover</button>
          </div>
          <div style={mono}>{f.texto}</div>
        </div>
      ))}
      {editor && <Editor inicial={editor} titulo={editor.id ? 'Editar manipulado' : 'Manipulado para ' + pacienteNome} onClose={() => setEditor(null)} onSalvar={salvar} />}
    </>
  );
}
