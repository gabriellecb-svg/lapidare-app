import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase.js';

/* Editor manual do plano alimentar. Os valores vêm da TACO (public/taco.csv, por 100 g):
   id|nome|kcal|proteína|carboidrato|gordura|fibra */
let tacoCache = null;
function carregarTaco() {
  tacoCache ??= fetch('/taco.csv').then(r => { if (!r.ok) throw new Error('taco'); return r.text(); }).then(t => t.trim().split('\n').map(l => {
    const [id, nome, k, p, c, g, f] = l.split('|');
    return { id, nome, busca: limpa(nome), por100: { k: +k || 0, p: +p || 0, c: +c || 0, l: +g || 0, f: +f || 0 } };
  })).catch(e => { tacoCache = null; throw e; });
  return tacoCache;
}
const limpa = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const OUTROS_NOMES = { macaxeira: 'mandioca', aipim: 'mandioca', jerimum: 'abobora', mexerica: 'tangerina', bergamota: 'tangerina' };
const num = (v) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : 0; };
const r1 = (n) => Math.round(n * 10) / 10;
const br = (n) => r1(n).toLocaleString('pt-BR');
const novoId = () => Math.random().toString(36).slice(2);
const CAMPOS = ['k', 'p', 'c', 'l', 'f'];
const ler = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const gravar = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem armazenamento */ } };

const valores = (a) => Object.fromEntries(CAMPOS.map(x => [x, a.por100 ? a.por100[x] * num(a.g) / 100 : num(a.man?.[x])]));
const soma = (lista) => lista.reduce((s, v) => Object.fromEntries(CAMPOS.map(x => [x, s[x] + v[x]])), { k: 0, p: 0, c: 0, l: 0, f: 0 });
const daRefeicao = (r) => soma(r.alimentos.map(valores));

const refeicao = (nome, horario = '') => ({ id: novoId(), nome, horario, obs: '', alimentos: [] });
const vazio = () => ({ refeicoes: [refeicao('Café da manhã', '07:00'), refeicao('Lanche da manhã', '10:00'), refeicao('Almoço', '12:30'), refeicao('Lanche da tarde', '16:00'), refeicao('Jantar', '19:30')], meta: {}, peso: '', agua: '', validade: '', mostrar: true });

/* Plano salvo no banco -> editor */
function abrirPlano(d, validade) {
  const m = d.macros ?? {};
  return {
    meta: d.meta ?? {}, peso: d.peso ?? '', agua: m.agua_l ?? d.agua ?? '', validade: validade ?? '', mostrar: d.ocultar_macros !== true,
    refeicoes: (d.refeicoes ?? []).map(r => ({
      id: novoId(), nome: r.nome ?? '', horario: r.horario ?? '', obs: r.obs ?? '', emoji: r.emoji,
      alimentos: (r.alimentos ?? []).map(a => ({
        id: novoId(), nome: a.nome ?? '', medida: a.medida ?? a.qty ?? a.quantidade ?? '', g: a.g ?? '', por100: a.por100 ?? null,
        man: a.man ?? { k: a.kcal, p: a.prot_g, c: a.cho_g, l: a.lip_g, f: a.fibras_g },
        subs: (a.subs ?? []).map(s => (typeof s === 'string' ? s : [s?.nome, s?.qty].filter(Boolean).join(' · '))).join('\n'),
      })),
    })),
  };
}

