// Cotizador y test de estilo. No guardan nada: arman un mensaje y abren WhatsApp.

// PRECIOS DE REFERENCIA en millones de pesos: [desde, hasta], instalados.
// Para actualizarlos basta con cambiar estos números.
const PRECIOS = {
  cocina: [12, 18], electro: [5, 7.5], bano: [6.5, 10], closet: [2.6, 4.2], puerta: [0.75, 1.05],
  // Por metro cuadrado del apartamento
  piso: [0.085, 0.14], pintura: [0.035, 0.06], cielo: [0.045, 0.08], luz: [0.02, 0.045]
};
const NIVEL = { esencial: 0.85, equilibrado: 1, superior: 1.4 };
const NOMBRES = { cocina: 'Cocina', electro: 'Electrodomésticos', bano: 'Baños', closet: 'Clósets', puerta: 'Puertas', piso: 'Pisos', pintura: 'Pintura', cielo: 'Cielo raso en drywall', luz: 'Iluminación' };

const abrirWhatsApp = (form, lineas, evento, datos) => {
  const url = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(lineas.filter(Boolean).join('\n'))}`;
  track(evento, datos);
  const estado = form.querySelector('.form-status');
  estado.textContent = 'Falta un paso: envía el mensaje en WhatsApp. ¿No se abrió? ';
  const a = document.createElement('a');
  a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Ábrelo aquí';
  estado.append(a);
  window.open(url, '_blank', 'noopener');
};

const cot = document.getElementById('cotizador');
if (cot) {
  const total = document.getElementById('total'), detalle = document.getElementById('detalle');
  const millones = n => (n < 10 ? Math.round(n * 2) / 2 : Math.round(n)).toLocaleString('es-CO');
  const rango = ([a, b]) => `$${millones(a)} a $${millones(b)} millones`;
  const calcular = () => {
    const e = cot.elements, area = Math.min(400, Math.max(0, +e.area.value || 0)), f = NIVEL[e.nivel.value];
    const filas = [];
    for (const k in PRECIOS) {
      const campo = e[k];
      const cant = campo.type === 'checkbox' ? (campo.checked ? (['cocina', 'electro'].includes(k) ? 1 : area) : 0) : Math.max(0, +campo.value || 0);
      if (cant) filas.push([k, cant, PRECIOS[k].map(p => p * cant * f)]);
    }
    return { area, filas, suma: filas.reduce((s, r) => [s[0] + r[2][0], s[1] + r[2][1]], [0, 0]) };
  };
  const pintar = () => {
    const r = calcular();
    total.textContent = r.filas.length ? rango(r.suma) : 'Elige qué quieres hacer';
    detalle.replaceChildren(...r.filas.map(([k, c, v]) => {
      const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('span');
      a.textContent = NOMBRES[k] + (['bano', 'closet', 'puerta'].includes(k) ? ` × ${c}` : ''); b.textContent = rango(v);
      li.append(a, b); return li;
    }));
  };
  cot.addEventListener('input', pintar);
  let empezo = false;
  cot.addEventListener('change', () => { if (!empezo) { empezo = true; track('cotizador_inicio', {}); } });
  cot.addEventListener('submit', ev => {
    ev.preventDefault();
    const r = calcular(), e = cot.elements;
    if (!r.filas.length) { cot.querySelector('.form-status').textContent = 'Elige al menos un espacio o acabado para calcular.'; return; }
    abrirWhatsApp(cot, [
      `Hola Habitta, soy ${e.nombre.value.trim()}. Usé el cotizador.`,
      `Estado: ${e.estado.value}`, `Área: ${r.area} m²`, `Acabados: ${e.nivel.selectedOptions[0].text}`,
      `Incluye: ${r.filas.map(([k, c]) => NOMBRES[k] + (['bano', 'closet', 'puerta'].includes(k) ? ` (${c})` : '')).join(', ')}`,
      `Estimado: ${rango(r.suma)}`, `Ubicación: ${e.ubicacion.value.trim()}`, 'Quiero una cotización exacta.'
    ], 'generate_lead', { servicio: 'cotizador', pagina: location.pathname });
  });
  pintar();
}

const test = document.getElementById('test');
if (test) {
  const E = JSON.parse(document.getElementById('estilos-datos').textContent);
  const pasos = [...test.querySelectorAll('fieldset')], prog = document.getElementById('progreso');
  const atras = document.getElementById('atras'), res = document.getElementById('resultado'), form = document.getElementById('moodboard');
  let i = 0, gana, segundo;
  const mostrar = foco => {
    pasos.forEach((p, n) => { p.hidden = n !== i; });
    prog.textContent = `${i + 1} de ${pasos.length}`;
    atras.hidden = i === 0;
    if (foco) pasos[i].querySelector('legend').focus();
  };
  const terminar = () => {
    const pts = {};
    // La primera pregunta, la de las fotos, vale doble y desempata.
    pasos.forEach((p, n) => { const v = p.querySelector('input:checked').value; pts[v] = (pts[v] || 0) + (n ? 1 : 2.5); });
    [gana, segundo] = Object.keys(pts).sort((a, b) => pts[b] - pts[a]);
    const d = E[gana];
    document.getElementById('r-nombre').textContent = d.nombre;
    document.getElementById('r-texto').textContent = d.texto;
    document.getElementById('r-mezcla').textContent = segundo ? `También tienes algo de ${E[segundo].nombre.toLowerCase()}. ${E[segundo].mezcla}` : 'Tu gusto es muy claro: todas tus respuestas apuntan al mismo lado.';
    document.getElementById('r-enlace').href = '/estilos/' + gana;
    const fotos = document.getElementById('r-fotos');
    fotos.replaceChildren(...d.fotos.map(([src, alt]) => { const f = document.createElement('figure'), im = new Image(); im.src = src; im.alt = alt; f.className = 'g6'; f.append(im); return f; }));
    test.hidden = document.getElementById('t-intro').hidden = true; res.hidden = false;
    document.getElementById('r-nombre').focus();
    res.scrollIntoView();
    track('test_estilo', { estilo: gana });
  };
  const avanzar = () => {
    if (!pasos[i].querySelector('input:checked')) return;
    if (i < pasos.length - 1) { i++; mostrar(true); } else terminar();
  };
  document.getElementById('siguiente').addEventListener('click', avanzar);
  atras.addEventListener('click', () => { i--; mostrar(true); });
  test.addEventListener('submit', ev => { ev.preventDefault(); avanzar(); });
  document.getElementById('repetir').addEventListener('click', () => { test.reset(); i = 0; res.hidden = true; test.hidden = document.getElementById('t-intro').hidden = false; mostrar(true); });
  form.addEventListener('submit', ev => {
    ev.preventDefault();
    const e = form.elements, v = n => e[n].value.trim();
    abrirWhatsApp(form, [
      `Hola Habitta, soy ${v('nombre')}. Hice el test de estilo.`,
      `Mi estilo: ${E[gana].nombre}${segundo ? `, con algo de ${E[segundo].nombre.toLowerCase()}` : ''}`,
      `Proyecto o conjunto: ${v('proyecto')}`, `Ubicación: ${v('ubicacion')}`,
      v('area') && `Área o tipo: ${v('area')}`, `Estado: ${v('estado')}`,
      'Quiero ver ideas para mi apartamento.'
    ], 'generate_lead', { servicio: 'test_estilo', pagina: location.pathname });
  });
  mostrar(false);
}
