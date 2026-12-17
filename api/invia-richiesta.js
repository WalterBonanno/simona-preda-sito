export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Metodo non consentito.' });
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ ok: false, error: 'RESEND_API_KEY non configurata su Vercel.' });
  }

  const toEmail = process.env.EMAIL_DESTINATARIO || 'bonannow@gmail.com';
  const fromEmail = process.env.EMAIL_MITTENTE || 'Simona Preda Sito <onboarding@resend.dev>';

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const nome = String(body.nome || '').trim();
    const contatto = String(body.contatto || '').trim();
    const ambito = String(body.ambito || '').trim();
    const nodo = String(body.nodo || '').trim();
    const leggeCheck = Boolean(body.leggeCheck);

    if (!nome || !contatto || !ambito || !nodo || !leggeCheck) {
      return res.status(400).json({ ok: false, error: 'Compila tutti i campi richiesti e conferma la presa visione.' });
    }

    const escapeHtml = (s) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

    const html = `
      <div style="font-family: Arial, sans-serif; color: #24343A; max-width: 600px; margin: 0 auto; border: 1px solid #4E665C; background: #F5F2EB; padding: 28px;">
        <p style="font-size: 12px; letter-spacing: 0.1em; text-transform: uppercase; color: #AD8057; font-weight: bold; margin: 0 0 8px;">
          Nuova Richiesta · Colloquio di Idoneità
        </p>
        <h2 style="margin: 0 0 18px; color: #24343A;">Richiesta ricevuta dal sito Simona Preda</h2>
        <table style="width: 100%; border-collapse: collapse; background: #EAE6DC;">
          <tr><td style="padding: 10px 14px; border-bottom: 1px solid #ccc; font-weight: bold;">Nome e Cognome</td><td style="padding: 10px 14px; border-bottom: 1px solid #ccc;">${escapeHtml(nome)}</td></tr>
          <tr><td style="padding: 10px 14px; border-bottom: 1px solid #ccc; font-weight: bold;">WhatsApp / Email</td><td style="padding: 10px 14px; border-bottom: 1px solid #ccc;">${escapeHtml(contatto)}</td></tr>
          <tr><td style="padding: 10px 14px; border-bottom: 1px solid #ccc; font-weight: bold;">Ambito prevalente</td><td style="padding: 10px 14px; border-bottom: 1px solid #ccc;">${escapeHtml(ambito)}</td></tr>
          <tr><td style="padding: 10px 14px; border-bottom: 1px solid #ccc; font-weight: bold;">Nodo su cui fare chiarezza</td><td style="padding: 10px 14px; border-bottom: 1px solid #ccc;">${escapeHtml(nodo)}</td></tr>
          <tr><td style="padding: 10px 14px; font-weight: bold;">Presa visione Legge 4/2013</td><td style="padding: 10px 14px;">Confermata</td></tr>
        </table>
      </div>
    `;

    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        subject: `Colloquio di Idoneità — ${nome}`,
        html,
      }),
    });

    const data = await r.json();
    if (!r.ok) {
      return res.status(r.status).json({ ok: false, error: data.message || 'Errore invio email Resend.' });
    }

    return res.status(200).json({ ok: true, id: data.id });
  } catch (err) {
    return res.status(500).json({ ok: false, error: 'Errore interno durante invio richiesta.' });
  }
}
