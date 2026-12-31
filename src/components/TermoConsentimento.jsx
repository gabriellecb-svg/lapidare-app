import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { useSession } from '../lib/session.jsx';

// Versão do termo. Se atualizar o texto abaixo, incrementa a versão
// e todas as pacientes precisam aceitar de novo.
export const TERMO_VERSAO = '1.2';

const TERMO_HTML = `
<h3>1. Sobre este aplicativo</h3>
<p>
  Este aplicativo é o seu espaço de acompanhamento nutricional com a
  nutricionista Gabrielle Cavalcante Barbosa, CRN6 39827. Aqui ficam seu plano,
  suas medidas, fotos, suplementos e a nossa conversa.
</p>

<h3>2. Quem pode aceitar este termo</h3>
<p>
  Se você tem 18 anos ou mais, o aceite é seu. Se a pessoa acompanhada for
  criança ou adolescente, quem aceita é a mãe, o pai ou o responsável legal,
  que também cuida do acesso ao app.
</p>

<h3>3. Dados que coletamos</h3>
<ul>
  <li><strong>Cadastro:</strong> nome, e-mail, data de nascimento.</li>
  <li><strong>Saúde:</strong> peso, medidas, % de gordura, informações clínicas, fotos de evolução.</li>
  <li><strong>Comportamento:</strong> aderência ao plano, hábitos, suplementos, check-ins, fotos de refeições.</li>
  <li><strong>Comunicação:</strong> histórico de mensagens com a nutricionista.</li>
</ul>

<h3>4. Sigilo</h3>
<p>
  <strong>Seus dados pessoais são sigilosos.</strong> Os dados de saúde são
  considerados sensíveis pela LGPD e são usados só para o seu acompanhamento
  nutricional. Eles não são vendidos nem usados em publicidade.
</p>

<h3>5. Fotos de evolução</h3>
<p>
  São opcionais. Nenhuma foto é publicada ou mostrada a outra pessoa sem uma
  autorização sua, separada e por escrito.
</p>

<h3>6. Seus direitos (LGPD)</h3>
<p>De acordo com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018), você pode a qualquer momento:</p>
<ul>
  <li>Pedir uma cópia dos seus dados;</li>
  <li>Corrigir informações incorretas;</li>
  <li>Pedir a exclusão da sua conta e dos seus dados;</li>
  <li>Retirar este consentimento.</li>
</ul>
<p>
  É só falar pelo chat, pelo e-mail nutrigabybarbosa@gmail.com ou pelo
  WhatsApp (84) 99651-7605. Alguns
  registros do atendimento podem precisar ser guardados pelo prazo que a lei
  e o conselho profissional exigem.
</p>

<h3>7. Responsabilidade profissional</h3>
<p>
  Este app é uma <strong>ferramenta de acompanhamento</strong>: não substitui
  a consulta nem a orientação médica. Em caso de mal-estar, procure
  atendimento médico.
</p>

<p style="margin-top: 20px; font-size: 12px; color: var(--muted);">
  <strong>Versão ${TERMO_VERSAO}</strong> · Ao clicar em "Aceito e continuar",
  você confirma que leu, entendeu e concorda com os termos acima.
</p>
`;

export default function TermoConsentimento({ children }) {
  const { user, profile, role, refreshProfile } = useSession();
  const [aceitando, setAceitando] = useState(false);
  const [erro, setErro] = useState(null);

  // Só aplica pra paciente
  if (role !== 'paciente' || !profile) return children;

  // Já aceitou (esta versão ou versão posterior)
  if (profile.termo_aceito_em && profile.termo_versao === TERMO_VERSAO) {
    return children;
  }

  async function aceitar() {
    setErro(null);
    setAceitando(true);
    const { error } = await supabase.from('pacientes').update({
      termo_aceito_em: new Date().toISOString(),
      termo_versao: TERMO_VERSAO,
    }).eq('id', user.id);
    setAceitando(false);
    if (error) {
      setErro('Não foi possível salvar: ' + error.message);
      return;
    }
    if (typeof refreshProfile === 'function') {
      await refreshProfile();
    } else {
      window.location.reload();
    }
  }

  return (
    <div style={{
      position: 'fixed', inset: 0,
      background: 'var(--bg, #f5f1e8)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 1000, padding: 16,
      fontFamily: 'var(--font-sans)',
    }}>
      <div style={{
        background: '#ffffff',
        borderRadius: 16,
        maxWidth: 560, width: '100%', maxHeight: '92vh',
        display: 'flex', flexDirection: 'column',
        boxShadow: '0 10px 40px rgba(0,0,0,.15)',
      }}>
        <div style={{
          padding: '20px 24px 12px',
          borderBottom: '0.5px solid var(--hair, #e6dfd0)',
        }}>
          <div style={{
            fontSize: 10, letterSpacing: '.2em', textTransform: 'uppercase',
            color: 'var(--gold-deep, #a08456)', fontWeight: 500, marginBottom: 4,
          }}>
            Antes de começar
          </div>
          <div style={{ fontSize: 20, fontWeight: 500, color: 'var(--ink, #2b2b2b)' }}>
            Termo de uso e privacidade
          </div>
          <div style={{ fontSize: 12, color: 'var(--muted, #999)', marginTop: 4 }}>
            Leitura rápida — proteção dos seus dados (LGPD)
          </div>
        </div>

        <div style={{
          padding: '16px 24px',
          overflow: 'auto', flex: 1,
          fontSize: 13, lineHeight: 1.6, color: 'var(--ink, #2b2b2b)',
        }}
          dangerouslySetInnerHTML={{ __html: TERMO_HTML }}
        />

        {erro && (
          <div style={{
            margin: '0 24px 8px', padding: '8px 12px',
            background: 'var(--red-bg, #ffe9e6)', color: 'var(--red, #c93b3b)',
            borderRadius: 8, fontSize: 12,
          }}>{erro}</div>
        )}

        <div style={{
          padding: '14px 24px 18px',
          borderTop: '0.5px solid var(--hair, #e6dfd0)',
        }}>
          <button onClick={aceitar} disabled={aceitando}
            style={{
              width: '100%', padding: '14px 18px',
              background: '#2b2b2b', color: '#ffffff',
              border: 'none', borderRadius: 10,
              fontSize: 14, fontWeight: 500, cursor: 'pointer',
              fontFamily: 'var(--font-sans)',
              opacity: aceitando ? 0.7 : 1,
            }}>
            {aceitando ? 'Salvando...' : 'Aceito e continuar'}
          </button>
          <div style={{
            fontSize: 11, color: 'var(--muted, #999)',
            textAlign: 'center', marginTop: 8, lineHeight: 1.4,
          }}>
            Se preferir não aceitar, feche o app e fale com sua nutricionista.
          </div>
        </div>
      </div>
    </div>
  );
}
