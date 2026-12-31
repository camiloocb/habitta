// Google Analytics 4. Solo mide el sitio real, no las vistas previas ni las pruebas locales.
const GA_ID = location.hostname === 'www.habitta.com.co' ? 'G-9G1SBELP31' : '';
const WHATSAPP = '573123033863';

if (GA_ID) {
  const s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
  document.head.appendChild(s);
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  gtag('js', new Date());
  gtag('config', GA_ID, { allow_google_signals: false, allow_ad_personalization_signals: false });
}
const track = (name, params) => { if (window.gtag) gtag('event', name, params); };

// Menú móvil
const menu = document.getElementById('mobileMenu');
const setMenu = open => {
  menu.classList.toggle('menu-open', open);
  menu.classList.toggle('menu-closed', !open);
  menu.setAttribute('aria-hidden', String(!open));
  document.body.style.overflow = open ? 'hidden' : '';
};
document.getElementById('openMenu').addEventListener('click', () => setMenu(true));
document.getElementById('closeMenu').addEventListener('click', () => setMenu(false));
document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

// Preguntas frecuentes
document.querySelectorAll('.accordion-toggle').forEach(btn => {
  btn.setAttribute('aria-expanded', 'false');
  btn.addEventListener('click', () => {
    const open = btn.nextElementSibling.classList.toggle('active');
    btn.setAttribute('aria-expanded', String(open));
    btn.querySelector('i').classList.toggle('rotate-180', open);
  });
});

// Clics en WhatsApp y teléfono
document.querySelectorAll('[data-lead]').forEach(a => a.addEventListener('click', () =>
  track('contacto_clic', { origen: a.dataset.lead, pagina: location.pathname })));

// Formulario: arma el mensaje y abre WhatsApp
document.querySelectorAll('.lead-form').forEach(form => form.addEventListener('submit', e => {
  e.preventDefault();
  const v = name => (form.elements[name].value || '').trim();
  const lines = [
    `Hola Habitta, soy ${v('nombre')}.`,
    `Necesito: ${v('servicio')}`,
    `Ubicación: ${v('ubicacion')}`,
    v('area') && `Área: ${v('area')} m²`,
    `Inicio: ${v('inicio')}`,
    v('mensaje') && `Detalles: ${v('mensaje')}`,
    `(Desde ${location.pathname})`
  ].filter(Boolean);
  const url = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(lines.join('\n'))}`;
  track('generate_lead', { servicio: v('servicio'), pagina: location.pathname });
  const status = form.querySelector('.form-status');
  status.textContent = 'Falta un paso: envía el mensaje en WhatsApp. ¿No se abrió? ';
  const link = document.createElement('a');
  link.href = url; link.target = '_blank'; link.rel = 'noopener';
  link.className = 'underline font-bold'; link.textContent = 'Ábrelo aquí';
  status.append(link);
  window.open(url, '_blank', 'noopener');
}));
