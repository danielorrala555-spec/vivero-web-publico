// Menú compacto en celulares y controles del carrusel "Conoce nuestro vivero".
(() => {
  const header = document.querySelector('body > .header');
  const boton = document.getElementById('menu-hamburguesa');
  const movil = matchMedia('(max-width:760px)');
  let abierto = false, posicionAlAbrir = 0;

  function pintar() {
    const bajo = movil.matches && window.scrollY > 80 && !document.body.classList.contains('admin-mode');
    if (!bajo) abierto = false;
    header.classList.toggle('is-compacto', bajo && !abierto);
    header.classList.toggle('is-desplegado', bajo && abierto);
    boton.setAttribute('aria-expanded', String(abierto));
    boton.setAttribute('aria-label', abierto ? 'Cerrar menú' : 'Abrir menú');
  }
  boton.addEventListener('click', () => { abierto = !abierto; posicionAlAbrir = window.scrollY; pintar(); });
  header.addEventListener('click', e => { if (e.target.closest('nav a, nav button, .brand')) { abierto = false; pintar(); } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && abierto) { abierto = false; pintar(); } });
  window.addEventListener('scroll', () => {
    if (abierto && Math.abs(window.scrollY - posicionAlAbrir) > 40) abierto = false;
    pintar();
  }, { passive: true });
  movil.addEventListener?.('change', pintar);
  pintar();

  const escenario = document.getElementById('vivero-carousel-stage');
  const reproducir = document.getElementById('vivero-reproducir');
  const siguiente = document.getElementById('vivero-foto-siguiente');
  const anterior = document.getElementById('vivero-foto-anterior');
  let reloj = 0;
  function reproduccion(activa) {
    clearInterval(reloj);
    reloj = activa ? setInterval(() => { if (!document.hidden) siguiente.click(); }, 3000) : 0;
    reproducir.setAttribute('aria-pressed', String(activa));
    reproducir.setAttribute('aria-label', activa ? 'Pausar presentación' : 'Reproducir presentación');
  }
  reproducir.addEventListener('click', () => { const activar = !reloj; if (activar) siguiente.click(); reproduccion(activar); });

  // Deslizar con el dedo.
  let x = null, y = 0;
  escenario.addEventListener('touchstart', e => { x = e.touches[0].clientX; y = e.touches[0].clientY; }, { passive: true });
  escenario.addEventListener('touchend', e => {
    if (x === null) return;
    const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y;
    x = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) (dx < 0 ? siguiente : anterior).click();
  }, { passive: true });
})();
