import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase.js';
import { abrirTimbrado } from '../../lib/timbrado.js';
import { DOBRAS, CIRC, CIRC2, PROTOCOLOS, idadeEm, avaliar, avaliarCrianca, carregarOMS, estimarAltura, estimarPeso } from '../../lib/antropometria.js';
import { useRegistros, Campo, Escolha, Tabela, tabelaHtml, Erro, Historico, hoje, sexoDe, numeros, grade } from './_clinico.jsx';

const txt = (n, c = 1) => String(Math.round(n * 10 ** c) / 10 ** c).replace('.', ',');
const COMPARA = [['imc', 'IMC', ''], ['rcq', 'Relação cintura/quadril', ''], ['pct', 'Gordura (dobras)', '%'], ['mlg', 'Massa livre de gordura', ' kg'], ['musculo', 'Massa muscular', ' kg'], ['bio_pct', 'Gordura (bioimpedância)', '%']];
const MEDIDAS = [['peso', 'Peso', ' kg'], ['altura', 'Altura', ' cm'], ...CIRC.map(([k, n]) => [k, n, ' cm']), ...CIRC2.flatMap(([k, n]) => [[k + '_e', n + ' (esq.)', ' cm'], [k + '_d', n + ' (dir.)', ' cm']]), ...DOBRAS.map(([k, n]) => [k, 'Dobra ' + n.toLowerCase(), ' mm']), ['umero', 'Diâmetro do úmero', ' cm'], ['punho', 'Diâmetro do punho', ' cm'], ['femur', 'Diâmetro do fêmur', ' cm'], ['bio_musc', 'Massa muscular (bioimpedância)', ' kg'], ['bio_agua', 'Água corporal', ' kg'], ['bio_osso', 'Massa óssea (bioimpedância)', ' kg'], ['bio_visc', 'Gordura visceral', ''], ['bio_idade', 'Idade metabólica', ' anos']];

function Secao({ titulo, aberta, children }) {
  return <details open={aberta} style={{ borderTop: '0.5px solid var(--border)', padding: '12px 0' }}><summary style={{ cursor: 'pointer', fontWeight: 600, fontSize: 14, marginBottom: 10 }}>{titulo}</summary>{children}</details>;
}

