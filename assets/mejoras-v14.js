// Mejoras v14: menú móvil con hamburguesa y pantalla de carga de la portada.
(() => {
  'use strict';
  const doc = document, body = doc.body, root = doc.documentElement;

  /* ---------- Menú móvil: al bajar se comprime; la hamburguesa lo despliega ---------- */
  const header = doc.querySelector('body > .header');
  const toggle = doc.getElementById('menu-toggle');
  const movil = matchMedia('(max-width: 760px)');
  const UMBRAL_COMPACTA = 70, UMBRAL_EXPANDIDA = 20;
  let compacta = false, abierto = false, scrollAlAbrir = 0;

  function medirCabecera() {
    // La altura "completa" se guarda para reservar ese espacio y que el contenido no salte.
    if (!header || compacta || abierto) return;
    const h = header.offsetHeight;
    if (h > 0) root.style.setProperty('--cabecera-alto', h + 'px');
  }
  function aplicar() {
    const activa = movil.matches;
    body.classList.toggle('cabecera-compacta', activa && compacta);
    body.classList.toggle('menu-abierto', activa && compacta && abierto);
    if (toggle) {
      toggle.setAttribute('aria-expanded', String(activa && compacta && abierto));
      toggle.setAttribute('aria-label', abierto ? 'Cerrar menú' : 'Abrir menú');
    }
  }
  function alDesplazar() {
    const y = window.scrollY;
    if (!movil.matches) {
      if (compacta || abierto) { compacta = abierto = false; aplicar(); }
      return;
    }
    if (!compacta && y > UMBRAL_COMPACTA) {
      compacta = true; abierto = false; aplicar();
    } else if (compacta && y < UMBRAL_EXPANDIDA) {
      compacta = abierto = false; aplicar();
      requestAnimationFrame(medirCabecera);
    } else if (abierto && Math.abs(y - scrollAlAbrir) > 60) {
      abierto = false; aplicar();   // al seguir bajando, el menú vuelve a plegarse
    }
  }
  if (header && toggle) {
    medirCabecera();
    toggle.addEventListener('click', () => {
      abierto = !abierto;
      if (abierto) scrollAlAbrir = window.scrollY;
      aplicar();
    });
    header.addEventListener('click', e => {
      if (abierto && e.target.closest('nav a, nav button')) { abierto = false; aplicar(); }
    });
    doc.addEventListener('click', e => {
      if (abierto && !header.contains(e.target)) { abierto = false; aplicar(); }
    });
    doc.addEventListener('keydown', e => {
      if (e.key === 'Escape' && abierto) { abierto = false; aplicar(); toggle.focus(); }
    });
    window.addEventListener('scroll', alDesplazar, { passive: true });
    movil.addEventListener?.('change', () => { compacta = abierto = false; aplicar(); alDesplazar(); requestAnimationFrame(medirCabecera); });
    if ('ResizeObserver' in window) new ResizeObserver(medirCabecera).observe(header);
    else window.addEventListener('resize', medirCabecera);
    alDesplazar();   // por si la página se recarga ya desplazada
  }

  /* ---------- Portada: tarjeta de bienvenida mientras carga + título animado ---------- */
  const hero = doc.getElementById('inicio');
  const bienvenida = doc.getElementById('hero-bienvenida');
  const h1 = doc.getElementById('titulo-portada-publico');
  if (!hero) return;

  const t0 = performance.now();
  let vistaAntes = false;
  try { vistaAntes = sessionStorage.getItem('vivero-bienvenida') === '1'; } catch { /* sin almacenamiento */ }
  // La primera vez de la sesión la tarjeta se ve completa; después, solo lo justo.
  const MIN_MS = vistaAntes ? 350 : 1500;
  const MAX_MS = 6500;
  const menosMovimiento = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let textoIniciado = false, terminado = false, esperando = false, ultimoTexto = '';

  /* título: cada palabra entra desde la izquierda */
  let observador = null;
  function prepararTitulo(animar) {
    if (!h1) return;
    const texto = h1.textContent.trim();
    if (!texto) return;
    h1.setAttribute('aria-label', texto);
    h1.textContent = '';
    texto.split(/\s+/).forEach((palabra, i) => {
      const w = doc.createElement('span');
      w.className = 'tw' + (animar ? '' : ' tw-fijo');
      w.style.setProperty('--i', i);
      w.setAttribute('aria-hidden', 'true');
      w.textContent = palabra;
      h1.append(w, ' ');
    });
    ultimoTexto = texto;
    observador?.takeRecords();   // ignora los cambios que acabamos de hacer nosotros
  }
  function iniciarTexto() {
    if (textoIniciado) return;
    textoIniciado = true;
    prepararTitulo(!menosMovimiento);
    hero.classList.remove('hero-texto-pendiente');
    hero.classList.add('hero-texto-animar');
  }
  if (h1 && 'MutationObserver' in window) {
    observador = new MutationObserver(() => {
      // app.js reemplaza el texto del título al llegar los datos reales.
      if (!textoIniciado) return;
      const nuevo = h1.textContent.trim();
      if (nuevo) prepararTitulo(nuevo !== ultimoTexto && !menosMovimiento);
    });
    observador.observe(h1, { childList: true });
  }

  function terminar() {
    if (terminado) return;
    terminado = true;
    iniciarTexto();
    try { sessionStorage.setItem('vivero-bienvenida', '1'); } catch { /* ignorar */ }
    hero.classList.remove('is-cargando');
    hero.classList.add('is-listo');
    if (bienvenida) setTimeout(() => { bienvenida.hidden = true; }, 900);
  }
  function precargar(url) {
    return new Promise(resolve => {
      const img = new Image();
      img.onload = img.onerror = () => resolve();
      img.src = url;
    });
  }

  // app.js avisa con las fotos de portada que va a mostrar.
  window.cargaPortada = {
    listo(urls) {
      iniciarTexto();
      if (terminado || esperando) return;
      esperando = true;
      const primera = Array.isArray(urls) ? urls.find(Boolean) : '';
      (primera ? precargar(primera) : Promise.resolve()).then(() => {
        const falta = Math.max(0, MIN_MS - (performance.now() - t0));
        setTimeout(terminar, falta);
      });
    }
  };

  // Si algo falla, la página no se queda esperando para siempre.
  setTimeout(() => { iniciarTexto(); terminar(); }, MAX_MS);
  // El texto no espera más de ~0,6 s por los datos.
  setTimeout(iniciarTexto, 600);
})();
