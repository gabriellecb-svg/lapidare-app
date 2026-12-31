import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase.js';
import { esc } from '../../lib/timbrado.js';
import { num } from './_alimentos.jsx';

/* Partes comuns de Antropometria, Cálculo energético e Exames (tabela registros_clinicos, só da nutri) */
export const hoje = () => new Date().toLocaleDateString('sv-SE');
export const sexoDe = (p) => (p.sexo === 'masculino' ? 'M' : 'F');
export const numeros = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, num(v)]));
export const grade = { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 12 };

/* As áreas novas (prontuário, orientações, documentos...) usam a mesma tabela, com o nome da área dentro de "dados" */
export const useArea = (area, pacienteId, nutriId) => useRegistros('energia', pacienteId, nutriId, area);
export const useModelos = (area, nutriId) => useRegistros('modelo_exames', null, nutriId, area);
export const semArea = (l) => l.filter(x => !x.dados.area);

export function useRegistros(tipo, pacienteId, nutriId, area) {
  const [lista, setLista] = useState(null);
  const [erro, setErro] = useState(null);
  const falhou = (e) => { const t = /registros_clinicos/.test(e.message) && /find|exist/.test(e.message) ? 'Guardar ainda não está ligado: falta criar a tabela no banco (supabase/delta-registros-clinicos.sql). Os cálculos e o PDF já funcionam.' : e.message; setErro(t); return t; };
  async function carregar() {
    let q = supabase.from('registros_clinicos').select('*').eq('tipo', tipo).eq('nutri_id', nutriId);
    if (pacienteId) q = q.eq('paciente_id', pacienteId);
    if (area) q = q.eq('dados->>area', area);
    const { data, error } = await q.order('data', { ascending: false }).order('created_at', { ascending: false });
    if (error) falhou(error); else setErro(null);
    setLista(data ?? []);
  }
  useEffect(() => { carregar(); }, [tipo, pacienteId, nutriId, area]);
  async function salvar(r) {
    const linha = { titulo: r.titulo, data: r.data || hoje(), dados: area ? { ...r.dados, area } : r.dados };
    const { error } = r.id
      ? await supabase.from('registros_clinicos').update({ ...linha, updated_at: new Date().toISOString() }).eq('id', r.id)
      : await supabase.from('registros_clinicos').insert({ ...linha, tipo, nutri_id: nutriId, paciente_id: pacienteId ?? null });
    if (error) { falhou(error); return false; }
    await carregar(); return true;
  }
  async function excluir(r) {
    if (!window.confirm('Excluir "' + r.titulo + '"?')) return false;
    const { error } = await supabase.from('registros_clinicos').delete().eq('id', r.id);
    if (error) { falhou(error); return false; }
    carregar(); return true;
  }
  return { lista: lista ?? [], carregando: lista === null, erro, salvar, excluir };
}

export function Campo({ rotulo, valor, onMudar, tipo, ...p }) {
  return (
    <label style={{ display: 'block' }}><span className="field-label">{rotulo}</span>
      <input className="input-field" type={tipo ?? 'text'} inputMode={tipo ? undefined : 'decimal'} value={valor ?? ''} onChange={e => onMudar(e.target.value)} {...p} />
    </label>
  );
}
export function Escolha({ rotulo, valor, onMudar, opcoes, children }) {
  return (
    <label style={{ display: 'block' }}><span className="field-label">{rotulo}</span>
      <select className="select-field" value={valor} onChange={e => onMudar(e.target.value)}>{children ?? opcoes.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>
    </label>
  );
}
export function Tabela({ linhas }) {
  return (
    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}><tbody>
      {linhas.map(([a, b, c]) => (
        <tr key={a} style={{ borderTop: '0.5px solid var(--border)' }}><td style={{ padding: '8px 8px 8px 0' }}>{a}{c && <span style={{ display: 'block', fontSize: 12, color: 'var(--text3)' }}>{c}</span>}</td><td style={{ textAlign: 'right', fontWeight: 600 }}>{b}</td></tr>
      ))}
    </tbody></table>
  );
}
export const tabelaHtml = (linhas) => '<table style="width:100%;border-collapse:collapse">' + linhas.map(([a, b, c]) => '<tr><td style="padding:1.5mm 0;border-bottom:1px solid #CEB9A6">' + esc(a) + (c ? '<small>' + esc(c) + '</small>' : '') + '</td><td style="text-align:right;border-bottom:1px solid #CEB9A6"><b>' + esc(b) + '</b></td></tr>').join('') + '</table>';
export const Erro = ({ texto }) => texto && <div role="alert" style={{ background: 'var(--orange-bg)', color: 'var(--orange)', borderRadius: 8, padding: '10px 12px', fontSize: 13, marginBottom: 12 }}>{texto}</div>;

export function Historico({ titulo, itens, resumo, onAbrir, onExcluir, onPdf }) {
  if (!itens.length) return null;
  return (
    <div className="card" style={{ padding: 16 }}>
      <div className="card-title" style={{ marginBottom: 8 }}>{titulo}</div>
      {itens.map(r => (
        <div key={r.id} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', borderTop: '0.5px solid var(--border)', padding: '10px 0' }}>
          <div style={{ flex: '1 1 200px' }}><div style={{ fontSize: 14, fontWeight: 500 }}>{r.data.split('-').reverse().join('/')} · {r.titulo}</div><div style={{ fontSize: 12, color: 'var(--text3)' }}>{resumo(r)}</div></div>
          <button className="btn-outline" onClick={() => onAbrir(r)}>Abrir</button>
          <button className="btn-outline" onClick={() => onPdf(r)}>PDF</button>
          <button className="btn-outline" style={{ color: 'var(--red)' }} onClick={() => onExcluir(r)}>Excluir</button>
        </div>
      ))}
    </div>
  );
}