export default function Antropometria({ paciente, nutriId }) {
  const novo = () => ({ data: hoje(), nasc: paciente.nascimento ?? '', sexo: sexoDe(paciente), protocolo: 'pollock3', equacao: 'siri', v: {} });
  const [f, setF] = useState(novo);
  const [id, setId] = useState(null);
  const [oms, setOms] = useState(null);
  const [aviso, setAviso] = useState(null);
  const reg = useRegistros('antropometria', paciente.id, nutriId);
  const muda = (x) => { setAviso(null); setF(o => ({ ...o, ...x })); };
  const med = (k) => ({ valor: f.v[k], onMudar: x => muda({ v: { ...f.v, [k]: x } }) });

  useEffect(() => {
    carregarOMS().then(setOms, () => setAviso('As curvas da OMS não carregaram. Atualize a página para classificar crianças.'));
    supabase.from('peso_registros').select('kg, altura_cm').eq('paciente_id', paciente.id).order('data', { ascending: false }).limit(20).then(({ data }) => {
      const alt = data?.find(x => x.altura_cm)?.altura_cm;
      if (alt) setF(o => (o.v.altura || !(idadeEm(o.nasc, o.data)?.anos >= 19) ? o : { ...o, v: { ...o.v, altura: txt(alt) } }));
    });
  }, [paciente.id]);

  function calcular(d) {
    const v = numeros(d.v), idade = idadeEm(d.nasc, d.data), crianca = idade && idade.meses <= 228 && idade.anos < 19;
    const r = avaliar(v, { sexo: d.sexo, idade, protocolo: d.protocolo, equacao: d.equacao });
    return { ...r, idade, crianca, linhas: crianca && oms ? [...avaliarCrianca(oms, v, d.sexo, idade.meses), ...r.linhas] : r.linhas };
  }
  const r = calcular(f), v = numeros(f.v), dobras = PROTOCOLOS[f.protocolo]?.dobras(f.sexo) ?? [];
  const antes = reg.lista.find(x => x.id !== id && x.data <= f.data), ra = antes && calcular(antes.dados), va = antes && numeros(antes.dados.v);
  const compara = antes ? [...MEDIDAS.slice(0, 1).map(([k, n, u]) => [n, va[k], v[k], u]), ...COMPARA.map(([k, n, u]) => [n, ra.n[k], r.n[k], u, k === 'rcq' ? 2 : 1]), ...MEDIDAS.slice(2).map(([k, n, u]) => [n, va[k], v[k], u])].filter(x => x[1] && x[2]) : [];

  function estimar(qual) {
    const falta = [];
    if (qual === 'altura') { if (!v.joelho) falta.push('altura do joelho'); if (!r.idade) falta.push('nascimento'); }
    else [['braco_e', 'braço relaxado esquerdo'], ['pant_e', 'panturrilha esquerda'], ['se', 'dobra subescapular'], ['joelho', 'altura do joelho']].forEach(([k, n]) => { if (!v[k]) falta.push(n); });
    if (falta.length) return setAviso('Para estimar, preencha: ' + falta.join(', ') + '.');
    muda({ v: { ...f.v, [qual]: qual === 'altura' ? txt(estimarAltura(v.joelho, r.idade.anos, f.sexo), 0) : txt(estimarPeso({ braco: v.braco_e, pant: v.pant_e, se: v.se, joelho: v.joelho }, f.sexo)) } });
  }
  async function salvar() {
    if (!v.peso) return setAviso('Preencha pelo menos o peso.');
    if (await reg.salvar({ id, titulo: r.crianca ? 'Avaliação infantil' : 'Avaliação', data: f.data, dados: f })) { setF({ ...novo(), v: r.crianca ? {} : { altura: f.v.altura } }); setId(null); setAviso('Avaliação salva.'); }
  }
  function pdf(d) {
    const x = calcular(d), n = numeros(d.v), p = PROTOCOLOS[d.protocolo], usou = x.n.pct !== undefined;
    abrirTimbrado({
      titulo: 'Avaliação antropométrica', paciente: paciente.nome, meta: ['<b>Data:</b> ' + d.data.split('-').reverse().join('/') + (x.idade ? ' · ' + (x.idade.anos < 2 ? x.idade.meses + ' meses' : x.idade.anos + ' anos') : '')],
      corpo: '<section class="longa"><h2>Resultados</h2>' + tabelaHtml(x.linhas) + '</section><section class="longa"><h2>Medidas</h2>' + tabelaHtml(MEDIDAS.filter(([k]) => n[k]).map(([k, t, u]) => [t, txt(n[k], 2) + u])) + '</section>'
        + '<small>' + (usou ? 'Dobras: ' + p.ref + (p.dc ? '. Percentual por ' + (d.equacao === 'brozek' ? 'Brozek, 1963' : 'Siri, 1961') : '') + '. ' : '') + (x.crianca ? 'Curvas de crescimento: OMS, 2006 e 2007.' : '') + '</small>',
    });
  }

  return (
    <>
      <Erro texto={reg.erro} />
      <div className="card" style={{ padding: 18 }}>
        <div className="card-title">{id ? 'Editar avaliação' : 'Nova avaliação antropométrica'}</div>
        <div className="card-sub" style={{ marginBottom: 14 }}>Preencha só o que você mediu. Os resultados aparecem na hora e só você vê.</div>
        <div style={grade}>
          <Campo rotulo="Data da avaliação" tipo="date" valor={f.data} onMudar={data => muda({ data })} />
          <Campo rotulo="Nascimento" tipo="date" valor={f.nasc} onMudar={nasc => muda({ nasc })} />
          <Escolha rotulo="Sexo" valor={f.sexo} onMudar={sexo => muda({ sexo })} opcoes={[['F', 'Feminino'], ['M', 'Masculino']]} />
          <Campo rotulo="Peso (kg)" {...med('peso')} /><Campo rotulo="Altura (cm)" {...med('altura')} />
        </div>
        {!r.idade && <div style={{ fontSize: 13, color: 'var(--orange)', margin: '10px 0' }}>Preencha o nascimento para calcular o que depende da idade.</div>}
        <div style={{ height: 14 }}></div>
        <Secao titulo="Circunferências (cm)">
          <div style={grade}>{CIRC.map(([k, n]) => <Campo key={k} rotulo={n} {...med(k)} />)}{CIRC2.flatMap(([k, n]) => ['e', 'd'].map(l => <Campo key={k + l} rotulo={n + (l === 'e' ? ', esquerdo' : ', direito')} {...med(k + '_' + l)} />))}</div>
        </Secao>
        <Secao titulo="Dobras cutâneas (mm)">
          <div style={{ ...grade, marginBottom: 12 }}>
            <Escolha rotulo="Protocolo" valor={f.protocolo} onMudar={protocolo => muda({ protocolo })}>{Object.entries(PROTOCOLOS).map(([k, p]) => <option key={k} value={k}>{p.nome}</option>)}<option value="">Nenhum</option></Escolha>
            {PROTOCOLOS[f.protocolo]?.dc && <Escolha rotulo="Percentual de gordura por" valor={f.equacao} onMudar={equacao => muda({ equacao })} opcoes={[['siri', 'Siri (1961)'], ['brozek', 'Brozek (1963)']]} />}
          </div>
          <div style={grade}>{[...DOBRAS].sort((a, b) => dobras.includes(b[0]) - dobras.includes(a[0])).map(([k, n]) => <Campo key={k} rotulo={n + (dobras.includes(k) ? ' (usada)' : '')} {...med(k)} />)}</div>
        </Secao>
        <Secao titulo="Diâmetros ósseos (cm)"><div style={grade}><Campo rotulo="Punho" {...med('punho')} /><Campo rotulo="Fêmur" {...med('femur')} /><Campo rotulo="Úmero" {...med('umero')} /></div></Secao>
        <Secao titulo="Bioimpedância"><div style={grade}><Campo rotulo="Gordura (%)" {...med('bio_pct')} /><Campo rotulo="Massa muscular (kg)" {...med('bio_musc')} /><Campo rotulo="Água corporal (kg)" {...med('bio_agua')} /><Campo rotulo="Massa óssea (kg)" {...med('bio_osso')} /><Campo rotulo="Gordura visceral" {...med('bio_visc')} /><Campo rotulo="Idade metabólica" {...med('bio_idade')} /></div></Secao>
        <Secao titulo="Paciente acamada ou que não fica em pé">
          <div style={{ ...grade, alignItems: 'end' }}><Campo rotulo="Altura do joelho (cm)" {...med('joelho')} /><button className="btn-outline" onClick={() => estimar('altura')}>Estimar altura</button><button className="btn-outline" onClick={() => estimar('peso')}>Estimar peso</button></div>
          <div style={{ fontSize: 12, color: 'var(--text3)', marginTop: 8 }}>Equações de Chumlea (1985 e 1988), feitas com pessoas idosas.</div>
        </Secao>
        {r.linhas.length > 0 && <div style={{ background: 'var(--bg2)', borderRadius: 10, padding: 14, margin: '6px 0 14px' }}><strong>Resultados</strong><Tabela linhas={r.linhas} /></div>}
        {compara.length > 0 && <div style={{ background: 'var(--bg2)', borderRadius: 10, padding: 14, marginBottom: 14 }}><strong>Mudança desde {antes.data.split('-').reverse().join('/')}</strong><Tabela linhas={compara.map(([n, a, b, u, c = 1]) => [n, (b - a > 0 ? '+' : '') + txt(b - a, c) + u, txt(a, c) + u + ' → ' + txt(b, c) + u])} /></div>}
        {aviso && <div role="status" style={{ fontSize: 14, marginBottom: 10 }}>{aviso}</div>}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn" onClick={salvar}>Salvar avaliação</button>
          <button className="btn-outline" disabled={!r.linhas.length} onClick={() => pdf(f)}>Imprimir ou salvar PDF</button>
          {id && <button className="btn-outline" onClick={() => { setId(null); setF(novo()); }}>Cancelar edição</button>}
        </div>
      </div>
      <Historico titulo="Avaliações salvas" itens={reg.lista} onExcluir={reg.excluir} onPdf={x => pdf(x.dados)} onAbrir={x => { setId(x.id); setF(x.dados); setAviso(null); window.scrollTo(0, 0); }}
        resumo={x => { const c = calcular(x.dados), p = numeros(x.dados.v).peso; return [p && txt(p) + ' kg', c.n.imc && 'IMC ' + txt(c.n.imc), c.n.pct && txt(c.n.pct) + '% de gordura'].filter(Boolean).join(' · '); }} />
    </>
  );
}
