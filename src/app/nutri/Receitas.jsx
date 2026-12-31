import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase.js';
import { useSession } from '../../lib/session.jsx';
import { Aviso, Janela } from './Manipulados.jsx';
import { BuscaAlimento, SeletorMedida, CAMPOS, limpa, num, r1, br, mini, comMedida, linhaIngrediente, esquecerMeus } from './_alimentos.jsx';

const novoId = () => Math.random().toString(36).slice(2);
const numerar = (o) => Object.fromEntries(CAMPOS.map(([x]) => [x, r1(num(o?.[x]))]));
const temValor = (o) => CAMPOS.some(([x]) => num(o?.[x]));
const msgErro = (e) => (/receitas|alimentos_proprios/.test(e.message) && /find|exist/.test(e.message) ? 'A área de receitas ainda não foi criada no banco. Rode o arquivo supabase/delta-receitas.sql no Supabase.' : e.message);

function Valores({ v, onMudar }) {
  return (
    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', fontSize: 13, margin: '6px 0 12px' }}>
      {CAMPOS.map(([x, n]) => (
        <label key={x} style={{ display: 'flex', gap: 4, alignItems: 'center' }}>{n}
          <input className="input-field" style={{ ...mini, width: 68 }} inputMode="decimal" value={v?.[x] ?? ''} onChange={e => onMudar({ ...v, [x]: e.target.value })} />
        </label>
      ))}
    </div>
  );
}
function Rodape({ erro, busy, onClose, onSalvar }) {
  return (
    <>
      {erro && <div role="alert" style={{ color: 'var(--red)', fontSize: 13, marginTop: 8 }}>{erro}</div>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 14 }}>
        <button className="btn-outline" onClick={onClose}>Cancelar</button>
        <button className="btn" disabled={busy} onClick={onSalvar}>{busy ? 'Salvando…' : 'Salvar'}</button>
      </div>
    </>
  );
}