/* Editor -> formato que o app da paciente já entende */
function fecharPlano(p) {
  const t = soma(p.refeicoes.map(daRefeicao));
  const calc = { kcal: Math.round(t.k), prot_g: r1(t.p), cho_g: r1(t.c), lip_g: r1(t.l), fibras_g: r1(t.f) };
  return {
    manual: true, ocultar_macros: !p.mostrar, meta: p.meta, peso: p.peso, agua: p.agua, calculo: calc,
    macros: { ...(p.mostrar ? calc : {}), ...(num(p.agua) ? { agua_l: num(p.agua) } : {}) },
    refeicoes: p.refeicoes.filter(r => r.nome.trim() && (r.alimentos.length || r.obs.trim())).map(r => ({
      nome: r.nome.trim(), horario: r.horario, obs: r.obs.trim(), ...(r.emoji ? { emoji: r.emoji } : {}), ...(p.mostrar ? { kcal: Math.round(daRefeicao(r).k) || undefined } : {}),
      alimentos: r.alimentos.map(a => {
        const v = valores(a), medida = a.medida.trim(), g = num(a.g);
        return {
          nome: a.nome.trim(), medida, g: g || '', por100: a.por100, ...(a.por100 ? {} : { man: a.man }),
          qty: medida && g && !new RegExp('\\b' + g + '\\s*g').test(medida) ? medida + ' (' + br(g) + ' g)' : medida || (g ? br(g) + ' g' : ''),
          ...(p.mostrar ? { kcal: Math.round(v.k) || undefined, prot_g: r1(v.p), cho_g: r1(v.c), lip_g: r1(v.l) } : {}),
          subs: a.subs.split('\n').map(s => s.trim()).filter(Boolean),
        };
      }),
    })),
  };
}

function BuscaAlimento({ onEscolher, onManual }) {
  const [taco, setTaco] = useState([]);
  const [erro, setErro] = useState(false);
  const [q, setQ] = useState('');
  useEffect(() => { let vivo = true; carregarTaco().then(t => vivo && setTaco(t), () => vivo && setErro(true)); return () => { vivo = false; }; }, []);
  const palavras = limpa(q).split(' ').filter(Boolean).map(w => OUTROS_NOMES[w] ?? w);
  const achados = palavras.length ? taco.filter(a => palavras.every(w => a.busca.includes(w)))
    .sort((a, b) => b.busca.startsWith(palavras[0]) - a.busca.startsWith(palavras[0]) || a.nome.length - b.nome.length) : [];
  return (
    <div style={{ marginTop: 10 }}>
      <input className="input-field" aria-label="Adicionar alimento" placeholder="Adicionar alimento: arroz cozido, ovo, banana..." value={q} onChange={e => setQ(e.target.value)} />
      {erro && <div style={{ fontSize: 13, color: 'var(--red)', marginTop: 6 }}>A tabela TACO não carregou. Atualize a página ou lance o alimento à mão.</div>}
      {palavras.length > 0 && (
        <div style={{ border: '0.5px solid var(--border)', borderRadius: 8, marginTop: 4, overflow: 'hidden' }}>
          {achados.slice(0, 8).map(a => (
            <button key={a.id} onClick={() => { onEscolher(a); setQ(''); }} style={linhaBusca}>
              <span style={{ flex: 1 }}>{a.nome}</span>
              <span style={{ color: 'var(--text3)', fontSize: 12 }}>{Math.round(a.por100.k)} kcal em 100 g</span>
            </button>
          ))}
          {achados.length > 8 && <div style={{ ...linhaBusca, cursor: 'default', color: 'var(--text3)' }}>Mais {achados.length - 8}. Continue digitando.</div>}
          <button onClick={() => { onManual(q.trim()); setQ(''); }} style={{ ...linhaBusca, fontWeight: 500 }}>
            <i className="ti ti-pencil" aria-hidden="true"></i> Lançar "{q.trim()}" à mão
          </button>
        </div>
      )}
    </div>
  );
}
const linhaBusca = { width: '100%', display: 'flex', gap: 10, alignItems: 'center', padding: '10px 12px', border: 'none', borderBottom: '0.5px solid #f5f0e8', background: 'var(--white)', textAlign: 'left', fontSize: 13, cursor: 'pointer', color: 'inherit', fontFamily: 'var(--font-sans)' };
const mini = { padding: '6px 8px', fontSize: 13 };
const ic = { border: 'none', background: 'none', cursor: 'pointer', padding: 6, color: 'var(--text3)', fontSize: 16, lineHeight: 1 };
const Icone = ({ nome, rotulo, ...p }) => <button type="button" style={ic} aria-label={rotulo} title={rotulo} {...p}><i className={'ti ti-' + nome} aria-hidden="true"></i></button>;
const Macros = ({ v }) => <span style={{ fontSize: 12, color: 'var(--text2)' }}><strong>{Math.round(v.k)} kcal</strong> · P {br(v.p)} g · C {br(v.c)} g · G {br(v.l)} g</span>;

