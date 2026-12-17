import crypto from 'node:crypto';
import { next } from '@vercel/functions';

const COOKIE_NAME = 'sp_access';

function computeToken(secret) {
  return crypto
    .createHmac('sha256', secret)
    .update('simona-preda-access-v1')
    .digest('hex');
}

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a), 'utf8');
  const bufB = Buffer.from(String(b), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function getCookie(request, name) {
  const raw = request.headers.get('cookie') || '';
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    if (k === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return null;
}

function renderGateHtml(errorMsg = '') {
  const errorHtml = errorMsg
    ? `<p class="gate-error" role="alert">${errorMsg}</p>`
    : '';
  return `<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Accesso Riservato — Simona Preda</title>
  <link rel="icon" type="image/png" href="./assets/favicon.png" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Newsreader:ital,wght@0,500;1,400&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="./css/styles.css" />
  <style>
    .gate-wrap {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
      background-color: #F5F2EB;
    }
    .gate-card {
      width: 100%;
      max-width: 460px;
      background-color: #EAE6DC;
      border: 1px solid #4E665C;
      border-top: 4px solid #AD8057;
      padding: 40px 32px;
      text-align: center;
    }
    .gate-logo {
      height: 64px;
      width: auto;
      margin: 0 auto 20px;
    }
    .gate-card h1 {
      font-size: 1.85rem;
      margin-bottom: 10px;
    }
    .gate-sub {
      font-size: 0.96rem;
      color: #4E665C;
      margin-bottom: 24px;
    }
    .gate-form {
      display: flex;
      flex-direction: column;
      gap: 14px;
      text-align: left;
    }
    .gate-error {
      color: #8b261d;
      font-size: 0.9rem;
      font-weight: 600;
      text-align: center;
    }
  </style>
</head>
<body>
  <main class="gate-wrap">
    <section class="gate-card">
      <img src="./assets/logo-simona.png" alt="Simona Preda" class="gate-logo" />
      <span class="eyebrow">Area Riservata</span>
      <h1>Inserisci la parola d'accesso</h1>
      <p class="gate-sub">Questo sito è attualmente in anteprima riservata. Inserisci la parola segreta per continuare.</p>
      <form method="POST" class="gate-form">
        <div class="field-group">
          <label for="password">Parola segreta</label>
          <input type="password" id="password" name="password" placeholder="Inserisci la parola..." required autofocus />
        </div>
        ${errorHtml}
        <button type="submit" class="btn btn-primary" style="width: 100%;">Accedi al sito &rarr;</button>
      </form>
    </section>
  </main>
</body>
</html>`;
}

export default async function proxy(request) {
  const secret =
    process.env.Parolasegreta ||
    process.env.parolasegreta ||
    process.env.PAROLASEGRETA;
  if (!secret) {
    return new Response('Accesso bloccato: variabile parolasegreta non configurata su Vercel.', {
      status: 500,
      headers: { 'content-type': 'text/plain; charset=utf-8' },
    });
  }

  const expectedToken = computeToken(secret);

  if (request.method === 'POST') {
    const rawBody = await request.text();
    const params = new URLSearchParams(rawBody);
    const submitted = (params.get('password') || '').trim();

    if (safeEqual(submitted, secret.trim())) {
      const url = new URL(request.url);
      return new Response(null, {
        status: 303,
        headers: {
          location: url.pathname + url.search,
          'set-cookie': `${COOKIE_NAME}=${encodeURIComponent(expectedToken)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=604800`,
        },
      });
    }

    return new Response(renderGateHtml("Parola d'accesso non corretta. Riprova."), {
      status: 401,
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'no-store',
      },
    });
  }

  const cookieVal = getCookie(request, COOKIE_NAME);
  if (cookieVal && safeEqual(cookieVal, expectedToken)) {
    return next();
  }

  return new Response(renderGateHtml(), {
    status: 401,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}