function EditorReceita({ inicial, onClose, onSalvar }) {
  const [f, setF] = useState(() => ({ nome: '', rendimento: '', porcao_g: '', preparo: '', revisar: '', ...inicial, por100: inicial.por100 ?? {}, ingredientes: (inicial.ingredientes ?? []).map(i => ({ ...i, id: novoId() })) }));
  const [erro, setErro] = useState(null);
  const [busy, setBusy] = useState(false);
  const muda = (x) => setF(v => ({ ...v, ...x }));
  const mudaIng = (id, x) => setF(v => ({ ...v, ingredientes: v.ingredientes.map(i => (i.id === id ? { ...i, ...x } : i)) }));
  const campo = (k) => ({ className: 'input-field', value: f[k] ?? '', onChange: e => muda({ [k]: e.target.value }) });

  function calcular() {
    const com = f.ingredientes.filter(i => num(i.g)), sem = com.filter(i => !i.por100);
    if (!com.length) return setErro('Adicione os ingredientes com as gramas.');
    if (sem.length) return setErro('Sem valores para calcular: ' + sem.map(i => i.nome).join(', ') + '. Tire da lista e busque de novo para escolher na tabela.');
    const bruto = com.reduce((s, i) => s + num(i.g), 0), peso = num(f.porcao_g) * num(f.rendimento) || bruto;
    setErro(null);
    muda({ por100: Object.fromEntries(CAMPOS.map(([x]) => [x, r1(com.reduce((s, i) => s + i.por100[x] * num(i.g) / 100, 0) / peso * 100)])), porcao_g: num(f.porcao_g) ? f.porcao_g : r1(peso / (num(f.rendimento) || 1)) });
  }
  async function salvar() {
    if (!f.nome.trim()) return setErro('Dê um nome para a receita.');
    if (!f.ingredientes.length && !f.preparo?.trim()) return setErro('Preencha os ingredientes ou o preparo.');
    setBusy(true);
    const e = await onSalvar({
      nome: f.nome.trim(), rendimento: num(f.rendimento) || null, porcao_g: num(f.porcao_g) || null, preparo: f.preparo?.trim() || null, revisar: f.revisar || null,
      por100: temValor(f.por100) ? numerar(f.por100) : null,
      ingredientes: f.ingredientes.filter(i => i.nome.trim()).map(({ nome, medida, g, por100, medidas, mn, mq }) => ({ nome: nome.trim(), medida: medida ?? '', g: num(g) || '', ...(por100 ? { por100 } : {}), ...(medidas?.length ? { medidas, mn, mq } : {}) })),
    });
    setBusy(false);
    if (e) setErro(e);
  }
  const porcao = num(f.porcao_g);
  return (
    <Janela titulo={f.id ? 'Editar receita' : 'Nova receita'} onClose={onClose}>
      <Aviso texto={f.revisar} />
      {f.revisar && <button className="btn-outline" style={{ marginBottom: 12 }} onClick={() => muda({ revisar: '' })}>Já conferi, tirar o aviso</button>}
      <label className="field" style={{ display: 'block' }}><span className="field-label">Nome</span><input {...campo('nome')} /></label>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', margin: '10px 0' }}>
        <label style={{ flex: '1 1 120px' }}><span className="field-label">Rende quantas porções</span><input inputMode="decimal" {...campo('rendimento')} /></label>
        <label style={{ flex: '1 1 120px' }}><span className="field-label">Gramas por porção (pronta)</span><input inputMode="decimal" {...campo('porcao_g')} /></label>
      </div>
      <span className="field-label">Ingredientes</span>
      {f.ingredientes.map(i => (
        <div key={i.id} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', borderBottom: '0.5px solid #f5f0e8', padding: '8px 0' }}>
          <input className="input-field" style={{ ...mini, flex: '2 1 170px', width: 'auto' }} aria-label="Ingrediente" value={i.nome} onChange={e => mudaIng(i.id, { nome: e.target.value })} />
          <input className="input-field" style={{ ...mini, flex: '1 1 120px', width: 'auto' }} aria-label={'Medida de ' + i.nome} placeholder="Medida" value={i.medida ?? ''} onChange={e => mudaIng(i.id, { medida: e.target.value, mn: '' })} />
          <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 13 }}><input className="input-field" style={{ ...mini, width: 64 }} inputMode="decimal" aria-label={'Gramas de ' + i.nome} value={i.g ?? ''} onChange={e => mudaIng(i.id, { g: e.target.value, mn: '' })} /> g</label>
          <SeletorMedida a={i} onMudar={x => mudaIng(i.id, x)} />
          <button aria-label={'Tirar ' + i.nome} title="Tirar" style={{ border: 'none', background: 'none', cursor: 'pointer', padding: 6, color: 'var(--text3)', fontSize: 16 }} onClick={() => muda({ ingredientes: f.ingredientes.filter(x => x.id !== i.id) })}><i className="ti ti-trash" aria-hidden="true"></i></button>
        </div>
      ))}
      <BuscaAlimento semReceitas onEscolher={t => muda({ ingredientes: [...f.ingredientes, { id: novoId(), nome: t.nome, por100: t.por100, medidas: t.medidas, medida: '', g: '100' }] })}
        onManual={nome => muda({ ingredientes: [...f.ingredientes, { id: novoId(), nome, medida: '', g: '' }] })} />
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginTop: 16 }}>
        <span className="field-label" style={{ margin: 0, flex: 1 }}>Valores em 100 g da receita pronta</span>
        <button className="btn-outline" onClick={calcular}>Calcular pelos ingredientes</button>
      </div>
      <Valores v={f.por100} onMudar={por100 => muda({ por100 })} />
      {porcao > 0 && temValor(f.por100) && <div style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 12 }}>Uma porção de {br(porcao)} g: <strong>{Math.round(num(f.por100.k) * porcao / 100)} kcal</strong></div>}
      <label className="field" style={{ display: 'block' }}><span className="field-label">Modo de preparo</span><textarea rows={8} {...campo('preparo')} /></label>
      <Rodape erro={erro} busy={busy} onClose={onClose} onSalvar={salvar} />
    </Janela>
  );
}