function Alimento({ a, onMudar, onTirar }) {
  const [subs, setSubs] = useState(false);
  const nSubs = a.subs.split('\n').filter(s => s.trim()).length;
  return (
    <div style={{ borderTop: '0.5px solid #f5f0e8', padding: '10px 0' }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <input className="input-field" style={{ ...mini, flex: '2 1 200px', width: 'auto' }} aria-label="Alimento" value={a.nome} onChange={e => onMudar({ nome: e.target.value })} />
        <input className="input-field" style={{ ...mini, flex: '1 1 130px', width: 'auto' }} aria-label={'Medida caseira de ' + a.nome} placeholder="Medida caseira" value={a.medida} onChange={e => onMudar({ medida: e.target.value })} />
        <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 13 }}>
          <input className="input-field" style={{ ...mini, width: 68 }} inputMode="decimal" aria-label={'Gramas de ' + a.nome} value={a.g} onChange={e => onMudar({ g: e.target.value })} /> g
        </label>
        <Icone nome="replace" rotulo={'Substituições de ' + a.nome} onClick={() => setSubs(!subs)} />
        <Icone nome="trash" rotulo={'Tirar ' + a.nome} onClick={onTirar} />
      </div>
      {a.por100 ? <div style={{ marginTop: 4 }}><Macros v={valores(a)} /></div> : (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8, alignItems: 'center', fontSize: 12, color: 'var(--text3)' }}>
          Valores da porção:
          {[['k', 'kcal'], ['p', 'prot'], ['c', 'carb'], ['l', 'gord'], ['f', 'fibra']].map(([x, n]) => (
            <label key={x} style={{ display: 'flex', gap: 4, alignItems: 'center' }}>{n}
              <input className="input-field" style={{ ...mini, width: 62 }} inputMode="decimal" value={a.man?.[x] ?? ''} onChange={e => onMudar({ man: { ...a.man, [x]: e.target.value } })} />
            </label>
          ))}
        </div>
      )}
      {!subs && nSubs > 0 && <div style={{ fontSize: 12, color: 'var(--text3)', marginTop: 4 }}>{nSubs} {nSubs === 1 ? 'substituição' : 'substituições'}</div>}
      {subs && <textarea className="input-field" style={{ marginTop: 8 }} rows={3} aria-label={'Lista de substituições de ' + a.nome} placeholder="Substituições, uma por linha. Ex.: Tapioca, 2 colheres de sopa" value={a.subs} onChange={e => onMudar({ subs: e.target.value })} />}
    </div>
  );
}

