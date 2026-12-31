import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../../lib/supabase.js';
import { dataBR } from '../../lib/utils.js';

// Arquivo de pacientes antigos (tabela pacientes_antigos, vinda do Webdiet).
// Só guarda os dados: não cria conta, não envia e-mail e não conta como paciente ativa.

function linkWhatsApp(telefone) {
  const n = (telefone ?? '').replace(/\D/g, '');
  // Só vira link quando é celular brasileiro completo: DDD + 9 dígitos
  const m = n.match(/^(?:55)?(\d{2}9\d{8})$/);
  return m ? `https://wa.me/55${m[1]}` : null;
}

const semAcento = (s) => (s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export default function PacientesAntigos({ busca }) {
  const [lista, setLista] = useState([]);
  const [aberto, setAberto] = useState(false);

  useEffect(() => {
    supabase
      .from('pacientes_antigos')
      .select('id, nome, telefone, email, nascimento, paciente_desde, etiquetas')
      .order('nome')
      .then(({ data }) => setLista(data ?? []));
  }, []);

  const q = semAcento(busca.trim());
  const filtrados = useMemo(
    () => (q ? lista.filter(p => semAcento(p.nome).includes(q) || semAcento(p.email).includes(q)) : lista),
    [lista, q]
  );

  if (lista.length === 0) return null;
  const mostrar = aberto || q !== '';

  return (
    <div style={{ marginTop: 22 }}>
      <button className="btn-outline" onClick={() => setAberto(v => !v)} aria-expanded={mostrar}>
        <i className="ti ti-archive" aria-hidden="true"></i>{' '}
        Pacientes antigos ({q ? `${filtrados.length} de ${lista.length}` : lista.length}){' '}
        <i className={`ti ti-chevron-${mostrar ? 'up' : 'down'}`} aria-hidden="true"></i>
      </button>

      {mostrar && (
        <div className="card" style={{ padding: 0, marginTop: 10, overflowX: 'auto' }}>
          <table className="table">
            <thead>
              <tr>
                <th>Nome</th>
                <th>Telefone</th>
                <th>Email</th>
                <th>Nascimento</th>
                <th>Paciente desde</th>
              </tr>
            </thead>
            <tbody>
              {filtrados.map(p => {
                const wa = linkWhatsApp(p.telefone);
                return (
                  <tr key={p.id}>
                    <td>
                      <div style={{ fontWeight: 500 }}>{p.nome}</div>
                      {p.etiquetas && <div style={{ fontSize: 12, color: 'var(--text3)' }}>{p.etiquetas}</div>}
                    </td>
                    <td>{wa ? <a href={wa} target="_blank" rel="noopener noreferrer">{p.telefone}</a> : (p.telefone ?? '—')}</td>
                    <td>{p.email ?? '—'}</td>
                    <td>{p.nascimento ? dataBR(p.nascimento) : '—'}</td>
                    <td>{p.paciente_desde ? dataBR(p.paciente_desde) : '—'}</td>
                  </tr>
                );
              })}
              {filtrados.length === 0 && (
                <tr><td colSpan={5}>Ninguém encontrado entre os pacientes antigos.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
