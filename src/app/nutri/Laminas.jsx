import { useEffect, useRef, useState } from 'react';
import { LAMINAS, carregarFundo, paginaLamina, imprimirLamina } from '../../lib/laminas.js';

const L = 794, A = 1123; // A4 em pixels

/* A folha de verdade, reduzida para caber na largura disponível */
function Folha({ lamina, svg }) {
  const caixa = useRef(null);
  const [larg, setLarg] = useState(0);
  useEffect(() => { const o = new ResizeObserver(([e]) => setLarg(e.contentRect.width)); o.observe(caixa.current); return () => o.disconnect(); }, []);
  return (
    <div ref={caixa} style={{ width: '100%', aspectRatio: L + ' / ' + A, overflow: 'hidden', background: '#fff', borderRadius: 6, border: '0.5px solid var(--border)' }}>
      {svg && larg > 0 && <iframe title={'Lâmina ' + lamina.titulo} srcDoc={paginaLamina(lamina, svg)} tabIndex={-1} scrolling="no" style={{ width: L, height: A, border: 0, transform: 'scale(' + larg / L + ')', transformOrigin: '0 0', pointerEvents: 'none', display: 'block' }} />}
    </div>
  );
}

export default function Laminas() {
  const [svg, setSvg] = useState(null);
  const [erro, setErro] = useState(false);
  const [aberta, setAberta] = useState(null);
  useEffect(() => { carregarFundo().then(setSvg, () => setErro(true)); }, []);
  const temas = [...new Set(LAMINAS.map(l => l.tema))];
  return (
    <>
      <div className="card" style={{ padding: 18 }}><div className="card-title">Lâminas</div><div className="card-sub">Material de uma página, com a sua marca, para imprimir ou entregar em PDF. A paciente não vê esta área.</div></div>
      {erro && <div role="alert" className="card" style={{ padding: 16 }}>Não consegui carregar o papel timbrado. Atualize a página.</div>}
      {aberta && (
        <div className="card" style={{ padding: 18 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 14 }}><div className="card-title" style={{ flex: '1 1 180px' }}>{aberta.titulo}</div><button className="btn" disabled={!svg} onClick={() => imprimirLamina(aberta, svg)}>Imprimir ou salvar PDF</button><button className="btn-outline" onClick={() => setAberta(null)}>Voltar às lâminas</button></div>
          <div style={{ maxWidth: L, margin: '0 auto' }}><Folha lamina={aberta} svg={svg} /></div>
        </div>
      )}
      {!aberta && temas.map(t => (
        <section key={t}>
          <div className="section-label" style={{ marginTop: 8 }}>{t}</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 16 }}>
            {LAMINAS.filter(l => l.tema === t).map(l => (
              <article key={l.id} className="card" style={{ padding: 12, margin: 0 }}>
                <Folha lamina={l} svg={svg} />
                <div style={{ fontWeight: 600, fontSize: 14, margin: '10px 0 8px' }}>{l.titulo}</div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}><button className="btn-outline" aria-label={'Ver ' + l.titulo} onClick={() => { setAberta(l); window.scrollTo(0, 0); }}>Ver</button><button className="btn" aria-label={'PDF de ' + l.titulo} disabled={!svg} onClick={() => imprimirLamina(l, svg)}>PDF</button></div>
              </article>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
