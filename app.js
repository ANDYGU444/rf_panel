/* RF Panel: pantallas. */
'use strict';
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const app = $('#app'), dlg = $('#dialogo');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const { hoy, deISO, sumaDias, faltan } = RF;

  /* ---------- Listas de opciones ---------- */
  const PRIORIDAD = ['Urgente', 'Alta', 'Media', 'Baja'];
  const ETAPAS = ['Nuevo', 'Contactado', 'Propuesta enviada', 'Negociando', 'Cliente', 'Perdido'];
  const ESTADOS = ['Por empezar', 'En curso', 'En revisión', 'En pausa', 'Entregado'];
  const AREAS = ['Desarrollo web', 'Desarrollo de software', 'Marketing', 'Diseño digital', 'Redes sociales', 'Administración', 'Otro'];
  const REPITE = [['', 'No se repite'], ['diario', 'Todos los días'], ['habil', 'De lunes a viernes'], ['semanal', 'Cada semana'], ['mensual', 'Cada mes']];
  const TIPOS = ['Actualización', 'Revisión', 'Envío de promoción de marketing', 'Envío de imágenes', 'Publicación en redes', 'Reunión', 'Otro'];
  const SERVICIOS = ['Desarrollo web', 'Aplicación a la medida', 'Identidad de marca', 'Publicidad digital', 'Manejo de redes', 'Paquete completo', 'Otro'];

  // Puente con la app de Android (widget y avisos). En el navegador no existe.
  const nativo = window.RFNativo || null;
  if (nativo) document.documentElement.classList.add('nativa');

  /* ---------- Sesión ---------- */
  let yo = null;
  const otro = () => yo === 'andy' ? 'jordi' : 'andy';
  const usu = u => RF.panel().usuarios[u];
  const nom = r => r === 'ambos' ? 'Los dos' : (usu(r) || {}).nombre || '';
  function leerSesion() {
    let s = RF.lee('sesion');
    try { s = s || JSON.parse(sessionStorage.getItem('rfpanel:sesion')); } catch { /* sin acceso */ }
    // Si la contraseña cambió, la sesión vieja deja de servir.
    return s && usu(s.u) && usu(s.u).hash === s.h ? s.u : null;
  }
  function abrirSesion(u, recordar) {
    const s = { u, h: usu(u).hash };
    RF.guarda('sesion', recordar ? s : null);
    try { recordar ? sessionStorage.removeItem('rfpanel:sesion') : sessionStorage.setItem('rfpanel:sesion', JSON.stringify(s)); } catch { /* sin acceso */ }
    RF.guarda('ultimo', usu(u).nombre); RF.guarda('ultimoU', u); RF.guarda('actividad', Date.now());
    avisarNativo(true);
  }
  function salir() { if (dlg.open) dlg.close(); RF.guarda('sesion', null); try { sessionStorage.removeItem('rfpanel:sesion'); } catch { /* sin acceso */ } yo = null; if (nativo) nativo.sesion('', '', ''); pintarTodo(); }

  /* ---------- Formatos ---------- */
  const fmt = (o, s) => new Intl.DateTimeFormat('es-CR', o).format(deISO(s));
  const may = s => s.charAt(0).toUpperCase() + s.slice(1);
  const fLarga = s => may(fmt({ weekday: 'long', day: 'numeric', month: 'long' }, s));
  const fCorta = s => fmt({ day: 'numeric', month: 'short' }, s) + (s.slice(0, 4) !== hoy().slice(0, 4) ? ' ' + s.slice(0, 4) : '');
  const plazo = s => { const d = faltan(s); return d === 0 ? 'Hoy' : d === 1 ? 'Mañana' : d === -1 ? 'Venció ayer' : d < 0 ? `Venció hace ${-d} días` : d <= 14 ? `En ${d} días` : fCorta(s); };
  const tono = s => !s ? 'suave' : faltan(s) < 0 ? 'rojo' : faltan(s) <= 1 ? 'naranja' : '';
  const plata = (n, m) => (m === 'USD' ? '$' : '₡') + new Intl.NumberFormat('es-CR', { maximumFractionDigits: 2, minimumFractionDigits: n % 1 ? 2 : 0 }).format(n);
  const hora = ts => new Date(ts).toLocaleTimeString('es-CR', { hour: 'numeric', minute: '2-digit' });
  const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
  const telefono = t => { const d = String(t || '').replace(/\D/g, ''); return d.length === 8 ? '506' + d : d; };
  const urlWa = (tel, texto) => `https://wa.me/${telefono(tel)}?text=${encodeURIComponent(texto)}`;

  /* ---------- Piezas ---------- */
  const VER = '3.3';
  const DIB = {
    cotizaciones: 'M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h7', reportes: 'M5 21V11M12 21V4M19 21v-7M3 21h18', empresa: 'M4 21V5h10v16M14 10h6v11M3 21h18M7.500 9h3M7.500 13h3M7.500 17h3',
    huella: 'M5.500 9.500a7 7 0 0113 1c.300 2.200.300 4.300 0 6.500M4.800 14c.300-1.200.200-2.300.200-3.500M8 19.500c1-2.500 1-5 1-8a3 3 0 016 0c0 3.500-.200 6.500-1.300 9.500M12 11.500c0 4-.300 6.500-1.300 9.500M17.600 20.200c.200-.700.400-1.300.500-2',
    perfil: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4.400 3.600-7 8-7s8 2.600 8 7', candado: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 017 0v3', datos: 'M12 9c4.400 0 8-1.300 8-3s-3.600-3-8-3-8 1.300-8 3 3.600 3 8 3zM4 6v12c0 1.700 3.600 3 8 3s8-1.300 8-3V6M4 12c0 1.700 3.600 3 8 3s8-1.300 8-3',
    app: 'M12 3v11M7.500 9.500L12 14l4.500-4.500M4 16v4h16v-4', ojo: 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM12 15a3 3 0 100-6 3 3 0 000 6z', ojoNo: 'M4 4l16 16M9.900 5.800A9 9 0 0112 5.500c6 0 9.500 6.500 9.500 6.500a17 17 0 01-3 3.700M6.200 7.700A17 17 0 002.500 12S6 18.500 12 18.500a9 9 0 004-1', salir: 'M10 4H5v16h5M15 8l4 4-4 4M19 12H9.500', sigue: 'M9 5l7 7-7 7', atras: 'M15 5l-7 7 7 7',
    recordatorios: 'M6 17V11a6 6 0 0112 0v6l2 2H4zM10 21h4M12 3v2',
    inicio: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', tareas: 'M4 6l2 2 3-4M4 13l2 2 3-4M4 20l2 2 3-4M13 6h8M13 13h8M13 20h8', calendario: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', chat: 'M4 5h16v11H10l-5 4v-4H4z',
    clientes: 'M9 11a4 4 0 100-8 4 4 0 000 8zM2 21c0-4 3-7 7-7s7 3 7 7M16 4a4 4 0 010 7M18 14c2.500.8 4 3 4 6', proyectos: 'M3 6h7l2 3h9v11H3z', cobros: 'M3 6h18v12H3zM12 15a3 3 0 100-6 3 3 0 000 6zM6.500 12h.01M17.500 12h.01', ajustes: 'M4 7h9M19 7h1M4 17h1M11 17h9M16 9.500a2.500 2.500 0 100-5 2.500 2.500 0 000 5zM8 19.500a2.500 2.500 0 100-5 2.500 2.500 0 000 5z', mas: 'M5 12h.01M12 12h.01M19 12h.01'
  };
  const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${DIB[n]}"/></svg>`;
  const logo = (alt = '') => `<img src="img/logo.webp" width="733" height="464" alt="${alt}">`;
  const firma = `<p class="firma">Hecho por <a href="https://rfcreativestudio.com/" target="_blank" rel="noopener" title="RF Creative Studio">${logo('RF Creative Studio')}</a></p>`;
  const et = (t, c = t) => t ? `<span class="et ${esc(c)}">${esc(t)}</span>` : '';
  const prio = p => p === 'Urgente' || p === 'Alta' ? et(p) : '';
  const une = (...l) => l.filter(Boolean).map(esc).join(', ');

  // Color de cada barra: azul, violeta y naranja, en el orden del logo.
  function llama(x) {
    const P = [[74, 60, 255], [166, 48, 224], [255, 122, 68]], i = x < .55 ? 0 : 1, t = i ? (x - .55) / .45 : x / .55;
    return `rgb(${P[i].map((v, k) => Math.round(v + (P[i + 1][k] - v) * t)).join(' ')})`;
  }
  function medidor(llenos, total, clase = '') {
    let h = '';
    for (let i = 0; i < total; i++) h += `<i${i < llenos ? ` class="si" style="--c:${llama(total > 1 ? i / (total - 1) : 0)}"` : ''}></i>`;
    return `<div class="med ${clase}" aria-hidden="true">${h}</div>`;
  }
  const medPct = (p, clase) => medidor(p > 0 ? Math.max(1, Math.floor(p / 5)) : 0, 20, clase);

  const avatar = u => `<span class="avatar ${u}" aria-hidden="true">${esc(nom(u).charAt(0).toUpperCase())}</span>`;

  function toast(t, malo) {
    const d = document.createElement('div');
    d.className = 'av' + (malo ? ' malo' : ''); d.textContent = t;
    const z = $('#avisos'); while (z.children.length > 1) z.firstChild.remove(); z.append(d); setTimeout(() => d.remove(), 5000);
  }

  /* ---------- Formularios ---------- */
  const nombreCli = i => (RF.panel().clientes[i] || {}).nombre || '';
  const ordenados = o => Object.entries(o).sort((a, b) => a[1].nombre.localeCompare(b[1].nombre, 'es'));
  const opCli = () => [['', 'Sin cliente'], ...ordenados(RF.panel().clientes).map(([i, c]) => [i, c.nombre])];
  const opProy = () => [['', 'Sin proyecto'], ...ordenados(RF.panel().proyectos).map(([i, c]) => [i, c.nombre])];
  const opResp = () => [['andy', nom('andy')], ['jordi', nom('jordi')], ['ambos', 'Los dos']];
  const miArea = () => yo === 'andy' ? 'Desarrollo web' : 'Marketing';

  const FORMAS = {
    cliente: { col: 'clientes', uno: 'cliente', campos: () => [
      ['nombre', 'Nombre o negocio', 'text', { req: 1, todo: 1 }], ['contacto', 'Persona de contacto', 'text'], ['wa', 'WhatsApp', 'tel'], ['correo', 'Correo', 'email'], ['web', 'Página web', 'text'],
      ['etapa', 'Etapa', ETAPAS], ['servicio', 'Servicio', SERVICIOS], ['prioridad', 'Prioridad', PRIORIDAD], ['resp', 'Quién lo atiende', opResp()], ['seguimiento', 'Próximo contacto', 'date'], ['notas', 'Notas', 'area', { todo: 1 }]],
      nuevo: () => ({ etapa: 'Nuevo', prioridad: 'Media', resp: 'ambos', servicio: 'Desarrollo web' }) },
    proyecto: { col: 'proyectos', uno: 'proyecto', campos: () => [
      ['nombre', 'Nombre del proyecto', 'text', { req: 1, todo: 1 }], ['cliente', 'Cliente', opCli()], ['resp', 'Responsable', opResp()], ['area', 'Área', AREAS], ['estado', 'Estado', ESTADOS], ['prioridad', 'Prioridad', PRIORIDAD], ['inicio', 'Fecha de inicio', 'date'], ['fecha', 'Fecha de entrega', 'date'], ['notas', 'Notas', 'area', { todo: 1 }]],
      nuevo: () => ({ resp: yo, area: miArea(), estado: 'En curso', prioridad: 'Media' }) },
    cobro: { col: 'cobros', uno: 'cobro', campos: () => [
      ['cliente', 'Cliente', opCli(), { req: 1 }], ['concepto', 'Concepto', 'text', { req: 1, ay: 'Ej.: Mensualidad de redes' }], ['monto', 'Monto en colones (₡)', 'number', { req: 1, min: '1', paso: 'any' }], ['fecha', 'Fecha de pago', 'date', { req: 1 }], ['repite', 'Se cobra', [['unico', 'Una sola vez'], ['mensual', 'Todos los meses']]], ['metodo', 'Forma de pago', [['', 'Sin definir'], 'SINPE Móvil', 'Transferencia', 'Efectivo', 'Tarjeta', 'Otra']], ['notas', 'Notas', 'area', { todo: 1 }]],
      nuevo: () => ({ moneda: 'CRC', repite: 'unico', fecha: hoy(), pagado: '' }) },
    tarea: { col: 'tareas', uno: 'tarea', campos: () => [
      ['titulo', 'Qué hay que hacer', 'text', { req: 1, todo: 1 }], ['resp', 'Responsable', opResp(), { todo: 1 }], ['fecha', 'Para cuándo', 'date'], ['hora', 'Hora del aviso', 'time'],
      ['tipo', 'Cómo se mide', [['cantidad', 'Por cantidad (ej.: 4 imágenes)'], ['lista', 'Por lista de pasos']], { todo: 1 }],
      ['meta', 'Cantidad total', 'number', { min: '1', max: '9999', paso: '1', si: 'cantidad' }], ['unidad', 'De qué', 'text', { ay: 'imágenes, páginas, videos', si: 'cantidad' }],
      ['puntosTxt', 'Pasos, uno por línea', 'area', { todo: 1, si: 'lista' }],
      ['proyecto', 'Proyecto', opProy()], ['cliente', 'Cliente', opCli()], ['area', 'Área', AREAS], ['prioridad', 'Prioridad', PRIORIDAD], ['repite', 'Se repite', REPITE, { todo: 1 }], ['notas', 'Notas', 'area', { todo: 1 }]],
      nuevo: () => ({ resp: yo, fecha: hoy(), tipo: 'cantidad', meta: 1, hecho: 0, unidad: '', area: miArea(), prioridad: 'Media', puntos: {} }) },
    fecha: { col: 'fechas', uno: 'fecha', campos: () => [
      ['titulo', 'Título', 'text', { req: 1, todo: 1 }], ['tipo', 'Tipo', TIPOS], ['resp', 'De quién', opResp()], ['fecha', 'Fecha', 'date', { req: 1 }], ['hora', 'Hora', 'time'], ['cliente', 'Cliente', opCli(), { todo: 1 }], ['notas', 'Notas', 'area', { todo: 1 }]],
      nuevo: () => ({ tipo: yo === 'andy' ? 'Actualización' : 'Envío de imágenes', resp: yo, fecha: hoy() }) }
  };

  function campo([k, eti, tipo, o = {}], v) {
    const at = `name="${k}" ${o.req ? 'required' : ''} ${o.ay ? `placeholder="${esc(o.ay)}"` : ''}`;
    let c;
    if (Array.isArray(tipo)) {
      const ops = tipo.map(x => Array.isArray(x) ? x : [x, x]);
      if (v && !ops.some(x => x[0] === v)) v = '';
      c = `<select ${at}>${ops.map(([a, b]) => `<option value="${esc(a)}"${a === (v ?? '') ? ' selected' : ''}>${esc(b)}</option>`).join('')}</select>`;
    } else if (tipo === 'area') c = `<textarea ${at} rows="3" maxlength="6000">${esc(v)}</textarea>`;
    else c = `<input type="${tipo}" ${at} value="${esc(v)}" ${tipo === 'number' ? `inputmode="decimal" min="${o.min}" step="${o.paso}" ${o.max ? `max="${o.max}"` : ''}` : 'maxlength="300"'}>`;
    return `<label class="campo ${o.todo ? 'todo' : ''}" ${o.si ? `data-si="${o.si}"` : ''}><span>${esc(eti)}</span>${c}</label>`;
  }

  function abrirForma(tipo, idr, extra = {}) {
    const F = FORMAS[tipo], reg = idr ? RF.panel()[F.col][idr] : { ...F.nuevo(), ...extra };
    if (!reg) return toast('Ese registro ya no existe.', true);
    const ini = { ...reg };
    if (tipo === 'tarea') ini.puntosTxt = Object.values(reg.puntos || {}).sort((a, b) => a.n - b.n).map(x => x.t).join('\n');
    const campos = F.campos(), fem = tipo === 'tarea' || tipo === 'fecha';
    dlg.innerHTML = `<form method="dialog" novalidate><h2>${idr ? 'Editar' : fem ? 'Nueva' : 'Nuevo'} ${F.uno}</h2>${campos.map(c => campo(c, ini[c[0]])).join('')}
      <p class="error todo" role="alert"></p>
      <div class="acc">${idr ? '<button type="button" class="b mal" data-x="borrar">Eliminar</button>' : ''}<button type="button" class="b" data-x="cerrar">Cancelar</button><button class="b pri">Guardar</button></div></form>`;
    const f = $('form', dlg);
    const ver = () => { if (tipo === 'tarea') f.querySelectorAll('[data-si]').forEach(e => { e.hidden = e.dataset.si !== f.elements.tipo.value; }); };
    ver(); f.addEventListener('change', ver);
    const lee0 = () => Object.fromEntries(campos.map(([k, , t]) => { const v = f.elements[k].value.trim(); return [k, t === 'number' ? (v === '' ? '' : Number(v)) : v]; }));
    const antes = lee0();
    f.addEventListener('submit', e => {
      e.preventDefault();
      const malo = [...f.elements].find(x => x.willValidate && !x.closest('[hidden]') && !x.checkValidity());
      const err = $('.error', f), v = lee0();
      if (malo) { err.textContent = `Revisa «${malo.closest('.campo').querySelector('span').textContent}».`; malo.focus(); return; }
      if (tipo === 'tarea' && v.tipo === 'lista' && !v.puntosTxt) { err.textContent = 'Escribe al menos un paso.'; f.elements.puntosTxt.focus(); return; }
      if (tipo === 'tarea' && v.repite && !v.fecha) { err.textContent = 'Para repetirla, elige «Para cuándo».'; f.elements.fecha.focus(); return; }
      if (tipo === 'tarea') { v.meta = Math.max(1, Math.round(v.meta) || 1); }
      // Al editar solo se guarda lo que cambió, para no pisar lo que el otro haya tocado mientras tanto.
      const dif = idr ? Object.fromEntries(Object.entries(v).filter(([k, x]) => x !== antes[k])) : v;
      const nid = idr || RF.id();
      RF.cambiar('panel', p => {
        if (idr && !p[F.col][idr]) return;
        const r = p[F.col][nid] = Object.assign(idr ? p[F.col][nid] : { ...reg, creado: hoy(), por: yo }, dif);
        if (tipo === 'tarea') {
          if ('puntosTxt' in r) {
            const viejos = Object.entries(r.puntos || {}), nuevos = {};
            r.puntosTxt.split('\n').map(s => s.trim()).filter(Boolean).forEach((t, n) => {
              const i = viejos.findIndex(([, x]) => x.t === t), [pid, x] = i < 0 ? [RF.id() + n, { ok: false }] : viejos.splice(i, 1)[0];
              nuevos[pid] = { t, n, ok: x.ok };
            });
            r.puntos = nuevos; delete r.puntosTxt;
          }
          r.hecho = Math.min(r.hecho || 0, r.meta);
          r.fin = RF.avanceTarea(r) === 1 ? r.fin || hoy() : '';
        }
        if (tipo === 'cobro' && 'fecha' in dif) r.dia = deISO(r.fecha).getDate();
        if (tipo === 'cliente' && r.etapa === 'Cliente' && !r.desde) r.desde = hoy();
      });
      dlg.close(); toast(idr ? 'Cambios guardados' : `${may(F.uno)} ${fem ? 'guardada' : 'guardado'}`);
    });
    f.addEventListener('click', async e => {
      const x = e.target.closest('[data-x]'); if (!x) return;
      if (x.dataset.x === 'cerrar') return dlg.close();
      const extraTxt = tipo === 'cliente' ? ' Sus proyectos, cobros y tareas se conservan, pero quedan sin cliente.' : '';
      if (await confirmar(`¿Eliminar «${reg.nombre || reg.titulo || reg.concepto}»?`, `Se borra para los dos.${extraTxt}`, 'Eliminar')) {
        RF.cambiar('panel', p => { delete p[F.col][idr]; });
        toast(`${may(F.uno)} ${fem ? 'eliminada' : 'eliminado'}`);
        if (tipo === 'cliente' && location.hash.startsWith('#cliente/')) location.hash = '#clientes';
      }
    });
    abrirDlg();
    if (!idr) f.elements[0].focus();
  }
  const abrirDlg = () => { if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; };
  function confirmar(t, d, si, solo) {
    return new Promise(ok => {
      dlg.innerHTML = `<form method="dialog"><h2>${esc(t)}</h2><p class="todo suave">${esc(d)}</p><div class="acc">${solo ? '' : '<button class="b" value="no">Cancelar</button>'}<button class="b pri" value="si">${esc(si)}</button></div></form>`;
      dlg.returnValue = 'no'; abrirDlg();
      dlg.addEventListener('close', () => ok(dlg.returnValue === 'si'), { once: true });
    });
  }

  /* ---------- Pantallas ---------- */
  const ui = { tareas: { de: null, ver: 'pendientes' }, clientes: 'clientes', busca: '', cobros: 'pendientes', cot: 'abiertas', rep: null, inicio: 'mio', rec: 'mio', dia: null, mes: null, chatDesde: null };
  const limite = () => Number(usu(yo).dias) || 3;

  const filaAtender = x => `<li><button class="it at" data-a="${x.tipo === 'cliente' ? 'ir' : 'editar'}" data-t="${x.tipo}" data-id="${esc(x.id)}">
    <span class="plazo ${tono(x.fecha)}">${x.fecha ? plazo(x.fecha) : 'Sin fecha'}</span><span><h3>${esc(x.titulo)}</h3><span class="chico suave">${une(x.detalle, nom(x.resp))}</span></span>${prio(x.prioridad)}</button></li>`;

  function listaRec() {
    const p = RF.panel(), h = hoy(), m = sumaDias(h, 1), s = sumaDias(h, 7), l = RF.recordatorios(p, ui.rec === 'mio' ? yo : null);
    const G = [['Atrasado', x => x.fecha < h], ['Hoy', x => x.fecha === h], ['Mañana', x => x.fecha === m], ['Próximos 7 días', x => x.fecha > m && x.fecha <= s], ['Más adelante', x => x.fecha > s]];
    const fila = x => {
      const t = x.tipo === 'tarea' && p.tareas[x.id], pasa = RF.esDe(x, yo) && RF.camposAvance(p, x.tipo, x.id), varios = t && t.tipo !== 'lista' && t.meta > 1;
      return `<li class="rec">${pasa ? `<button class="aro" data-a="avanzar" data-t="${x.tipo}" data-id="${esc(x.id)}" aria-label="${varios ? 'Completé una más de' : 'Marcar como hecho'}: ${esc(x.titulo)}">${varios ? '+1' : ''}</button>` : '<span class="aro no"></span>'}
      <button class="it" data-a="${x.tipo === 'cliente' ? 'ir' : 'editar'}" data-t="${x.tipo}" data-id="${esc(x.id)}"><span><h3>${esc(x.titulo)}</h3><span class="chico suave">${une(varios && `${t.hecho || 0} de ${t.meta} ${t.unidad || ''}`.trim(), x.detalle, ui.rec === 'mio' && x.resp === yo ? '' : nom(x.resp))}</span></span><span class="chico ${tono(x.fecha)}" style="text-align:right">${x.fecha < h || x.fecha > m ? plazo(x.fecha) : ''}${x.hora ? ` ${RF.horaTxt(x.hora)}` : ''}</span></button></li>`;
    };
    return `<div class="filtros">${pest('verRec', [['mio', 'Lo mío'], ['todo', 'De los dos']], ui.rec)}</div>` + (l.length ? G.map(([t, f]) => { const g = l.filter(f); return g.length ? `<section class="sec"><h2 class="${t === 'Atrasado' ? 'rojo' : ''}">${t}</h2><ul class="lista" style="margin-top:10px">${g.map(fila).join('')}</ul></section>` : ''; }).join('') : '<p class="vacio">Nada pendiente. Lo que agregues aquí también queda en Tareas, y las tareas, entregas, fechas y cobros con fecha aparecen aquí solos.</p>');
  }

  const botonWidget = w => nativo ? `<button class="b min" data-a="widget" data-v="${w}">Poner widget</button>` : '';
  const WIDGETS = [['recordatorios', 'Recordatorios', 'Tus pendientes y el avance del día. Agrega y marca sin abrir la app.'], ['calendario', 'Calendario', 'El mes con tareas, entregas, fechas y cobros. Toca un día para verlo.'], ['chat', 'Chat', 'Los últimos mensajes entre los dos, con botón para responder.']];
  const galeria = () => `<section class="tarj s-widgets"><h3>Widgets</h3><p class="suave">${nativo ? 'Elige cuáles quieres en tu pantalla de inicio.' : 'Opcionales y solo para Android: vienen con la app RF_Panel.apk. Desde el navegador no se pueden poner.'}</p><div class="widgets">${WIDGETS.map(([k, t, d]) => `<figure><img src="img/widget-${k}.webp" width="680" height="660" loading="lazy" alt="Muestra del widget de ${t.toLowerCase()}"><figcaption><b>${t}</b><span class="suave chico">${d}</span>${botonWidget(k)}</figcaption></figure>`).join('')}</div><p class="suave chico">Imágenes de muestra con datos inventados.</p></section>`;

  function carril(u) {
    const p = RF.panel(), l = RF.tareasDeHoy(p, u), v = RF.promedio(l), listas = l.filter(t => RF.avanceTarea(t) === 1).length;
    return `<a class="carril" href="#tareas/${u}"><span><b>${esc(nom(u))}</b><br><span class="chico suave">${l.length ? `${listas} de ${plural(l.length, 'tarea', 'tareas')} de hoy` : esc(usu(u).area)}</span></span>
      ${medPct(v || 0, 'largo')}<span class="pct ${v === null ? 'nada' : ''}">${v === null ? 'Sin tareas para hoy' : v + ' %'}</span></a>`;
  }

  function totales(p) {
    const m = hoy().slice(0, 7), t = { v: {}, p: {}, r: {} };
    for (const c of Object.values(p.cobros)) {
      const k = c.pagado ? (c.pagado.startsWith(m) ? 'r' : null) : c.fecha < hoy() ? 'v' : c.fecha.startsWith(m) ? 'p' : null;
      if (k) t[k][c.moneda] = (t[k][c.moneda] || 0) + c.monto;
    }
    const s = o => Object.entries(o).map(([m, n]) => plata(n, m)).join('<br>') || '₡0';
    return `<dl class="tot num"><div><dt>Vencido</dt><dd class="${Object.keys(t.v).length ? 'rojo' : ''}">${s(t.v)}</dd></div><div><dt>Por cobrar este mes</dt><dd>${s(t.p)}</dd></div><div><dt>Recibido este mes</dt><dd class="verde">${s(t.r)}</dd></div></dl>`;
  }

  // Lo que falta para dejar la app lista. Desaparece sola al terminar.
  function primerosPasos() {
    if (RF.lee('sinPasos:' + yo)) return '';
    const web = !window.RF_DEMO, l = [
      web && [!!RF.conexion(), 'Conecta los datos', 'Para que los dos vean lo mismo.', 'Conectar', 'data-a="ruta" data-v="#ajustes/datos"'],
      [!RF.claveDePrueba(yo), 'Cambia tu contraseña', 'Sigues con la inicial.', 'Cambiar', 'data-a="ruta" data-v="#ajustes/seguridad"'],
      puedeHuella && [conHuella(yo), 'Entra con tu huella', 'O con tu rostro, sin escribir la contraseña.', 'Activar', 'data-a="huella"'],
      web && location.protocol === 'https:' && [instalada(), 'Instala la app', 'Queda con su ícono, como cualquier otra.', 'Instalar', 'data-a="instalar"'],
      web && !nativo && 'Notification' in window && [Notification.permission === 'granted', 'Activa los avisos', 'Para que te recuerde lo de hoy y lo de mañana.', 'Activar', 'data-a="ruta" data-v="#ajustes/avisos"'],
      [!!(usu(yo).wa || usu(yo).correo), 'Completa tu perfil', 'Tu WhatsApp o correo, para que te avisen.', 'Completar', 'data-a="ruta" data-v="#ajustes/perfil"'],
      [Object.values(RF.panel().clientes).length > 0, 'Agrega el primer cliente', 'O un posible cliente.', 'Agregar', 'data-a="nuevo" data-t="cliente"']
    ].filter(Boolean), van = l.filter(x => x[0]).length, faltan = l.filter(x => !x[0]);
    if (!faltan.length) return '';
    const fila = ([, t, d, b, a], pri) => `<li><span><b>${t}</b><span class="chico suave">${d}</span></span><button class="b min ${pri ? 'pri' : ''}" ${a}>${b}</button></li>`;
    return `<section class="pasos" aria-label="Primeros pasos"><div class="cab"><h2>Primeros pasos</h2><span class="chico suave num">${van} de ${l.length}</span></div>${medidor(van, l.length)}<ul>${fila(faltan[0], true)}</ul>
      <div class="fila">${faltan.length > 1 ? `<details ${ui.pasos ? 'open' : ''}><summary data-a="verPasos">Ver lo demás (${faltan.length - 1})</summary><ul>${faltan.slice(1).map(x => fila(x)).join('')}</ul></details>` : ''}<button class="lnk chico" data-a="sinPasos">Ocultar</button></div></section>`;
  }

  // Repositorio privado y llave. Solo en Ajustes, Datos y respaldo.
  const formaDatos = () => {
    const con = RF.conexion(), no = window.RF_DEMO ? 'disabled' : '';
    return `<form data-f="github" >${no ? '<p class="aviso">Aquí solo se muestra. En la app publicada, en estos campos van el repositorio y la llave.</p>' : ''}
      <label class="campo"><span>Repositorio privado</span><input name="repo" required ${no} autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="ANDYGU444/nombre-del-repositorio" value="${esc(con ? con.repo : '')}"><small>El de los datos, no el de la app.</small></label>
      <label class="campo"><span>${con ? 'Cambiar la llave de GitHub' : 'Llave de GitHub (API key o token)'}</span><input name="token" type="password" required ${no} autocomplete="off" placeholder="github_pat_…"><small>Se guarda solo en este dispositivo. Dale permiso únicamente a ese repositorio.</small></label>
      <details><summary>¿Cómo consigo la llave?</summary><ol><li>En GitHub: tu foto, Settings, Developer settings, Personal access tokens, Fine-grained tokens, Generate new token.</li><li>Repository access: «Only select repositories» y elige el de los datos.</li><li>Permissions, Repository permissions, Contents: «Read and write».</li><li>Genera la llave y cópiala: GitHub la muestra una sola vez.</li></ol></details>
      <p class="error" role="alert"></p><div class="pieform"><button class="b pri" ${no}>Conectar</button></div></form>`;
  };

  const VISTAS = {
    inicio() {
      const p = RF.panel(), l = RF.pendientes(p, ui.inicio === 'mio' ? yo : null, limite());
      const nada = !['clientes', 'proyectos', 'cobros', 'tareas', 'fechas'].some(k => Object.keys(p[k]).length);
      const ult = mensajes(RF.mesChat()).at(-1);
      return `<div class="cab"><h1>${fLarga(hoy())}</h1><div class="fila"><button class="b" data-a="nuevo" data-t="tarea">Nueva tarea</button><a class="b pri" href="#recordatorios">Recordatorio</a></div></div>
      ${primerosPasos()}<section class="equipo" aria-label="Avance de hoy">${carril(yo)}${carril(otro())}</section>
      <div class="dosc"><section class="sec"><div class="cab"><h2>Atender primero</h2>${pest('inicio', [['mio', 'Lo mío'], ['todo', 'De los dos']], ui.inicio)}</div>
      ${l.length ? `<ul class="lista">${l.map(filaAtender).join('')}</ul>` : `<div class="vacio"><p>${nada ? 'Todavía no hay nada guardado. Empieza con un cliente, una tarea o un recordatorio.' : `Nada vence en los próximos ${limite()} días.`}</p></div>`}
      </section><div><section class="sec"><div class="cab"><h2>Cobros</h2><a class="lnk" href="#cobros">Ver todos</a></div>${totales(p)}</section>
      <section class="sec"><div class="cab"><h2>Avisar a ${esc(nom(otro()))}</h2></div><p class="suave chico">Abre un mensaje ya escrito con lo que tiene por vencer.</p><div class="fila" style="margin-top:12px"><button class="b min" data-a="avisarWa">WhatsApp</button><button class="b min" data-a="avisarCorreo">Correo</button></div></section>
      <section class="sec"><div class="cab"><h2>Chat</h2><a class="lnk" href="#chat">Abrir</a></div><p class="chico ${ult ? '' : 'suave'}">${ult ? `<b>${esc(nom(ult.de))}:</b> ${esc(ult.t.slice(0, 140))}` : 'Sin mensajes este mes.'}</p></section></div></div>`;
    },

    recordatorios() {
      const h = hoy();
      return `<div class="cab"><h1>Recordatorios</h1>${botonWidget('recordatorios')}</div>
      <form class="recordar" data-f="recordar"><label class="campo r1"><span>¿Qué te recuerdo?</span><input name="t" maxlength="200" required autocomplete="off" placeholder="Ej.: Llamar al taller"></label>
      <label class="campo"><span>Día</span><input name="fecha" type="date" required value="${h}" min="${h}"></label><label class="campo"><span>Hora (opcional)</span><input name="hora" type="time"></label>
      <label class="campo"><span>Para</span><select name="resp">${opResp().map(([k, t]) => `<option value="${k}" ${k === yo ? 'selected' : ''}>${esc(k === yo ? 'Mí' : t)}</option>`).join('')}</select></label><button class="b pri">Agregar</button><p class="error" role="alert"></p></form>
      <div id="recs">${listaRec()}</div>`;
    },

    tareas(u) {
      const p = RF.panel(), de = ['andy', 'jordi', 'todas'].includes(u) ? u : yo;
      const base = Object.entries(p.tareas).filter(([, t]) => de === 'todas' || RF.esDe(t, de));
      const l = base.filter(([, t]) => (RF.avanceTarea(t) === 1) === (ui.tareas.ver === 'listas'))
        .sort((a, b) => ui.tareas.ver === 'listas' ? (b[1].fin || '').localeCompare(a[1].fin || '') : (a[1].fecha || '9').localeCompare(b[1].fecha || '9') || PRIORIDAD.indexOf(a[1].prioridad) - PRIORIDAD.indexOf(b[1].prioridad));
      const s = de === 'todas' ? null : RF.promedio(RF.tareasSemana(p, de));
      const ir = (k, t) => `<button data-a="ruta" data-v="#tareas/${k}" aria-pressed="${de === k}">${esc(t)}</button>`;
      return `<div class="cab"><h1>Tareas</h1><button class="b pri" data-a="nuevo" data-t="tarea">Nueva tarea</button></div>
      <div class="filtros"><div class="pest">${ir(yo, 'Mías')}${ir(otro(), 'De ' + nom(otro()))}${ir('todas', 'Todas')}</div>${pest('verTareas', [['pendientes', 'Pendientes'], ['listas', 'Terminadas']], ui.tareas.ver)}</div>
      ${de === 'todas' ? `<section class="equipo">${carril(yo)}${carril(otro())}</section>` : `<section class="equipo">${carril(de)}</section>${s === null ? '' : `<p class="suave" style="margin:-22px 0 24px">Esta semana: <b class="num" style="color:var(--texto)">${s} %</b></p>`}`}
      ${l.length ? `<ul class="lista">${l.map(([i, t]) => filaTarea(i, t)).join('')}</ul>` : `<p class="vacio">${ui.tareas.ver === 'listas' ? 'Aquí aparecen las tareas cuando llegan al 100 %.' : 'No hay tareas pendientes. Crea una con su cantidad, por ejemplo 4 imágenes, y márcala conforme avances.'}</p>`}`;
    },

    clientes() {
      const p = RF.panel(), pos = ui.clientes === 'posibles', q = ui.busca.toLowerCase();
      const l = ordenados(p.clientes).filter(([, c]) => (pos ? c.etapa !== 'Cliente' : c.etapa === 'Cliente') && (!q || [c.nombre, c.contacto, c.servicio, c.wa].join(' ').toLowerCase().includes(q)));
      const n = v => Object.values(p.clientes).filter(c => (c.etapa === 'Cliente') === v).length;
      const fila = ([i, c]) => {
        const cob = Object.values(p.cobros).filter(x => x.cliente === i && !x.pagado).sort((a, b) => a.fecha.localeCompare(b.fecha))[0];
        const f = pos ? c.seguimiento : cob && cob.fecha;
        return `<li><a class="it" href="#cliente/${esc(i)}"><span><h3>${esc(c.nombre)} ${prio(c.prioridad)}</h3><span class="chico suave">${une(c.contacto, c.servicio)}</span></span><span class="chico ${tono(f)}" style="text-align:right">${pos ? (f ? 'Contactar: ' + plazo(f) : 'Sin próximo contacto') : (cob ? `${plata(cob.monto, cob.moneda)}<br>${plazo(cob.fecha)}` : 'Sin cobros pendientes')}</span></a></li>`;
      };
      const cuerpo = !l.length ? `<p class="vacio">${q ? 'Nadie coincide con esa búsqueda.' : pos ? 'Anota aquí a quien pidió información o a quien le quieren ofrecer un servicio.' : 'Agrega el primer cliente. También puedes pasar aquí un posible cliente cambiando su etapa a «Cliente».'}</p>`
        : pos ? ETAPAS.filter(e => e !== 'Cliente').map(e => { const g = l.filter(x => x[1].etapa === e); return g.length ? `<section class="sec"><div class="cab"><h2>${e}</h2><span class="suave num">${g.length}</span></div><ul class="lista">${g.map(fila).join('')}</ul></section>` : ''; }).join('')
          : `<ul class="lista">${l.map(fila).join('')}</ul>`;
      return `<div class="cab"><h1>Clientes</h1><button class="b pri" data-a="nuevo" data-t="cliente" data-extra='${pos ? '{}' : '{"etapa":"Cliente"}'}'>${pos ? 'Nuevo posible cliente' : 'Nuevo cliente'}</button></div>
      <div class="filtros">${pest('verClientes', [['clientes', `Clientes (${n(true)})`], ['posibles', `Posibles clientes (${n(false)})`]], ui.clientes)}<input type="search" id="busca" placeholder="Buscar cliente" aria-label="Buscar cliente" value="${esc(ui.busca)}"></div>${cuerpo}`;
    },

    cliente(i) {
      const p = RF.panel(), c = p.clientes[i];
      if (!c) return '<p class="vacio">Este cliente ya no existe. <a href="#clientes">Volver a clientes</a></p>';
      const de = o => Object.entries(o).filter(([, x]) => x.cliente === i || (p.proyectos[x.proyecto] || {}).cliente === i);
      const ex = esc(JSON.stringify({ cliente: i }));
      const bloque = (t, tipo, l, fila, vac) => `<section class="sec"><div class="cab"><h2>${t}</h2><button class="b min" data-a="nuevo" data-t="${tipo}" data-extra="${ex}">Agregar</button></div>${l.length ? `<ul class="lista">${l.map(fila).join('')}</ul>` : `<p class="vacio">${vac}</p>`}</section>`;
      const web = c.web ? (/^https?:\/\//i.test(c.web) ? c.web : 'https://' + c.web) : '';
      return `<p style="margin-bottom:12px"><a class="lnk" href="#clientes">Clientes</a></p><div class="cab"><h1>${esc(c.nombre)}</h1><div class="fila">${c.wa ? `<a class="b" target="_blank" rel="noopener" href="${esc(urlWa(c.wa, `Hola${c.contacto ? ' ' + c.contacto.split(' ')[0] : ''}, le saludamos de RF Creative Studio.`))}">WhatsApp</a>` : ''}${c.correo ? `<a class="b" href="mailto:${esc(encodeURIComponent(c.correo).replace('%40', '@'))}">Correo</a>` : ''}<button class="b" data-a="editar" data-t="cliente" data-id="${esc(i)}">Editar</button></div></div>
      <dl class="datos">${[['Etapa', c.etapa], ['Prioridad', c.prioridad], ['Contacto', c.contacto], ['WhatsApp', c.wa], ['Correo', c.correo], ['Servicio', c.servicio], ['Atiende', nom(c.resp)], ['Próximo contacto', c.seguimiento && `${fLarga(c.seguimiento)}`], ['Notas', c.notas]].filter(x => x[1]).map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}${web ? `<dt>Página web</dt><dd><a target="_blank" rel="noopener" href="${esc(web)}">${esc(c.web)}</a></dd>` : ''}</dl>
      ${bloque('Proyectos', 'proyecto', de(p.proyectos), filaProyecto, 'Sin proyectos.')}${bloque('Cobros', 'cobro', de(p.cobros).sort((a, b) => b[1].fecha.localeCompare(a[1].fecha)), filaCobro, 'Sin cobros.')}${bloque('Cotizaciones', 'cotizacion', de(p.cotizaciones), filaCot, 'Sin cotizaciones.')}${bloque('Tareas', 'tarea', de(p.tareas), ([a, t]) => filaTarea(a, t), 'Sin tareas.')}`;
    },

    proyectos() {
      const l = Object.entries(RF.panel().proyectos).sort((a, b) => (a[1].fecha || '9').localeCompare(b[1].fecha || '9'));
      return `<div class="cab"><h1>Proyectos</h1><button class="b pri" data-a="nuevo" data-t="proyecto">Nuevo proyecto</button></div>${l.length ? ESTADOS.map(e => { const g = l.filter(x => x[1].estado === e); return g.length ? `<section class="sec"><div class="cab"><h2>${e}</h2><span class="suave num">${g.length}</span></div><ul class="lista">${g.map(filaProyecto).join('')}</ul></section>` : ''; }).join('') : '<p class="vacio">Crea un proyecto y asígnale tareas. Su avance se calcula solo con esas tareas.</p>'}`;
    },

    cobros() {
      const p = RF.panel(), pag = ui.cobros === 'pagados';
      const l = Object.entries(p.cobros).filter(([, c]) => !!c.pagado === pag).sort((a, b) => pag ? b[1].pagado.localeCompare(a[1].pagado) : a[1].fecha.localeCompare(b[1].fecha));
      return `<div class="cab"><h1>Cobros</h1><button class="b pri" data-a="nuevo" data-t="cobro">Nuevo cobro</button></div><div class="dosc"><div><div class="filtros">${pest('verCobros', [['pendientes', 'Pendientes'], ['pagados', 'Pagados']], ui.cobros)}</div>${l.length ? `<ul class="lista">${l.map(filaCobro).join('')}</ul>` : `<p class="vacio">${pag ? 'Aquí quedan los cobros que marquen como pagados.' : 'No hay cobros pendientes. Los mensuales crean solos el del mes siguiente cuando los marcas como pagados.'}</p>`}</div><section><h2>Este mes</h2>${totales(p)}</section></div>`;
    },

    cotizaciones() {
      const p = RF.panel(), F = { abiertas: q => ['Borrador', 'Enviada'].includes(q.estado), aceptadas: q => q.estado === 'Aceptada', todas: () => true };
      const l = Object.entries(p.cotizaciones).filter(([, q]) => F[ui.cot](q)).sort((a, b) => b[1].num.localeCompare(a[1].num));
      return `<div class="cab"><h1>Cotizaciones</h1><button class="b pri" data-a="nuevo" data-t="cotizacion">Nueva cotización</button></div><div class="filtros">${pest('verCot', [['abiertas', 'Abiertas'], ['aceptadas', 'Aceptadas'], ['todas', 'Todas']], ui.cot)}<a class="lnk" href="#ajustes/empresa">Datos de la empresa</a></div>
      ${l.length ? `<ul class="lista">${l.map(filaCot).join('')}</ul>` : `<p class="vacio">${ui.cot === 'aceptadas' ? 'Aquí quedan las que el cliente acepte.' : 'Crea una con sus servicios y precios, y descárgala o compártela en PDF con la imagen de RF. Al aceptarla, se convierte en cobro.'}</p>`}`;
    },

    reportes() {
      const p = RF.panel(), mes = ui.rep || (ui.rep = hoy().slice(0, 7)), r = RF.reporte(p, mes), $m = RFCorreo.dinero, lin = (c, f) => `<li class="it"><span><h3>${esc(c.nombre)}</h3><span class="chico suave">${une(c.concepto, fCorta(f))}</span></span><b class="num">${plata(c.monto, c.moneda)}</b></li>`;
      return `<div class="cab"><h1>${may(fmt({ month: 'long', year: 'numeric' }, mes + '-01'))}</h1><div class="fila"><button class="b min" data-a="mesRep" data-v="-1">Anterior</button><button class="b min" data-a="mesRep" data-v="1" ${mes >= hoy().slice(0, 7) ? 'disabled' : ''}>Siguiente</button><button class="b pri" data-a="pdfRep">Reporte en PDF</button></div></div>
      <section class="equipo rep3"><div><span class="suave">Recibido</span><b class="verde num">${esc($m(r.recibido))}</b></div><div><span class="suave">Por cobrar</span><b class="num">${esc($m(r.pendiente))}</b></div><div><span class="suave">Vencido</span><b class="num ${Object.keys(r.vencido).length ? 'rojo' : ''}">${esc($m(r.vencido))}</b></div></section>
      <div class="dosc"><div><section class="sec"><div class="cab"><h2>Pagos recibidos</h2></div>${r.recibidos.length ? `<ul class="lista">${r.recibidos.map(c => lin(c, c.pagado)).join('')}</ul>` : '<p class="vacio">Ningún pago marcado este mes.</p>'}</section>
      <section class="sec"><div class="cab"><h2>Pendientes de pago</h2></div>${r.pendientes.length ? `<ul class="lista">${r.pendientes.map(c => lin(c, c.fecha)).join('')}</ul>` : '<p class="vacio">Nada pendiente de este mes.</p>'}</section></div>
      <div><section class="sec"><div class="cab"><h2>Avance del equipo</h2></div>${Object.values(r.equipo).map(e => `<div class="avrep"><div class="entre"><b>${esc(e.nombre)}</b><b class="num">${e.pct === null ? '' : e.pct + ' %'}</b></div>${medPct(e.pct || 0)}<p class="chico suave">${e.total ? `${e.hechas} de ${plural(e.total, 'tarea terminada', 'tareas terminadas')}` : 'Sin tareas con fecha este mes'}</p></div>`).join('')}</section>
      <section class="sec"><div class="cab"><h2>El negocio</h2></div><dl class="tot num"><div><dt>Clientes nuevos</dt><dd>${r.clientesNuevos.length}</dd></div><div><dt>Cotizaciones hechas</dt><dd>${r.cotizaciones.hechas}</dd></div><div><dt>Aceptadas</dt><dd>${r.cotizaciones.aceptadas}${r.cotizaciones.aceptadas ? '<br>' + esc($m(r.cotizaciones.total)) : ''}</dd></div><div><dt>Proyectos con entrega</dt><dd>${r.proyectos.length}</dd></div></dl></section></div></div>`;
    },

    calendario() {
      const dia = ui.dia || (ui.dia = hoy()), mes = ui.mes || (ui.mes = dia.slice(0, 7)), pr = mes + '-01', ini = RF.lunes(pr), ev = eventos();
      let c = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map(d => `<div class="ds">${d}</div>`).join('');
      for (let i = 0, d = ini; i < 42 && (i % 7 || i === 0 || d.slice(0, 7) === mes); i++, d = sumaDias(d, 1)) {
        const e = ev[d] || [];
        c += `<button class="dia ${d.slice(0, 7) !== mes ? 'fuera' : ''} ${d === hoy() ? 'hoy' : ''}" data-a="dia" data-v="${d}" aria-pressed="${d === dia}" aria-label="${fLarga(d)}, ${plural(e.length, 'pendiente', 'pendientes')}"><span class="n">${+d.slice(8)}</span>${e.slice(0, 3).map(x => `<span class="ev k-${x.t} ${x.fin ? 'fin' : ''}">${esc(x.n)}</span>`).join('')}${e.length > 3 ? `<span class="chico suave">+${e.length - 3}</span>` : ''}</button>`;
      }
      const e = ev[dia] || [];
      return `<div class="cab"><h1>${may(fmt({ month: 'long', year: 'numeric' }, pr))}</h1><div class="fila"><button class="b min" data-a="mes" data-v="-1">Anterior</button><button class="b min" data-a="mes" data-v="0">Hoy</button><button class="b min" data-a="mes" data-v="1">Siguiente</button>${botonWidget('calendario')}</div></div>
      <div class="cal"><div><div class="mes">${c}</div><div class="leyenda">${[['fecha', 'Fechas'], ['tarea', 'Tareas'], ['proyecto', 'Entregas'], ['cobro', 'Cobros']].map(([k, t]) => `<span class="barra k-${k}">${t}</span>`).join('')}</div></div>
      <section><h2>${fLarga(dia)}</h2><div class="fila" style="margin:14px 0"><button class="b pri min" data-a="nuevo" data-t="fecha" data-extra='{"fecha":"${dia}"}'>Agregar fecha</button><button class="b min" data-a="nuevo" data-t="tarea" data-extra='{"fecha":"${dia}"}'>Agregar tarea</button></div>
      ${e.length ? `<ul class="lista">${e.map(x => `<li class="fila" style="flex-wrap:nowrap">${x.t === 'fecha' ? `<input type="checkbox" data-a="hecha" data-id="${esc(x.i)}" aria-label="Marcar como hecha: ${esc(x.n)}" ${x.fin ? 'checked' : ''}>` : ''}<button class="it" data-a="editar" data-t="${x.t}" data-id="${esc(x.i)}"><span class="barra k-${x.t}"><h3>${esc(x.n)}</h3><span class="chico suave">${une(x.h, x.d, nom(x.r))}</span></span></button></li>`).join('')}</ul>` : '<p class="vacio">Nada para este día.</p>'}</section></div>`;
    },

    chat() {
      return `<div class="chat"><div class="cab" style="margin-bottom:8px"><h1>${esc(nom(otro()))}</h1><span class="fila"><span class="chico suave" id="chatEstado"></span>${botonWidget('chat')}</span></div><div class="msjs" id="msjs" tabindex="0" aria-label="Mensajes"></div>
      <form class="redac" data-f="mensaje"><textarea name="t" rows="1" maxlength="4000" placeholder="Escribe un mensaje" aria-label="Mensaje">${esc(RF.lee('borrador', ''))}</textarea><button class="b pri">Enviar</button></form></div>`;
    },

    mas: () => `<div class="cab"><h1>Más</h1></div><ul class="lista">${['recordatorios', 'clientes', 'proyectos', 'cobros', 'cotizaciones', 'reportes', 'ajustes'].map(k => `<li><a class="it" href="#${k}"><span class="fila">${ic(k)}<h3>${NAV[k]}</h3></span></a></li>`).join('')}</ul><div style="margin-top:28px;display:grid;gap:14px;justify-items:start"><button class="b" data-a="salir">Cerrar sesión</button></div>`,

    ajustes(a) {
      const k = AJ.some(x => x[0] === a) ? a : '', act = k || 'perfil', item = AJ.find(x => x[0] === act);
      return `<div class="ajustes ${k ? 'dentro' : ''}"><div class="cab"><h1>Ajustes</h1></div>
      <nav class="ajmenu" aria-label="Ajustes">${AJ.map(([i, t, d, est]) => { const [txt, c] = est(); return `<a href="#ajustes/${i}" ${i === act ? 'aria-current="page"' : ''}>${ic(d)}<span><b>${t}</b><small class="${c || ''}" ${i === 'datos' ? 'data-datos' : ''}>${esc(txt)}</small></span>${ic('sigue')}</a>`; }).join('')}<button data-a="salir">${ic('salir')}<span><b>Cerrar sesión</b></span></button></nav>
      <div class="ajcaja"><a class="lnk volver" href="#ajustes">${ic('atras')}Ajustes</a><h2 class="ajt">${item[1]}</h2>${SECC[act]()}</div></div>`;
    }
  };

  /* ---------- Ajustes ---------- */
  // Muestra el correo tal como llega, con tus datos; si no hay pendientes, con un texto de relleno.
  const TIPOSCORREO = [['v', 'Lo de mañana', 'El día anterior'], ['m', 'Lo de hoy', 'Al empezar el día'], ['c', 'Lo que te falta', 'Para cerrar la jornada'], ['r', 'Reporte del mes', 'El día 1, del mes anterior']];
  const correoOn = (m, k) => !m.mail || m.mail[k] !== false;
  function verCorreo(t) {
    const p = RF.panel(), m = usu(yo), logoAbs = new URL('img/logo-correo.png', location.href).href;
    let r, ej = false;
    if (t === 'r') r = RF.reporte(p, hoy().slice(0, 7));
    else { r = RF.resumen(p, yo, t); if (!r.items.length) { ej = true; r = { ...r, items: [{ titulo: 'Aquí sale cada pendiente', detalle: 'Con su cliente', hora: t === 'c' ? '' : 'Su hora' }], pct: r.pct ?? 0 }; } }
    const c = t === 'r' ? RFCorreo.mensual(m.nombre, r, logoAbs) : RFCorreo.diario(m.nombre, r, logoAbs);
    dlg.innerHTML = `<form method="dialog" class="una vercorreo"><h2>${esc(TIPOSCORREO.find(x => x[0] === t)[1])}</h2><p class="suave chico">Asunto: ${esc(c.asunto)}${ej ? '<br>Ahora no tienes pendientes; así se vería.' : ''}</p><div class="hoja"></div><div class="acc"><button class="b pri">Cerrar</button></div></form>`;
    const x = new DOMParser().parseFromString(c.html, 'text/html'), s = $('.hoja', dlg).attachShadow({ mode: 'open' });
    x.querySelectorAll('a').forEach(a => a.removeAttribute('href')); s.append(...x.body.childNodes); abrirDlg();
  }
  const avisosEstado = () => nativo ? 'granted' : 'Notification' in window ? Notification.permission : 'no';
  const AJ = [
    ['perfil', 'Perfil', 'perfil', () => [usu(yo).wa || usu(yo).correo ? usu(yo).area : 'Falta tu WhatsApp o correo', usu(yo).wa || usu(yo).correo ? '' : 'naranja']],
    ['empresa', 'Empresa', 'empresa', () => RF.panel().empresa ? [RF.empresa(RF.panel()).nombre] : ['Datos para tus documentos']],
    ['seguridad', 'Seguridad', 'candado', () => RF.claveDePrueba(yo) ? ['Usas la contraseña inicial', 'naranja'] : ['Contraseña y cierre automático']],
    ['avisos', 'Avisos', 'recordatorios', () => ({ granted: ['Activos en este dispositivo'], denied: ['Bloqueados en el navegador', 'naranja'], default: ['Sin activar', 'naranja'], no: ['No disponibles aquí'] })[avisosEstado()]],
    ['datos', 'Datos y respaldo', 'datos', () => RF.conexion() ? [RF.estado().error ? 'No se pudo sincronizar' : 'Conectados a GitHub', RF.estado().error ? 'naranja' : ''] : ['Solo en este dispositivo', 'naranja']],
    ['app', 'Aplicación', 'app', () => [`Versión ${VER}${instalada() ? ', instalada' : ''}`]]
  ];
  const tarj = (t, d, c, cl = '') => `<section class="tarj ${cl}"><h3>${t}</h3>${d ? `<p class="suave">${d}</p>` : ''}${c}</section>`;
  const SECC = {
    perfil() {
      const m = usu(yo);
      return tarj('Tus datos', `Así te ve ${esc(nom(otro()))}, y con esto te puede avisar por WhatsApp o correo.`, `<div class="quiensoy">${avatar(yo)}<span><b>${esc(m.nombre)}</b><small class="suave">${esc(m.area)}</small></span></div>
      <form data-f="perfil"><div class="dos"><label class="campo"><span>Nombre</span><input name="nombre" required maxlength="40" value="${esc(m.nombre)}"></label><label class="campo"><span>A qué te dedicas</span><input name="area" maxlength="60" value="${esc(m.area)}"></label><label class="campo"><span>WhatsApp</span><input name="wa" type="tel" maxlength="20" value="${esc(m.wa)}" placeholder="8888 8888"></label><label class="campo"><span>Correo</span><input name="correo" type="email" maxlength="120" value="${esc(m.correo)}" placeholder="nombre@correo.com"></label></div><p class="error" role="alert"></p><div class="pieform"><button class="b pri">Guardar perfil</button></div></form>`);
    },
    empresa() {
      const e = RF.empresa(RF.panel()), i = (k, t, o = '') => `<label class="campo"><span>${t}</span><input name="${k}" maxlength="120" value="${esc(e[k])}" ${o}></label>`;
      return tarj('Datos de la empresa', 'Salen en las cotizaciones y los recibos. Los comparten los dos.', `<form data-f="empresa"><div class="dos">${i('nombre', 'Nombre', 'required')}${i('cedula', 'Cédula física o jurídica')}${i('telefono', 'Teléfono', 'type="tel"')}${i('correo', 'Correo', 'type="email"')}${i('web', 'Página web')}${i('direccion', 'Dirección')}</div>
      <label class="campo"><span>Forma de pago</span><textarea name="pago" rows="2" maxlength="600" placeholder="Ej.: SINPE Móvil o transferencia a nombre de…">${esc(e.pago)}</textarea><small>Sale en cada cotización. Escribe aquí solo lo que quieras que vea el cliente.</small></label>
      <label class="campo"><span>Condiciones de siempre</span><textarea name="condiciones" rows="2" maxlength="1500">${esc(e.condiciones)}</textarea></label><label class="campo corto"><span>Las cotizaciones valen (días)</span><input name="validez" type="number" min="1" max="365" step="1" required value="${esc(e.validez)}"></label><p class="error" role="alert"></p><div class="pieform"><button class="b pri">Guardar datos</button></div></form>`);
    },
    seguridad() {
      const o = esc(nom(otro())), min = RF.lee('bloqueo', 0);
      return tarj('Cambiar contraseña', RF.claveDePrueba(yo) ? '<span class="naranja">Todavía usas la contraseña inicial. Pon una tuya antes de guardar datos de clientes.</span>' : 'Mínimo 6 caracteres. Mejor si combina letras y números.', `<form data-f="clave"><input class="oculto" type="text" name="u" autocomplete="username" value="${yo}" tabindex="-1" aria-hidden="true">${campoClave('a', 'Contraseña actual', 'current-password')}<div class="dos">${campoClave('n', 'Contraseña nueva', 'new-password', 'minlength="6"')}${campoClave('r', 'Repite la nueva', 'new-password')}</div><p class="error" role="alert"></p><div class="pieform"><button class="b pri">Cambiar contraseña</button></div></form>`)
      + (puedeHuella ? tarj('Huella o rostro', conHuella(yo) ? 'Activada en este dispositivo.' : 'Entra sin escribir la contraseña. Tu huella se queda en el dispositivo: RF Panel nunca la recibe.', `<div class="pieform">${conHuella(yo) ? '<button class="b mal" data-a="quitarHuella">Quitar de este dispositivo</button>' : '<button class="b pri" data-a="huella">Activar huella o rostro</button>'}</div>`) : '')
      + (nativo ? '' : tarj('Cierre automático', 'Cierra la sesión en este dispositivo si nadie lo usa.', `<label class="campo corto"><span class="oculto">Cerrar sesión después de</span><select id="bloqueo">${[[0, 'Nunca'], [5, 'A los 5 minutos'], [15, 'A los 15 minutos'], [60, 'A la hora'], [480, 'A las 8 horas']].map(([v, t]) => `<option value="${v}" ${v === min ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`))
      + tarj(`Contraseña de ${o}`, `Si ${o} olvidó la suya, vuelve a la inicial y debe cambiarla al entrar.`, `<div class="pieform"><button class="b" data-a="restablecer">Restablecer la de ${o}</button></div>`);
    },
    avisos() {
      const h = RF.horarios(usu(yo)), e = avisosEstado();
      const [t, b] = nativo ? ['Llegan a este celular aunque la app esté cerrada.', '<button class="b" data-a="permiso">Permitir notificaciones</button>'] : { granted: ['Activos. Llegan con RF Panel abierto o en segundo plano.', ''], denied: ['Están bloqueados. Actívalos en los permisos del navegador para esta página.', ''], default: ['Recibe un aviso cuando algo está por vencer o te escriben.', '<button class="b pri" data-a="notificar">Activar avisos</button>'], no: [esIOS ? 'En iPhone, instala primero la app y actívalos desde ahí.' : 'Este navegador no permite notificaciones.', ''] }[e];
      return tarj('En este dispositivo', t, b ? `<div class="pieform">${b}</div>` : '', 's-permiso')
      + tarj('Horario', 'A qué hora te aviso cada cosa. Es solo para ti.', `<form data-f="avisos"><div class="horas">${[['avV', 'Lo de mañana', 'El día anterior', h.v], ['avM', 'Lo de hoy', 'Al empezar el día', h.m], ['avC', 'Lo que te falta', 'Para cerrar la jornada', h.c]].map(([n, a, d, v]) => `<label><span><b>${a}</b><small class="suave">${d}</small></span><input name="${n}" type="time" required value="${v}"></label>`).join('')}<label><span><b>Atender primero</b><small class="suave">Muestra en Inicio lo que vence en estos días</small></span><input name="dias" type="number" min="1" max="30" step="1" required value="${limite()}"></label></div><p class="error" role="alert"></p><div class="pieform"><button class="b pri">Guardar horario</button></div></form>`)
      + tarj('Por correo', usu(yo).correo ? `Llegan a <b>${esc(usu(yo).correo)}</b>, a la hora de arriba o un poco después.` : '<span class="naranja">Primero pon tu correo en Perfil.</span>', `<div class="horas correos">${TIPOSCORREO.map(([k, t2, d]) => `<div><label class="op"><input type="checkbox" data-a="mail" data-v="${k}" ${correoOn(usu(yo), k) ? 'checked' : ''}><span><b>${t2}</b><small class="suave">${d}</small></span></label><button class="lnk chico" data-a="verCorreo" data-v="${k}">Ver cómo llega</button></div>`).join('')}</div><p class="suave chico" style="margin-top:12px">Los envía el repositorio privado, aunque la app esté cerrada. Se activa una sola vez, con los pasos de la guía.</p>`, 's-correo');
    },
    datos() {
      const con = RF.conexion();
      return (con ? tarj('Repositorio conectado', '', `<p class="conx"><i></i><b>${esc(con.repo)}</b></p><p class="suave" id="sincTxt"></p><div class="pieform"><button class="b pri" data-a="sincronizar">Sincronizar ahora</button><button class="b mal" data-a="desconectar">Desconectar</button></div><details class="cambiar"><summary>Cambiar la llave o el repositorio</summary>${formaDatos()}</details>`)
        : tarj('Conectar los datos', '<span id="sincTxt"></span>', formaDatos()))
      + tarj('Respaldo', 'Descarga una copia de clientes, cobros, tareas y chat, o recupera una anterior.', '<div class="pieform"><button class="b" data-a="exportar">Descargar respaldo</button><button class="b" data-a="importar">Recuperar respaldo</button></div><input type="file" id="archivo" accept=".json,application/json" hidden>', 's-respaldo');
    },
    app: () => tarj('Instalar', instalada() ? 'Ya la estás usando instalada.' : 'Queda con su ícono y se abre como cualquier otra app, en celular o computadora.', instalada() ? '' : '<div class="pieform"><button class="b pri" data-a="instalar">Instalar RF Panel</button></div>', 's-instalar')
      + (nativo ? galeria() : '')
      + tarj('Acerca de', `RF Panel, versión ${VER}. Aplicación oficial de RF Creative Studio.`, '<p class="baja descargas"><a class="lnk" href="img/rf-fuego.webp" download="logo-rf-fuego.webp">Logo animado</a><a class="lnk" href="img/icono-512.png" download="logo-rf.png">Logo fijo</a></p>')
  };

  const pest = (a, ops, v) => `<div class="pest">${ops.map(([k, t]) => `<button data-a="pest" data-t="${a}" data-v="${k}" aria-pressed="${k === v}">${esc(t)}</button>`).join('')}</div>`;

  function filaTarea(i, t) {
    const p = RF.panel(), a = RF.avanceTarea(t), pct = Math.floor(a * 100 + 1e-9), mia = RF.esDe(t, yo), pts = Object.entries(t.puntos || {}).sort((x, y) => x[1].n - y[1].n), lista = t.tipo === 'lista';
    const tot = lista ? pts.length : t.meta, he = lista ? pts.filter(x => x[1].ok).length : t.hecho || 0;
    const I = esc(i);
    return `<li class="tarea ${a === 1 ? 'fin' : ''}"><div><h3><button class="tit" data-a="editar" data-t="tarea" data-id="${I}">${esc(t.titulo)}</button> ${a < 1 ? prio(t.prioridad) : ''}</h3>
      <p class="chico suave">${a < 1 && t.fecha ? `<span class="${tono(t.fecha)}">${plazo(t.fecha)}</span>, ` : t.fin && a === 1 ? `Terminada ${fCorta(t.fin)}, ` : ''}${une(nom(t.resp), nombreCli(t.cliente || (p.proyectos[t.proyecto] || {}).cliente), (p.proyectos[t.proyecto] || {}).nombre || t.area, t.repite && (REPITE.find(x => x[0] === t.repite) || [])[1])}</p>
      ${tot <= 20 ? medidor(he, tot) : medPct(pct)}<p class="chico num">${he} de ${tot} ${esc(lista ? 'pasos' : t.unidad || '')}</p>
      ${lista ? `<div class="puntos">${pts.map(([k, x]) => `<label class="op"><input type="checkbox" data-a="punto" data-id="${I}" data-v="${esc(k)}" ${x.ok ? 'checked' : ''} ${mia ? '' : 'disabled'}><span>${esc(x.t)}</span></label>`).join('')}</div>` : ''}</div>
      <div class="paso lat">${lista || !mia ? '' : `<div class="paso"><button data-a="paso" data-id="${I}" data-v="-1" aria-label="Quitar una" ${he <= 0 ? 'disabled' : ''}>−</button><button data-a="paso" data-id="${I}" data-v="1" aria-label="Completé una más" ${he >= tot ? 'disabled' : ''}>+</button></div>`}<span class="pct num ${a === 1 ? 'verde' : ''}">${pct} %</span></div></li>`;
  }
  const filaProyecto = ([i, x]) => {
    const p = RF.panel(), a = RF.avanceProyecto(p, i), n = Object.values(p.tareas).filter(t => t.proyecto === i).length;
    return `<li class="tarea"><div><h3><button class="tit" data-a="editar" data-t="proyecto" data-id="${esc(i)}">${esc(x.nombre)}</button> ${x.estado === 'Entregado' ? et('Entregado', 'ok') : prio(x.prioridad)}</h3><p class="chico suave">${x.fecha && x.estado !== 'Entregado' ? `<span class="${tono(x.fecha)}">Entrega: ${plazo(x.fecha)}</span>, ` : ''}${une(nombreCli(x.cliente), nom(x.resp), x.area)}</p>${medPct(a)}<p class="chico suave">${n ? plural(n, 'tarea', 'tareas') : 'Sin tareas: agrégalas para medir el avance'}</p></div><div class="paso lat"><button class="b min" data-a="nuevo" data-t="tarea" data-extra="${esc(JSON.stringify({ proyecto: i, cliente: x.cliente || '', area: x.area }))}">Agregar tarea</button><span class="pct num">${a} %</span></div></li>`;
  };
  const filaCobro = ([i, c]) => {
    const cl = RF.panel().clientes[c.cliente] || {}, I = esc(i);
    return `<li class="tarea"><div><h3><button class="tit" data-a="editar" data-t="cobro" data-id="${I}">${esc(cl.nombre || 'Sin cliente')}</button></h3><p class="chico suave">${une(c.concepto, c.repite === 'mensual' && 'mensual')}</p><p class="chico">${c.pagado ? `<span class="verde">Pagado ${fCorta(c.pagado)}</span>` : `<span class="${tono(c.fecha)}">${plazo(c.fecha)}</span>${faltan(c.fecha) <= 14 ? ` <span class="suave">(${fCorta(c.fecha)})</span>` : ''}`}</p></div>
      <div class="fila lat"><b class="num">${plata(c.monto, c.moneda)}</b>${!c.pagado && cl.wa ? `<button class="b min" data-a="recordar" data-id="${I}">Recordar</button>` : ''}${c.pagado ? `<button class="b min" data-a="recibo" data-id="${I}">Recibo</button>` : ''}<button class="b min" data-a="pagado" data-id="${I}">${c.pagado ? 'Quitar pago' : 'Marcar pagado'}</button></div></li>`;
  };

  const TONOCOT = { Borrador: '', Enviada: 'Alta', Aceptada: 'ok', Rechazada: 'venc' };
  const filaCot = ([i, q]) => {
    const I = esc(i), l = Object.values(q.lineas || {}).sort((a, b) => a.n - b.n);
    return `<li class="tarea"><div><h3><button class="tit" data-a="editar" data-t="cotizacion" data-id="${I}">${esc(nombreCli(q.cliente) || 'Sin cliente')}</button> ${et(q.estado, TONOCOT[q.estado] || 'nada')}</h3><p class="chico suave">${une(q.num, l[0] && l[0].d + (l.length > 1 ? ` y ${l.length - 1} más` : ''))}</p>${q.estado === 'Enviada' && q.vence ? `<p class="chico ${tono(q.vence)}">Válida hasta: ${fCorta(q.vence)}</p>` : ''}</div>
      <div class="fila lat"><b class="num">${plata(RF.totales(q).total, q.moneda)}</b><button class="b min" data-a="pdfCot" data-id="${I}">PDF</button>${q.estado === 'Borrador' ? `<button class="b min" data-a="estadoCot" data-id="${I}" data-v="Enviada">Marcar enviada</button>` : q.estado === 'Enviada' ? `<button class="b min" data-a="estadoCot" data-id="${I}" data-v="Aceptada">Aceptada</button>` : ''}</div></li>`;
  };

  // Editor de cotizaciones: datos, servicios y total al momento.
  function abrirCot(idr, extra = {}) {
    const p = RF.panel(), emp = RF.empresa(p), q = idr ? p.cotizaciones[idr] : { num: RF.siguienteNum(p, 'COT'), cliente: '', fecha: hoy(), vence: sumaDias(hoy(), emp.validez), moneda: 'CRC', estado: 'Borrador', lineas: { a: { n: 0, d: '', c: 1, p: '' } }, desc: 0, iva: 0, notas: '', condiciones: emp.condiciones, ...extra };
    if (!q) return toast('Esa cotización ya no existe.', true);
    const lin = (k, l) => `<div class="linea" data-k="${esc(k)}"><label class="campo ld"><span>Servicio</span><input name="d" maxlength="300" value="${esc(l.d)}" placeholder="Ej.: Página web de 5 secciones"></label><label class="campo"><span>Cantidad</span><input name="c" type="number" inputmode="decimal" min="0.01" step="0.01" value="${esc(l.c)}"></label><label class="campo"><span>Precio (₡)</span><input name="p" type="number" inputmode="numeric" min="0" step="1" value="${esc(l.p)}"></label><button type="button" class="quita" data-x="quita" aria-label="Quitar servicio">×</button></div>`;
    dlg.innerHTML = `<form method="dialog" novalidate class="cotz"><h2>${idr ? 'Editar' : 'Nueva'} cotización</h2>${campo(['num', 'Número', 'text', { req: 1 }], q.num)}${campo(['cliente', 'Cliente', opCli(), { req: 1 }], q.cliente)}${campo(['fecha', 'Fecha', 'date', { req: 1 }], q.fecha)}${campo(['vence', 'Válida hasta', 'date'], q.vence)}${campo(['estado', 'Estado', ['Borrador', 'Enviada', 'Aceptada', 'Rechazada'], { todo: 1 }], q.estado)}
      <div class="todo lineas"><h3>Servicios</h3><div id="lineas">${Object.entries(q.lineas).sort((a, b) => a[1].n - b[1].n).map(([k, l]) => lin(k, l)).join('')}</div><button type="button" class="b min" data-x="mas">Agregar servicio</button></div>
      ${campo(['desc', 'Descuento (%)', 'number', { min: '0', max: '100', paso: '0.01' }], q.desc)}${campo(['iva', 'IVA (%)', 'number', { min: '0', max: '100', paso: '0.01' }], q.iva)}<p class="todo totcot"><span>Total</span><b class="num"></b></p>
      ${campo(['notas', 'Notas', 'area', { todo: 1 }], q.notas)}${campo(['condiciones', 'Condiciones', 'area', { todo: 1 }], q.condiciones)}<p class="error todo" role="alert"></p>
      <div class="acc">${idr ? '<button type="button" class="b mal" data-x="borrar">Eliminar</button>' : ''}<button type="button" class="b" data-x="cerrar">Cancelar</button><button class="b pri">Guardar</button></div></form>`;
    const f = $('form', dlg), num = x => { const v = parseFloat(x); return Number.isFinite(v) ? v : 0; };
    const lineas = () => Object.fromEntries([...f.querySelectorAll('.linea')].map((e, n) => [e.dataset.k, { n, d: $('[name=d]', e).value.trim(), c: num($('[name=c]', e).value), p: num($('[name=p]', e).value) }]));
    const lee1 = () => { const E = f.elements; return { num: E.num.value.trim(), cliente: E.cliente.value, fecha: E.fecha.value, vence: E.vence.value, moneda: q.moneda || 'CRC', estado: E.estado.value, desc: num(E.desc.value), iva: num(E.iva.value), notas: E.notas.value.trim(), condiciones: E.condiciones.value.trim(), lineas: lineas() }; };
    const suma = () => { const v = lee1(); $('.totcot b', f).textContent = plata(RF.totales(v).total, v.moneda); };
    suma(); f.addEventListener('input', suma); const antes = lee1();
    f.addEventListener('submit', e => {
      e.preventDefault();
      const v = lee1(), err = t => { $('.error', f).textContent = t; $('.error', f).scrollIntoView({ block: 'nearest' }); };
      if (!v.num || !v.fecha) return err('Faltan el número o la fecha.');
      if (!v.cliente) return err('Elige el cliente. Si es nuevo, agrégalo primero en Clientes.');
      if (Object.entries(RF.panel().cotizaciones).some(([k, x]) => k !== idr && x.num === v.num)) return err(`Ya existe la ${v.num}. Usa otro número.`);
      for (const [k, l] of Object.entries(v.lineas)) if (!l.d && !l.p) delete v.lineas[k];
      const L = Object.values(v.lineas);
      if (!L.length || L.some(l => !l.d || l.c <= 0)) return err('Cada servicio necesita descripción y cantidad.');
      if (v.desc < 0 || v.desc > 100 || v.iva < 0 || v.iva > 100 || L.some(l => l.p < 0)) return err('Revisa los precios y porcentajes.');
      const dif = idr ? Object.fromEntries(Object.entries(v).filter(([k, x]) => !RF.igual(x, antes[k]))) : v, nid = idr || RF.id();
      RF.cambiar('panel', x => { if (idr) { if (x.cotizaciones[idr]) Object.assign(x.cotizaciones[idr], dif); } else x.cotizaciones[nid] = { ...v, creado: hoy(), por: yo }; });
      dlg.close(); toast(idr ? 'Cambios guardados' : 'Cotización guardada');
    });
    f.addEventListener('click', async e => {
      const x = e.target.closest('[data-x]'); if (!x) return;
      if (x.dataset.x === 'cerrar') return dlg.close();
      if (x.dataset.x === 'mas') { $('#lineas', f).insertAdjacentHTML('beforeend', lin(RF.id(), { d: '', c: 1, p: '' })); [...f.querySelectorAll('.linea [name=d]')].at(-1).focus(); }
      if (x.dataset.x === 'quita') { if (f.querySelectorAll('.linea').length > 1) x.closest('.linea').remove(); suma(); }
      if (x.dataset.x === 'borrar' && await confirmar(`¿Eliminar la ${q.num}?`, 'Se borra para los dos.', 'Eliminar')) { RF.cambiar('panel', y => { delete y.cotizaciones[idr]; }); toast('Cotización eliminada'); }
    });
    abrirDlg();
  }

  // Genera el PDF y deja elegir entre descargar y compartir (WhatsApp, correo...).
  async function entregarPdf(nombre, hacer) {
    const boton = t => { dlg.innerHTML = `<form method="dialog" class="una"><h2>${esc(nombre)}</h2><p class="suave">${t}</p><div class="acc"></div></form>`; };
    if (window.RF_DEMO) return toast('El PDF se descarga en la app publicada.');
    boton('Preparando el PDF'); abrirDlg();
    let blob; try { blob = await hacer(); } catch (e) { console.error(e); dlg.close(); return toast('No se pudo crear el PDF. Vuelve a intentarlo.', true); }
    if (!dlg.open) return;
    const arch = new File([blob], nombre.replace(/[^\p{L}\d ._-]/gu, '') + '.pdf', { type: 'application/pdf' }), u = URL.createObjectURL(blob), puede = navigator.canShare && navigator.canShare({ files: [arch] });
    boton('Listo. Puedes descargarlo o enviarlo directo al cliente.');
    $('.acc', dlg).innerHTML = `<button type="button" class="b" data-x="cerrar">Cerrar</button><a class="b ${puede ? '' : 'pri'}" href="${u}" download="${esc(arch.name)}">Descargar</a>${puede ? '<button type="button" class="b pri" data-x="compartir">Compartir</button>' : ''}`;
    $('[data-x=cerrar]', dlg).addEventListener('click', () => dlg.close());
    if (puede) $('[data-x=compartir]', dlg).addEventListener('click', () => navigator.share({ files: [arch], title: nombre }).catch(e => { if (e.name !== 'AbortError') toast('No se pudo compartir. Descárgalo.', true); }));
    dlg.addEventListener('close', () => setTimeout(() => URL.revokeObjectURL(u), 6e4), { once: true });
  }

  function eventos() {
    const p = RF.panel(), r = {}, m = (f, x) => { if (f) (r[f] = r[f] || []).push(x); };
    for (const [i, x] of Object.entries(p.fechas)) m(x.fecha, { t: 'fecha', i, n: x.titulo, h: x.hora, d: une0(x.tipo, nombreCli(x.cliente)), r: x.resp, fin: x.hecho });
    for (const [i, x] of Object.entries(p.proyectos)) { m(x.fecha, { t: 'proyecto', i, n: 'Entrega: ' + x.nombre, d: nombreCli(x.cliente), r: x.resp, fin: x.estado === 'Entregado' }); m(x.inicio, { t: 'proyecto', i, n: 'Inicio: ' + x.nombre, d: nombreCli(x.cliente), r: x.resp, fin: x.estado !== 'Por empezar' }); }
    for (const [i, x] of Object.entries(p.cobros)) m(x.fecha, { t: 'cobro', i, n: 'Cobro: ' + (nombreCli(x.cliente) || x.concepto), d: plata(x.monto, x.moneda), r: 'ambos', fin: !!x.pagado });
    for (const [i, x] of Object.entries(p.tareas)) m(x.fecha, { t: 'tarea', i, n: x.titulo, d: Math.floor(RF.avanceTarea(x) * 100 + 1e-9) + ' %', r: x.resp, fin: RF.avanceTarea(x) === 1 });
    for (const l of Object.values(r)) l.sort((a, b) => (a.h || '99').localeCompare(b.h || '99'));
    return r;
  }
  const une0 = (...l) => l.filter(Boolean).join(', ');

  /* ---------- Chat ---------- */
  const mensajes = n => Object.entries(RF.doc(n).local.mensajes).map(([id, m]) => ({ id, n, ...m })).sort((a, b) => a.ts - b.ts);
  const mesAntes = n => { const [, a, m] = n.split('-').map(Number); return RF.mesChat(new Date(a, m - 2, 1)); };
  function mesesChat() { const l = [RF.mesChat()]; const h = ui.chatDesde || mesAntes(l[0]); while (l[0] > h) l.unshift(mesAntes(l[0])); return l; }
  const sinLeer = () => { const v = RF.lee('leido:' + yo, 0); return mesesChat().flatMap(mensajes).filter(m => m.de !== yo && m.ts > v).length; };
  const enlaces = t => esc(t).replace(/https?:\/\/[^\s<]+/g, u => `<a target="_blank" rel="noopener" style="color:#fff" href="${u}">${u}</a>`);
  function pintarChat(abajo) {
    const c = $('#msjs'); if (!c) return;
    const cerca = abajo || c.scrollHeight - c.scrollTop - c.clientHeight < 90, l = mesesChat().flatMap(mensajes);
    let d = '', h = '<button class="lnk" data-a="antes" style="align-self:center">Ver mensajes anteriores</button>';
    for (const m of l) {
      const f = RF.aISO(new Date(m.ts));
      if (f !== d) { d = f; h += `<p class="sep">${f === hoy() ? 'Hoy' : fLarga(f)}</p>`; }
      const env = RF.doc(m.n).base.mensajes[m.id];
      h += `<div class="ms ${m.de === yo ? 'yo' : ''}">${enlaces(m.t)}<time>${hora(m.ts)}${m.de === yo && !env ? ', pendiente de enviar' : ''}</time></div>`;
    }
    if (!l.length) h = `<p class="vacio" style="margin:auto;text-align:center">Aún no hay mensajes. Lo que escriban aquí solo lo ven ustedes dos.</p>`;
    c.innerHTML = h;
    if (cerca) c.scrollTop = c.scrollHeight;
    if (!document.hidden && l.length) RF.guarda('leido:' + yo, Math.max(RF.lee('leido:' + yo, 0), ...l.map(m => m.ts)));
    if (nativo && !document.hidden) nativo.leido(RF.lee('leido:' + yo, 0));
    $('#chatEstado').textContent = RF.conexion() ? '' : 'Conecta GitHub en Ajustes para que los mensajes lleguen.';
    cuentas();
  }

  // El chat ocupa justo lo que queda entre la cabecera y el menú de abajo, o el teclado del celular.
  function acomodarChat() {
    const c = $('.chat'), e = document.documentElement;
    e.classList.toggle('en-chat', !!c);
    if (!c) return;
    const m = $('#msjs'), abajo = m.scrollHeight - m.scrollTop - m.clientHeight < 90, vv = window.visualViewport;
    const cab = $('.arriba'), nav = $('.abajo'), y = vv ? vv.offsetTop : 0, alto = vv ? vv.height : innerHeight;
    if (cab.offsetHeight) {
      const arriba = Math.max(cab.getBoundingClientRect().bottom, y);
      c.style.top = arriba + 'px';
      c.style.height = Math.max(150, y + alto - arriba - nav.offsetHeight) + 'px';
    } else {
      c.style.top = '';
      c.style.height = Math.max(260, innerHeight - (c.getBoundingClientRect().top + scrollY) - 24) + 'px';
    }
    if (abajo) m.scrollTop = m.scrollHeight;
  }
  const escribiendo = si => { document.documentElement.classList.toggle('escribiendo', si); acomodarChat(); };
  document.addEventListener('focusin', e => { if (e.target.closest('.redac textarea') && matchMedia('(pointer:coarse)').matches) escribiendo(true); });
  // Al tocar Enviar el campo pierde el foco un instante: se espera para que el botón no se mueva.
  document.addEventListener('focusout', e => { if (e.target.closest('.redac')) setTimeout(() => { if (!document.activeElement || !document.activeElement.closest('.redac')) escribiendo(false); }, 250); });
  addEventListener('resize', acomodarChat);
  addEventListener('scroll', acomodarChat, { passive: true });
  if (window.visualViewport) for (const x of ['resize', 'scroll']) visualViewport.addEventListener(x, acomodarChat);

  /* ---------- Marco y rutas ---------- */
  const NAV = { inicio: 'Inicio', recordatorios: 'Recordatorios', tareas: 'Tareas', calendario: 'Calendario', chat: 'Chat', clientes: 'Clientes', proyectos: 'Proyectos', cobros: 'Cobros', cotizaciones: 'Cotizaciones', reportes: 'Reportes', ajustes: 'Ajustes' };
  const ruta = () => { const [v, a] = location.hash.slice(1).split('/'); return [Object.hasOwn(VISTAS, v) ? v : 'inicio', a]; };

  function pintarTodo() {
    yo = leerSesion();
    if (!yo) return pintarEntrada();
    const enl = (k, t = NAV[k]) => `<a class="nav" href="#${k}" data-nav="${k}">${ic(k)}${t}${k === 'chat' ? '<span class="cuenta" data-cuenta hidden></span>' : ''}</a>`;
    app.innerHTML = `<div class="arriba"><a href="#inicio">${logo('RF Panel, inicio')}</a><button class="sinc" data-a="sincronizar"><i></i><span></span></button></div>
    <div class="marco"><aside class="lado"><a class="logo" href="#inicio">${logo('RF Panel, inicio')}</a><nav aria-label="Principal">${Object.keys(NAV).map(k => enl(k)).join('')}</nav><div class="pie"><button class="sinc" data-a="sincronizar"><i></i><span></span></button><span class="chico">${esc(usu(yo).nombre)}, <button class="lnk" data-a="salir">cerrar sesión</button></span>${firma}</div></aside><main id="vista"></main></div>
    <nav class="abajo" aria-label="Principal">${['inicio', 'tareas', 'calendario', 'chat', 'mas'].map(k => `<a href="#${k}" data-nav="${k}">${ic(k)}${NAV[k] || 'Más'}${k === 'chat' ? '<span class="cuenta" data-cuenta hidden></span>' : ''}</a>`).join('')}</nav>`;
    pintarVista(true); if (nativo) { const c = RF.conexion() || {}; nativo.sesion(yo, c.repo || '', c.token || ''); tomarDelWidget(); if (!c.repo) avisarNativo(); } RF.sincronizar(); revisarAvisos();
  }

  const campoClave = (n, eti, auto, extra = '') => `<label class="campo"><span>${eti}</span><span class="clave"><input name="${n}" type="password" required autocomplete="${auto}" ${extra}><button type="button" data-a="verClave" aria-label="Mostrar contraseña">${ic('ojo')}</button></span></label>`;
  /* Huella o rostro: usa la llave de acceso del propio dispositivo (WebAuthn). La huella nunca sale de él.
     Abre la sesión aquí, igual que la contraseña. Si la contraseña cambia, hay que activarla de nuevo. */
  let puedeHuella = false;
  const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))), deb64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
  const conHuella = u => { const h = RF.lee('huella:' + u); return puedeHuella && !!h && h.h === usu(u).hash; };
  const verificado = a => (new Uint8Array(a)[32] & 4) === 4; // el dispositivo confirmó huella, rostro o PIN
  async function activarHuella() {
    try {
      const c = await navigator.credentials.create({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), rp: { name: 'RF Panel' }, user: { id: new TextEncoder().encode('rf-panel-' + yo), name: `${nom(yo)} (RF Panel)`, displayName: nom(yo) },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' }, timeout: 6e4, attestation: 'none' } });
      RF.guarda('huella:' + yo, { id: b64(c.rawId), h: usu(yo).hash }); toast('Listo. La próxima vez entra con tu huella o tu rostro.'); pintarVista(true);
    } catch (e) { toast(e.name === 'NotAllowedError' ? 'No se activó. Puedes intentarlo de nuevo.' : 'Este dispositivo no permitió activarla.', true); }
  }
  async function entrarHuella() {
    const u = $('.entrada [name=u]:checked').value, reto = crypto.getRandomValues(new Uint8Array(32)), err = t => { $('.entrada .error').textContent = t; };
    try {
      const c = await navigator.credentials.get({ publicKey: { challenge: reto, allowCredentials: [{ type: 'public-key', id: deb64(RF.lee('huella:' + u).id), transports: ['internal'] }], userVerification: 'required', timeout: 6e4 } });
      const d = JSON.parse(new TextDecoder().decode(c.response.clientDataJSON));
      if (d.type !== 'webauthn.get' || d.challenge !== b64(reto).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') || !verificado(c.response.authenticatorData)) return err('No se pudo confirmar. Entra con tu contraseña.');
      const rec = $('.entrada [name=rec]').checked; RF.guarda('recordar', rec); RF.guarda('intentos', null); abrirSesion(u, rec); pintarTodo();
    } catch { err('No se reconoció la huella o el rostro. Vuelve a intentarlo o usa tu contraseña.'); }
  }

  function pintarEntrada() {
    const g = RF.lee('ultimoU'), u = usu(g) ? g : 'andy';
    app.innerHTML = `<div class="entrada"><section class="lema"><div>${logo('RF Creative Studio')}</div><div class="frase"><h2>Ideas que conectan</h2><p>Clientes, cobros, tareas y calendario del estudio, en un solo lugar.</p></div></section>
    <main class="caja"><div><h1>Inicia sesión</h1><p class="suave sub">Elige tu usuario y escribe tu contraseña.</p>
    <form data-f="entrar"><fieldset class="quien"><legend class="oculto">Usuario</legend>${['andy', 'jordi'].map(k => `<label><input type="radio" name="u" value="${k}" ${k === u ? 'checked' : ''}>${avatar(k)}<span><b>${esc(nom(k))}</b><small>${esc(usu(k).area)}</small></span></label>`).join('')}</fieldset>
    <input class="oculto" type="text" name="usuario" autocomplete="username" value="${u}" tabindex="-1" aria-hidden="true">
    ${campoClave('clave', 'Contraseña', 'current-password')}
    <div class="entre"><label class="op"><input type="checkbox" name="rec" ${nativo || RF.lee('recordar', true) ? 'checked' : ''}> Mantener sesión activa</label><button type="button" class="lnk" data-a="olvide">¿La olvidaste?</button></div>
    <p class="error" role="alert"></p><button class="b pri ancho">Entrar</button><button type="button" class="b ancho bio" data-a="entrarHuella" ${conHuella(u) ? '' : 'hidden'}>${ic('huella')}Entrar con huella o rostro</button></form>
    <footer>${firma}<span class="chico suave">Versión ${VER}</span></footer></div></main></div>`;
  }

  function pintarVista(nueva) {
    const v = $('#vista'); if (!v) return;
    const [r, a] = ruta();
    if (r === 'chat' && !nueva && $('#msjs')) return pintarChat();
    if (r === 'ajustes' && !nueva) return pintarSinc();
    if (r === 'recordatorios' && !nueva && $('#recs')) { $('#recs').innerHTML = listaRec(); return pintarSinc(); }
    const f = v.contains(document.activeElement) ? document.activeElement : null;
    const sel = f && (f.id ? '#' + f.id : f.dataset.a ? '[data-a="' + f.dataset.a + '"]' + ['t', 'id', 'v'].filter(k => f.dataset[k]).map(k => `[data-${k}="${CSS.escape(f.dataset[k])}"]`).join('') : '');
    const cur = f && f.id === 'busca' ? f.selectionStart : null;
    if (nueva && r === 'calendario' && /^\d{4}-\d\d-\d\d$/.test(a || '')) { ui.dia = a; ui.mes = a.slice(0, 7); }
    v.innerHTML = VISTAS[r](a && decodeURIComponent(a)) + (r === 'chat' ? '' : `<div class="pievista">${firma}</div>`);
    if (sel && !nueva) { const n = $(sel, v); if (n) { n.focus({ preventScroll: true }); if (cur !== null) n.setSelectionRange(cur, cur); } }
    const act = r === 'cliente' ? 'clientes' : r;
    app.querySelectorAll('[data-nav]').forEach(n => { const k = n.dataset.nav; k === act || k === 'mas' && ['recordatorios', 'clientes', 'proyectos', 'cobros', 'cotizaciones', 'reportes', 'ajustes'].includes(act) ? n.setAttribute('aria-current', 'page') : n.removeAttribute('aria-current'); });
    document.title = (NAV[act] || 'Más') + ' | RF Panel';
    if (nueva) scrollTo(0, 0);
    document.documentElement.classList.remove('escribiendo'); acomodarChat();
    if (r === 'chat') { pintarChat(true); RF.traerChat(mesAntes(RF.mesChat())).then(() => pintarChat(true)); }
    cuentas(); pintarSinc();
  }
  function cuentas() { const n = sinLeer(); if (!nativo && navigator.setAppBadge) navigator.setAppBadge(n).catch(() => {}); app.querySelectorAll('[data-cuenta]').forEach(e => { e.hidden = !n; e.textContent = n > 99 ? '99+' : n; }); }
  function pintarSinc() {
    const e = RF.estado(), con = RF.conexion(), fase = con ? e.fase : 'local';
    const t = { local: 'Solo en este dispositivo', enviando: 'Sincronizando', listo: 'Al día', sinred: 'Sin internet', error: 'No se pudo sincronizar' }[fase];
    app.querySelectorAll('.sinc').forEach(b => { b.className = 'sinc ' + fase; $('span', b).textContent = t; b.title = e.error || ''; });
    const md = $('[data-datos]'); if (md) { const [x, c] = AJ.find(k => k[0] === 'datos')[3](); md.textContent = x; md.className = c || ''; }
    const s = $('#sincTxt'); if (s) s.textContent = !con ? 'Ahora mismo todo queda solo en este dispositivo. Conecta el repositorio privado para que Andy y Jordi vean lo mismo. Hazlo una vez en cada dispositivo.' : e.error || (e.ultima ? `Conectado a ${con.repo}. Última sincronización: ${hora(e.ultima)}` : `Conectando con ${con.repo}.`);
  }

  /* ---------- Avisos ---------- */
  async function notificar(titulo, texto, ir, tag) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const o = { body: texto, icon: 'img/icono-192.png', tag, data: { ir } };
    try { const r = await navigator.serviceWorker.getRegistration(); r ? await r.showNotification(titulo, o) : new Notification(titulo, o); } catch { /* el sistema no lo permitió */ }
  }
  // Avisos del día anterior, del mismo día, de cierre y por hora. Con la app de Android los manda el celular.
  function revisarAvisos() {
    if (!yo || nativo || !('Notification' in window) || Notification.permission !== 'granted') return;
    const ya = Date.now(), ult = RF.lee('ultimoAviso:' + yo, 0);
    if (ya - ult < 2e4) return;
    RF.guarda('ultimoAviso:' + yo, ya);
    if (ult) for (const x of RF.avisosEntre(RF.panel(), yo, Math.max(ult, ya - 216e5), ya)) notificar(x.titulo, x.texto, '#recordatorios', x.clave);
  }
  function textoAviso(u) {
    const l = RF.pendientes(RF.panel(), u, Number(usu(u).dias) || 3), a = RF.avanceHoy(RF.panel(), u);
    return `Hola ${nom(u)}, esto es lo que tienes por vencer en RF Panel:\n\n${l.map(x => `• ${x.titulo}${x.detalle ? ` (${x.detalle})` : ''}: ${x.fecha ? plazo(x.fecha).toLowerCase() : 'urgente, sin fecha'}`).join('\n') || 'Nada por vencer en estos días.'}${a === null ? '' : `\n\nAvance de hoy: ${a} %`}`;
  }

  /* ---------- Respaldo ---------- */
  const COLS = ['clientes', 'proyectos', 'cobros', 'tareas', 'fechas', 'cotizaciones'];
  function exportar() {
    const chats = {};
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('rfpanel:doc:chat-')) { const n = k.slice(12); chats[n] = RF.doc(n).local; } }
    const txt = JSON.stringify({ app: 'RF Panel', fecha: hoy(), panel: { ...RF.panel(), usuarios: undefined }, chats }, null, 1), nombre = `rf-panel-respaldo-${hoy()}.json`;
    if (nativo) return nativo.guardar(nombre, txt);
    const u = URL.createObjectURL(new Blob([txt], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = u; a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1e4);
  }
  async function importar(f) {
    const obj = x => x && typeof x === 'object' && !Array.isArray(x);
    let j; try { j = JSON.parse(await f.text()); } catch { /* se avisa abajo */ }
    if (!j || j.app !== 'RF Panel' || !obj(j.panel) || !COLS.every(c => c === 'cotizaciones' || obj(j.panel[c]))) return toast('Ese archivo no es un respaldo de RF Panel.', true);
    if (!await confirmar(`¿Recuperar el respaldo del ${j.fecha}?`, 'Los registros del respaldo reemplazan a los actuales con el mismo origen. Lo que se creó después se conserva.', 'Recuperar')) return;
    RF.cambiar('panel', p => { for (const c of COLS) Object.assign(p[c], j.panel[c] || {}); if (obj(j.panel.empresa)) p.empresa = j.panel.empresa; });
    for (const [n, c] of Object.entries(obj(j.chats) ? j.chats : {})) if (/^chat-\d{4}-\d\d$/.test(n) && obj(c.mensajes)) RF.cambiar(n, d => { d.mensajes = { ...c.mensajes, ...d.mensajes }; });
    toast('Respaldo recuperado');
  }

  /* ---------- Acciones ---------- */
  let instalar = null;
  const esIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  const instalada = () => !!nativo || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

  // Apertura: una vuelta completa del fuego (2 s) y luego la app. Un toque la salta; al recargar no se repite.
  (() => {
    const p = $('#portada'), im = $('img', p), nav = performance.getEntriesByType('navigation')[0];
    let fin = false;
    const cerrar = () => {
      if (fin) return; fin = true;
      app.inert = false; p.classList.add('fuera'); setTimeout(() => p.remove(), 450);
    };
    if (nav && nav.type === 'reload') { fin = true; p.remove(); return; }
    app.inert = true;
    p.addEventListener('click', cerrar);
    document.addEventListener('keydown', cerrar, { once: true });
    const contar = () => setTimeout(cerrar, 2300);
    if (im.complete) contar(); else { im.addEventListener('load', contar); im.addEventListener('error', cerrar); }
    setTimeout(cerrar, 6000); // con internet lento no se queda esperando
  })();
  const abrirUrl = u => { const a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; a.click(); };
  const ACC = {
    ruta: d => { location.hash = d.v; },
    ir: d => { location.hash = '#cliente/' + d.id; },
    nuevo: d => d.t === 'cotizacion' ? abrirCot(null, d.extra ? JSON.parse(d.extra) : {}) : abrirForma(d.t, null, d.extra ? JSON.parse(d.extra) : {}),
    editar: d => d.t === 'cotizacion' ? abrirCot(d.id) : abrirForma(d.t, d.id),
    pest: d => { if (d.t === 'inicio') ui.inicio = d.v; if (d.t === 'verRec') ui.rec = d.v; if (d.t === 'verTareas') ui.tareas.ver = d.v; if (d.t === 'verClientes') ui.clientes = d.v; if (d.t === 'verCobros') ui.cobros = d.v; if (d.t === 'verCot') ui.cot = d.v; pintarVista(); },
    paso: d => RF.cambiar('panel', p => { const t = p.tareas[d.id]; t.hecho = Math.max(0, Math.min(t.meta, (t.hecho || 0) + Number(d.v))); t.fin = t.hecho === t.meta ? hoy() : ''; }),
    punto: (d, el) => RF.cambiar('panel', p => { const t = p.tareas[d.id]; t.puntos[d.v].ok = el.checked; t.fin = RF.avanceTarea(t) === 1 ? hoy() : ''; }),
    mail: (d, el) => { RF.cambiar('panel', p => { const u = p.usuarios[yo]; u.mail = { v: true, m: true, c: true, r: true, ...u.mail, [d.v]: el.checked }; }); toast('Guardado'); },
    avanzar: d => { const c = RF.camposAvance(RF.panel(), d.t, d.id); if (!c) return; const col = d.t === 'tarea' ? 'tareas' : 'fechas'; RF.cambiar('panel', p => { Object.assign(p[col][d.id], c); }); if (c.hecho === true || c.fin) toast('Hecho'); },
    widget: d => { if (!nativo.fijarWidget(d.v)) toast('Mantén presionada la pantalla de inicio, toca Widgets y busca RF Panel.'); },
    permiso: () => nativo.permiso(),
    hecha: (d, el) => RF.cambiar('panel', p => { p.fechas[d.id].hecho = el.checked; }),
    pagado: d => { const si = !RF.panel().cobros[d.id].pagado; RF.cambiar('panel', p => RF.marcarPagado(p, d.id, si)); toast(si ? 'Marcado como pagado' : 'Pago quitado'); },
    pdfCot: d => { const q = RF.panel().cotizaciones[d.id]; entregarPdf(`${q.num} ${nombreCli(q.cliente)}`.trim(), () => RFPdf.cotizacion(RF.panel(), q)); },
    recibo: d => {
      if (!RF.panel().cobros[d.id].recibo) RF.cambiar('panel', p => { p.cobros[d.id].recibo = RF.siguienteNum(p, 'REC'); });
      const c = RF.panel().cobros[d.id]; entregarPdf(`${c.recibo} ${nombreCli(c.cliente)}`.trim(), () => RFPdf.recibo(RF.panel(), c));
    },
    pdfRep: () => entregarPdf(`Reporte RF ${ui.rep}`, () => RFPdf.reporte(RF.panel(), ui.rep)),
    mesRep: d => { const [a, m] = ui.rep.split('-').map(Number); ui.rep = RF.aISO(new Date(a, m - 1 + Number(d.v), 1)).slice(0, 7); pintarVista(); },
    estadoCot: d => {
      RF.cambiar('panel', p => { p.cotizaciones[d.id].estado = d.v; }); toast(`Marcada como ${d.v.toLowerCase()}`);
      if (d.v !== 'Aceptada') return;
      const q = RF.panel().cotizaciones[d.id], l = Object.values(q.lineas).sort((a, b) => a.n - b.n);
      abrirForma('cobro', null, { cliente: q.cliente, concepto: `${l[0].d}${l.length > 1 ? ' y más' : ''} (${q.num})`, monto: RF.totales(q).total, moneda: q.moneda });
    },
    verCorreo: d => verCorreo(d.v),
    recordar: d => { const c = RF.panel().cobros[d.id], cl = RF.panel().clientes[c.cliente], n = faltan(c.fecha); abrirUrl(urlWa(cl.wa, `Hola${cl.contacto ? ' ' + cl.contacto.split(' ')[0] : ''}, le saludamos de RF Creative Studio. Le recordamos el pago de ${plata(c.monto, c.moneda)} por ${c.concepto}, con fecha ${fmt({ day: 'numeric', month: 'long' }, c.fecha)}${n < 0 ? ', que está pendiente' : ''}. ¡Muchas gracias!`)); },
    dia: d => { ui.dia = d.v; ui.mes = d.v.slice(0, 7); pintarVista(); },
    mes: d => { if (d.v === '0') { ui.dia = hoy(); ui.mes = null; } else { const [a, m] = ui.mes.split('-').map(Number); ui.mes = RF.aISO(new Date(a, m - 1 + Number(d.v), 1)).slice(0, 7); ui.dia = ui.mes === hoy().slice(0, 7) ? hoy() : ui.mes + '-01'; } pintarVista(); },
    antes: async () => { const n = mesAntes(mesesChat()[0]), hay = await RF.traerChat(n); if (hay) { ui.chatDesde = n; pintarChat(); } else toast('No hay mensajes en el mes anterior.'); },
    avisarWa: () => abrirUrl(urlWa(usu(otro()).wa, textoAviso(otro()))),
    avisarCorreo: () => { location.href = `mailto:${encodeURIComponent(usu(otro()).correo).replace('%40', '@')}?subject=${encodeURIComponent('Pendientes de RF')}&body=${encodeURIComponent(textoAviso(otro()))}`; },
    sincronizar: () => { if (!RF.conexion()) { location.hash = '#ajustes/datos'; return; } RF.sincronizar().then(() => { const e = RF.estado(); toast(e.error || 'Todo al día', !!e.error); }); },
    desconectar: async () => { if (await confirmar('¿Desconectar este dispositivo?', 'Los datos siguen en GitHub y en este dispositivo, pero deja de actualizarse.', 'Desconectar')) { RF.desconectar(); avisarNativo(true); pintarVista(true); } },
    restablecer: async () => { const u = otro(); if (await confirmar(`¿Restablecer la contraseña de ${nom(u)}?`, `Vuelve a ser la inicial. ${nom(u)} debe cambiarla al entrar.`, 'Restablecer')) { const s = RF.semilla().usuarios[u]; RF.cambiar('panel', p => { p.usuarios[u].sal = s.sal; p.usuarios[u].hash = s.hash; }); toast('Contraseña restablecida'); } },
    notificar: async () => { await Notification.requestPermission(); revisarAvisos(); pintarVista(true); },
    instalar: async () => {
      if (instalar) { const i = instalar; instalar = null; await i.prompt(); return pintarVista(true); }
      await confirmar('Instalar RF Panel', esIOS ? 'En Safari, toca Compartir y luego «Agregar a pantalla de inicio».' : 'Abre el menú del navegador (los tres puntos) y toca «Instalar app» o «Agregar a pantalla principal».', 'Entendido', true);
    },
    sinPasos: () => { RF.guarda('sinPasos:' + yo, true); pintarVista(); toast('Lo encuentras todo en Ajustes'); },
    verPasos: () => { ui.pasos = !ui.pasos; },
    verClave: (d, el) => { const c = el.parentElement.querySelector('input'), ver = c.type === 'password'; c.type = ver ? 'text' : 'password'; el.innerHTML = ic(ver ? 'ojoNo' : 'ojo'); el.setAttribute('aria-label', ver ? 'Ocultar contraseña' : 'Mostrar contraseña'); c.focus(); },
    huella: activarHuella, entrarHuella,
    quitarHuella: () => { RF.guarda('huella:' + yo, null); toast('Huella quitada de este dispositivo'); pintarVista(true); },
    olvide: () => { const u = $('.entrada [name=u]:checked').value, o = u === 'andy' ? 'jordi' : 'andy'; confirmar('¿Olvidaste tu contraseña?', `Pídele a ${nom(o)} que entre a Ajustes, Seguridad, y restablezca la de ${nom(u)}. Después entras con la inicial y la cambias.`, 'Entendido', true); },
    exportar, importar: () => $('#archivo').click(), salir
  };
  const FORM = {
    async entrar(f, err, b) {
      const u = f.u.value, x = RF.lee('intentos', { n: 0, hasta: 0 }), falta = Math.ceil((x.hasta - Date.now()) / 1000);
      if (falta > 0) return err(`Demasiados intentos. Prueba de nuevo en ${falta} segundos.`);
      b.textContent = 'Entrando';
      if (!await RF.verificar(u, f.clave.value)) {
        const n = x.n + 1; RF.guarda('intentos', { n: n >= 5 ? 0 : n, hasta: n >= 5 ? Date.now() + 6e4 : 0 });
        err(n >= 5 ? 'Demasiados intentos. Espera un minuto.' : RF.conexion() ? 'La contraseña no coincide.' : 'La contraseña no coincide. Si es la primera vez en este dispositivo, entra con la inicial y conecta los datos en Ajustes.');
        b.textContent = 'Entrar'; f.clave.select(); return;
      }
      RF.guarda('intentos', null); RF.guarda('recordar', f.rec.checked); abrirSesion(u, f.rec.checked); pintarTodo();
    },
    recordar(f, err) {
      const t = f.t.value.trim();
      if (!t) { err('Escribe qué hay que recordar.'); return f.t.focus(); }
      if (!f.fecha.value) return err('Elige el día.');
      RF.cambiar('panel', p => { p.tareas[RF.id()] = RF.nuevoRecordatorio(t, f.fecha.value, f.hora.value, f.resp.value, yo); });
      toast(f.resp.value === yo ? 'Recordatorio agregado' : `Recordatorio agregado para ${f.resp.value === 'ambos' ? 'los dos' : nom(f.resp.value)}`);
      f.t.value = ''; f.hora.value = ''; f.t.focus();
    },
    async github(f, err, b) { b.textContent = 'Conectando'; try { await RF.conectar(f.repo.value, f.token.value); toast('Conectado. Los dos verán los mismos datos.'); yo = leerSesion(); avisarNativo(true); yo ? pintarVista(true) : pintarTodo(); } catch (e) { err(e.message); b.textContent = 'Conectar'; } },
    async clave(f, err) {
      if (!await RF.verificar(yo, f.a.value)) return err('La contraseña actual no coincide.');
      if (f.n.value.length < 6) return err('La nueva necesita al menos 6 caracteres.');
      if (f.n.value !== f.r.value) return err('Las dos contraseñas nuevas no son iguales.');
      const rec = !!RF.lee('sesion');
      cambiandoClave = true; await RF.ponerClave(yo, f.n.value); abrirSesion(yo, rec); cambiandoClave = false;
      toast('Contraseña cambiada'); pintarVista(true);
    },
    empresa(f, err) {
      if (!f.nombre.value.trim()) return err('Escribe el nombre de la empresa.');
      if (!f.correo.checkValidity() || !f.validez.checkValidity()) return err('Revisa el correo y los días de validez.');
      const v = Object.fromEntries(['nombre', 'cedula', 'telefono', 'correo', 'web', 'direccion', 'pago', 'condiciones'].map(k => [k, f[k].value.trim()]));
      RF.cambiar('panel', p => { p.empresa = { ...v, validez: Number(f.validez.value) }; }); toast('Datos guardados');
    },
    perfil(f, err) {
      if (!f.nombre.value.trim()) return err('Escribe tu nombre.');
      if (!f.correo.checkValidity()) return err('Revisa el correo.');
      RF.cambiar('panel', p => Object.assign(p.usuarios[yo], { nombre: f.nombre.value.trim(), area: f.area.value.trim(), wa: f.wa.value.trim(), correo: f.correo.value.trim() }));
      RF.guarda('ultimo', usu(yo).nombre); toast('Perfil guardado'); pintarTodo();
    },
    avisos(f, err) { if (![f.dias, f.avV, f.avM, f.avC].every(x => x.checkValidity())) return err('Revisa las horas y los días (de 1 a 30).'); RF.cambiar('panel', p => Object.assign(p.usuarios[yo], { dias: Number(f.dias.value), avV: f.avV.value, avM: f.avM.value, avC: f.avC.value })); toast('Horario guardado'); },
    mensaje(f) { const t = f.t.value.trim(); if (!t) return; f.t.value = ''; f.t.style.height = ''; RF.guarda('borrador', null); RF.cambiar(RF.mesChat(), d => { d.mensajes[RF.id()] = { de: yo, t, ts: Date.now() }; }); acomodarChat(); pintarChat(true); f.t.focus(); }
  };
  let cambiandoClave = false;

  document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !dlg.contains(b) && b.type !== 'checkbox') ACC[b.dataset.a](b.dataset, b); });
  document.addEventListener('change', e => { const b = e.target; if (b.id === 'bloqueo') { RF.guarda('bloqueo', Number(b.value)); RF.guarda('actividad', Date.now()); toast('Guardado en este dispositivo'); } if (b.name === 'u' && b.closest('.quien')) { b.form.elements.usuario.value = b.value; b.form.elements.clave.value = ''; $('.bio', b.form).hidden = !conHuella(b.value); if (matchMedia('(pointer:fine)').matches) b.form.elements.clave.focus(); } if (b.id === 'archivo') { if (b.files[0]) importar(b.files[0]); b.value = ''; } else if (b.dataset && b.dataset.a && b.type === 'checkbox') ACC[b.dataset.a](b.dataset, b); });
  document.addEventListener('submit', async e => {
    const n = e.target.dataset.f; if (!n) return;
    e.preventDefault();
    const p = $('.error', e.target), b = $('button.pri', e.target);
    if (p) p.textContent = '';
    if (b) b.disabled = true;
    try { await FORM[n](e.target.elements, t => { p.textContent = t; }, b); } catch (x) { console.error(x); if (p) p.textContent = 'No se pudo completar. Vuelve a intentarlo.'; } finally { if (b) b.disabled = false; }
  });
  document.addEventListener('input', e => {
    if (e.target.id === 'busca') { ui.busca = e.target.value; pintarVista(); }
    const r = e.target.closest('.redac'); if (r) { RF.guarda('borrador', e.target.value); e.target.style.height = 'auto'; e.target.style.height = e.target.scrollHeight + 2 + 'px'; acomodarChat(); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target.closest('.redac textarea') && matchMedia('(pointer:fine)').matches) { e.preventDefault(); e.target.form.requestSubmit(); } });
  addEventListener('hashchange', () => { if (yo) pintarVista(true); });
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); instalar = e; if (yo && ruta()[0] === 'ajustes' && ruta()[1] === 'app') pintarVista(true); else if (yo && ruta()[0] === 'inicio') pintarVista(); });
  addEventListener('appinstalled', () => { instalar = null; toast('RF Panel quedó instalado'); if (yo) pintarVista(); });

  /* ---------- Cambios que llegan ---------- */
  // Le pasa a Android los datos para el widget y los avisos. Si hay conexión, solo cuando ya están al día o el cambio salió de aquí.
  function avisarNativo(sesion) {
    if (!nativo) return;
    const u = yo || leerSesion(); if (!u) return;
    if (sesion) { const c = RF.conexion() || {}; nativo.sesion(u, c.repo || '', c.token || ''); }
    nativo.datos(JSON.stringify(RF.panel()));
    const n = RF.mesChat();
    for (const m of [mesAntes(n), n]) nativo.chat(m, JSON.stringify(RF.doc(m).local));
    nativo.leido(RF.lee('leido:' + u, 0));
  }
  // Recoge lo que se hizo desde el widget y todavía no llegó a GitHub.
  function tomarDelWidget() {
    if (!nativo || !yo) return;
    const ops = JSON.parse(nativo.pendientes() || '[]');
    for (const n of new Set(ops.map(o => o.doc || 'panel'))) RF.cambiar(n, p => RF.aplicar(p, ops.filter(o => (o.doc || 'panel') === n)));
    if (ops.length) { nativo.recibidos(JSON.stringify(ops.map(o => o.id))); }
  }
  window.RFVolver = () => { tomarDelWidget(); if (yo) RF.sincronizar(); };

  RF.escuchar(({ estado, cambio, antes }) => {
    if (!yo) { return; }
    if (!RF.conexion() || estado.fase === 'listo' || cambio && !antes) avisarNativo();
    if (cambio && !cambiandoClave && usu(yo).hash !== (RF.lee('sesion') || JSON.parse(sessionStorage.getItem('rfpanel:sesion') || '{}')).h) { toast('La contraseña cambió. Entra de nuevo.'); return salir(); }
    if (cambio) pintarVista(); else { pintarSinc(); if (ruta()[0] === 'chat') pintarChat(); }
    if (!antes || !cambio) return;
    const u = otro(), a = RF.avanceHoy(antes, u), b = RF.avanceHoy(RF.panel(), u);
    if (b !== null && b !== a && b > (a || 0)) { toast(`${nom(u)} lleva ${b} % de su trabajo de hoy`); if (document.hidden) notificar(`${nom(u)} lleva ${b} %`, 'Avance de su trabajo de hoy', '#tareas/' + u, 'avance'); }
    const n = sinLeer(), ult = mensajes(RF.mesChat()).filter(m => m.de === u).at(-1);
    if (n && ult && ult.ts > RF.lee('avisoChat', 0)) { RF.guarda('avisoChat', ult.ts); if (document.hidden) notificar(nom(u), ult.t.slice(0, 160), '#chat', 'chat'); else if (ruta()[0] !== 'chat') toast(`${nom(u)}: ${ult.t.slice(0, 80)}`); }
    revisarAvisos();
  });

  // Cierre por inactividad (solo si lo activan en Seguridad).
  const vencio = () => { const m = RF.lee('bloqueo', 0); return !nativo && m > 0 && Date.now() - RF.lee('actividad', Date.now()) > m * 6e4; };
  let ultAct = 0;
  for (const x of ['pointerdown', 'keydown']) addEventListener(x, () => { if (yo && Date.now() - ultAct > 1e4) { ultAct = Date.now(); RF.guarda('actividad', ultAct); } }, true);

  // Consulta cada 3 segundos en el chat y cada 20 en lo demás. En segundo plano, cada minuto.
  let ultimaVez = 0, diaActual = hoy();
  setInterval(() => {
    if (!yo) return;
    if (vencio()) { salir(); return toast('Se cerró la sesión por inactividad.'); }
    if (hoy() !== diaActual) { diaActual = hoy(); pintarVista(); revisarAvisos(); }
    const cada = document.hidden ? 6e4 : ruta()[0] === 'chat' ? 3e3 : 2e4;
    revisarAvisos();
    if (Date.now() - ultimaVez >= cada - 100) { ultimaVez = Date.now(); RF.sincronizar(); }
  }, 1000);
  addEventListener('online', () => yo && RF.sincronizar());
  document.addEventListener('visibilitychange', () => { if (!document.hidden && yo) { RF.sincronizar(); if (ruta()[0] === 'chat') pintarChat(); } });

  if (!nativo && 'serviceWorker' in navigator && location.protocol.startsWith('http')) {
    const habia = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').then(g => { const ver = () => g.update().catch(() => {}); setInterval(ver, 36e5); document.addEventListener('visibilitychange', () => { if (!document.hidden) ver(); }); }).catch(() => {});
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!habia || $('#nueva')) return;
      const d = document.createElement('div'); d.id = 'nueva'; d.setAttribute('role', 'status'); d.innerHTML = '<span>Hay una versión nueva de RF Panel.</span><button class="b pri min">Actualizar</button>';
      $('button', d).addEventListener('click', () => location.reload()); document.body.append(d);
    });
    navigator.serviceWorker.addEventListener('message', e => { if (e.data && /^#\w+/.test(e.data.ir)) location.hash = e.data.ir; });
  }
  if (vencio()) { RF.guarda('sesion', null); try { sessionStorage.removeItem('rfpanel:sesion'); } catch { /* sin acceso */ } }
  pintarTodo();
  if (!nativo && !window.RF_DEMO && window.isSecureContext && window.PublicKeyCredential) PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().then(si => {
    if (!si) return;
    puedeHuella = true;
    if (yo) return pintarVista();
    const b = $('.entrada .bio'); if (b) b.hidden = !conHuella($('.entrada [name=u]:checked').value);
  }).catch(() => {});
})();
