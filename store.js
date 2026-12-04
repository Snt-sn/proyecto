/* =========================================================
   ATTAKA - store local (localStorage). SIN backend. NO seguro.
   Funciona en tu PC para ver el funcionamiento. No es multiusuario.
   No se cifra de produccion. No se procesan pagos reales.
   UTF-8 sin BOM. Puntuacion normal.
   ========================================================= */
(function () {
  'use strict';

  var KEY = 'attaka_db_v1';
  var ROLES = ['cliente', 'proveedor', 'costurero', 'distribuidor', 'admin'];
  var ZONAS = ['Guayaquil', 'Bolívar', 'San Antonio', 'Placita de Flórez', 'Mayorista'];
  var CATEGORIAS = ['Jeans', 'Buzos', 'Camisas', 'Vestidos', 'Telas', 'Materia prima'];

  function uid(prefix) { return (prefix || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  function emptyDb() {
    return { users: [], sessionUserId: null, productosPublicados: [], carrito: [], pedidos: [], borradores: [] };
  }

  function load() {
    try { var raw = localStorage.getItem(KEY); if (!raw) return emptyDb(); var d = JSON.parse(raw); return d && d.users ? d : emptyDb(); }
    catch (e) { return emptyDb(); }
  }

  var db = load();

  function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {} }

  /* ---- password hashing: SIMPLE y NO seguro (solo demo local). No usar en produccion. ---- */
  function hashPassword(pw) {
    var h = 0x811c9dc5; var s = String(pw);
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h * 0x01000193) >>> 0; }
    return 'fnv1a$' + h.toString(16);
  }

  /* ---- session ---- */
  function currentUser() { if (!db.sessionUserId) return null; return db.users.filter(function (u) { return u.id === db.sessionUserId && u.activo !== false; })[0] || null; }
  function isAdmin() { var u = currentUser(); return !!u && u.rol === 'admin'; }
  function isSeller(u) { return !!u && ['proveedor', 'costurero', 'distribuidor', 'admin'].indexOf(u.rol) !== -1; }

  /* ---- CU-01 ---- */
  function register(data) {
    data = data || {};
    var correo = String(data.correo || '').trim().toLowerCase();
    if (!data.nombre || !correo || !data.password) return { ok: false, error: 'Completa nombre, correo y contraseña.' };
    if (!isEmail(correo)) return { ok: false, error: 'Correo con formato incorrecto.' };
    if (ROLES.indexOf(data.rol) === -1) return { ok: false, error: 'Rol no válido.' };
    if (String(data.password).length < 4) return { ok: false, error: 'La contraseña debe tener al menos 4 caracteres.' };
    if (db.users.some(function (u) { return u.correo === correo; })) return { ok: false, error: 'Ya existe una cuenta con ese correo.' };
    var u = {
      id: uid('u'), nombre: String(data.nombre).trim(), correo: correo,
      telefono: '', direccion: '', foto: '', rol: data.rol, passHash: hashPassword(data.password), activo: true,
      medidas: {}, creado: Date.now()
    };
    db.users.push(u); save();
    return { ok: true, user: publicUser(u) };
  }

  function login(correo, password) {
    var c = String(correo || '').trim().toLowerCase();
    var u = db.users.filter(function (x) { return x.correo === c; })[0];
    if (!u) return { ok: false, error: 'No existe una cuenta con ese correo.' };
    if (u.passHash !== hashPassword(password)) return { ok: false, error: 'Credenciales incorrectas.' };
    if (u.activo === false) return { ok: false, error: 'Cuenta desactivada.' };
    db.sessionUserId = u.id; save();
    return { ok: true, user: publicUser(u) };
  }

  function logout() { db.sessionUserId = null; save(); }

  function recover(correo) {
    var c = String(correo || '').trim().toLowerCase();
    var u = db.users.filter(function (x) { return x.correo === c; })[0];
    if (!u) return { ok: false, error: 'No existe una cuenta con ese correo.' };
    // Sin email real. No hay verificación. No inventamos. Permitimos restablecer localmente.
    return { ok: true, message: 'Cuenta encontrada. Como es local y no hay correo real, puedes establecer una nueva contraseña aquí.', correo: c };
  }

  function resetPassword(correo, nueva) {
    var c = String(correo || '').trim().toLowerCase();
    var u = db.users.filter(function (x) { return x.correo === c; })[0];
    if (!u) return { ok: false, error: 'No existe esa cuenta.' };
    if (String(nueva).length < 4) return { ok: false, error: 'La contraseña debe tener al menos 4 caracteres.' };
    u.passHash = hashPassword(nueva); save();
    return { ok: true };
  }

  function publicUser(u) { if (!u) return null; return { id: u.id, nombre: u.nombre, correo: u.correo, telefono: u.telefono, direccion: u.direccion, foto: u.foto, rol: u.rol, medidas: u.medidas || {}, activo: u.activo !== false }; }

  /* ---- CU-02 ---- */
  function updateProfile(userId, data) {
    var u = db.users.filter(function (x) { return x.id === userId; })[0]; if (!u) return { ok: false, error: 'No autenticado.' };
    data = data || {};
    if (data.correo != null) { var c = String(data.correo).trim().toLowerCase(); if (!isEmail(c)) return { ok: false, error: 'Correo con formato incorrecto.' }; if (db.users.some(function (x) { return x.correo === c && x.id !== userId; })) return { ok: false, error: 'Ese correo ya está en uso.' }; u.correo = c; }
    if (data.nombre != null) { if (!String(data.nombre).trim()) return { ok: false, error: 'El nombre no puede estar vacío.' }; u.nombre = String(data.nombre).trim(); }
    if (data.telefono != null) u.telefono = String(data.telefono);
    if (data.direccion != null) u.direccion = String(data.direccion);
    if (data.foto != null) u.foto = String(data.foto);
    if (data.medidas != null) u.medidas = data.medidas;
    save(); return { ok: true, user: publicUser(u) };
  }

  function changePassword(userId, actual, nueva) {
    var u = db.users.filter(function (x) { return x.id === userId; })[0]; if (!u) return { ok: false, error: 'No autenticado.' };
    if (u.passHash !== hashPassword(actual)) return { ok: false, error: 'La contraseña actual no coincide.' };
    if (String(nueva).length < 4) return { ok: false, error: 'La nueva contraseña debe tener al menos 4 caracteres.' };
    u.passHash = hashPassword(nueva); save(); return { ok: true };
  }

  function deleteAccount(userId) {
    var i = db.users.findIndex(function (x) { return x.id === userId; }); if (i === -1) return { ok: false, error: 'No autenticado.' };
    db.users.splice(i, 1);
    db.carrito = []; db.sessionUserId = null;
    db.pedidos = db.pedidos.filter(function (p) { return p.userId !== userId; });
    db.productosPublicados = db.productosPublicados.filter(function (p) { return p.vendedorId !== userId; });
    save(); return { ok: true };
  }

  /* ---- CU-06 productos ---- */
  function listProductos() { return baseProductos().concat(db.productosPublicados.filter(function (p) { return p.estado === 'publicado'; })); }
  function listMios(userId) { return db.productosPublicados.filter(function (p) { return p.vendedorId === userId; }); }

  function saveProducto(userId, data, id) {
    var u = db.users.filter(function (x) { return x.id === userId; })[0];
    if (!isSeller(u)) return { ok: false, error: 'Necesitas rol de vendedor (proveedor, costurero, distribuidor o admin).' };
    data = data || {};
    if (!String(data.nombre || '').trim()) return { ok: false, error: 'El nombre es obligatorio.' };
    if (data.zona && ZONAS.indexOf(data.zona) === -1) return { ok: false, error: 'Zona no válida: solo zonas de Medellín configuradas.' };
    if (!data.categoria) return { ok: false, error: 'Selecciona una categoría.' };
    var precio = Number(data.precio); if (isNaN(precio) || precio < 0) return { ok: false, error: 'Precio no válido.' };

    var rec = {
      id: id || uid('prod'), nombre: String(data.nombre).trim(), tipo: data.tipo || 'Prenda',
      zona: data.zona || ZONAS[0], vendedor: u.nombre, vendedorId: userId,
      precio: precio, moneda: 'COP', tela: data.tela || '', composicion: data.composicion || '',
      uso: data.uso || '', tallas: Array.isArray(data.tallas) ? data.tallas : (data.tallas ? String(data.tallas).split(',').map(function (s) { return s.trim(); }).filter(Boolean) : []),
      colores: Array.isArray(data.colores) ? data.colores : (data.colores ? String(data.colores).split(',').map(function (s) { return s.trim(); }).filter(Boolean) : ['Sin especificar']),
      material: Number(data.material) || 0, manoObra: Number(data.manoObra) || 0, envio: Number(data.envio) || 0,
      img: data.img || '', categoria: data.categoria, disponible: data.disponible !== false,
      estado: data.estado === 'borrador' ? 'borrador' : 'publicado', ejemplo: false
    };

    if (id) { var idx = db.productosPublicados.findIndex(function (p) { return p.id === id && p.vendedorId === userId; }); if (idx !== -1) { db.productosPublicados[idx] = rec; save(); return { ok: true, producto: rec }; } }
    db.productosPublicados.push(rec); save(); return { ok: true, producto: rec };
  }

  function saveBorrador(userId, data) { return saveProducto(userId, data, data.id); }
  // borrador no publica:
  function saveDraft(userId, data) {
    var r = saveProducto(userId, Object.assign({}, data, { estado: 'borrador' }), data.id); return r;
  }

  function deleteProducto(userId, id) { var i = db.productosPublicados.findIndex(function (p) { return p.id === id && (p.vendedorId === userId || isAdmin()); }); if (i === -1) return { ok: false, error: 'No encontrado.' }; db.productosPublicados.splice(i, 1); save(); return { ok: true }; }

  /* ---- CU-05 carrito ---- */
  function addCart(productoId, cantidad) {
    cantidad = Math.max(1, parseInt(cantidad, 10) || 1);
    var p = findProducto(productoId); if (!p) return { ok: false, error: 'Producto no encontrado.' };
    if (p.disponible === false) return { ok: false, error: 'Producto no disponible.' }; // E2
    var item = db.carrito.filter(function (c) { return c.productoId === productoId; })[0];
    if (item) item.cantidad += cantidad; else db.carrito.push({ productoId: productoId, cantidad: cantidad });
    save(); return { ok: true, carrito: cartView() };
  }
  function removeCart(productoId) { db.carrito = db.carrito.filter(function (c) { return c.productoId !== productoId; }); save(); return cartView(); }
  function setQty(productoId, cantidad) { var n = parseInt(cantidad, 10); if (isNaN(n) || n <= 0) return removeCart(productoId); var item = db.carrito.filter(function (c) { return c.productoId === productoId; })[0]; if (item) { item.cantidad = n; save(); } return cartView(); }
  function clearCart() { db.carrito = []; save(); }
  function cartView() {
    var items = db.carrito.map(function (c) {
      var p = findProducto(c.productoId); if (!p) return null;
      var unit = p.precio; return { productoId: c.productoId, cantidad: c.cantidad, nombre: p.nombre, precio: unit, subtotal: unit * c.cantidad, disponible: p.disponible !== false, vendedor: p.vendedor, zona: p.zona, tela: p.tela, composicion: p.composicion, colores: p.colores, tallas: p.tallas, envio: p.envio || 0 };
    }).filter(Boolean);
    var subtotal = items.reduce(function (a, i) { return a + i.subtotal; }, 0);
    var envio = items.reduce(function (a, i) { return a + (i.envio || 0) * i.cantidad; }, 0);
    return { items: items, subtotal: subtotal, envio: envio, total: subtotal + envio, vacio: items.length === 0 };
  }

  /* ---- CU-05/04 pedidos ---- */
  function checkout(userId, medidas) {
    var cart = cartView();
    if (cart.vacio) return { ok: false, error: 'El carrito está vacío.' }; // E1
    // E2 producto no disponible se retira
    var noDisp = cart.items.filter(function (i) { return !i.disponible; });
    if (noDisp.length) { noDisp.forEach(function (i) { removeCart(i.productoId); }); return { ok: false, error: 'Algunos productos ya no están disponibles. Se retiraron del carrito.' }; }
    var order = {
      id: 'PED-' + Date.now().toString(36).toUpperCase(), userId: userId || null,
      items: cart.items, subtotal: cart.subtotal, envio: cart.envio, total: cart.total,
      medidas: medidas || {}, estado: 'Recibido', aceptoEspecificaciones: true,
      pagoRegistrado: true, pasarelaProduccion: false, // honesto
      calificacion: null, comentario: '', solicitud: null, creado: Date.now()
    };
    db.pedidos.unshift(order); clearCart(); save();
    return { ok: true, order: order };
  }

  function listPedidos(userId) { return db.pedidos.filter(function (p) { return !userId || p.userId === userId; }); }
  function findOrder(id) { return db.pedidos.filter(function (p) { return p.id === id; })[0]; }

  function requestChange(orderId, userId, tipo, motivo) {
    var o = findOrder(orderId); if (!o) return { ok: false, error: 'Pedido no encontrado.' };
    o.solicitud = { tipo: tipo || 'cambio', motivo: motivo || '', estado: 'solicitada', creado: Date.now() };
    save(); return { ok: true, order: o };
  }
  function rateOrder(orderId, calificacion, comentario) {
    var o = findOrder(orderId); if (!o) return { ok: false, error: 'Pedido no encontrado.' };
    o.calificacion = Math.max(1, Math.min(5, parseInt(calificacion, 10) || 5)); o.comentario = comentario || '';
    save(); return { ok: true, order: o };
  }

  /* ---- productos base (ejemplo, NO reales de ATTAKA) ---- */
  function baseProductos() { return window.ATTAKA_BASE_PRODUCTOS || []; }
  function findProducto(id) { return listProductos().filter(function (p) { return p.id === id; })[0]; }

  function isEmail(s) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s || '')); }

  window.ATTAKA_STORE = {
    KEY: KEY, ROLES: ROLES, ZONAS: ZONAS, CATEGORIAS: CATEGORIAS,
    db: db, save: save, uid: uid,
    currentUser: currentUser, isAdmin: isAdmin, isSeller: isSeller,
    register: register, login: login, logout: logout, recover: recover, resetPassword: resetPassword, publicUser: publicUser,
    updateProfile: updateProfile, changePassword: changePassword, deleteAccount: deleteAccount,
    listProductos: listProductos, listMios: listMios, findProducto: findProducto,
    saveProducto: saveProducto, saveDraft: saveDraft, deleteProducto: deleteProducto,
    addCart: addCart, removeCart: removeCart, setQty: setQty, clearCart: clearCart, cartView: cartView,
    checkout: checkout, listPedidos: listPedidos, findOrder: findOrder, requestChange: requestChange, rateOrder: rateOrder,
    isEmail: isEmail
  };
})();
