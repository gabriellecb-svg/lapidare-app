import { supabase } from './supabase.js';

const MOTIVOS = {
  sem_configuracao: 'o envio de e-mail ainda não foi configurado',
  senha: 'o Gmail recusou a senha de app',
  sem_email: 'a paciente está sem e-mail no cadastro',
  respondido: 'ela já respondeu',
  login: 'entre no app de novo',
};

/** Manda o e-mail de aviso de um envio. Devolve { ok, motivo } e nunca lança erro. */
export async function avisarPaciente(envioId, { lembrete = false } = {}) {
  try {
    const { data } = await supabase.auth.getSession();
    const res = await fetch('/.netlify/functions/avisar-paciente', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.session?.access_token ?? ''}` },
      body: JSON.stringify({ envioId, lembrete }),
    });
    if (res.ok) return { ok: true };
    const { motivo } = await res.json().catch(() => ({}));
    return { ok: false, motivo: MOTIVOS[motivo] ?? 'tente o botão Lembrete daqui a pouco' };
  } catch {
    return { ok: false, motivo: 'confira a internet' };
  }
}

/** Avisa várias pacientes, uma de cada vez. Devolve quantos e-mails saíram. */
export async function avisarVarias(ids) {
  let ok = 0, motivo = null;
  for (const id of ids) {
    const r = await avisarPaciente(id);
    if (r.ok) ok++; else motivo = r.motivo;
  }
  return { ok, motivo };
}
