// Se ejecuta antes de pintar para que no haya destello de tema.
(function () {
  var t = null; try { t = JSON.parse(localStorage.getItem('mesa-tema')); } catch (e) { /* sin guardado */ }
  if (t !== 'oscuro' && t !== 'claro') t = matchMedia('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro';
  document.documentElement.dataset.tema = t;
  // Dentro de Central (sección Sistemas): la página es la misma, pero sin su menú, que ya está el de Central
  if (/[?&]central\b/.test(location.search) && window.self !== window.top) document.documentElement.dataset.marco = 'central';
  document.getElementById('themeColor').content = t === 'oscuro' ? '#08090b' : '#f2f3f5';
})();
