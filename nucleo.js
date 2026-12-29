/* RF Panel: datos, fusión y sincronización. No toca la pantalla. */
'use strict';
const RF = (() => {
  const PRE = 'rfpanel:';
  const API = 'https://api.github.com';

  /* ---------- Datos iniciales ---------- */
  // Contraseñas iniciales. Aquí solo está su huella (PBKDF2), nunca el texto. Cada uno la cambia al entrar.
  const semilla = () => ({
    version: 1,
    usuarios: {
      andy: { nombre: 'Andy', area: 'Desarrollo web y software', sal: 'rf-inicial-andy-1', hash: '0080c71368d2421215a82c5b6828fe33fddbeb2a0349faed6c35eefd6e572bda', wa: '', correo: '', dias: 3 },
      jordi: { nombre: 'Jordi', area: 'Marketing, diseño y redes', sal: 'rf-inicial-jordi-1', hash: '2a2d346982d2940b9d87f149930256b54b81611c81c75dcece6fd87511097e9e', wa: '', correo: '', dias: 3 }
    },
    clientes: {}, proyectos: {}, cobros: {}, tareas: {}, fechas: {}
  });
  const vacio = n => n === 'panel' ? semilla() : { mensajes: {} };

  /* ---------- Utilidades ---------- */
  const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const copia = x => JSON.parse(JSON.stringify(x));
  const esObj = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  const dos = n => String(n).padStart(2, '0');
  const aISO = d => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
  const deISO = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); };
  const hoy = () => aISO(new Date());
  const sumaDias = (s, n) => { const d = deISO(s); d.setDate(d.getDate() + n); return aISO(d); };
  const faltan = s => Math.round((deISO(s) - deISO(hoy())) / 864e5);
  const lunes = s => sumaDias(s, -((deISO(s).getDay() + 6) % 7));
  // Mes siguiente respetando el día original de cobro (31 → 28 de febrero → 31 de marzo)
  const mesSiguiente = (s, dia) => {
    const d = deISO(s), a = d.getFullYear(), m = d.getMonth() + 1;
    return aISO(new Date(a, m, Math.min(dia || d.getDate(), new Date(a, m + 1, 0).getDate())));
  };

  function igual(a, b) {
    if (a === b) return true;
    if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => igual(x, b[i]));
    if (!esObj(a) || !esObj(b)) return false;
    const ka = Object.keys(a), kb = Object.keys(b);
    return ka.length === kb.length && ka.every(k => k in b && igual(a[k], b[k]));
  }

  /* Fusión de tres vías: parte de la última versión compartida y junta los cambios
     de los dos lados campo por campo. Si ambos tocaron el mismo campo gana el local.
     Lo que uno borró queda borrado. */
  function fusionar(base, local, remoto) {
    if (!esObj(local) || !esObj(remoto)) return igual(local, base) ? remoto : local;
    const b = esObj(base) ? base : {}, r = {};
    for (const k of new Set([...Object.keys(remoto), ...Object.keys(local)])) {
      const enB = k in b, enL = k in local, enR = k in remoto;
      if (enL && enR) r[k] = fusionar(b[k], local[k], remoto[k]);
      else if (!enB) r[k] = enL ? local[k] : remoto[k];
    }
    return r;
  }

  /* ---------- Almacenamiento local ---------- */
  const lee = (k, def = null) => { try { const v = localStorage.getItem(PRE + k); return v === null ? def : JSON.parse(v); } catch { return def; } };
  const guarda = (k, v) => { try { v === null ? localStorage.removeItem(PRE + k) : localStorage.setItem(PRE + k, JSON.stringify(v)); return true; } catch { return false; } };

  /* ---------- Documentos ---------- */
  // Cada documento: { local, base, sha, etag }. "base" es lo último que coincidió con GitHub.
  const docs = {};
  const mesChat = (d = new Date()) => `chat-${d.getFullYear()}-${dos(d.getMonth() + 1)}`;
  const ruta = n => n === 'panel' ? 'panel.json' : `chat/${n.slice(5)}.json`;
  // Arregla lo guardado por versiones anteriores: contraseñas viejas de prueba y datos de muestra.
  function limpiar(d) {
    if (d.limpio === 1) return;
    const nueva = semilla().usuarios;
    if (!d.sha) for (const u of Object.keys(nueva)) for (const x of [d.local, d.base]) if (x.usuarios[u] && x.usuarios[u].sal === 'rf-prueba-' + u) { x.usuarios[u].sal = nueva[u].sal; x.usuarios[u].hash = nueva[u].hash; }
    if (!d.local.cotizaciones) d.local.cotizaciones = {};
    for (const c of ['clientes', 'proyectos', 'cobros', 'tareas', 'fechas', 'cotizaciones']) for (const [i, x] of Object.entries(d.local[c])) if (x.ejemplo) delete d.local[c][i];
    d.limpio = 1;
  }
  function doc(n) {
    if (!docs[n]) docs[n] = lee('doc:' + n) || { local: vacio(n), base: vacio(n), sha: null, etag: null };
    if (n === 'panel') limpiar(docs[n]);
    return docs[n];
  }
  const persistir = n => { if (!guarda('doc:' + n, docs[n])) avisar({ error: 'Este dispositivo no tiene espacio para guardar. Conecta GitHub o libera espacio.' }); };
  const pendiente = n => !igual(doc(n).local, doc(n).base);

  let alCambiar = () => {}, estado = { fase: 'local', error: '', ultima: null };
  function avisar(e, cambio = false, antes = null) { estado = { ...estado, ...e }; alCambiar({ estado, cambio, antes }); }

  function cambiar(n, fn) {
    const d = doc(n);
    fn(d.local);
    if (n === 'panel') repetir(d.local);
    persistir(n);
    avisar({}, true);
    clearTimeout(cambiar.t);
    cambiar.t = setTimeout(() => sincronizar(), n === 'panel' ? 1200 : 150);
  }

  /* ---------- GitHub ---------- */
  const conexion = () => lee('conexion');
  class Fallo extends Error { constructor(m, cod) { super(m); this.cod = cod; } }

  async function pedir(url, op = {}, con = conexion()) {
    let r;
    try {
      r = await fetch(API + url, { ...op, cache: 'no-store', headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + con.token, ...(op.headers || {}) } });
    } catch { throw new Fallo('Sin internet. Los cambios quedan aquí y se envían al volver.', 0); }
    if (r.status === 401) throw new Fallo('GitHub no aceptó la llave. Puede estar vencida: crea otra y pégala en Ajustes.', 401);
    if ((r.status === 403 || r.status === 429) && r.headers.get('x-ratelimit-remaining') === '0') throw new Fallo('GitHub pidió una pausa por muchas consultas. Se reintenta solo.', 429);
    if (r.status === 403) throw new Fallo('La llave no tiene permiso para escribir. En GitHub, dale "Contents: Read and write".', 403);
    if (r.status >= 500) throw new Fallo('GitHub no responde en este momento. Se reintenta solo.', r.status);
    return r;
  }

  const aB64 = t => { const b = new TextEncoder().encode(t); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); };
  const deB64 = t => new TextDecoder().decode(Uint8Array.from(atob(t.replace(/\s/g, '')), c => c.charCodeAt(0)));

  async function conectar(repo, token) {
    repo = repo.trim().replace(/^https?:\/\/github\.com\//, '').replace(/\.git$/, '').replace(/\/+$/, '');
    token = token.trim();
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Fallo('Escribe el repositorio como usuario/nombre, por ejemplo ANDYGU444/rf-panel-datos.');
    if (!/^[\x21-\x7e]+$/.test(token)) throw new Fallo('La llave está vacía o tiene espacios. Cópiala completa desde GitHub.');
    const con = { repo, token };
    const r = await pedir('/repos/' + repo, {}, con);
    if (!r.ok) throw new Fallo('No se encontró ese repositorio con esta llave. Revisa el nombre y que la llave lo incluya.');
    const info = await r.json();
    if (!info.private) throw new Fallo('Ese repositorio es público y cualquiera vería los datos de los clientes. Cámbialo a privado y vuelve a conectar.');
    const previa = conexion();
    if (!previa || previa.repo !== repo) {
      // Otro repositorio: se parte de cero en la comparación, sin perder lo local.
      for (const n of nombresLocales()) { const d = doc(n); d.base = vacio(n); d.sha = d.etag = null; persistir(n); }
    }
    guarda('conexion', con);
    await sincronizar();
    if (estado.fase === 'error') throw new Fallo(estado.error);
  }
  function desconectar() { guarda('conexion', null); avisar({ fase: 'local', error: '' }); }

  function nombresLocales() {
    const s = new Set(Object.keys(docs));
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(PRE + 'doc:')) s.add(k.slice((PRE + 'doc:').length)); }
    return [...s];
  }

  // Trae la versión de GitHub y la junta con la local.
  async function bajar(n) {
    const con = conexion(), d = doc(n);
    const r = await pedir(`/repos/${con.repo}/contents/${ruta(n)}`, d.etag ? { headers: { 'If-None-Match': d.etag } } : {});
    if (r.status === 304) return false;
    if (r.status === 404) {
      if (d.sha) throw new Fallo('El archivo de datos ya no está en el repositorio, o la llave perdió el acceso. No se borró nada aquí.', 404);
      return false;
    }
    if (!r.ok) throw new Fallo('GitHub respondió con un error (' + r.status + ').', r.status);
    const j = await r.json();
    let b64 = j.content;
    if (j.encoding === 'none' || (!b64 && j.size)) { // archivos de más de 1 MB
      const rb = await pedir(`/repos/${con.repo}/git/blobs/${j.sha}`);
      if (!rb.ok) throw new Fallo('No se pudo leer el archivo de datos.', rb.status);
      b64 = (await rb.json()).content;
    }
    let remoto;
    try { remoto = JSON.parse(deB64(b64)); } catch { throw new Fallo('El archivo ' + ruta(n) + ' está dañado en GitHub. Recupera una versión anterior desde su historial.', 422); }
    const nuevo = fusionar(d.base, d.local, remoto); if (n === 'panel') { if (!nuevo.cotizaciones) nuevo.cotizaciones = {}; repetir(nuevo); }
    const cambio = !igual(nuevo, d.local);
    d.local = nuevo; d.base = remoto; d.sha = j.sha; d.etag = r.headers.get('etag');
    persistir(n);
    return cambio;
  }

  async function subir(n) {
    const con = conexion(), d = doc(n), foto = copia(d.local);
    const quien = lee('ultimo', 'RF Panel');
    const r = await pedir(`/repos/${con.repo}/contents/${ruta(n)}`, {
      method: 'PUT',
      body: JSON.stringify({ message: `${n === 'panel' ? 'Datos' : 'Chat'}: cambios de ${quien}`, content: aB64(JSON.stringify(foto, null, 1)), ...(d.sha ? { sha: d.sha } : {}) })
    });
    if (r.status === 409 || r.status === 422) return false; // el otro guardó primero
    if (!r.ok) throw new Fallo(r.status === 404 ? 'La llave no puede escribir en el repositorio. Dale "Contents: Read and write".' : 'GitHub no guardó los cambios (' + r.status + ').', r.status);
    d.sha = (await r.json()).content.sha; d.base = foto; d.etag = null;
    persistir(n);
    return true;
  }

  let enCurso = null, otraVez = false;
  function sincronizar() {
    if (!conexion()) return Promise.resolve();
    if (enCurso) { otraVez = true; return enCurso; }
    enCurso = (async () => {
      do {
        otraVez = false;
        const antes = copia(doc('panel').local);
        let cambio = false;
        try {
          if (estado.fase !== 'listo') avisar({ fase: 'enviando' });
          const nombres = new Set(['panel', mesChat(), ...nombresLocales().filter(n => pendiente(n) || !doc(n).sha && n !== 'panel' && Object.keys(doc(n).local.mensajes).length)]);
          for (const n of nombres) {
            let listo = false;
            for (let i = 0; i < 5 && !listo; i++) {
              if (await bajar(n)) cambio = true;
              const nuevoVacio = !doc(n).sha && n === 'panel';
              listo = pendiente(n) || nuevoVacio ? await subir(n) : true;
              if (!listo) { doc(n).etag = null; await new Promise(s => setTimeout(s, 250 + Math.random() * 600)); }
            }
            if (!listo) throw new Fallo('Los dos están guardando a la vez. Se reintenta en unos segundos.', 409);
          }
          avisar({ fase: 'listo', error: '', ultima: Date.now() }, cambio, antes);
        } catch (e) {
          if (!(e instanceof Fallo)) console.error(e);
          avisar({ fase: e.cod === 0 ? 'sinred' : 'error', error: e instanceof Fallo ? e.message : 'Algo falló al sincronizar. Se reintenta solo.' }, cambio, antes);
          break;
        }
      } while (otraVez);
    })().finally(() => { enCurso = null; });
    return enCurso;
  }

  // Meses anteriores del chat, a pedido.
  async function traerChat(n) { if (conexion()) { try { await bajar(n); } catch (e) { avisar({ error: e.message }); return false; } } return Object.keys(doc(n).local.mensajes).length > 0; }

  // Otra pestaña del mismo dispositivo guardó algo.
  if (typeof addEventListener === 'function') addEventListener('storage', e => {
    if (e.key && e.key.startsWith(PRE + 'doc:') && e.newValue) { docs[e.key.slice((PRE + 'doc:').length)] = JSON.parse(e.newValue); avisar({}, true); }
  });

  /* ---------- Contraseñas ---------- */
  async function cifrar(clave, sal) {
    const e = new TextEncoder(), k = await crypto.subtle.importKey('raw', e.encode(clave), 'PBKDF2', false, ['deriveBits']);
    const b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: e.encode(sal), iterations: 150000 }, k, 256);
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  }
  const verificar = async (u, clave) => { const x = doc('panel').local.usuarios[u]; return await cifrar(clave, x.sal) === x.hash; };
  async function ponerClave(u, clave) { const sal = id() + id(), hash = await cifrar(clave, sal); cambiar('panel', p => { p.usuarios[u].sal = sal; p.usuarios[u].hash = hash; }); }
  const claveDePrueba = u => doc('panel').local.usuarios[u].sal === semilla().usuarios[u].sal;

  /* ---------- Avance ---------- */
  // De 0 a 1. Por cantidad: hechas / meta. Por lista: puntos marcados / total.
  function avanceTarea(t) {
    if (t.tipo === 'lista') { const it = Object.values(t.puntos || {}); return it.length ? it.filter(x => x.ok).length / it.length : 0; }
    return Math.min(1, (t.hecho || 0) / Math.max(1, t.meta || 1));
  }
  const esDe = (x, u) => x.resp === u || x.resp === 'ambos';
  const promedio = l => l.length ? Math.floor(l.reduce((s, t) => s + avanceTarea(t), 0) / l.length * 100 + 1e-9) : null;
  // Lo de hoy: lo que vence hoy, lo atrasado sin terminar y lo atrasado que se terminó hoy.
  const tareasDeHoy = (p, u) => Object.values(p.tareas).filter(t => esDe(t, u) && t.fecha && (t.fecha === hoy() || t.fecha < hoy() && (avanceTarea(t) < 1 || t.fin === hoy())));
  const avanceHoy = (p, u) => promedio(tareasDeHoy(p, u));
  const tareasSemana = (p, u) => { const a = lunes(hoy()), b = sumaDias(a, 6); return Object.values(p.tareas).filter(t => esDe(t, u) && t.fecha >= a && t.fecha <= b); };
  function avanceProyecto(p, idp) {
    if (p.proyectos[idp].estado === 'Entregado') return 100;
    return promedio(Object.values(p.tareas).filter(t => t.proyecto === idp)) ?? 0;
  }

  /* ---------- Tareas que se repiten ---------- */
  // Al terminar una se crea la siguiente. El identificador sale de la fecha, así que dos dispositivos no la duplican.
  function repetir(p) {
    for (const [i, t] of Object.entries(p.tareas)) {
      if (!t.repite || !t.fecha) continue;
      const lista = avanceTarea(t) === 1;
      if (lista && !t.sig) {
        const dia = t.dia || deISO(t.fecha).getDate(), serie = t.serie || i, fin = t.fin || hoy();
        let f = t.fecha;
        do { f = t.repite === 'mensual' ? mesSiguiente(f, dia) : sumaDias(f, t.repite === 'semanal' ? 7 : 1); } while (f <= fin || t.repite === 'habil' && [0, 6].includes(deISO(f).getDay()));
        const sig = `${serie}-${f}`;
        if (!p.tareas[sig]) p.tareas[sig] = { ...copia(t), serie, dia, fecha: f, hecho: 0, fin: '', sig: '', puntos: Object.fromEntries(Object.entries(t.puntos || {}).map(([k, x]) => [k, { ...x, ok: false }])) };
        t.sig = sig;
      } else if (!lista && t.sig) { // se desmarcó: la siguiente sobra si nadie la ha tocado
        const s = p.tareas[t.sig]; if (s && avanceTarea(s) === 0) delete p.tareas[t.sig];
        t.sig = '';
      }
    }
  }

  /* ---------- Cobros ---------- */
  function marcarPagado(p, idc, si) {
    const c = p.cobros[idc]; c.pagado = si ? hoy() : '';
    if (c.repite !== 'mensual') return;
    const f = mesSiguiente(c.fecha, c.dia), serie = c.serie || idc, sig = `${serie}-${f.slice(0, 7)}`;
    if (si && !p.cobros[sig]) p.cobros[sig] = { ...c, serie, fecha: f, pagado: '', recibo: '' };
    if (!si && p.cobros[sig] && !p.cobros[sig].pagado) delete p.cobros[sig];
  }

  /* ---------- Cotizaciones, recibos y reporte ---------- */
  const EMPRESA = { nombre: 'RF Creative Studio', cedula: '', telefono: '', correo: '', web: 'rfcreativestudio.com', direccion: 'Costa Rica', pago: '', condiciones: 'Se inicia con el 50 % y el resto se paga contra entrega.', validez: 15 };
  const empresa = p => ({ ...EMPRESA, ...(p.empresa || {}) });
  const cent = n => Math.round((n + Number.EPSILON) * 100) / 100;
  function totales(q) {
    const r = Math.round; // colones enteros, sin céntimos
    const sub = r(Object.values(q.lineas || {}).reduce((s, l) => s + r((l.c || 0) * (l.p || 0)), 0));
    const desc = r(sub * (q.desc || 0) / 100), iva = r((sub - desc) * (q.iva || 0) / 100);
    return { sub, desc, iva, total: sub - desc + iva };
  }
  // COT-2026-001, REC-2026-001: el siguiente número libre del año.
  function siguienteNum(p, pre) {
    const ini = `${pre}-${hoy().slice(0, 4)}-`, usados = pre === 'COT' ? Object.values(p.cotizaciones || {}).map(q => q.num) : Object.values(p.cobros).map(c => c.recibo);
    return ini + String(1 + Math.max(0, ...usados.filter(n => n && n.startsWith(ini)).map(n => parseInt(n.slice(ini.length), 10) || 0))).padStart(3, '0');
  }
  function reporte(p, mes) {
    const enMes = f => !!f && f.startsWith(mes), suma = l => l.reduce((o, c) => { o[c.moneda] = cent((o[c.moneda] || 0) + c.monto); return o; }, {}), cli = i => (p.clientes[i] || {}).nombre || 'Sin cliente';
    const cob = Object.entries(p.cobros).map(([id, c]) => ({ id, ...c, nombre: cli(c.cliente) })), por = (k) => (a, b) => a[k].localeCompare(b[k]);
    const recibidos = cob.filter(c => enMes(c.pagado)).sort(por('pagado')), pendientes = cob.filter(c => !c.pagado && enMes(c.fecha)).sort(por('fecha'));
    const equipo = {};
    for (const u of Object.keys(p.usuarios)) { const t = Object.values(p.tareas).filter(x => esDe(x, u) && enMes(x.fecha)); equipo[u] = { nombre: p.usuarios[u].nombre, total: t.length, hechas: t.filter(x => avanceTarea(x) === 1).length, pct: promedio(t) }; }
    const cot = Object.values(p.cotizaciones || {}).filter(q => enMes(q.fecha)), acep = cot.filter(q => q.estado === 'Aceptada');
    return { mes, recibidos, pendientes, recibido: suma(recibidos), pendiente: suma(pendientes), vencido: suma(pendientes.filter(c => c.fecha < hoy())), equipo,
      proyectos: Object.values(p.proyectos).filter(x => enMes(x.fecha)).map(x => ({ nombre: x.nombre, cliente: cli(x.cliente), estado: x.estado })),
      clientesNuevos: Object.values(p.clientes).filter(c => c.etapa === 'Cliente' && enMes(c.desde)).map(c => c.nombre),
      cotizaciones: { hechas: cot.length, aceptadas: acep.length, total: suma(acep.map(q => ({ moneda: q.moneda, monto: totales(q).total }))) } };
  }

  /* ---------- Qué atender primero ---------- */
  const PESO = { Urgente: 8, Alta: 3, Media: 0, Baja: -2 };
  function pendientes(p, u, limite) {
    const l = [], mete = (tipo, idr, titulo, detalle, fecha, resp, prioridad, hora = '') => {
      const d = fecha ? faltan(fecha) : null;
      if ((d !== null && d <= limite) || prioridad === 'Urgente') l.push({ tipo, id: idr, titulo, detalle: detalle || '', fecha, hora: hora || '', d, resp, prioridad, orden: (d ?? 5) - (PESO[prioridad] || 0) });
    };
    const cli = i => p.clientes[i] ? p.clientes[i].nombre : '';
    for (const [i, c] of Object.entries(p.cobros)) if (!c.pagado) mete('cobro', i, `Cobrar a ${cli(c.cliente) || 'cliente'}`, c.concepto, c.fecha, 'ambos', 'Alta');
    for (const [i, x] of Object.entries(p.proyectos)) if (!['Entregado', 'En pausa'].includes(x.estado)) mete('proyecto', i, `Entregar ${x.nombre}`, cli(x.cliente), x.fecha, x.resp, x.prioridad);
    for (const [i, x] of Object.entries(p.proyectos)) if (x.estado === 'Por empezar' && x.inicio) mete('proyecto', i, `Empezar ${x.nombre}`, cli(x.cliente), x.inicio, x.resp, x.prioridad);
    for (const [i, t] of Object.entries(p.tareas)) if (avanceTarea(t) < 1) mete('tarea', i, t.titulo, cli(t.cliente || (p.proyectos[t.proyecto] || {}).cliente), t.fecha, t.resp, t.prioridad, t.hora);
    for (const [i, f] of Object.entries(p.fechas)) if (!f.hecho) mete('fecha', i, f.titulo, f.tipo, f.fecha, f.resp, 'Media', f.hora);
    for (const [i, c] of Object.entries(p.clientes)) if (c.etapa !== 'Cliente' && c.etapa !== 'Perdido') mete('cliente', i, `Contactar a ${c.nombre}`, c.etapa, c.seguimiento, c.resp || 'ambos', c.prioridad);
    return l.filter(x => !u || esDe(x, u)).sort((a, b) => a.orden - b.orden);
  }

  /* ---------- Recordatorios y avisos (la app de Android repite esta lógica en Nucleo.java) ---------- */
  const horaTxt = h => { const [a, m] = h.split(':').map(Number); return `${a % 12 || 12}:${dos(m)} ${a < 12 ? 'a. m.' : 'p. m.'}`; };
  const horarios = u => ({ v: u.avV || '18:00', m: u.avM || '08:00', c: u.avC || '16:00' });
  const recordatorios = (p, u) => pendientes(p, u, 1e6).filter(x => x.fecha)
    .sort((a, b) => (a.fecha + (a.hora || '99')).localeCompare(b.fecha + (b.hora || '99')) || a.orden - b.orden || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  // Un toque al círculo: una unidad más, o la fecha hecha. Devuelve los campos que cambian, o null si hay que abrirlo.
  function camposAvance(p, tipo, idr) {
    const x = (tipo === 'tarea' ? p.tareas : tipo === 'fecha' ? p.fechas : {})[idr];
    if (!x || x.tipo === 'lista' && tipo === 'tarea') return null;
    if (tipo === 'fecha') return { hecho: true };
    const hecho = Math.min(x.meta, (x.hecho || 0) + 1);
    return { hecho, fin: hecho === x.meta ? hoy() : '' };
  }
  const nuevoRecordatorio = (titulo, fecha, hora, resp, por) => ({ titulo, fecha, hora, resp, por, tipo: 'cantidad', meta: 1, hecho: 0, unidad: '', area: '', prioridad: 'Media', puntos: {}, creado: hoy(), fin: '', rec: true });
  // Cambios hechos desde el widget. Se pueden aplicar dos veces sin duplicar nada.
  function aplicar(p, ops) {
    for (const o of ops) {
      if (o.nuevo) { if (!p[o.col][o.ref]) p[o.col][o.ref] = { ...o.campos }; }
      else if (p[o.col][o.ref]) Object.assign(p[o.col][o.ref], o.campos);
    }
  }
  const enMs = (f, h) => { const d = deISO(f), [a, m] = h.split(':').map(Number); d.setHours(a, m, 0, 0); return d.getTime(); };
  function falta(t) {
    if (t.tipo === 'lista') { const n = Object.values(t.puntos || {}).filter(x => !x.ok).length; return `${t.titulo}: ${n === 1 ? 'falta 1 paso' : `faltan ${n} pasos`}`; }
    const n = t.meta - (t.hecho || 0);
    return t.meta === 1 ? t.titulo : `${t.titulo}: ${n === 1 ? 'falta' : 'faltan'} ${n}${t.unidad ? ' de ' + t.meta + ' ' + t.unidad : ''}`;
  }
  // Avisos que tocan después de "desde" y hasta "hasta" (milisegundos).
  function avisosEntre(p, u, desde, hasta) {
    const l = [], h = horarios(p.usuarios[u]), rec = recordatorios(p, u), hy = hoy();
    const linea = (x, atr) => x.titulo + (x.detalle ? ` (${x.detalle})` : '') + (x.hora ? `, ${horaTxt(x.hora)}` : '') + (atr ? ', atrasado' : '');
    const mete = (ts, clave, titulo, lineas) => { if (ts > desde && ts <= hasta) l.push({ ts, clave, titulo, texto: lineas.join('\n') }); };
    for (let f = aISO(new Date(desde)), fin = aISO(new Date(hasta)); f <= fin; f = sumaDias(f, 1)) {
      const man = sumaDias(f, 1), a = rec.filter(x => x.fecha === man), b = rec.filter(x => x.fecha <= f);
      if (b.length) mete(enMs(f, h.m), f + 'm', b.length === 1 ? `Hoy tienes pendiente: ${b[0].titulo}` : `Hoy tienes ${b.length} pendientes`, b.map(x => linea(x, x.fecha < f)));
      if (f === hy) {
        const t = tareasDeHoy(p, u), fal = t.filter(x => avanceTarea(x) < 1).sort((x, y) => x.titulo < y.titulo ? -1 : 1);
        if (fal.length) mete(enMs(f, h.c), f + 'c', `Te falta para terminar tu jornada: llevas ${promedio(t)} %`, fal.map(falta));
      }
      if (a.length) mete(enMs(f, h.v), f + 'v', a.length === 1 ? `Recuerda: mañana tienes pendiente ${a[0].titulo}` : `Recuerda: mañana tienes ${a.length} pendientes`, a.map(x => linea(x)));
      for (const x of rec) if (x.fecha === f && x.hora) mete(enMs(f, x.hora), f + x.id, x.titulo, [`Es a las ${horaTxt(x.hora)}${x.detalle ? ` (${x.detalle})` : ''}`]);
    }
    return l.sort((x, y) => x.ts - y.ts || (x.clave < y.clave ? -1 : 1));
  }

  // Contenido de los correos: v lo de mañana, m lo de hoy, c lo que falta.
  function resumen(p, u, tipo) {
    const h = hoy(), man = sumaDias(h, 1), rec = recordatorios(p, u), t = tareasDeHoy(p, u), o = Object.keys(p.usuarios).find(x => x !== u);
    const it = x => ({ titulo: x.titulo, detalle: x.detalle, hora: x.hora ? horaTxt(x.hora) : '', atrasado: x.fecha < h });
    const items = tipo === 'v' ? rec.filter(x => x.fecha === man).map(it) : tipo === 'm' ? rec.filter(x => x.fecha <= h).map(it)
      : t.filter(x => avanceTarea(x) < 1).map(x => ({ titulo: x.titulo, detalle: falta(x).slice(x.titulo.length + 2), hora: '', atrasado: x.fecha < h, pct: Math.floor(avanceTarea(x) * 100 + 1e-9) }));
    return { tipo, fecha: tipo === 'v' ? man : h, items, pct: promedio(t), otro: { nombre: p.usuarios[o].nombre, pct: avanceHoy(p, o) } };
  }

  return { empresa, totales, siguienteNum, reporte, resumen, enMs, id, copia, recordatorios, camposAvance, nuevoRecordatorio, aplicar, avisosEntre, horarios, horaTxt, hoy, aISO, deISO, sumaDias, faltan, lunes, mesSiguiente, igual, fusionar, lee, guarda, doc, cambiar, pendiente, conexion, conectar, desconectar, sincronizar, traerChat, mesChat, verificar, ponerClave, claveDePrueba, avanceTarea, avanceHoy, tareasDeHoy, tareasSemana, promedio, avanceProyecto, marcarPagado, pendientes, esDe, semilla,
    panel: () => doc('panel').local, estado: () => estado, escuchar: f => { alCambiar = f; } };
})();
if (typeof module !== 'undefined') module.exports = RF;
