import { useState } from 'react';
import { abrirTimbrado, esc } from '../../lib/timbrado.js';
import { idadeEm } from '../../lib/antropometria.js';
import { CLASSES, inicioGestacao, idadeGestacional, partoPrevisto, trimestre, classeImc, faixa, faixaTotal, lerGanho } from '../../lib/gestacao.js';
import { num } from './_alimentos.jsx';
import { useArea, Campo, Escolha, Tabela, tabelaHtml, Erro, Historico, hoje, grade } from './_clinico.jsx';

const br = (d) => d.split('-').reverse().join('/');
const f = (n, c = 1) => n.toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c });
const comSinal = (n) => (n > 0 ? '+' : '') + f(n) + ' kg';
const semanas = (ig) => ig.semanas + ' semanas' + (ig.dias ? ' e ' + ig.dias + (ig.dias === 1 ? ' dia' : ' dias') : '');

function calcular(d) {
  const inicio = inicioGestacao(d), pre = num(d.peso), c = classeImc(pre, num(d.altura)), gem = d.tipo === 'gemelar', agora = idadeGestacional(inicio, hoje());
  const pontos = !inicio || !pre ? [] : d.pesos.filter(p => p.data && num(p.kg)).map(p => { const ig = idadeGestacional(inicio, p.data), g = num(p.kg) - pre; return ig && { ...p, ig, g, leitura: c ? lerGanho(c.k, ig.dec, g, gem) : '' }; }).filter(Boolean).sort((a, b) => a.data.localeCompare(b.data));
  const u = pontos.at(-1), total = c && faixaTotal(c.k, gem), dpp = partoPrevisto(inicio), fx = u && c && faixa(c.k, u.ig.dec, gem);
  const linhas = [agora && ['Idade gestacional hoje', semanas(agora), trimestre(agora.semanas) + 'º trimestre'], dpp && ['Data provável do parto', br(dpp), 'Conta pela última menstruação ou pela semana informada. O ultrassom prevalece.'], c && ['IMC antes da gestação', f(c.imc) + ' kg/m²', CLASSES[c.k]],
    c && ['Ganho recomendado até o fim', total ? f(total[0]) + ' a ' + f(total[1]) + ' kg' : 'sem faixa publicada', gem ? 'Gêmeos: recomendação provisória, Institute of Medicine, 2009' : 'Ministério da Saúde, 2022 (Kac e Carrilho)'],
    u && ['Ganho até ' + br(u.data), comSinal(u.g), semanas(u.ig) + (u.leitura ? '. ' + u.leitura : '')], fx && ['Faixa para essa semana', f(fx[0]) + ' a ' + f(fx[1]) + ' kg', 'As referências são de 13, 27 e 40 semanas. Entre elas, o app faz uma estimativa em linha reta.']].filter(Boolean);
  return { inicio, c, gem, pontos, linhas, u };
}

