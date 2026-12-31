// Avisa a paciente, por e-mail, que há um questionário esperando por ela.
// Só a nutri dona do envio consegue disparar. O e-mail não cita o conteúdo
// do questionário, porque é dado de saúde.
//
// Variáveis no Netlify (Site configuration → Environment variables):
//   SMTP_USER  e-mail que envia (ex.: conta do Gmail)
//   SMTP_PASS  senha de app do Gmail (nunca a senha normal da conta)
import nodemailer from 'nodemailer';

const json = (status, corpo) => new Response(JSON.stringify(corpo), {
  status, headers: { 'Content-Type': 'application/json' },
});
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const umaLinha = (t) => String(t ?? '').replace(/[\r\n]+/g, ' ').trim();

export default async function handler(req) {
  if (req.method !== 'POST') return json(405, { motivo: 'metodo' });

  const { SMTP_USER, SMTP_PASS, VITE_SUPABASE_URL: base, VITE_SUPABASE_ANON_KEY: apikey } = process.env;
  if (!SMTP_USER || !SMTP_PASS) return json(503, { motivo: 'sem_configuracao' });

  const auth = req.headers.get('authorization') ?? '';
  if (!auth.startsWith('Bearer ')) return json(401, { motivo: 'login' });
  const corpo = await req.json().catch(() => ({}));
  const envioId = String(corpo.envioId ?? '');
  if (!/^[0-9a-f-]{36}$/i.test(envioId)) return json(400, { motivo: 'envio' });

  // As consultas usam o login de quem chamou, então o RLS do banco continua valendo.
  const headers = { apikey, Authorization: auth };
  const userRes = await fetch(`${base}/auth/v1/user`, { headers });
  if (!userRes.ok) return json(401, { motivo: 'login' });
  const user = await userRes.json();

  const sel = 'nutri_id,respondido_em,paciente:pacientes(nome,email),nutri:nutris(nome)';
  const envRes = await fetch(`${base}/rest/v1/checkin_envios?id=eq.${envioId}&select=${sel}`, { headers });
  const envio = envRes.ok ? (await envRes.json())[0] : null;
  if (!envio || envio.nutri_id !== user.id) return json(404, { motivo: 'envio' });
  if (envio.respondido_em) return json(409, { motivo: 'respondido' });
  if (!envio.paciente?.email) return json(422, { motivo: 'sem_email' });

  const nome = umaLinha(envio.paciente.nome).split(' ')[0];
  const nutri = umaLinha(envio.nutri?.nome) || 'Sua nutricionista';
  const link = `${process.env.URL || new URL(req.url).origin}/paciente/checkin/${envioId}`;
  const abertura = corpo.lembrete === true
    ? 'Passando para lembrar do questionário que deixei para você no nosso app.'
    : 'Deixei um questionário para você no nosso app.';
  const texto = 'Responda com calma, do jeito que é na vida real. Não tem resposta certa nem errada, e nada ali é para te julgar.';
  const acesso = 'Se o app pedir, entre com o seu e-mail e a sua senha.';

  const porta = Number(process.env.SMTP_PORT || 465);
  const transporte = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com', port: porta, secure: porta === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
    connectionTimeout: 7000, greetingTimeout: 7000, socketTimeout: 8000,
  });
  try {
    await transporte.sendMail({
      from: { name: nutri, address: SMTP_USER },
      to: { name: umaLinha(envio.paciente.nome), address: envio.paciente.email },
      subject: corpo.lembrete === true ? 'Lembrete: tem um questionário esperando por você' : 'Tem um questionário novo para você',
      text: `Oi, ${nome}!\n\n${abertura}\n\n${texto}\n\nResponder: ${link}\n\n${acesso}\n\n${nutri}`,
      html: `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.6;color:#2b2a33;max-width:520px">
<p>Oi, ${esc(nome)}!</p><p>${abertura}</p><p>${texto}</p>
<p style="margin:28px 0"><a href="${esc(link)}" style="background:#1f5f5b;color:#ffffff;padding:14px 24px;border-radius:8px;text-decoration:none;font-weight:bold">Responder questionário</a></p>
<p style="font-size:14px;color:#625f70">${acesso}</p><p>${esc(nutri)}</p></div>`,
    });
  } catch (e) {
    console.error('Falha no envio do e-mail:', e?.code, e?.responseCode);
    return json(502, { motivo: e?.code === 'EAUTH' ? 'senha' : 'envio_email' });
  }
  return json(200, { ok: true });
}