export default function PlanoManual({ pacienteId, nutriId, inicial, onPublicado }) {
  const chave = 'plano-rascunho-' + pacienteId;
  const [p, setP] = useState(() => (inicial ? abrirPlano(inicial.dados, inicial.validade) : ler(chave) ?? vazio()));
  const [erro, setErro] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { const t = setTimeout(() => gravar(chave, p), 600); return () => clearTimeout(t); }, [p, chave]);
  useEffect(() => {
    let vivo = true;
    supabase.from('peso_registros').select('kg, data').eq('paciente_id', pacienteId).not('kg', 'is', null).order('data', { ascending: false }).limit(1).maybeSingle()
      .then(({ data }) => { if (vivo && data?.kg) setP(x => (x.peso ? x : { ...x, peso: String(data.kg) })); });
    return () => { vivo = false; };
  }, [pacienteId]);

  const muda = (x) => setP(v => ({ ...v, ...x }));
  const mudaRef = (id, f) => setP(v => ({ ...v, refeicoes: v.refeicoes.map(r => (r.id === id ? { ...r, ...f(r) } : r)) }));
  const mudaAl = (rid, a, x) => {
    if (a.por100 && a.taco && ('g' in x || 'medida' in x)) gravar('medida-taco-' + a.taco, { g: x.g ?? a.g, medida: x.medida ?? a.medida });
    mudaRef(rid, r => ({ alimentos: r.alimentos.map(o => (o.id === a.id ? { ...o, ...x } : o)) }));
  };
  const mover = (i, d) => setP(v => { const l = [...v.refeicoes]; const [r] = l.splice(i, 1); l.splice(i + d, 0, r); return { ...v, refeicoes: l }; });
  const copiar = (r) => setP(v => { const l = [...v.refeicoes]; l.splice(l.indexOf(r) + 1, 0, { ...r, id: novoId(), nome: r.nome + ' (cópia)', alimentos: r.alimentos.map(a => ({ ...a, id: novoId() })) }); return { ...v, refeicoes: l }; });
  function adicionar(rid, t) {
    const m = ler('medida-taco-' + t.id);
    mudaRef(rid, r => ({ alimentos: [...r.alimentos, { id: novoId(), taco: t.id, nome: t.nome, medida: m?.medida ?? '', g: m?.g || '100', por100: t.por100, man: null, subs: '' }] }));
  }
  function limparTudo() {
    if (window.confirm('Começar um plano em branco? O que está nesta tela será apagado.')) { setP({ ...vazio(), peso: p.peso }); setErro(null); }
  }

  const t = soma(p.refeicoes.map(daRefeicao)), kg = num(p.peso);
  const linhas = [['Calorias', 'k', 'kcal', t.k], ['Proteínas', 'p', 'g', t.p], ['Carboidratos', 'c', 'g', t.c], ['Gorduras', 'l', 'g', t.l], ['Fibras', 'f', 'g', t.f]];

  async function publicar() {
    const todos = p.refeicoes.flatMap(r => r.alimentos);
    if (!todos.length) return setErro('Adicione pelo menos um alimento.');
    if (todos.some(a => !a.nome.trim())) return setErro('Há um alimento sem nome.');
    const semG = todos.find(a => a.por100 && !num(a.g));
    if (semG) return setErro('Preencha as gramas de "' + semG.nome + '".');
    if (p.refeicoes.some(r => r.alimentos.length && !r.nome.trim())) return setErro('Há uma refeição sem nome.');
    setErro(null); setBusy(true);
    const { error } = await supabase.from('planos').insert({ paciente_id: pacienteId, nutri_id: nutriId, dados: fecharPlano(p), validade: p.validade || null });
    setBusy(false);
    if (error) return setErro(error.message);
    gravar(chave, null);
    onPublicado();
  }

  return (
    <div>
      {p.refeicoes.map((r, i) => (
        <section key={r.id} style={{ border: '0.5px solid var(--border)', borderRadius: 10, padding: 14, marginBottom: 12 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <input type="time" className="input-field" style={{ ...mini, width: 126 }} aria-label="Horário" value={r.horario} onChange={e => mudaRef(r.id, () => ({ horario: e.target.value }))} />
            <input className="input-field" style={{ ...mini, flex: '1 1 160px', width: 'auto', fontWeight: 600 }} aria-label="Nome da refeição" value={r.nome} onChange={e => mudaRef(r.id, () => ({ nome: e.target.value }))} />
            <span>
              <Icone nome="arrow-up" rotulo={'Subir ' + r.nome} disabled={i === 0} onClick={() => mover(i, -1)} />
              <Icone nome="arrow-down" rotulo={'Descer ' + r.nome} disabled={i === p.refeicoes.length - 1} onClick={() => mover(i, 1)} />
              <Icone nome="copy" rotulo={'Duplicar ' + r.nome} onClick={() => copiar(r)} />
              <Icone nome="trash" rotulo={'Excluir ' + r.nome} onClick={() => { if (!r.alimentos.length || window.confirm('Excluir ' + (r.nome || 'esta refeição') + '?')) muda({ refeicoes: p.refeicoes.filter(x => x.id !== r.id) }); }} />
            </span>
          </div>
          {r.alimentos.length > 0 && <div style={{ margin: '8px 0' }}><Macros v={daRefeicao(r)} /></div>}
          {r.alimentos.map(a => <Alimento key={a.id} a={a} onMudar={x => mudaAl(r.id, a, x)} onTirar={() => mudaRef(r.id, o => ({ alimentos: o.alimentos.filter(z => z.id !== a.id) }))} />)}
          <BuscaAlimento onEscolher={x => adicionar(r.id, x)} onManual={nome => mudaRef(r.id, o => ({ alimentos: [...o.alimentos, { id: novoId(), nome, medida: '', g: '', por100: null, man: {}, subs: '' }] }))} />
          <input className="input-field" style={{ ...mini, marginTop: 8 }} aria-label={'Observação de ' + r.nome} placeholder="Observação para a paciente (opcional)" value={r.obs} onChange={e => mudaRef(r.id, () => ({ obs: e.target.value }))} />
        </section>
      ))}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 18 }}>
        <button className="btn-outline" onClick={() => muda({ refeicoes: [...p.refeicoes, refeicao('Nova refeição')] })}><i className="ti ti-plus" aria-hidden="true"></i> Nova refeição</button>
        <button className="btn-outline" onClick={() => muda({ refeicoes: [...p.refeicoes].sort((a, b) => (a.horario || '99').localeCompare(b.horario || '99')) })}>Ordenar por horário</button>
        <button className="btn-outline" onClick={limparTudo}>Começar em branco</button>
      </div>

      <div style={{ background: 'var(--bg2)', borderRadius: 10, padding: 14, marginBottom: 14, overflowX: 'auto' }}>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, marginBottom: 10 }}>Peso
          <input className="input-field" style={{ ...mini, width: 72 }} inputMode="decimal" value={p.peso} onChange={e => muda({ peso: e.target.value })} /> kg
        </label>
        <table style={{ width: '100%', fontSize: 13, borderCollapse: 'collapse' }}>
          <thead><tr style={{ textAlign: 'left', color: 'var(--text3)' }}><th>Total do dia</th><th>No plano</th><th>Meta</th><th>Diferença</th></tr></thead>
          <tbody>{linhas.map(([n, x, un, v]) => {
            const m = num(p.meta[x]), pct = x === 'k' || x === 'f' || !t.k ? '' : ' · ' + Math.round(v * (x === 'l' ? 9 : 4) / (t.p * 4 + t.c * 4 + t.l * 9) * 100) + '%';
            return (
              <tr key={x} style={{ borderTop: '0.5px solid var(--border)' }}>
                <td style={{ padding: '6px 0' }}>{n}</td>
                <td><strong>{x === 'k' ? Math.round(v) : br(v)} {un}</strong><span style={{ color: 'var(--text3)' }}>{kg && x !== 'f' ? ' · ' + br(v / kg) + ' ' + un + '/kg' : ''}{pct}</span></td>
                <td><input className="input-field" style={{ ...mini, width: 72 }} inputMode="decimal" aria-label={'Meta de ' + n} value={p.meta[x] ?? ''} onChange={e => muda({ meta: { ...p.meta, [x]: e.target.value } })} /></td>
                <td>{m ? (v - m > 0 ? '+' : '') + (x === 'k' ? Math.round(v - m) : br(v - m)) + ' ' + un : ''}</td>
              </tr>
            );
          })}</tbody>
        </table>
      </div>

      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <label style={{ fontSize: 13 }}>Água por dia (litros)<input className="input-field" style={{ display: 'block', width: 130 }} inputMode="decimal" value={p.agua} onChange={e => muda({ agua: e.target.value })} /></label>
        <label style={{ fontSize: 13 }}>Validade (opcional)<input type="date" className="input-field" style={{ display: 'block', width: 160 }} value={p.validade} onChange={e => muda({ validade: e.target.value })} /></label>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, minHeight: 36, flex: '1 1 220px' }}>
          <input type="checkbox" style={{ width: 18, height: 18, flex: 'none' }} checked={p.mostrar} onChange={e => muda({ mostrar: e.target.checked })} /> Mostrar calorias e macros para a paciente
        </label>
        <button className="btn" disabled={busy} onClick={publicar}><i className="ti ti-send" aria-hidden="true"></i> {busy ? 'Publicando…' : 'Publicar plano'}</button>
      </div>
      {erro && <div role="alert" style={{ color: 'var(--red)', fontSize: 14, marginTop: 10 }}>{erro}</div>}
      <div style={{ fontSize: 12, color: 'var(--text3)', marginTop: 10 }}>O rascunho fica salvo neste navegador até você publicar. Valores: TACO, 4ª edição (NEPA/Unicamp).</div>
    </div>
  );
}