function Grafico({ c, pontos, gem }) {
  if (!c || gem) return null;
  const W = 640, H = 280, sem = Array.from({ length: 28 }, (_, i) => 13 + i), fx = sem.map(s => faixa(c.k, s)), gs = pontos.map(p => p.g);
  const min = Math.floor(Math.min(-3, ...gs) - 1), max = Math.ceil(Math.max(14, ...gs) + 1), x = s => 44 + s / 42 * (W - 60), y = g => 14 + (max - g) / (max - min) * (H - 50);
  const area = 'M' + [[0, 0], ...sem.map((s, i) => [s, fx[i][1]])].map(([s, g]) => x(s) + ' ' + y(g)).join('L') + 'L' + [...sem.map((s, i) => [s, fx[i][0]]).reverse()].map(([s, g]) => x(s) + ' ' + y(g)).join('L') + 'Z';
  return (
    <figure style={{ margin: '14px 0' }}>
      <svg viewBox={'0 0 ' + W + ' ' + H} role="img" aria-label="Ganho de peso por semana de gestação, com a faixa recomendada" style={{ width: '100%', height: 'auto', fontSize: 12 }}>
        <path d={area} fill="var(--green)" opacity=".16" />
        {Array.from({ length: Math.floor((max - min) / 4) + 1 }, (_, i) => Math.ceil(min / 4) * 4 + i * 4).filter(g => g <= max).map(g => <g key={g}><line x1="44" x2={W - 16} y1={y(g)} y2={y(g)} stroke="var(--border)" strokeWidth={g === 0 ? 1.5 : 0.7} /><text x="36" y={y(g) + 4} textAnchor="end" fill="var(--text3)">{g}</text></g>)}
        {[0, 7, 13, 20, 27, 34, 40].map(s => <text key={s} x={x(s)} y={H - 18} textAnchor="middle" fill="var(--text3)">{s}</text>)}
        <text x={W / 2} y={H - 3} textAnchor="middle" fill="var(--text3)">Semanas de gestação (ganho em kg)</text>
        <polyline points={pontos.map(p => x(p.ig.dec) + ',' + y(p.g)).join(' ')} fill="none" stroke="var(--dark)" strokeWidth="2" />
        {pontos.map(p => <circle key={p.k} cx={x(p.ig.dec)} cy={y(p.g)} r="4.5" fill="var(--dark)"><title>{br(p.data) + ': ' + comSinal(p.g)}</title></circle>)}
      </svg>
      <figcaption style={{ fontSize: 12, color: 'var(--text3)' }}>Área clara: faixa recomendada para o IMC antes da gestação. Linha: ganho registrado.</figcaption>
    </figure>
  );
}

