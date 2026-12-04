/* Tema claro/oscuro. Sin flash. Persistencia local. */
(function () {
  'use strict';
  var KEY = 'attaka-theme';
  var root = document.documentElement;

  function prefersDark() { try { return window.matchMedia('(prefers-color-scheme: dark)').matches; } catch (e) { return true; } }
  function getStored() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function store(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }

  function currentTheme() { return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark'; }

  function setTheme(t) {
    root.setAttribute('data-theme', t);
    var btn = document.getElementById('theme-toggle');
    if (btn) {
      var dark = t === 'dark';
      btn.setAttribute('aria-pressed', dark ? 'true' : 'false');
      btn.setAttribute('aria-label', dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
      var slot = btn.querySelector('[data-icon]');
      if (slot && window.ICONS) {
        var name = dark ? 'sun' : 'moon';
        slot.innerHTML = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (window.ICONS[name] || '') + '</svg>';
      }
    }
  }

  // inicial (dark por defecto; respeta guardado + prefers si no hay guardado)
  var stored = getStored();
  var initial = stored || (prefersDark() ? 'dark' : 'dark'); // por defecto oscuro
  // si el usuario prefiere claro explícitamente y no hay guardado, respetar:
  if (!stored) { try { if (window.matchMedia('(prefers-color-scheme: light)').matches) initial = 'light'; } catch (e) {} }
  setTheme(initial);

  // no flash: también reflejar en <html> cuanto antes
  document.addEventListener('DOMContentLoaded', function () { setTheme(currentTheme()); });

  // toggle
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('#theme-toggle');
    if (!t) return;
    var next = currentTheme() === 'dark' ? 'light' : 'dark';
    setTheme(next); store(next);
  });

  // responder a cambios del sistema si no hay preferencia guardada
  try {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function (e) {
      if (!getStored()) setTheme(e.matches ? 'dark' : 'light');
    });
  } catch (e) {}

  /* Filtros desplegables en móvil; siempre abiertos en escritorio */
  var fd = document.getElementById('filters-disclosure');
  if (fd) {
    var mq = window.matchMedia('(min-width: 760px)');
    var userToggled = false;
    function sync() { if (!userToggled) fd.open = mq.matches; }
    sync();
    try { mq.addEventListener('change', sync); } catch (e) { mq.addListener(sync); }
    fd.addEventListener('toggle', function () {
      // si el usuario lo toca manualmente, no lo pisemos en cambios de tamaño
      if (fd.open !== mq.matches) userToggled = true;
    });
    // móvil: empieza cerrado
    if (!mq.matches) fd.open = false;
  }
})();
