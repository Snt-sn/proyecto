/* =========================================================
   ATTAKA | Conexion Textil - Prototipo funcional (opcion C)
   HTML + CSS + JS en el navegador. SIN backend. NO seguro.
   Persistencia en localStorage. No pagos reales. No multiusuario.
   Casos de uso: CU-01 Inicio sesion, CU-02 Perfil, CU-03 Busqueda,
   CU-04 Historial, CU-05 Carrito, CU-06 Publicar.
   UTF-8 sin BOM. Texto normal (ASCII + acentos espanol correctos).
   ========================================================= */
(function () {
  'use strict';

  var S = window.ATTAKA_STORE;

  /* ---------- Iconos ---------- */
  var ICONS = window.ICONS || {};
  function iconSvg(name, cls) { var inner = ICONS[name] || ''; return '<svg class="icon' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + inner + '</svg>'; }
  function hydrateIcons(root) { (root || document).querySelectorAll('[data-icon]').forEach(function (el) { if (el.querySelector('svg')) return; var name = el.getAttribute('data-icon'); var label = el.getAttribute('data-icon-name'); el.innerHTML = iconSvg(name) + (label ? '<span class="sr-only">' + label + '</span>' : ''); }); }

  /* ---------- Productos base (EJEMPLO, no reales de ATTAKA) ---------- */
  var PRODUCTOS_BASE = [
    { id: 'jean-recto', nombre: 'Jean recto', tipo: 'Prenda', zona: 'Guayaquil', vendedor: 'Taller Ejemplo Norte', precio: 90000, moneda: 'COP', tela: 'Denim', composicion: '98% algodón, 2% elastano', uso: 'Urbano, diario', tallas: ['S','M','L','XL'], colores: ['Azul clásico','Negro'], material: 55000, manoObra: 25000, envio: 10000, img: 'assets/img/jean.png', categoria: 'Jeans', disponible: true, estado: 'publicado', ejemplo: true },
    { id: 'buzo-clasico', nombre: 'Buzo clásico', tipo: 'Prenda', zona: 'Bolívar', vendedor: 'Confección Ejemplo', precio: 85000, moneda: 'COP', tela: 'Algodón', composicion: '80% algodón, 20% poliéster', uso: 'Casual, abrigo', tallas: ['S','M','L','XL'], colores: ['Gris','Beige','Negro'], material: 40000, manoObra: 30000, envio: 10000, img: 'assets/img/buzo.png', categoria: 'Buzos', disponible: true, estado: 'publicado', ejemplo: true },
    { id: 'camisa-oxford', nombre: 'Camisa Oxford', tipo: 'Prenda', zona: 'San Antonio', vendedor: 'Taller Ejemplo Centro', precio: 95000, moneda: 'COP', tela: 'Algodón', composicion: '100% algodón Oxford', uso: 'Formal, oficina', tallas: ['S','M','L','XL'], colores: ['Blanca','Celeste'], material: 45000, manoObra: 35000, envio: 10000, img: 'assets/img/camisa.png', categoria: 'Camisas', disponible: true, estado: 'publicado', ejemplo: true },
    { id: 'vestido-casual', nombre: 'Vestido casual', tipo: 'Prenda', zona: 'Placita de Flórez', vendedor: 'Taller Ejemplo Sur', precio: 110000, moneda: 'COP', tela: 'Mezcla', composicion: '55% poliéster, 45% algodón', uso: 'Casual, eventos', tallas: ['S','M','L'], colores: ['Azul','Rojo'], material: 60000, manoObra: 35000, envio: 10000, img: 'assets/img/vestido.png', categoria: 'Vestidos', disponible: true, estado: 'publicado', ejemplo: true },
    { id: 'tela-denim', nombre: 'Tela denim', tipo: 'Materia prima', zona: 'Mayorista', vendedor: 'Proveedor Ejemplo', precio: 18000, moneda: 'COP', tela: 'Denim', composicion: '98% algodón, 2% elastano', uso: 'Confección de jeans', tallas: [], colores: ['Azul','Negro'], material: 12000, manoObra: 0, envio: 5000, img: 'assets/img/tela.png', categoria: 'Telas', disponible: true, estado: 'publicado', ejemplo: true }
  ];
  window.ATTAKA_BASE_PRODUCTOS = PRODUCTOS_BASE;

  /* ---------- Helpers ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(n) { return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(n || 0); }
  function $(id) { return document.getElementById(id); }
  function setText(id, t) { var el = $(id); if (el) el.textContent = t; }
  function flash(id, text) { var el = $(id); if (!el) return; el.hidden = false; el.textContent = text; }
  function productos() { return S.listProductos(); }

  /* ---------- Router ---------- */
  var screens = {
    'catalogo': 'screen-catalogo', 'detalle': 'screen-detalle', 'cotizacion': 'screen-cotizacion',
    'confirmacion': 'screen-confirmacion', 'carrito': 'screen-carrito', 'posventa': 'screen-posventa',
    'ingresar': 'screen-ingresar', 'registrar': 'screen-registrar', 'recuperar': 'screen-recuperar',
    'perfil': 'screen-perfil', 'historial': 'screen-historial', 'publicar': 'screen-publicar'
  };
  var state = { selected: null, editingProductoId: null };

  function route() {
    var h = (location.hash || '#/catalogo').slice(1); if (h.charAt(0) === '/') h = h.slice(1);
    var parts = h.split('/').filter(Boolean); var name = parts[0] || 'catalogo';

    if (name === 'detalle' && parts[1]) { var p = S.findProducto(parts[1]); if (p) state.selected = p; }
    if (name === 'publicar' && parts[1]) state.editingProductoId = parts[1]; else if (name === 'publicar') state.editingProductoId = null;
    if (!screens[name]) name = 'catalogo';

    // proteger pantallas que requieren sesion
    var needAuth = ['perfil','historial','publicar','carrito'];
    if (needAuth.indexOf(name) !== -1 && !S.currentUser()) { name = 'ingresar'; flash('i-msg', 'Inicia sesión para continuar.'); }
    // publicar requiere vendedor (proveedor/costurero/distribuidor/admin); el cliente NO puede publicar
    if (name === 'publicar' && !S.isSeller(S.currentUser())) { name = 'catalogo'; if (location.hash !== '#/catalogo') location.hash = '#/catalogo'; }

    Object.keys(screens).forEach(function (k) { var el = $(screens[k]); if (el) el.hidden = (k !== name); });

    renderNav(name);
    closeNav();

    if (name === 'catalogo') renderCatalog();
    if (name === 'detalle') renderDetalle();
    if (name === 'cotizacion') renderQuote();
    if (name === 'confirmacion') renderConfirm();
    if (name === 'carrito') renderCart();
    if (name === 'posventa') renderPosventa();
    if (name === 'ingresar') renderAuth();
    if (name === 'registrar') renderAuth();
    if (name === 'recuperar') { /* estatico */ }
    if (name === 'perfil') renderProfile();
    if (name === 'historial') renderHistory();
    if (name === 'publicar') renderPublish();

    renderAuthBar();
    hydrateIcons(document);
    window.scrollTo(0, 0);
    var main = $('main'); if (main) main.focus();
  }

  function renderNav(name) {
    document.querySelectorAll('.main-nav a').forEach(function (a) {
      var nav = a.getAttribute('data-nav'); var current = false;
      if (nav === 'catalogo') current = ['catalogo','detalle','cotizacion','confirmacion'].indexOf(name) !== -1;
      if (nav === 'carrito') current = name === 'carrito';
      if (nav === 'posventa') current = name === 'posventa';
      if (nav === 'historial') current = name === 'historial';
      if (nav === 'publicar') { current = name === 'publicar'; a.hidden = !S.isSeller(S.currentUser()); }
      if (nav === 'perfil') current = name === 'perfil';
      if (current) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }

  function renderAuthBar() {
    var u = S.currentUser(); var bar = $('auth-bar'); if (!bar) return;
    if (u) {
      bar.innerHTML =
        '<span class="auth-user" title="' + esc(u.nombre) + '">' + esc(u.nombre) + '</span>' +
        '<span class="badge role">' + esc(u.rol) + '</span>' +
        '<button class="btn-link" type="button" id="btn-logout">Salir</button>';
      var b = $('btn-logout'); if (b) b.onclick = function () {
        S.logout();
        renderAuthBar();                       // actualizar barra superior de inmediato
        var goingToCatalog = (location.hash === '#/catalogo' || location.hash === '#/');
        location.hash = '#/catalogo';
        if (goingToCatalog) route();           // si no cambia el hash, no dispara 'hashchange'
      };
    } else {
      bar.innerHTML = '<a class="btn-link" href="#/ingresar">Ingresar</a><a class="btn-link" href="#/registrar">Crear cuenta</a>';
    }
  }

  /* ---------- CU-03 Catalogo ---------- */
  function renderCatalog() {
    var q = (($('q') && $('q').value) || '').trim().toLowerCase();
    var zona = ($('f-zona') && $('f-zona').value) || '';
    var tela = ($('f-tela') && $('f-tela').value) || '';
    var talla = ($('f-talla') && $('f-talla').value) || '';
    var cat = ($('f-cat') && $('f-cat').value) || '';

    var list = productos().filter(function (p) {
      if (p.estado === 'borrador') return false;
      var hay = (p.nombre + ' ' + p.vendedor + ' ' + p.tela + ' ' + p.zona + ' ' + (p.categoria || '')).toLowerCase();
      if (q && hay.indexOf(q) === -1) return false;
      if (zona && p.zona !== zona) return false;
      if (tela && p.tela !== tela) return false;
      if (talla && p.tallas.indexOf(talla) === -1) return false;
      if (cat && p.categoria !== cat) return false;
      return true;
    });

    var grid = $('product-grid'); var count = $('results-count');
    if (count) count.textContent = list.length === 0 ? 'Sin resultados. Ajusta la búsqueda o los filtros.' : list.length + (list.length === 1 ? ' resultado' : ' resultados');
    if (!grid) return;
    if (list.length === 0) { grid.innerHTML = '<p class="muted" style="grid-column:1/-1">No hay coincidencias. Prueba con otra categoría, zona, tela o talla.</p>'; return; }

    grid.innerHTML = list.map(function (p) {
      var disp = p.disponible !== false;
      return '<article class="card">' +
        '<a class="card-link" href="#/detalle/' + esc(p.id) + '">' +
          '<figure class="media"><img src="' + esc(p.img || '') + '" alt="' + esc(p.nombre) + '" loading="lazy" onerror="this.parentNode.classList.add(\'no-img\')" /><span class="fallback" data-icon="shirt" aria-hidden="true"></span></figure>' +
          '<div class="card-body"><span class="badge">' + (p.ejemplo ? 'Ejemplo' : 'Publicado') + '</span>' +
            '<h3 class="card-title">' + esc(p.nombre) + '</h3>' +
            '<span class="card-meta">' + iconSvg('map-pin') + esc(p.zona) + ' - ' + esc(p.vendedor) + '</span>' +
            '<span class="card-meta">' + esc(p.categoria || p.tela) + ' - ' + (p.tallas.length ? esc(p.tallas.join('/')) : 'Materia prima') + '</span>' +
            '<span class="price">' + money(p.precio) + '</span>' +
          '</div>' +
        '</a>' +
        '<div class="card-actions"><button class="btn btn-secondary btn-sm" type="button" data-add-cart="' + esc(p.id) + '"' + (disp ? '' : ' disabled') + '>' + (disp ? 'Añadir al carrito' : 'No disponible') + '</button></div>' +
      '</article>';
    }).join('');

    grid.querySelectorAll('[data-add-cart]').forEach(function (btn) { btn.addEventListener('click', function (e) { e.preventDefault(); var r = S.addCart(btn.getAttribute('data-add-cart'), 1); if (!r.ok) { alert(r.error); return; } updateCartBadge(); btn.textContent = 'Añadido'; setTimeout(function(){ btn.textContent = 'Añadir al carrito'; }, 1200); }); });
  }

  function updateCartBadge() { var b = $('cart-count'); if (b) b.textContent = S.cartView().items.reduce(function (a, i) { return a + i.cantidad; }, 0); }

  /* ---------- CU-03 Detalle ---------- */
  function renderDetalle() {
    var p = state.selected || productos()[0]; if (!p) { location.hash = '#/catalogo'; return; }
    setText('bc-name', p.nombre); setText('h-detalle', p.nombre); setText('d-zona', p.zona + ' - ' + (p.categoria || p.tipo)); setText('d-price', money(p.precio));
    var vendor = $('d-vendor'); if (vendor) vendor.innerHTML = iconSvg('store') + '<span>' + esc(p.vendedor) + '</span>';
    var img = $('d-img'); if (img) { img.src = p.img || ''; img.alt = p.nombre; img.parentNode.classList.remove('no-img'); }
    var specs = $('d-specs'); if (specs) {
      var rows = [['Composición', p.composicion || 'Sin especificar'],['Uso recomendado', p.uso || 'Sin especificar'],['Tela', p.tela || 'Sin especificar'],['Tallas disponibles', p.tallas.length ? p.tallas.join(', ') : 'No aplica (materia prima)'],['Colores', (p.colores || []).join(', ')],['Categoría', p.categoria || '-'],['Zona de atención', p.zona + ' (Medellín)'],['Vendedor', p.vendedor],['Disponibilidad', p.disponible !== false ? 'Disponible' : 'No disponible']];
      specs.innerHTML = rows.map(function (r) { return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('');
    }
    var addCart = $('d-add-cart'); if (addCart) { addCart.disabled = p.disponible === false; addCart.onclick = function () { var r = S.addCart(p.id, 1); if (!r.ok) { flash('d-msg', r.error); return; } updateCartBadge(); flash('d-msg', 'Añadido al carrito.'); }; }
    var cita = $('d-cita'); if (cita && !cita.dataset.bound) { cita.dataset.bound = '1'; cita.addEventListener('click', function () { flash('d-cita-msg', 'Cita de prueba registrada (ejemplo). El vendedor confirma horario.'); }); }
  }

  /* ---------- CU-03/05 Cotizacion ---------- */
  function renderQuote() {
    var p = state.selected || productos()[0];
    var list = $('q-product'); if (list) { list.innerHTML = '<li><strong>' + esc(p.nombre) + '</strong></li><li>Tela: ' + esc(p.tela) + ' - ' + esc(p.composicion) + '</li><li>Zona: ' + esc(p.zona) + ' - Vendedor: ' + esc(p.vendedor) + '</li><li>Talla o medidas: ver confirmación - Color: ' + esc((p.colores || ['Sin especificar'])[0]) + '</li>'; }
    var material = p.material, labor = p.manoObra, shipping = p.envio;
    setText('q-material', money(material)); setText('q-labor', money(labor)); setText('q-shipping', money(shipping)); setText('q-total', money(material + labor + shipping));
    var cmp = $('q-compare'); if (cmp) { var tot = material + labor + shipping; var rows = [[esc(p.vendedor), money(tot), '5-7 días'],['Taller Ejemplo B', money(tot * 1.08), '3-5 días'],['Taller Ejemplo C', money(tot * 0.95), '8-10 días']]; cmp.innerHTML = rows.map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td><td>' + r[2] + '</td></tr>'; }).join(''); }
    var counter = $('q-counter'); if (counter && !counter.dataset.bound) { counter.dataset.bound = '1'; counter.addEventListener('click', function () { flash('q-msg', 'Contraoferta enviada (ejemplo). El vendedor puede aceptarla, rechazarla o responder, conservando el historial.'); }); }
    var addCart = $('q-add-cart'); if (addCart && !addCart.dataset.bound) { addCart.dataset.bound = '1'; addCart.addEventListener('click', function () { var r = S.addCart(p.id, 1); if (!r.ok) { flash('q-msg', r.error); return; } updateCartBadge(); flash('q-msg', 'Añadido al carrito.'); }); }
  }

  /* ---------- CU-05 Carrito ---------- */
  function renderCart() {
    var cart = S.cartView(); var body = $('cart-body');
    if (body) {
      if (cart.vacio) { body.innerHTML = '<p class="muted">El carrito está vacío. <a href="#/catalogo">Ver catálogo</a>.</p>'; }
      else {
        body.innerHTML = '<table class="breakdown cart-table"><thead><tr><th>Producto</th><th>Cantidad</th><th>Precio</th><th>Subtotal</th><th></th></tr></thead><tbody>' +
          cart.items.map(function (i) {
            return '<tr><td>' + esc(i.nombre) + '<br><span class="muted">' + esc(i.vendedor) + ' - ' + esc(i.zona) + '</span></td>' +
              '<td><input class="qty" type="number" min="1" value="' + i.cantidad + '" data-qty="' + esc(i.productoId) + '" aria-label="Cantidad de ' + esc(i.nombre) + '" /></td>' +
              '<td>' + money(i.precio) + '</td><td>' + money(i.subtotal) + '</td>' +
              '<td><button class="btn-link" type="button" data-remove="' + esc(i.productoId) + '">Quitar</button></td></tr>';
          }).join('') + '</tbody></table>' +
          '<table class="breakdown"><tbody><tr><th>Subtotal</th><td>' + money(cart.subtotal) + '</td></tr><tr><th>Costo de envío</th><td>' + money(cart.envio) + '</td></tr></tbody><tfoot><tr><th>Total</th><td>' + money(cart.total) + '</td></tr></tfoot></table>' +
          '<div class="detalle-actions"><button class="btn btn-secondary" type="button" id="cart-clear">Vaciar carrito</button><a class="btn btn-primary" href="#/confirmacion">Confirmar pedido</a></div>';
        body.querySelectorAll('[data-remove]').forEach(function (b) { b.addEventListener('click', function () { S.removeCart(b.getAttribute('data-remove')); renderCart(); updateCartBadge(); }); });
        body.querySelectorAll('[data-qty]').forEach(function (inp) { inp.addEventListener('change', function () { S.setQty(inp.getAttribute('data-qty'), inp.value); renderCart(); updateCartBadge(); }); });
        var clear = $('cart-clear'); if (clear) clear.addEventListener('click', function () { S.clearCart(); renderCart(); updateCartBadge(); });
      }
    }
    updateCartBadge();
  }

  /* ---------- CU-05 Confirmacion ---------- */
  function renderConfirm() {
    var cart = S.cartView(); var u = S.currentUser();
    var specs = $('c-specs'); if (specs) {
      var rows = [['Productos', cart.items.map(function (i) { return i.cantidad + 'x ' + i.nombre; }).join('; ') || 'Sin productos'],['Talla o medidas', medidasResumen(u)],['Color', (cart.items[0] && (cart.items[0].colores || ['Sin especificar'])[0]) || 'Sin especificar'],['Tela', (cart.items.map(function (i) { return i.tela; }).filter(Boolean).join(', ')) || 'Sin especificar'],['Costo de envío', money(cart.envio)]];
      specs.innerHTML = rows.map(function (r) { return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('');
    }
    setText('c-shipping', money(cart.envio)); setText('c-total', money(cart.total));
    var medidas = $('c-medidas'); if (medidas) medidas.innerHTML = medidasLista(u);
    var accept = $('c-accept'), confirm = $('c-confirm');
    if (accept && confirm) {
      accept.checked = false; confirm.disabled = true; accept.onchange = function () { confirm.disabled = !accept.checked; };
      confirm.onclick = function () {
        var r = S.checkout(S.currentUser() ? S.currentUser().id : null, (S.currentUser() && S.currentUser().medidas) || {});
        if (!r.ok) { flash('c-msg', r.error); return; } // E1/E2
        location.hash = '#/posventa'; renderPosventa();
      };
    }
    if (cart.vacio) flash('c-msg', 'El carrito está vacío. Añade productos antes de confirmar.'); // E1
  }

  function medidasResumen(u) { var m = (u && u.medidas) || {}; var keys = Object.keys(m); if (!keys.length) return 'Medidas no registradas'; return keys.map(function (k) { return k + ': ' + m[k]; }).join(', '); }
  function medidasLista(u) {
    var m = (u && u.medidas) || {}; var keys = Object.keys(m);
    if (!keys.length) return '<div><dt>Medidas</dt><dd>No registradas. Regístralas en tu perfil.</dd></div>';
    return keys.map(function (k) { return '<div><dt>' + esc(k) + '</dt><dd>' + esc(m[k]) + '</dd></div>'; }).join('');
  }

  /* ---------- CU-04/05 Posventa + CU-04 Historial ---------- */
  var PASOS = ['Recibido', 'Confirmado', 'En taller', 'Enviado', 'Entregado'];
  function renderPosventa() {
    var u = S.currentUser(); var order = (u ? S.listPedidos(u.id) : S.listPedidos(null))[0] || null;
    renderOrder(order, 'p-', u);
  }

  function renderOrder(order, prefix, u) {
    var track = $(prefix + 'track'); var detail = $(prefix + 'detail');
    var current = order ? PASOS.indexOf(order.estado) : 0; if (current < 0) current = 0;
    if (track) track.innerHTML = PASOS.map(function (s, i) { var st = i < current ? 'done' : (i === current ? 'current' : 'todo'); return '<li data-state="' + st + '"><span class="t-num">Paso ' + (i + 1) + '</span>' + esc(s) + '</li>'; }).join('');
    if (detail) { var o = order || { id: '-', producto: 'Sin pedido todavía', vendedor: '-', total: 0, estado: '-' }; var prod = order ? order.items.map(function (i) { return i.cantidad + 'x ' + i.nombre; }).join('; ') : '-'; var rows = [['Pedido', o.id],['Producto', prod],['Vendedor', (order && order.items[0] ? order.items[0].vendedor + ' - ' + order.items[0].zona : '-')],['Total', money(o.total)],['Estado', o.estado || 'Recibido'],['Solicitud', order && order.solicitud ? order.solicitud.tipo + ' (' + order.solicitud.estado + ')' : 'Ninguna'],['Calificación', order && order.calificacion ? order.calificacion + '/5' : 'Sin calificar']]; detail.innerHTML = rows.map(function (r) { return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join(''); }
    var id = order ? order.id : null; var msg = $(prefix + 'msg');
    var change = $(prefix + 'change'); if (change && !change.dataset.bound) { change.dataset.bound = '1'; change.addEventListener('click', function () { if (!id) return; S.requestChange(id, u ? u.id : null, 'cambio', 'Solicitud desde prototipo'); flash(prefix + 'msg', 'Solicitud de cambio o devolución registrada.'); renderOrder(S.findOrder(id), prefix, u); }); }
    var rate = $(prefix + 'rate'); if (rate && !rate.dataset.bound) { rate.dataset.bound = '1'; rate.addEventListener('click', function () { if (!id) return; S.rateOrder(id, 5, 'Recomendado'); flash(prefix + 'msg', 'Calificación registrada. Actualiza la reputación del vendedor.'); renderOrder(S.findOrder(id), prefix, u); }); }
  }

  function renderHistory() {
    var u = S.currentUser(); var pedidos = S.listPedidos(u ? u.id : null);
    var period = ($('h-period') && $('h-period').value) || '';
    var list = pedidos.filter(function (p) { if (!period) return true; var days = (Date.now() - p.creado) / 86400000; if (period === '30') return days <= 30; if (period === '90') return days <= 90; if (period === '365') return days <= 365; return true; });
    var body = $('historial-body');
    if (body) {
      if (!list.length) body.innerHTML = '<p class="muted">No hay compras en este periodo.</p>'; // E1
      else body.innerHTML = list.map(function (o) {
        return '<article class="confirm-card"><h3>' + esc(o.id) + ' - ' + esc(o.estado) + '</h3><p class="muted">' + new Date(o.creado).toLocaleDateString('es-CO') + '</p><p>' + o.items.map(function (i) { return i.cantidad + 'x ' + esc(i.nombre); }).join(', ') + '</p><p>Total: <strong>' + money(o.total) + '</strong></p>' +
          '<div class="quote-actions"><button class="btn btn-secondary btn-sm" type="button" data-change="' + esc(o.id) + '">Solicitar cambio o devolución</button><button class="btn btn-secondary btn-sm" type="button" data-rate="' + esc(o.id) + '">Calificar</button>' + (o.solicitud ? '<span class="badge">' + esc(o.solicitud.tipo) + '</span>' : '') + (o.calificacion ? '<span class="badge">' + o.calificacion + '/5</span>' : '') + '</div></article>';
      }).join('');
      body.querySelectorAll('[data-change]').forEach(function (b) { b.addEventListener('click', function () { S.requestChange(b.getAttribute('data-change'), u ? u.id : null, 'cambio', ''); renderHistory(); }); });
      body.querySelectorAll('[data-rate]').forEach(function (b) { b.addEventListener('click', function () { S.rateOrder(b.getAttribute('data-rate'), 5, ''); renderHistory(); }); });
    }
    var per = $('h-period'); if (per && !per.dataset.bound) { per.dataset.bound = '1'; per.addEventListener('change', renderHistory); }
  }

  /* ---------- CU-01 auth ---------- */
  function renderAuth() {
    var reg = $('register-form'); var log = $('login-form');
    if (log && !log.dataset.bound) { log.dataset.bound = '1'; log.addEventListener('submit', function (e) { e.preventDefault(); var r = S.login(val('i-correo'), val('i-pass')); if (!r.ok) { flash('i-msg', r.error); return; } flash('i-msg', ''); location.hash = '#/catalogo'; }); }
    if (reg && !reg.dataset.bound) { reg.dataset.bound = '1'; reg.addEventListener('submit', function (e) { e.preventDefault(); var r = S.register({ nombre: val('r-nombre'), correo: val('r-correo'), password: val('r-pass'), rol: val('r-rol') }); if (!r.ok) { flash('r-msg', r.error); return; } S.login(val('r-correo'), val('r-pass')); location.hash = '#/catalogo'; }); }
    var rec = $('recover-form'); if (rec && !rec.dataset.bound) { rec.dataset.bound = '1'; rec.addEventListener('submit', function (e) { e.preventDefault(); var r = S.recover(val('rec-correo')); if (!r.ok) { flash('rec-msg', r.error); return; } var np = val('rec-nueva'); if (np) { var rr = S.resetPassword(val('rec-correo'), np); flash('rec-msg', rr.ok ? 'Contraseña actualizada. Ya puedes ingresar.' : rr.error); } else { flash('rec-msg', r.message); } }); }
  }
  function val(id) { var el = $(id); return el ? el.value : ''; }

  /* ---------- CU-02 perfil ---------- */
  function renderProfile() {
    var u = S.currentUser(); if (!u) { location.hash = '#/ingresar'; return; }
    setText('pf-rol', u.rol); setText('pf-resumen', u.nombre + ' - ' + u.correo);
    var form = $('profile-form');
    if (form) { setVal('pf-nombre', u.nombre); setVal('pf-correo', u.correo); setVal('pf-telefono', u.telefono); setVal('pf-direccion', u.direccion); var f = $('pf-foto'); if (f) f.textContent = u.foto ? 'Foto actual cargada' : 'Sin foto'; }
    if (form && !form.dataset.bound) { form.dataset.bound = '1'; form.addEventListener('submit', function (e) { e.preventDefault(); var r = S.updateProfile(u.id, { nombre: val('pf-nombre'), correo: val('pf-correo'), telefono: val('pf-telefono'), direccion: val('pf-direccion') }); if (!r.ok) { flash('pf-msg', r.error); return; } flash('pf-msg', 'Guardado.'); renderProfile(); renderAuthBar(); }); }
    var pw = $('password-form'); if (pw && !pw.dataset.bound) { pw.dataset.bound = '1'; pw.addEventListener('submit', function (e) { e.preventDefault(); var r = S.changePassword(u.id, val('pw-actual'), val('pw-nueva')); flash('pw-msg', r.ok ? 'Contraseña actualizada.' : r.error); pw.reset(); }); }
    var foto = $('pf-foto-input'); if (foto && !foto.dataset.bound) { foto.dataset.bound = '1'; foto.addEventListener('change', function () { var file = foto.files && foto.files[0]; if (!file) return; var reader = new FileReader(); reader.onload = function () { S.updateProfile(u.id, { foto: reader.result }); flash('pf-msg', 'Foto actualizada (local).'); }; reader.readAsDataURL(file); }); }
    // medidas
    var mform = $('medidas-form'); if (mform && !mform.dataset.bound) { mform.dataset.bound = '1'; prefillMedidas(u); mform.addEventListener('submit', function (e) { e.preventDefault(); var medidas = {}; mform.querySelectorAll('[data-medida]').forEach(function (inp) { if (inp.value.trim()) medidas[inp.getAttribute('data-medida')] = inp.value.trim(); }); S.updateProfile(u.id, { medidas: medidas }); flash('mf-msg', 'Medidas guardadas.'); }); }
    var del = $('btn-delete'); if (del && !del.dataset.bound) { del.dataset.bound = '1'; del.addEventListener('click', function () { if (!confirm('¿Eliminar tu cuenta y todos tus datos? No se puede deshacer.')) return; S.deleteAccount(u.id); location.hash = '#/catalogo'; renderAuthBar(); }); }
    var cancel = $('pf-cancel'); if (cancel) cancel.addEventListener('click', function () { renderProfile(); });
  }
  function setVal(id, v) { var el = $(id); if (el) el.value = v == null ? '' : v; }
  function prefillMedidas(u) { var m = (u && u.medidas) || {}; document.querySelectorAll('[data-medida]').forEach(function (inp) { inp.value = m[inp.getAttribute('data-medida')] || ''; }); }

  /* ---------- CU-06 publicar ---------- */
  function renderPublish() {
    var u = S.currentUser(); var form = $('publish-form'); if (!form) return;
    var editing = state.editingProductoId ? S.findProducto(state.editingProductoId) : null;
    // categorías
    var catSel = $('pub-categoria'); if (catSel && !catSel.options.length) { catSel.innerHTML = S.CATEGORIAS.map(function (c) { return '<option>' + esc(c) + '</option>'; }).join(''); }
    var zonaSel = $('pub-zona'); if (zonaSel && !zonaSel.options.length) { zonaSel.innerHTML = S.ZONAS.map(function (z) { return '<option>' + esc(z) + '</option>'; }).join(''); }
    if (editing) {
      setVal('pub-nombre', editing.nombre); setVal('pub-precio', editing.precio); setVal('pub-tela', editing.tela); setVal('pub-composicion', editing.composicion); setVal('pub-uso', editing.uso); setVal('pub-tallas', (editing.tallas || []).join(', ')); setVal('pub-colores', (editing.colores || []).join(', ')); if (catSel) catSel.value = editing.categoria || catSel.options[0].value; if (zonaSel) zonaSel.value = editing.zona;
    }
    if (!form.dataset.bound) { form.dataset.bound = '1'; form.addEventListener('submit', function (e) { e.preventDefault(); submitPublish(u, false); }); }
    var draft = $('pub-draft'); if (draft && !draft.dataset.bound) { draft.dataset.bound = '1'; draft.addEventListener('click', function () { submitPublish(u, true); }); }
    renderMisProductos(u);
  }

  function submitPublish(u, draft) {
    var data = { id: state.editingProductoId || undefined, nombre: val('pub-nombre'), categoria: val('pub-categoria'), zona: val('pub-zona'), precio: val('pub-precio'), tela: val('pub-tela'), composicion: val('pub-composicion'), uso: val('pub-uso'), tallas: val('pub-tallas'), colores: val('pub-colores'), disponible: !($('pub-stock') && $('pub-stock').checked), img: val('pub-img') };
    var r = draft ? S.saveDraft(u.id, data) : S.saveProducto(u.id, data, data.id);
    if (!r.ok) { flash('pub-msg', r.error); return; } // E1/E2
    flash('pub-msg', draft ? 'Borrador guardado.' : (state.editingProductoId ? 'Publicación actualizada.' : 'Producto publicado.')); state.editingProductoId = null; renderPublish();
  }

  function renderMisProductos(u) {
    var body = $('mis-productos'); if (!body) return; var mine = S.listMios(u.id);
    if (!mine.length) { body.innerHTML = '<p class="muted">Aún no publicaste productos.</p>'; return; }
    body.innerHTML = mine.map(function (p) { return '<article class="confirm-card"><h3>' + esc(p.nombre) + '</h3><p class="muted">' + esc(p.categoria) + ' - ' + esc(p.zona) + ' - ' + money(p.precio) + ' - ' + (p.estado === 'borrador' ? 'Borrador' : 'Publicado') + (p.disponible === false ? ' - No disponible' : '') + '</p><div class="quote-actions"><a class="btn btn-secondary btn-sm" href="#/publicar/' + esc(p.id) + '">Editar</a><button class="btn btn-secondary btn-sm" type="button" data-del="' + esc(p.id) + '">Eliminar</button></div></article>'; }).join('');
    body.querySelectorAll('[data-del]').forEach(function (b) { b.addEventListener('click', function () { S.deleteProducto(u.id, b.getAttribute('data-del')); renderPublish(); }); });
  }

  /* ---------- menu movil ---------- */
  var header = document.querySelector('.site-header'); var navToggle = $('nav-toggle');
  function closeNav() { if (!header) return; header.classList.remove('nav-open'); if (navToggle) { navToggle.setAttribute('aria-expanded', 'false'); navToggle.setAttribute('aria-label', 'Abrir menú'); } var b = navToggle && navToggle.querySelector('[data-icon]'); if (b) b.innerHTML = iconSvg('menu'); }
  if (navToggle) navToggle.addEventListener('click', function () { var open = header.classList.toggle('nav-open'); navToggle.setAttribute('aria-expanded', open ? 'true' : 'false'); navToggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú'); var b = navToggle.querySelector('[data-icon]'); if (b) b.innerHTML = iconSvg(open ? 'x' : 'menu'); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeNav(); });

  /* ---------- filtros ---------- */
  ['q', 'f-zona', 'f-tela', 'f-talla', 'f-cat'].forEach(function (id) { var el = $(id); if (!el) return; el.addEventListener('input', renderCatalog); el.addEventListener('change', renderCatalog); });

  /* ---------- init ---------- */
  window.addEventListener('hashchange', route);
  if (!location.hash) location.hash = '#/catalogo';
  hydrateIcons(document); route(); updateCartBadge();

  window.ATTAKA = { PRODUCTOS: PRODUCTOS_BASE, state: state, route: route };
})();