function EditorAlimento({ inicial, onClose, onSalvar }) {
  const [f, setF] = useState({ nome: '', por100: {}, ...inicial, mn: inicial.medidas?.[0]?.n ?? '', mg: inicial.medidas?.[0]?.g ?? '' });
  const [erro, setErro] = useState(null);
  const [busy, setBusy] = useState(false);
  async function salvar() {
    if (!f.nome.trim() || !temValor(f.por100)) return setErro('Preencha o nome e os valores em 100 g.');
    setBusy(true);
    const e = await onSalvar({ nome: f.nome.trim(), por100: numerar(f.por100), medidas: f.mn.trim() && num(f.mg) ? [{ n: f.mn.trim(), g: num(f.mg) }] : [] });
    setBusy(false);
    if (e) setErro(e);
  }
  return (
    <Janela titulo={f.id ? 'Editar alimento' : 'Novo alimento'} onClose={onClose}>
      <label className="field" style={{ display: 'block' }}><span className="field-label">Nome e marca</span><input className="input-field" value={f.nome} onChange={e => setF({ ...f, nome: e.target.value })} /></label>
      <span className="field-label" style={{ marginTop: 12 }}>Valores em 100 g (no rótulo, use a coluna de 100 g)</span>
      <Valores v={f.por100} onMudar={por100 => setF({ ...f, por100 })} />
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <label style={{ flex: '2 1 180px' }}><span className="field-label">Medida caseira (opcional)</span><input className="input-field" placeholder="unidade, fatia, colher de sopa" value={f.mn} onChange={e => setF({ ...f, mn: e.target.value })} /></label>
        <label style={{ flex: '1 1 100px' }}><span className="field-label">Quantos gramas</span><input className="input-field" inputMode="decimal" value={f.mg} onChange={e => setF({ ...f, mg: e.target.value })} /></label>
      </div>
      <Rodape erro={erro} busy={busy} onClose={onClose} onSalvar={salvar} />
    </Janela>
  );
}

function Importar({ receitas, alimentos, nutriId, onClose, onPronto }) {
  const [txt, setTxt] = useState('');
  const [erro, setErro] = useState(null);
  const [busy, setBusy] = useState(false);
  async function importar() {
    let d;
    try { d = JSON.parse(txt); } catch { return setErro('Não consegui ler essa lista.'); }
    const ja = (l) => new Set(l.map(x => limpa(x.nome)));
    const jr = ja(receitas), ja2 = ja(alimentos);
    const rs = (d?.receitas ?? []).filter(x => x?.nome && !jr.has(limpa(x.nome))).map(x => ({ nutri_id: nutriId, nome: x.nome, rendimento: x.rendimento ?? null, porcao_g: x.porcao_g ?? null, por100: x.por100 ? numerar(x.por100) : null, ingredientes: x.ingredientes ?? [], preparo: x.preparo ?? null, revisar: x.revisar ?? null }));
    const as = (d?.alimentos ?? []).filter(x => x?.nome && x.por100 && !ja2.has(limpa(x.nome))).map(x => ({ nutri_id: nutriId, nome: x.nome, por100: numerar(x.por100), medidas: x.medidas ?? [] }));
    if (!rs.length && !as.length) return setErro('Nada novo nessa lista.');
    setBusy(true);
    const e = (rs.length && (await supabase.from('receitas').insert(rs)).error) || (as.length && (await supabase.from('alimentos_proprios').insert(as)).error);
    setBusy(false);
    if (e) return setErro(msgErro(e));
    onPronto(rs.length + ' receitas e ' + as.length + ' alimentos importados.');
  }
  return (
    <Janela titulo="Importar receitas e alimentos" onClose={onClose}>
      <div style={{ fontSize: 13, color: 'var(--text3)', marginBottom: 10 }}>Cole a lista em JSON, com receitas e alimentos. Nomes que já existem são pulados.</div>
      <textarea className="input-field" aria-label="Lista para importar" rows={10} value={txt} onChange={e => setTxt(e.target.value)} />
      {erro && <div role="alert" style={{ color: 'var(--red)', fontSize: 13, marginTop: 8 }}>{erro}</div>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 14 }}>
        <button className="btn-outline" onClick={onClose}>Cancelar</button>
        <button className="btn" disabled={busy || !txt.trim()} onClick={importar}>{busy ? 'Importando…' : 'Importar'}</button>
      </div>
    </Janela>
  );
}

