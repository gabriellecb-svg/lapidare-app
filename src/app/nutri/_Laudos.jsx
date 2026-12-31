import { useRef, useState } from 'react';
import { supabase } from '../../lib/supabase.js';
import { abrirTimbrado, esc } from '../../lib/timbrado.js';
import { idadeEm } from '../../lib/antropometria.js';
import { CAMPOS, extrair, lerLaudo } from '../../lib/laudos.js';
import { lerArquivo } from '../../lib/lerArquivo.js';
import { Campo, Escolha, tabelaHtml, Historico, hoje, sexoDe, numeros, grade } from './_clinico.jsx';

const NOME = { bio: 'Bioimpedância', cal: 'Calorimetria indireta' };
const BALDE = 'prescricoes';
const br = (d) => d.split('-').reverse().join('/');
const Alerta = ({ children }) => <div role="alert" style={{ background: 'var(--orange-bg)', color: 'var(--orange)', borderRadius: 8, padding: '8px 12px', fontSize: 13, margin: '8px 0' }}>{children}</div>;

/* Bioimpedância e calorimetria: anexa, lê e interpreta. reg = registros de tipo "energia" */
export default function Laudos({ paciente, reg, onUsar }) {
  const [d, setD] = useState(null);
  const [andamento, setAndamento] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [busy, setBusy] = useState(false);
  const entrada = useRef(null), tipo = useRef('bio'), vez = useRef(0);
  const muda = (x) => { setAviso(null); setD(o => ({ ...o, ...x })); };
  const ler = (x) => lerLaudo(x.exame, numeros(x.v), { sexo: x.sexo, idade: idadeEm(x.nasc, x.data) });
  const r = d && ler(d);

  const escolher = (t) => { if (d && !window.confirm('Trocar o laudo aberto? O que não foi salvo se perde.')) return; tipo.current = t; entrada.current.value = ''; entrada.current.click(); };
  async function anexar(e) {
    const arq = e.target.files?.[0], eu = ++vez.current, exame = tipo.current;
    if (!arq) return;
    if (!/^image\/|pdf$/.test(arq.type) && !/\.(pdf|jpe?g|png|webp)$/i.test(arq.name)) return setAviso('Escolha um PDF ou uma foto (JPG ou PNG).');
    if (arq.size > 15 * 1024 * 1024) return setAviso('O arquivo passa de 15 MB. Envie uma versão menor.');
    setAviso(null); setD(null);
    const base = { exame, arq, nomeArq: arq.name, data: hoje(), nasc: paciente.nascimento ?? '', sexo: sexoDe(paciente), v: {}, trechos: {}, parecer: '' };
    try {
      const t = await lerArquivo(arq, x => eu === vez.current && setAndamento(x));
      if (eu !== vez.current) return;
      const x = extrair(exame, t.linhas, t.largura), n = Object.keys(x.v).length;
      setD({ ...base, v: x.v, trechos: x.trechos, foto: t.foto, data: x.data ?? hoje(), semData: !x.data, achados: n });
    } catch (err) {
      console.error(err);
      if (eu === vez.current) setD({ ...base, achados: 0, semData: true });
    }
    if (eu === vez.current) setAndamento(null);
  }

  async function salvar() {
    if (!r.linhas.length) return setAviso('Preencha pelo menos um valor do laudo.');
    setBusy(true); setAviso(null);
    let caminho = d.caminho ?? null;
    if (d.arq) {
      const ext = (d.arq.name.split('.').pop() || 'pdf').toLowerCase().replace(/[^a-z0-9]/g, '');
      caminho = paciente.id + '/laudos/' + Date.now() + '-' + d.exame + '.' + ext;
      const { error } = await supabase.storage.from(BALDE).upload(caminho, d.arq, { contentType: d.arq.type || undefined });
      if (error) { setBusy(false); return setAviso('Não consegui guardar o arquivo: ' + error.message); }
    }
    const ok = await reg.salvar({ id: d.id, titulo: NOME[d.exame], data: d.data || hoje(), dados: { exame: d.exame, v: d.v, nasc: d.nasc, sexo: d.sexo, data: d.data || hoje(), parecer: d.parecer, caminho, nomeArq: d.nomeArq } });
    if (!ok && d.arq) await supabase.storage.from(BALDE).remove([caminho]);
    setBusy(false);
    if (ok) { setD(null); setAviso('Laudo e leitura salvos.'); }
  }
  async function verArquivo(caminho) {
    const janela = window.open('', '_blank');
    const { data, error } = await supabase.storage.from(BALDE).createSignedUrl(caminho, 300);
    if (error) { janela?.close(); return setAviso('Não consegui abrir o arquivo: ' + error.message); }
    if (janela) { janela.opener = null; janela.location.href = data.signedUrl; }
  }
  async function excluir(x) {
    if (await reg.excluir(x) && x.dados.caminho) await supabase.storage.from(BALDE).remove([x.dados.caminho]);
  }
  function pdf(x) {
    const y = ler(x);
    abrirTimbrado({
      titulo: NOME[x.exame], paciente: paciente.nome, meta: ['<b>Data do exame:</b> ' + br(x.data)],
      corpo: '<section class="longa"><h2>Resultado</h2>' + tabelaHtml(y.linhas.map(([a, b, c, fonte]) => [a, b, [c, fonte].filter(Boolean).join(' · ')])) + '</section>'
        + (y.resumo.length ? '<section><h2>Leitura</h2><ul>' + y.resumo.map(t => '<li>' + esc(t) + '</li>').join('') + '</ul></section>' : '')
        + (x.parecer?.trim() ? '<section><h2>Diagnóstico nutricional</h2><div class="texto">' + esc(x.parecer) + '</div></section>' : ''),
    });
  }
  function usar() {
    const { altura, peso } = d.v, c = { data: d.data, nasc: d.nasc, sexo: d.sexo, ...(peso && { peso }), ...(altura && { altura }) };
    onUsar(d.exame === 'bio' ? { ...c, mlg: r.mlg } : { ...c, ger: r.ger });
  }

  return (
    <>
      <div className="card" style={{ padding: 18 }}>
        <div className="card-title">Bioimpedância e calorimetria</div>
        <div className="card-sub" style={{ marginBottom: 14 }}>Anexe o PDF ou a foto do laudo. O app acha os valores e já faz a leitura.</div>
        <input ref={entrada} type="file" accept="application/pdf,image/jpeg,image/png,image/webp" hidden aria-label="Arquivo do laudo" onChange={anexar} />
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn" disabled={!!andamento || busy} onClick={() => escolher('bio')}><i className="ti ti-paperclip" aria-hidden="true"></i> Anexar bioimpedância</button>
          <button className="btn" disabled={!!andamento || busy} onClick={() => escolher('cal')}><i className="ti ti-paperclip" aria-hidden="true"></i> Anexar calorimetria</button>
        </div>
        {andamento && <div role="status" style={{ fontSize: 14, marginTop: 12 }}>{andamento}</div>}
        {d && (
          <div style={{ marginTop: 18, borderTop: '0.5px solid var(--border)', paddingTop: 16 }}>
            <div style={{ fontWeight: 600, fontSize: 15 }}>{NOME[d.exame]}</div>
            <div style={{ fontSize: 13, color: 'var(--text3)', overflowWrap: 'anywhere' }}>{d.nomeArq}</div>
            {d.achados === 0 && <Alerta>Não encontrei os valores neste arquivo. Digite os que você tem e a leitura aparece na hora.</Alerta>}
            {d.achados > 0 && <Alerta>{d.foto ? 'Li por foto, e foto pode trocar números. ' : ''}Confira cada valor com o laudo antes de salvar.</Alerta>}
            {d.semData && <Alerta>Não achei a data do exame. Coloquei a de hoje.</Alerta>}
            <div style={{ ...grade, gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', margin: '14px 0' }}>
              <Campo rotulo="Data do exame" tipo="date" valor={d.data} onMudar={data => muda({ data, semData: false })} />
              <Campo rotulo="Nascimento" tipo="date" valor={d.nasc} onMudar={nasc => muda({ nasc })} />
              <Escolha rotulo="Sexo" valor={d.sexo} onMudar={sexo => muda({ sexo })} opcoes={[['F', 'Feminino'], ['M', 'Masculino']]} />
              {CAMPOS[d.exame].map(c => <div key={c.k}><Campo rotulo={c.n} valor={d.v[c.k]} onMudar={x => muda({ v: { ...d.v, [c.k]: x } })} />{d.trechos?.[c.k] && <div style={{ fontSize: 12, color: 'var(--text3)', marginTop: 3, overflowWrap: 'anywhere' }}>No laudo: {d.trechos[c.k]}</div>}</div>)}
            </div>
            {r.conferir.map(t => <Alerta key={t}>{t}</Alerta>)}
            {r.linhas.length > 0 && (
              <div style={{ background: 'var(--bg2)', borderRadius: 10, padding: 16, margin: '14px 0' }}>
                <div style={{ fontWeight: 600, fontSize: 15 }}>Leitura do exame</div>
                {r.resumo.length > 0 && <ul style={{ margin: '8px 0 14px', paddingLeft: 18, fontSize: 14, lineHeight: 1.6 }}>{r.resumo.map(t => <li key={t}>{t}</li>)}</ul>}
                {r.linhas.map(([a, b, c, fonte, at]) => (
                  <div key={a} style={{ display: 'flex', flexWrap: 'wrap', gap: '2px 12px', borderTop: '0.5px solid var(--border)', padding: '8px 0', fontSize: 14 }}>
                    <span style={{ flex: '1 1 180px' }}>{a}</span><strong style={{ flex: '0 1 150px' }}>{b}</strong>
                    <span style={{ flex: '2 1 240px', color: at ? 'var(--orange)' : undefined, fontWeight: at ? 600 : 400 }}>{c}{fonte && <span style={{ display: 'block', fontSize: 12, fontWeight: 400, color: 'var(--text3)' }}>{fonte}</span>}</span>
                  </div>
                ))}
              </div>
            )}
            <label style={{ display: 'block', marginBottom: 14 }}><span className="field-label">Seu diagnóstico nutricional</span><textarea className="input-field" rows={3} value={d.parecer} placeholder="A leitura acima é automática. O diagnóstico é seu." onChange={e => muda({ parecer: e.target.value })} /></label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className="btn" disabled={busy} onClick={salvar}>{busy ? 'Salvando…' : 'Salvar laudo e leitura'}</button>
              {(r.mlg > 0 || (r.ger > 0 && !r.suspeito)) && <button className="btn-outline" onClick={usar}>{d.exame === 'bio' ? 'Usar peso e massa magra no cálculo' : 'Usar o gasto medido no cálculo'}</button>}
              <button className="btn-outline" disabled={!r.linhas.length} onClick={() => pdf(d)}>Imprimir ou salvar PDF</button>
              {d.caminho && <button className="btn-outline" onClick={() => verArquivo(d.caminho)}>Ver o laudo original</button>}
              <button className="btn-outline" onClick={() => { setD(null); setAviso(null); }}>Fechar</button>
            </div>
          </div>
        )}
        {aviso && <div role="status" style={{ fontSize: 14, marginTop: 12 }}>{aviso}</div>}
      </div>
      <Historico titulo="Laudos salvos" itens={reg.lista.filter(x => x.dados.exame)} onExcluir={excluir} onPdf={x => pdf(x.dados)} onAbrir={x => { setAviso(null); setD({ ...x.dados, id: x.id }); window.scrollTo(0, 0); }} resumo={x => ler(x.dados).resumo.slice(0, 2).join(' ') || x.dados.nomeArq} />
    </>
  );
}
