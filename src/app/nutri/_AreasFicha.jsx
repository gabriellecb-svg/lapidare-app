import Textos from './_Textos.jsx';
import HistoricoConsultas from './_HistoricoConsultas.jsx';
import Farmacos from './_Farmacos.jsx';
import Gestacional from './_Gestacional.jsx';
import FinanceiroPaciente from './_FinanceiroPaciente.jsx';
import AvaliacaoIntegrada from './_AvaliacaoIntegrada.jsx';

export default function AreasFicha({ tab, paciente, nutriId, onAba }) {
  const p = { paciente, nutriId };
  if (['prontuario', 'geral', 'orientacoes', 'documentos'].includes(tab)) return <Textos key={tab} area={tab} {...p} />;
  if (tab === 'historico') return <HistoricoConsultas {...p} />;
  if (tab === 'farmaco') return <Farmacos {...p} />;
  if (tab === 'gestante') return <Gestacional {...p} />;
  if (tab === 'financeiro') return <FinanceiroPaciente {...p} />;
  if (tab === 'integrada') return <AvaliacaoIntegrada {...p} onAba={onAba} />;
  return null;
}