function imprimir(r, nutri) {
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const w = window.open('', '_blank');
  if (!w) return window.alert('O navegador bloqueou a janela. Permita pop-ups para imprimir.');
  w.document.write('<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>' + esc(r.nome) + '</title><style>body{font:15px/1.6 Arial,sans-serif;color:#222;max-width:680px;margin:40px auto;padding:0 24px}h1{font-size:22px;margin:0 0 4px}h2{font-size:16px;margin:24px 0 6px}ul{margin:0;padding-left:20px}p{white-space:pre-wrap;margin:0}footer{margin-top:40px;color:#555;font-size:13px}</style></head><body><h1>' + esc(r.nome) + '</h1>'
    + (r.rendimento ? '<div>Rende ' + esc(br(r.rendimento)) + (num(r.rendimento) > 1 ? ' porções' : ' porção') + (r.porcao_g ? ' de ' + esc(br(r.porcao_g)) + ' g' : '') + '</div>' : '')
    + (r.ingredientes?.length ? '<h2>Ingredientes</h2><ul>' + r.ingredientes.map(i => '<li>' + esc(linhaIngrediente(i)) + '</li>').join('') + '</ul>' : '') + (r.preparo ? '<h2>Modo de preparo</h2><p>' + esc(r.preparo) + '</p>' : '')
    + '<footer>' + esc(nutri?.nome) + ' · Nutricionista' + (nutri?.crn ? ' · CRN ' + esc(nutri.crn) : '') + '</footer></body></html>');
  w.document.close(); w.focus(); setTimeout(() => w.print(), 300);
}

const Macros = ({ v, g }) => <>{Math.round(v.k * g / 100)} kcal · P {br(v.p * g / 100)} g · C {br(v.c * g / 100)} g · G {br(v.l * g / 100)} g</>;

