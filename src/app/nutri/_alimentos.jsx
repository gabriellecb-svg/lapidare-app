import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase.js';

/* Listas de alimentos, sempre com valores por 100 g.
   public/taco.csv: id|nome|kcal|proteína|carboidrato|gordura|fibra
   public/ibge.csv: igual, mais as medidas caseiras no fim (medida:gramas;medida:gramas) */
export const limpa = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
export const num = (v) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : 0; };
export const r1 = (n) => Math.round(n * 10) / 10;
export const br = (n) => r1(n).toLocaleString('pt-BR');
export const CAMPOS = [['k', 'kcal'], ['p', 'prot'], ['c', 'carb'], ['l', 'gord'], ['f', 'fibra']];
export const mini = { padding: '6px 8px', fontSize: 13 };
const OUTROS_NOMES = { macaxeira: 'mandioca', aipim: 'mandioca', jerimum: 'abobora', mexerica: 'tangerina', bergamota: 'tangerina' };

const cache = {};
function lerTabela(arquivo, lista, prefixo) {
  cache[arquivo] ??= fetch('/' + arquivo + '.csv').then(r => { if (!r.ok) throw new Error(lista); return r.text(); }).then(t => t.trim().split('\n').map(l => {
    const [id, nome, k, p, c, g, f, med] = l.split('|');
    return {
      id: prefixo + id, lista, nome, busca: limpa(nome), por100: { k: +k || 0, p: +p || 0, c: +c || 0, l: +g || 0, f: +f || 0 },
      medidas: (med ?? '').split(';').filter(Boolean).map(m => { const [n, q] = m.split(':'); return { n: n.replace('- ', '').replace(/,$/, '').replace('arroz/servir', 'servir'), g: +q }; }),
    };
  })).catch(e => { cache[arquivo] = null; throw e; });
  return cache[arquivo];
}

export const linhaIngrediente = (i) => i.nome + (i.medida ? ': ' + i.medida : '') + (num(i.g) && !/\d\s*(g|ml)\b/.test(i.medida ?? '') ? (i.medida ? ' (' + br(num(i.g)) + ' g)' : ': ' + br(num(i.g)) + ' g') : '');

/* Alimentos e receitas da própria nutri (guardados até algo mudar) */
export const esquecerMeus = () => { cache.meus = null; };
function lerMeus() {
  cache.meus ??= Promise.all([supabase.from('alimentos_proprios').select('*').order('nome'), supabase.from('receitas').select('*').order('nome')]).then(([a, r]) => [
    ...(a.data ?? []).map(x => ({ id: 'm' + x.id, lista: 'Meus', nome: x.nome, busca: limpa(x.nome), por100: x.por100, medidas: x.medidas ?? [] })),
    ...(r.data ?? []).map(x => ({
      id: 'r' + x.id, lista: 'Receita', nome: x.nome, busca: limpa(x.nome), por100: x.por100, medidas: num(x.porcao_g) ? [{ n: 'porção', g: num(x.porcao_g) }] : [], conferir: !!x.revisar,
      receita: { rendimento: x.rendimento, ingredientes: (x.ingredientes ?? []).map(linhaIngrediente), preparo: x.preparo ?? '' },
    })),
  ]);
  return cache.meus;
}

/* Medidas caseiras: "2 colheres de sopa" */
const plural = (p) => (p === 'pires' ? p : /ão$/.test(p) ? p.slice(0, -2) + 'ões' : /[rz]$/.test(p) ? p + 'es' : /s$/.test(p) ? p : p + 's');
export const porExtenso = (q, n) => q.toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + ' ' + (q < 2 ? n : n.split(' ').map((w, i) => (i === 0 || (i === 1 && /^[a-zà-ú]+$/.test(w) && w !== 'de') || /^(chei[ao]|ras[ao])$/.test(w) ? plural(w) : w)).join(' '));
export function comMedida(m, q) { return { mn: m.n, mq: String(q).replace('.', ','), medida: num(q) ? porExtenso(num(q), m.n) : '', g: num(q) ? String(r1(num(q) * m.g)).replace('.', ',') : '' }; }

export function SeletorMedida({ a, onMudar }) {
  if (!a.medidas?.length) return null;
  const m = a.medidas.find(x => x.n === a.mn);
  return (
    <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
      {m && <input className="input-field" style={{ ...mini, width: 52 }} inputMode="decimal" aria-label={'Quantas medidas de ' + a.nome} value={a.mq} onChange={e => onMudar({ ...comMedida(m, e.target.value), mq: e.target.value })} />}
      <select className="select-field" style={{ ...mini, width: 'auto', maxWidth: 210 }} aria-label={'Escolher medida de ' + a.nome} value={m ? a.mn : ''} onChange={e => { const x = a.medidas.find(y => y.n === e.target.value); onMudar(x ? comMedida(x, num(a.mq) || 1) : { mn: '', mq: '' }); }}>
        <option value="">Medidas prontas</option>
        {a.medidas.map(x => <option key={x.n} value={x.n}>{x.n} ({br(x.g)} g)</option>)}
      </select>
    </span>
  );
}

