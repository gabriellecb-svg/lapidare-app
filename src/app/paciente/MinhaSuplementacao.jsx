import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase.js';
import { useSession } from '../../lib/session.jsx';
import { dataBR } from '../../lib/utils.js';
import { TEXTO_MARCAS, RODAPE, mostrarDose, marcasDiferentes } from '../../lib/suplementacao.js';

const caixa = { padding: 16, fontSize: 16, lineHeight: 1.55 };
const Bloco = ({ titulo, children }) => children ? <div style={{ marginTop: 14 }}><div style={{ fontWeight: 600 }}>{titulo}</div><div style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{children}</div></div> : null;

/* Só leitura: o banco entrega apenas as prescrições ativas ou pausadas da própria paciente */
export default function MinhaSuplementacao() {
  const { user } = useSession();
  const [lista, setLista] = useState(null);
  const [falhou, setFalhou] = useState(false);
  useEffect(() => {
    if (!user) return;
    supabase.from('suplementacao_prescricoes').select('id, status, nutriente, forma, dose, unidade, horario, modo_uso, data_inicio, duracao, data_revisao, para_que_serve, observar_rotulo, quando_parar, justificativa_marca_unica, marcas:suplementacao_marcas(id, marca, produto, dose_porcao, equivalencia)')
      .eq('paciente_id', user.id).in('status', ['ativa', 'pausada']).order('status').order('nutriente').then(({ data, error }) => { setFalhou(!!error); setLista(data ?? []); });
  }, [user]);

  if (lista === null) return <div className="empty-state"><div className="empty-sub">Carregando…</div></div>;
  if (falhou) return <div className="card" style={caixa} role="alert">Não consegui carregar sua suplementação agora. Feche e abra o app de novo. Se continuar, me avise.</div>;
  if (!lista.length) return <div className="card" style={caixa}>Você não tem suplementação prescrita no momento.</div>;
  return (
    <>
      {lista.map(p => {
        const marcas = [...p.marcas].sort((a, b) => a.marca.localeCompare(b.marca, 'pt-BR') || (a.produto ?? '').localeCompare(b.produto ?? '', 'pt-BR'));
        return (
          <article key={p.id} className="card" style={caixa}>
            {p.status === 'pausada' && <div style={{ background: 'var(--orange-soft)', color: 'var(--orange)', borderRadius: 10, padding: '10px 12px', fontWeight: 600, marginBottom: 12 }}>Pausado pela sua nutricionista</div>}
            <h2 style={{ fontSize: 19, fontWeight: 600, margin: 0 }}>{p.nutriente}</h2>
            {p.forma && <div>{p.forma}</div>}
            <div style={{ fontSize: 24, fontWeight: 700, margin: '8px 0 2px' }}>{mostrarDose(p.dose, p.unidade)}</div>
            {p.horario && <div>{p.horario}</div>}
            <Bloco titulo="Como usar">{p.modo_uso}</Bloco>
            <Bloco titulo="Para que serve">{p.para_que_serve}</Bloco>
            <Bloco titulo="Período">{[p.data_inicio && 'Início em ' + dataBR(p.data_inicio), p.duracao, p.data_revisao && 'Revisão em ' + dataBR(p.data_revisao)].filter(Boolean).join('\n')}</Bloco>
            <Bloco titulo="O que observar no rótulo">{p.observar_rotulo}</Bloco>
            <Bloco titulo="Quando parar e me avisar">{p.quando_parar}</Bloco>
            {marcas.length > 0 && (
              <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--hair)' }}>
                <div style={{ fontWeight: 600 }}>{marcas.length > 1 ? 'Opções de marca' : 'Marca'}</div>
                <p style={{ margin: '4px 0 10px' }}>{marcasDiferentes(marcas) > 1 ? TEXTO_MARCAS : [p.justificativa_marca_unica, 'Não recebo comissão.'].filter(Boolean).join(' ')}</p>
                <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                  {marcas.map(m => <li key={m.id} style={{ border: '1px solid var(--hair)', borderRadius: 12, padding: '10px 12px', marginBottom: 8 }}><div style={{ fontWeight: 600 }}>{m.marca}</div>{m.produto && <div>{m.produto}</div>}{m.dose_porcao && <div>Por porção: {m.dose_porcao}</div>}{m.equivalencia && <div>{m.equivalencia}</div>}</li>)}
                </ul>
              </div>
            )}
          </article>
        );
      })}
      <p style={{ fontSize: 15, lineHeight: 1.6, color: 'var(--ink-soft)', margin: '6px 20px 24px' }}>{RODAPE}</p>
    </>
  );
}