/* Folha para imprimir ou salvar em PDF */
export function imprimirPlano(plano, paciente, nutri) {
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const w = window.open('', '_blank');
  if (!w) return window.alert('O navegador bloqueou a janela. Permita pop-ups para imprimir.');
  const d = plano.dados, m = d.macros ?? {}, sub = (s) => (typeof s === 'string' ? s : [s?.nome, s?.qty].filter(Boolean).join(' · '));
  w.document.write('<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Plano alimentar - ' + esc(paciente) + '</title><style>'
    + 'body{font:15px/1.5 Arial,sans-serif;color:#222;max-width:720px;margin:36px auto;padding:0 24px}h1{font-size:20px;margin:0}h2{font-size:16px;margin:0 0 6px}section{break-inside:avoid;border-top:1px solid #ccc;padding:14px 0}ul{margin:0;padding-left:20px}li{margin:4px 0}small{color:#555;display:block}</style></head><body>'
    + '<h1>' + esc(nutri?.nome) + '</h1><div>Nutricionista' + (nutri?.crn ? ' · CRN ' + esc(nutri.crn) : '') + '</div><p><b>Plano alimentar de ' + esc(paciente) + '</b><br>' + new Date(plano.publicado_em).toLocaleDateString('pt-BR')
    + (m.kcal ? '<br>' + esc(m.kcal) + ' kcal · proteína ' + esc(br(m.prot_g ?? 0)) + ' g · carboidrato ' + esc(br(m.cho_g ?? 0)) + ' g · gordura ' + esc(br(m.lip_g ?? 0)) + ' g' : '') + (m.agua_l ? '<br>Água: ' + esc(br(m.agua_l)) + ' L por dia' : '') + '</p>'
    + d.refeicoes.map(r => '<section><h2>' + (r.horario ? esc(r.horario) + ' · ' : '') + esc(r.nome) + '</h2><ul>' + (r.alimentos ?? []).map(a => '<li>' + esc(a.nome) + (a.qty ? ': ' + esc(a.qty) : '') + (a.subs?.length ? '<small>Pode trocar por: ' + a.subs.map(s => esc(sub(s))).join('; ') + '</small>' : '') + '</li>').join('') + '</ul>' + (r.obs ? '<p>' + esc(r.obs) + '</p>' : '') + '</section>').join('')
    + '</body></html>');
  w.document.close(); w.focus(); setTimeout(() => w.print(), 300);
}