export default function Receitas() {
  const { user, profile } = useSession();
  const [aba, setAba] = useState('receitas');
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [busca, setBusca] = useState('');
  const [aberta, setAberta] = useState(null);
  const [editor, setEditor] = useState(null);
  const [importar, setImportar] = useState(false);
  const ehReceita = aba === 'receitas', tabela = ehReceita ? 'receitas' : 'alimentos_proprios';

  async function carregar() {
    esquecerMeus();
    const [a, b] = await Promise.all(['receitas', 'alimentos_proprios'].map(t => supabase.from(t).select('*').eq('nutri_id', user.id).order('nome')));
    const e = a.error ?? b.error;
    setErro(e ? msgErro(e) : null); setDados({ receitas: a.data ?? [], alimentos_proprios: b.data ?? [] });
  }
  useEffect(() => { if (user) carregar(); }, [user]);
  async function salvar(d) {
    const { error } = editor.id
      ? await supabase.from(tabela).update({ ...d, ...(ehReceita ? { updated_at: new Date().toISOString() } : {}) }).eq('id', editor.id)
      : await supabase.from(tabela).insert({ ...d, nutri_id: user.id });
    if (error) return msgErro(error);
    setEditor(null); setAviso(ehReceita ? 'Receita salva.' : 'Alimento salvo.'); carregar();
  }
  async function excluir(x) {
    if (!window.confirm('Excluir "' + x.nome + '"? Os planos já publicados não mudam.')) return;
    const { error } = await supabase.from(tabela).delete().eq('id', x.id);
    if (error) return setErro(error.message);
    setAviso(ehReceita ? 'Receita excluída.' : 'Alimento excluído.'); carregar();
  }
  const todos = dados?.[tabela] ?? [];
  const vis = todos.filter(x => limpa(x.nome + ' ' + (x.ingredientes ?? []).map(i => i.nome).join(' ')).includes(limpa(busca)));

  return (
    <>
      <div className="page-title">Receitas</div>
      <div className="page-sub">Suas receitas e seus alimentos. Os dois aparecem na busca quando você monta um plano.</div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
        {[['receitas', 'Receitas'], ['alimentos', 'Meus alimentos']].map(([id, n]) => <button key={id} className={aba === id ? 'btn' : 'btn-outline'} aria-pressed={aba === id} onClick={() => { setAba(id); setBusca(''); setAberta(null); setAviso(null); }}>{n}</button>)}
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
        <input className="input-field" style={{ flex: '1 1 220px', width: 'auto' }} aria-label="Buscar" placeholder={ehReceita ? 'Buscar por nome ou ingrediente' : 'Buscar alimento'} value={busca} onChange={e => setBusca(e.target.value)} />
        <button className="btn-outline" onClick={() => setImportar(true)}><i className="ti ti-upload" aria-hidden="true"></i> Importar</button>
        <button className="btn" onClick={() => setEditor({})}><i className="ti ti-plus" aria-hidden="true"></i> {ehReceita ? 'Nova receita' : 'Novo alimento'}</button>
      </div>
      {erro && <div role="alert" style={{ color: 'var(--red)', fontSize: 14, marginBottom: 12 }}>{erro}</div>}
      {aviso && <div role="status" style={{ color: 'var(--green)', fontSize: 14, marginBottom: 12 }}>{aviso}</div>}
      {!vis.length ? <div className="card empty-card"><div className="empty-sub">{!dados ? 'Carregando…' : todos.length ? 'Nada com essa busca.' : ehReceita ? 'Nenhuma receita salva ainda.' : 'Nenhum alimento salvo ainda.'}</div></div> : (
        <div className="card" style={{ padding: 0 }}>
          {vis.map((x, i) => (
            <div key={x.id} style={{ borderBottom: i === vis.length - 1 ? 'none' : '0.5px solid #f5f0e8', padding: '10px 16px' }}>
              <button aria-expanded={aberta === x.id} onClick={() => setAberta(aberta === x.id ? null : x.id)} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, border: 'none', background: 'none', textAlign: 'left', cursor: 'pointer', color: 'inherit', fontFamily: 'var(--font-sans)', padding: '4px 0' }}>
                <span style={{ flex: 1 }}>
                  <span style={{ display: 'block', fontSize: 14, fontWeight: 500 }}>{x.nome}</span>
                  <span style={{ display: 'block', fontSize: 12, color: 'var(--text3)' }}>{!x.por100 ? 'Sem valores calculados' : <>{num(x.porcao_g) ? 'Porção de ' + br(x.porcao_g) + ' g: ' : 'Em 100 g: '}<Macros v={x.por100} g={num(x.porcao_g) || 100} /></>}</span>
                </span>
                {x.revisar && <i className="ti ti-alert-triangle" style={{ color: 'var(--orange)' }} title="Conferir" aria-label="Conferir"></i>}
                <i className={'ti ti-chevron-' + (aberta === x.id ? 'up' : 'down')} style={{ color: 'var(--text3)' }} aria-hidden="true"></i>
              </button>
              {aberta === x.id && (
                <div style={{ padding: '4px 0 8px', fontSize: 14, lineHeight: 1.6 }}>
                  <Aviso texto={x.revisar} />
                  {num(x.rendimento) > 0 && <div>Rende {br(x.rendimento)} {num(x.rendimento) > 1 ? 'porções' : 'porção'}</div>}
                  {x.ingredientes?.length > 0 && <ul style={{ margin: '8px 0', paddingLeft: 20 }}>{x.ingredientes.map((g, n) => <li key={n}>{linhaIngrediente(g)}</li>)}</ul>}
                  {x.preparo && <div style={{ whiteSpace: 'pre-wrap', maxWidth: '70ch' }}>{x.preparo}</div>}
                  {x.medidas?.map(m => <div key={m.n}>{comMedida(m, 1).medida}: {br(m.g)} g</div>)}
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
                    <button className="btn-outline" onClick={() => setEditor(x)}>Editar</button>
                    {ehReceita && <button className="btn-outline" onClick={() => imprimir(x, profile)}>Imprimir ou salvar PDF</button>}
                    <button className="btn-outline" style={{ color: 'var(--red)' }} onClick={() => excluir(x)}>Excluir</button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      {editor && (ehReceita ? <EditorReceita inicial={editor} onClose={() => setEditor(null)} onSalvar={salvar} /> : <EditorAlimento inicial={editor} onClose={() => setEditor(null)} onSalvar={salvar} />)}
      {importar && <Importar receitas={dados?.receitas ?? []} alimentos={dados?.alimentos_proprios ?? []} nutriId={user.id} onClose={() => setImportar(false)} onPronto={m => { setImportar(false); setAviso(m); carregar(); }} />}
    </>
  );
}
