import { useEffect, useRef, useState } from 'react';
import { supabase } from '../../lib/supabase.js';
import { abrirTimbrado } from '../../lib/timbrado.js';
import { idadeEm, avaliar } from '../../lib/antropometria.js';
import { FORMULAS, INJURIA, ESTADO, calcularEnergia } from '../../lib/energia.js';
import { useRegistros, Campo, Escolha, Tabela, tabelaHtml, Erro, Historico, hoje, sexoDe, numeros, grade } from './_clinico.jsx';
import Laudos from './_Laudos.jsx';

const kcal = (n) => Math.round(n).toLocaleString('pt-BR') + ' kcal';
const sinal = (n) => (n > 0 ? '+' : '') + kcal(n);
const txt = (n) => String(Math.round(n * 10) / 10).replace('.', ',');
const fatoresDe = (f, s) => (typeof f?.fa === 'function' ? f.fa(s) : f?.fa ?? null);

export default function CalculoEnergetico({ paciente, nutriId }) {
  const novo = () => ({ titulo: 'Cálculo energético', data: hoje(), nasc: paciente.nascimento ?? '', sexo: sexoDe(paciente), formula: 'mifflin', atividade: '', injuria: 0, est: 1, v: {} });
  const [d, setD] = useState(novo);
  const [id, setId] = useState(null);
  const [aviso, setAviso] = useState(null);
  const caixa = useRef(null);
  const reg = useRegistros('energia', paciente.id, nutriId);
  const antro = useRegistros('antropometria', paciente.id, nutriId);
  const muda = (x) => { setAviso(null); setD(o => ({ ...o, ...x })); };
  const c = (k) => ({ valor: d.v[k], onMudar: x => muda({ v: { ...d.v, [k]: x } }) });

  useEffect(() => {
    supabase.from('peso_registros').select('kg, altura_cm').eq('paciente_id', paciente.id).order('data', { ascending: false }).limit(20).then(({ data }) => {
      const kg = data?.find(x => x.kg)?.kg, alt = data?.find(x => x.altura_cm)?.altura_cm;
      setD(o => ({ ...o, v: { ...(kg ? { peso: txt(kg) } : {}), ...(alt ? { altura: txt(alt) } : {}), ...o.v } }));
    });
  }, [paciente.id]);

  function conta(d) {
    const f = FORMULAS.find(x => x.id === d.formula), v = numeros(d.v), idade = idadeEm(d.nasc, d.data), fs = fatoresDe(f, d.sexo);
    if (!f) return { r: { falta: 'Escolha uma fórmula.' } };
    const bebe = f.g === 'Crianças e adolescentes' && !f.tmb && idade?.anos < 3;
    if (fs && d.atividade === '' && !bebe) return { f, v, idade, fs, bebe, r: { falta: 'Escolha o nível de atividade.' } };
    const x = fs?.[bebe ? 0 : d.atividade]?.[0] ?? 1;
    const r = calcularEnergia(f, { p: v.peso, a: v.altura, h: v.altura / 100, mlg: v.mlg, i: idade?.anos, d: idade?.dec, m: idade?.meses, s: d.sexo, nv: x, fa: x, sem: v.sem, est: ESTADO[d.est][0], lac: v.lac, kcalkg: v.kcalkg, gp: v.gp, gc: v.gc, gl: v.gl, valor: v.valor },
      { injuria: f.tmb ? INJURIA[d.injuria][0] : 1, met: v.met, minutos: v.minutos, adicional: v.adicional, pesoAlvo: v.alvo, dias: v.dias });
    const linhas = r.falta ? [] : [r.tmb && ['Taxa metabólica basal', kcal(r.tmb)], ['Gasto energético total', kcal(r.base)], r.exercicio && ['Exercício (MET)', sinal(r.exercicio), 'Média por dia'], v.adicional && ['Adicional', sinal(v.adicional)],
      r.ajuste && ['Ajuste para o peso desejado', sinal(r.ajuste), 'De ' + txt(v.peso) + ' para ' + txt(v.alvo) + ' kg em ' + v.dias + ' dias (7.700 kcal por kg)'], ['Total do dia', kcal(r.get), v.peso ? txt(r.get / v.peso) + ' kcal/kg' : '']].filter(Boolean);
    return { f, v, idade, fs, bebe, r, linhas };
  }
  const { f, v, fs, bebe, r, linhas } = conta(d);
  const grupos = [...new Set(FORMULAS.map(x => x.g))];
  const baixo = r.tmb && r.get < r.tmb;

  function daAntropometria() {
    const a = antro.lista[0];
    if (!a) return setAviso('Nenhuma avaliação antropométrica salva ainda.');
    const n = numeros(a.dados.v), x = avaliar(n, { sexo: a.dados.sexo, idade: idadeEm(a.dados.nasc, a.data), protocolo: a.dados.protocolo, equacao: a.dados.equacao }).n, mlg = x.mlg || (n.bio_pct ? n.peso * (1 - n.bio_pct / 100) : 0);
    muda({ nasc: a.dados.nasc || d.nasc, v: { ...d.v, peso: n.peso ? txt(n.peso) : d.v.peso, altura: n.altura ? txt(n.altura) : d.v.altura, mlg: mlg ? txt(mlg) : '' } });
    setAviso('Dados da avaliação de ' + a.data.split('-').reverse().join('/') + '.');
  }
  function doLaudo(x) {
    const base = { ...d.v, ...(x.peso && { peso: x.peso }), ...(x.altura && { altura: x.altura }) };
    muda({ nasc: x.nasc || d.nasc, sexo: x.sexo, ...(x.ger ? { formula: 'tmbmanual', atividade: '', v: { ...base, valor: txt(x.ger) } } : { v: { ...base, mlg: txt(x.mlg) } }) });
    setAviso(x.ger ? 'Usei o gasto medido na calorimetria. Escolha o nível de atividade.' : 'Peso, altura e massa livre de gordura vieram da bioimpedância. Para usar a massa magra, escolha uma fórmula do grupo "Por massa livre de gordura".');
    caixa.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  async function salvar() {
    if (r.falta) return setAviso(r.falta);
    if (await reg.salvar({ id, titulo: d.titulo.trim() || 'Cálculo energético', data: d.data, dados: d })) { setId(null); setAviso('Cálculo salvo.'); }
  }
  function pdf(d) {
    const x = conta(d);
    abrirTimbrado({
      titulo: 'Cálculo energético', paciente: paciente.nome, meta: ['<b>Data:</b> ' + d.data.split('-').reverse().join('/')],
      corpo: '<section><h2>Resultado</h2>' + tabelaHtml(x.linhas) + '</section><section><h2>Como foi calculado</h2>' + tabelaHtml([['Fórmula', x.f.nome], x.v.peso && ['Peso', txt(x.v.peso) + ' kg'], x.v.altura && ['Altura', txt(x.v.altura) + ' cm'], x.f.mlg && ['Massa livre de gordura', txt(x.v.mlg) + ' kg'],
        x.fs && !x.bebe && ['Nível de atividade', x.fs[d.atividade][1]], x.f.tmb && +d.injuria && ['Fator injúria', INJURIA[d.injuria][1]]].filter(Boolean)) + '</section>',
    });
  }

  return (
    <>
      <Erro texto={reg.erro} />
      <Laudos paciente={paciente} reg={reg} onUsar={doLaudo} />
      <div ref={caixa} className="card" style={{ padding: 18, scrollMarginTop: 80 }}>
        <div className="card-title">{id ? 'Editar cálculo' : 'Novo cálculo energético'}</div>
        <div className="card-sub" style={{ marginBottom: 14 }}>Só você vê. Nada daqui vai para a paciente.</div>
        <div style={grade}>
          <Campo rotulo="Nome" valor={d.titulo} onMudar={titulo => muda({ titulo })} inputMode="text" />
          <Campo rotulo="Data" tipo="date" valor={d.data} onMudar={data => muda({ data })} />
          <Campo rotulo="Nascimento" tipo="date" valor={d.nasc} onMudar={nasc => muda({ nasc })} />
          <Escolha rotulo="Sexo" valor={d.sexo} onMudar={sexo => muda({ sexo, atividade: '' })} opcoes={[['F', 'Feminino'], ['M', 'Masculino']]} />
          <Campo rotulo="Peso (kg)" {...c('peso')} /><Campo rotulo="Altura (cm)" {...c('altura')} /><Campo rotulo="Massa livre de gordura (kg)" {...c('mlg')} />
        </div>
        <button className="btn-outline" style={{ margin: '12px 0' }} onClick={daAntropometria}>Usar a última antropometria</button>
        <div style={{ ...grade, gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))' }}>
          <Escolha rotulo="Fórmula" valor={d.formula} onMudar={formula => muda({ formula, atividade: '' })}>{grupos.map(g => <optgroup key={g} label={g}>{FORMULAS.filter(x => x.g === g).map(x => <option key={x.id} value={x.id}>{x.nome}</option>)}</optgroup>)}</Escolha>
          {fs && !bebe && <Escolha rotulo="Nível de atividade" valor={d.atividade} onMudar={atividade => muda({ atividade })}><option value="">Escolha</option>{fs.map(([x, n], i) => <option key={i} value={i}>{f.nivel ? n : n + ' (' + txt2(x) + ')'}</option>)}</Escolha>}
          {f?.tmb && <Escolha rotulo="Fator injúria" valor={d.injuria} onMudar={injuria => muda({ injuria })} opcoes={INJURIA.map(([x, n], i) => [i, n + ' (' + txt2(x) + ')'])} />}
          {f?.pede === 'gestante' && <><Campo rotulo="Semanas de gestação" {...c('sem')} /><Escolha rotulo="Estado nutricional antes da gestação" valor={d.est} onMudar={est => muda({ est })} opcoes={ESTADO.map(([, n], i) => [i, n])} /></>}
          {f?.pede === 'lactante' && <Campo rotulo="Meses de amamentação" {...c('lac')} />}
          {f?.pede === 'bolso' && <Campo rotulo="kcal por kg" {...c('kcalkg')} />}
          {f?.pede === 'macros' && <><Campo rotulo="Proteína (g/kg)" {...c('gp')} /><Campo rotulo="Carboidrato (g/kg)" {...c('gc')} /><Campo rotulo="Gordura (g/kg)" {...c('gl')} /></>}
          {(f?.pede === 'tmb' || f?.pede === 'get') && <Campo rotulo={f.pede === 'tmb' ? 'TMB (kcal)' : 'GET (kcal)'} {...c('valor')} />}
        </div>
        <details style={{ margin: '16px 0', borderTop: '0.5px solid var(--border)', paddingTop: 12 }}><summary style={{ cursor: 'pointer', fontWeight: 600, fontSize: 14, marginBottom: 10 }}>Exercício, adicional e peso desejado</summary>
          <div style={grade}><Campo rotulo="MET do exercício" {...c('met')} /><Campo rotulo="Minutos por semana" {...c('minutos')} /><Campo rotulo="Adicional (kcal/dia)" {...c('adicional')} /><Campo rotulo="Peso desejado (kg)" {...c('alvo')} /><Campo rotulo="Em quantos dias" {...c('dias')} /></div>
          <div style={{ fontSize: 12, color: 'var(--text3)', marginTop: 8 }}>Se o exercício já entrou no nível de atividade, não some de novo pelo MET.</div>
        </details>
        <div style={{ background: 'var(--bg2)', borderRadius: 10, padding: 14, marginBottom: 14 }}>
          {r.falta ? <span style={{ fontSize: 14 }}>{r.falta}</span> : <Tabela linhas={linhas} />}
          {baixo && <div style={{ color: 'var(--orange)', fontSize: 13, marginTop: 10 }}>O total ficou abaixo da taxa metabólica basal. Confira o peso desejado e o prazo.</div>}
        </div>
        {aviso && <div role="status" style={{ fontSize: 14, marginBottom: 10 }}>{aviso}</div>}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn" onClick={salvar}>Salvar cálculo</button>
          <button className="btn-outline" disabled={!!r.falta} onClick={() => pdf(d)}>Imprimir ou salvar PDF</button>
          {id && <button className="btn-outline" onClick={() => { setId(null); setD(o => ({ ...novo(), v: { peso: o.v.peso, altura: o.v.altura } })); }}>Cancelar edição</button>}
        </div>
      </div>
      <Historico titulo="Cálculos salvos" itens={reg.lista.filter(x => !x.dados.exame && !x.dados.area)} onExcluir={reg.excluir} onPdf={x => pdf(x.dados)} onAbrir={x => { setId(x.id); setD(x.dados); setAviso(null); caixa.current?.scrollIntoView({ block: 'start' }); }}
        resumo={x => { const y = conta(x.dados); return y.f?.nome + (y.r.falta ? '' : ' · ' + kcal(y.r.get)); }} />
    </>
  );
}
const txt2 = (n) => n.toLocaleString('pt-BR', { maximumFractionDigits: 3 });