export function BuscaAlimento({ onEscolher, onManual, semReceitas }) {
  const [todos, setTodos] = useState([]);
  const [falhou, setFalhou] = useState([]);
  const [lista, setLista] = useState('');
  const [q, setQ] = useState('');
  async function carregar() {
    const rs = await Promise.allSettled([lerMeus(), lerTabela('taco', 'TACO', ''), lerTabela('ibge', 'IBGE', 'i')]);
    setTodos(rs.flatMap(r => r.value ?? []));
    setFalhou(['Meus alimentos', 'TACO', 'IBGE'].filter((_, i) => rs[i].status === 'rejected'));
  }
  useEffect(() => { carregar(); }, []);
  const palavras = limpa(q).split(' ').filter(Boolean);
  const comeca = (a) => [palavras[0], OUTROS_NOMES[palavras[0]]].some(w => w && (a.busca + ' ').startsWith(w + ' '));
  const nota = (a) => (/^(Meus|Receita)$/.test(a.lista) ? 8 : 0) + (comeca(a) ? 4 : 0) + (a.busca.startsWith(palavras[0]) ? 2 : 0) + (a.lista === 'TACO' ? 1 : 0);
  const achados = palavras.length ? todos.filter(a => (!lista || a.lista === lista) && !(semReceitas && a.receita) && palavras.every(w => a.busca.includes(w) || (OUTROS_NOMES[w] && a.busca.includes(OUTROS_NOMES[w]))))
    .sort((a, b) => nota(b) - nota(a) || a.nome.length - b.nome.length) : [];
  return (
    <div style={{ marginTop: 10 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <input className="input-field" style={{ flex: '1 1 220px', width: 'auto' }} aria-label="Adicionar alimento" placeholder={semReceitas ? 'Adicionar ingrediente' : 'Adicionar alimento ou receita: arroz, ovo, tapioca...'} value={q} onFocus={carregar} onChange={e => setQ(e.target.value)} />
        <select className="select-field" style={{ flex: '0 1 160px', width: 'auto' }} aria-label="Lista de alimentos" value={lista} onChange={e => setLista(e.target.value)}>
          <option value="">Todas as listas</option><option value="TACO">TACO</option><option value="IBGE">IBGE</option><option value="Meus">Meus alimentos</option>{!semReceitas && <option value="Receita">Minhas receitas</option>}
        </select>
      </div>
      {falhou.length > 0 && <div style={{ fontSize: 13, color: 'var(--red)', marginTop: 6 }}>Não carregou: {falhou.join(', ')}. Atualize a página ou lance o alimento à mão.</div>}
      {palavras.length > 0 && (
        <div style={{ border: '0.5px solid var(--border)', borderRadius: 8, marginTop: 4, overflow: 'hidden' }}>
          <div style={{ maxHeight: 330, overflowY: 'auto' }}>
            {achados.slice(0, 40).map(a => (
              <button key={a.id} onClick={() => { onEscolher(a); setQ(''); }} style={linhaBusca}>
                <span style={{ flex: 1 }}>{a.nome}{a.conferir && <i className="ti ti-alert-triangle" style={{ color: 'var(--orange)', marginLeft: 6 }} title="Conferir" aria-label="Conferir"></i>}</span>
                <span style={{ color: 'var(--text3)', fontSize: 12, textAlign: 'right' }}>{a.por100 ? Math.round(a.por100.k) + ' kcal em 100 g' : 'sem valores'} · {a.lista}</span>
              </button>
            ))}
          </div>
          {achados.length > 40 && <div style={{ ...linhaBusca, cursor: 'default', color: 'var(--text3)' }}>Mais {achados.length - 40}. Continue digitando.</div>}
          <button onClick={() => { onManual(q.trim()); setQ(''); }} style={{ ...linhaBusca, fontWeight: 500 }}>
            <i className="ti ti-pencil" aria-hidden="true"></i> Lançar "{q.trim()}" à mão
          </button>
        </div>
      )}
    </div>
  );
}
const linhaBusca = { width: '100%', display: 'flex', gap: 10, alignItems: 'center', padding: '10px 12px', border: 'none', borderBottom: '0.5px solid #f5f0e8', background: 'var(--white)', textAlign: 'left', fontSize: 13, cursor: 'pointer', color: 'inherit', fontFamily: 'var(--font-sans)' };