export default function Gestacional({ paciente, nutriId }) {
  const linha = (x = {}) => ({ k: Math.random().toString(36).slice(2), data: hoje(), kg: '', ...x });
  const novo = () => ({ peso: '', altura: '', dum: '', semanas: '', dias: '', em: hoje(), tipo: 'unica', pesos: [linha()], obs: '' });
  const [d, setD] = useState(null);
  const [aviso, setAviso] = useState(null);
  const reg = useArea('gestante', paciente.id, nutriId);
  const muda = (x) => { setAviso(null); setD(o => ({ ...o, ...x })); }, c = (k) => ({ valor: d[k], onMudar: v => muda({ [k]: v }) });
  const r = d && calcular(d), idade = idadeEm(paciente.nascimento, hoje())?.anos;
  async function salvar() {
    if (!r.inicio || !r.c) return setAviso('Preencha peso antes da gestação, altura e a última menstruação (ou as semanas).');
    if (!idadeGestacional(r.inicio, d.em || hoje())) return setAviso('A data informada não combina com uma gestação em curso. Confira.');
    if (await reg.salvar({ id: d.id, titulo: d.tipo === 'gemelar' ? 'Gestação gemelar' : 'Gestação', data: r.inicio, dados: { ...d, id: undefined, pesos: d.pesos.filter(p => p.data && num(p.kg)) } })) { setD(null); setAviso('Acompanhamento salvo.'); }
  }
  const pdf = (x) => { const y = calcular(x); abrirTimbrado({ titulo: 'Acompanhamento gestacional', paciente: paciente.nome, meta: ['<b>Data:</b> ' + br(hoje())], corpo: '<section class="longa"><h2>Resumo</h2>' + tabelaHtml(y.linhas) + '</section>' + (y.pontos.length ? '<section class="longa"><h2>Peso por consulta</h2>' + tabelaHtml(y.pontos.map(p => [br(p.data) + ', ' + semanas(p.ig), f(num(p.kg)) + ' kg (' + comSinal(p.g) + ')', p.leitura])) + '</section>' : '') + (x.obs?.trim() ? '<section><h2>Observações</h2><div class="texto">' + esc(x.obs) + '</div></section>' : '') }); };
  return (
    <>
      <Erro texto={reg.erro} />
      <div className="card" style={{ padding: 18 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}><div style={{ flex: '1 1 240px' }}><div className="card-title">Acompanhamento gestacional</div><div className="card-sub">Ganho de peso, idade gestacional e parto previsto. Só você vê.</div></div>{!d && <button className="btn" onClick={() => { setAviso(null); setD(novo()); }}>Iniciar acompanhamento</button>}</div>
        {d && (
          <div style={{ marginTop: 16 }}>
            <div style={grade}>
              <Campo rotulo="Peso antes da gestação (kg)" {...c('peso')} /><Campo rotulo="Altura (cm)" {...c('altura')} /><Escolha rotulo="Tipo de gestação" {...c('tipo')} opcoes={[['unica', 'Única'], ['gemelar', 'Gemelar']]} /><Campo rotulo="Última menstruação" tipo="date" {...c('dum')} />
              {!d.dum && <><Campo rotulo="Ou semanas" {...c('semanas')} /><Campo rotulo="Dias" {...c('dias')} /><Campo rotulo="Contadas em" tipo="date" {...c('em')} /></>}
            </div>
            {idade !== undefined && idade < 18 && <Erro texto="As faixas de ganho de peso valem para adultas. Para adolescentes, use como apoio e siga o pré-natal." />}
            <div className="field-label" style={{ marginTop: 16 }}>Peso em cada consulta</div>
            {d.pesos.map((p, i) => <div key={p.k} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'end', marginBottom: 8 }}><Campo rotulo="Data" tipo="date" aria-label={'Data do peso ' + (i + 1)} valor={p.data} onMudar={data => muda({ pesos: d.pesos.map(x => (x.k === p.k ? { ...x, data } : x)) })} /><Campo rotulo="Peso (kg)" aria-label={'Peso ' + (i + 1)} valor={p.kg} onMudar={kg => muda({ pesos: d.pesos.map(x => (x.k === p.k ? { ...x, kg } : x)) })} /><button className="btn-outline" aria-label={'Tirar peso ' + (i + 1)} onClick={() => muda({ pesos: d.pesos.filter(x => x.k !== p.k) })}><i className="ti ti-x" aria-hidden="true"></i> Tirar</button></div>)}
            <button className="btn-outline" onClick={() => muda({ pesos: [...d.pesos, linha()] })}><i className="ti ti-plus" aria-hidden="true"></i> Adicionar peso</button>
            {r.linhas.length > 0 && <div style={{ background: 'var(--bg2)', borderRadius: 10, padding: 14, margin: '14px 0' }}><Tabela linhas={r.linhas} /></div>}
            <Grafico {...r} />
            <label style={{ display: 'block', margin: '12px 0' }}><span className="field-label">Observações</span><textarea className="input-field" rows={3} value={d.obs} onChange={e => muda({ obs: e.target.value })} /></label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><button className="btn" onClick={salvar}>Salvar acompanhamento</button><button className="btn-outline" disabled={!r.linhas.length} onClick={() => pdf(d)}>Imprimir ou salvar PDF</button><button className="btn-outline" onClick={() => { if (window.confirm('Fechar? O que não foi salvo se perde.')) setD(null); }}>Fechar</button></div>
          </div>
        )}
        {aviso && <div role="status" style={{ fontSize: 14, marginTop: 12 }}>{aviso}</div>}
      </div>
      <Historico titulo="Gestações acompanhadas" itens={reg.lista} onExcluir={reg.excluir} onPdf={x => pdf(x.dados)} onAbrir={x => { setAviso(null); setD({ ...novo(), ...x.dados, id: x.id, pesos: [...x.dados.pesos, linha()] }); window.scrollTo(0, 0); }} resumo={x => { const y = calcular(x.dados); return y.u ? 'Último ganho: ' + comSinal(y.u.g) + (y.u.leitura ? '. ' + y.u.leitura : '') : 'Sem peso registrado'; }} />
    </>
  );
}
