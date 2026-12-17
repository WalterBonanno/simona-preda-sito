document.addEventListener('DOMContentLoaded', () => {
  // 1. Mobile Navigation Toggle
  const navToggle = document.getElementById('navToggle');
  const navMobile = document.getElementById('navMobile');

  if (navToggle && navMobile) {
    navToggle.addEventListener('click', () => {
      const isOpen = navMobile.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', String(isOpen));
    });

    navMobile.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        navMobile.classList.remove('is-open');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // 2. FAQ Accordion
  const faqItems = document.querySelectorAll('.faq-item');
  faqItems.forEach((item) => {
    const btn = item.querySelector('.faq-trigger');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const wasOpen = item.classList.contains('is-open');
      faqItems.forEach((other) => {
        other.classList.remove('is-open');
        const otherBtn = other.querySelector('.faq-trigger');
        if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
      });
      if (!wasOpen) {
        item.classList.add('is-open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });

  // 3. Colloquio di Idoneita Form Validation & Email Submission via Vercel + Resend
  const form = document.getElementById('colloquioForm');
  const errorBox = document.getElementById('formError');
  const confirmBox = document.getElementById('formConfirmation');
  const summaryContent = document.getElementById('summaryContent');
  const waBtn = document.getElementById('whatsappLink');

  if (form && errorBox && confirmBox && summaryContent && waBtn) {
    const submitBtn = form.querySelector('button[type="submit"]');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      errorBox.classList.remove('visible');
      errorBox.textContent = '';

      const nome = document.getElementById('nome').value.trim();
      const contatto = document.getElementById('contatto').value.trim();
      const ambito = document.getElementById('ambito').value;
      const nodo = document.getElementById('nodo').value.trim();
      const leggeCheck = document.getElementById('leggeCheck').checked;

      if (!nome || !contatto || !ambito || !nodo) {
        errorBox.textContent = 'Compila tutti i campi richiesti per inviare la richiesta.';
        errorBox.classList.add('visible');
        return;
      }

      if (!leggeCheck) {
        errorBox.textContent = 'È necessario confermare la presa visione informativa ai sensi della Legge 4/2013.';
        errorBox.classList.add('visible');
        return;
      }

      const originalBtnText = submitBtn ? submitBtn.textContent : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Invio in corso...';
      }

      try {
        const res = await fetch('./api/invia-richiesta', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ nome, contatto, ambito, nodo, leggeCheck }),
        });
        const data = await res.json().catch(() => ({}));

        if (!res.ok || !data.ok) {
          throw new Error(data.error || 'Impossibile inviare la richiesta in questo momento.');
        }

        summaryContent.innerHTML = `
          <strong>Nome:</strong> ${escapeHtml(nome)}<br>
          <strong>Contatto:</strong> ${escapeHtml(contatto)}<br>
          <strong>Ambito prevalente:</strong> ${escapeHtml(ambito)}<br>
          <strong>Nota:</strong> ${escapeHtml(nodo)}
        `;

        const waMessage = encodeURIComponent(
          `Buongiorno Simona, ho appena inviato richiesta per un Colloquio di Idoneità (20 min).\n` +
          `Nome: ${nome}\nContatto: ${contatto}\nAmbito: ${ambito}\nNodo: ${nodo}\n` +
          `(Confermo presa visione Legge 4/2013)`
        );
        waBtn.href = `https://wa.me/390000000000?text=${waMessage}`;

        form.style.display = 'none';
        confirmBox.classList.add('visible');
        confirmBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      } catch (err) {
        errorBox.textContent = err.message || 'Errore di rete durante l\'invio. Riprova tra poco.';
        errorBox.classList.add('visible');
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = originalBtnText;
        }
      }
    });
  }
});

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
