// Tarjeta de bienvenida: se muestra hasta que la primera fotografía de portada esté lista.
(() => {
  const hero = document.getElementById('inicio');
  const tarjeta = document.getElementById('bienvenida');
  const MINIMO = 1800;  // para que las letras terminen de aparecer (milisegundos)
  const MAXIMO = 9000;  // con internet muy lento no se bloquea la portada
  const inicio = performance.now();
  let turno = 0, cerrada = false;

  function cerrar() {
    if (cerrada) return;
    cerrada = true;
    window.portadaReiniciar?.();
    hero.classList.remove('is-cargando');
    tarjeta.classList.add('is-saliendo');
    setTimeout(() => tarjeta.remove(), 700);
  }
  window.bienvenidaLista = url => {
    if (cerrada) return;
    const mio = ++turno;
    const terminar = () => {
      if (mio === turno) setTimeout(() => { if (mio === turno) cerrar(); }, Math.max(0, MINIMO - (performance.now() - inicio)));
    };
    if (!url) return terminar();
    const imagen = new Image();
    imagen.onload = imagen.onerror = terminar;
    imagen.src = url;
  };
  setTimeout(cerrar, MAXIMO);
})();
