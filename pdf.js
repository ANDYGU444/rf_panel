/* Cotizaciones, recibos y reportes en PDF, tamaño carta. La biblioteca se carga solo cuando hace falta. */
'use strict';
const RFPdf = (() => {
  const { plata, dinero, fecha } = RFCorreo, fL = s => fecha(s, { day: 'numeric', month: 'long', year: 'numeric' });
  const script = src => new Promise((ok, mal) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); mal(new Error('No se pudo cargar ' + src)); }; document.head.append(s); });
  let listo = null;
  const cargar = () => listo || (listo = Promise.all([script('pdf/jspdf.umd.min.js'), script('pdf/recursos.js')]).catch(e => { listo = null; throw e; }));
  const W = 612, H = 792, M = 48, TINTA = '#17152A', SUAVE = '#5D5975', LINEA = '#DDDAE8', VIO = '#5514DB';

  async function nuevo(titulo, num, sub, emp) {
    await cargar();
    const d = new window.jspdf.jsPDF({ unit: 'pt', format: 'letter', compress: true }), R = window.RFRecursos;
    for (const e of ['normal', 'bold']) { d.addFileToVFS(e + '.ttf', R[e]); d.addFont(e + '.ttf', 'M', e); }
    d.setProperties({ title: `${titulo} ${num}`.trim(), author: emp.nombre, creator: 'RF Panel' });
    let y = 0;
    const t = (s, x, yy, { tam = 10, b, c = TINTA, al = 'left', ancho } = {}) => { d.setFont('M', b ? 'bold' : 'normal'); d.setFontSize(tam); d.setTextColor(c); const l = ancho ? d.splitTextToSize(String(s), ancho) : [String(s)]; d.text(l, x, yy, { align: al, lineHeightFactor: 1.35 }); return l.length * tam * 1.35; };
    const alto = (s, tam, ancho, b) => { d.setFont('M', b ? 'bold' : 'normal'); d.setFontSize(tam); return d.splitTextToSize(String(s), ancho).length * tam * 1.35; };
    // Encabezado: banda oscura, logo de fuego y barras inclinadas
    d.setFillColor('#05060B'); d.rect(0, 0, W, 104, 'F'); d.addImage(R.logo, 'JPEG', M - 14, 10, 133, 84);
    t(titulo, W - M, 48, { tam: 24, b: 1, c: '#FFFFFF', al: 'right' }); t(num, W - M, 68, { tam: 11, c: '#D9CFFF', al: 'right' }); t(sub, W - M, 84, { tam: 9.5, c: '#B9B6C8', al: 'right' });
    const P = [[74, 60, 255], [166, 48, 224], [255, 122, 68]], n = 36, a = (W + 10) / n;
    for (let i = 0; i < n; i++) { const x = i / (n - 1), k = x < .55 ? 0 : 1, u = k ? (x - .55) / .45 : x / .55; d.setFillColor(...P[k].map((v, j) => Math.round(v + (P[k + 1][j] - v) * u))); const x0 = i * a - 6; d.lines([[a - 3, 0], [-3, 7], [-(a - 3), 0]], x0 + 3, 104, [1, 1], 'F', true); }
    y = 146;
    const o = {
      d, t, alto, get y() { return y; }, set y(v) { y = v; },
      cabe(h) { if (y + h > H - 86) { d.addPage(); y = 60; return true; } return false; },
      sub(s) { o.cabe(60); y += 12; t(s, M, y, { tam: 12.5, b: 1 }); y += 10; },
      // columnas: [título, ancho, alineación]
      tabla(cols, filas) {
        const cab = () => { d.setFillColor('#F1EEFB'); d.rect(M, y, W - 2 * M, 22, 'F'); let x = M; for (const [s, w, al] of cols) { t(s, al === 'right' ? x + w - 8 : x + 8, y + 14.5, { tam: 8.5, b: 1, c: VIO, al: al || 'left' }); x += w; } y += 22; };
        o.cabe(70); cab();
        for (const f of filas) {
          const h = Math.max(...f.map((s, i) => alto(s, 9.5, cols[i][1] - 16))) + 13;
          if (o.cabe(h)) cab();
          let x = M; f.forEach((s, i) => { const [, w, al] = cols[i]; t(s, al === 'right' ? x + w - 8 : x + 8, y + 15, { tam: 9.5, al: al || 'left', ancho: w - 16 }); x += w; });
          y += h; d.setDrawColor(LINEA); d.setLineWidth(.6); d.line(M, y, W - M, y);
        }
        y += 14;
      },
      parrafo(tit, s) { if (!s) return; const ls = d.setFont('M', 'normal').setFontSize(9.5).splitTextToSize(s, W - 2 * M); o.cabe(40); t(tit, M, y, { tam: 9.5, b: 1, c: VIO }); y += 15; for (const l of ls) { o.cabe(14); t(l, M, y, { tam: 9.5, c: SUAVE }); y += 13; } y += 10; },
      dato(k, v, c) { o.cabe(26); t(k, M, y + 14, { tam: 10, c: SUAVE }); t(v, W - M, y + 14, { tam: 11.5, b: 1, c: c || TINTA, al: 'right' }); y += 24; d.setDrawColor(LINEA); d.setLineWidth(.6); d.line(M, y, W - M, y); },
      fin(legal) {
        const n = d.getNumberOfPages();
        for (let i = 1; i <= n; i++) {
          d.setPage(i); d.setDrawColor(LINEA); d.setLineWidth(.6); d.line(M, H - 58, W - M, H - 58);
          t([emp.nombre, emp.telefono, emp.correo, emp.web].filter(Boolean).join('   '), M, H - 42, { tam: 8.5, c: SUAVE }); t(`Página ${i} de ${n}`, W - M, H - 42, { tam: 8.5, c: SUAVE, al: 'right' });
          if (legal) t('Este documento no sustituye la factura electrónica.', M, H - 28, { tam: 7.5, c: '#77738F' });
        }
        return d.output('blob');
      }
    };
    return o;
  }

  function partes(o, emp, cl) {
    const a = 248, y0 = o.y, col = (x, tit, l) => { let y = y0; o.t(tit, x, y, { tam: 9, b: 1, c: VIO }); y += 17; l.filter(Boolean).forEach((s, i) => { y += o.t(s, x, y, i ? { tam: 9.5, c: SUAVE, ancho: a } : { tam: 12, b: 1, ancho: a }) + 1; }); return y; };
    o.y = Math.max(col(M, 'Para', [cl.nombre || 'Cliente', cl.contacto, cl.wa, cl.correo]), col(M + 268, 'De', [emp.nombre, emp.cedula && 'Cédula: ' + emp.cedula, emp.telefono, emp.correo, emp.direccion])) + 14;
  }

  async function cotizacion(p, q) {
    const emp = RF.empresa(p), T = RF.totales(q), $ = n => plata(n, q.moneda), o = await nuevo('Cotización', q.num, fL(q.fecha), emp);
    partes(o, emp, p.clientes[q.cliente] || {});
    if (q.vence) { o.t(`Válida hasta el ${fL(q.vence).toLowerCase()}.`, M, o.y, { tam: 9.5, c: SUAVE }); o.y += 16; }
    o.tabla([['Descripción', 276], ['Cantidad', 60, 'right'], ['Precio', 90, 'right'], ['Total', 90, 'right']], Object.values(q.lineas).sort((a, b) => a.n - b.n).map(l => [l.d, String(l.c), $(l.p), $(RF.totales({ lineas: { l } }).sub)]));
    const f = [['Subtotal', $(T.sub)], T.desc && [`Descuento (${q.desc} %)`, '-' + $(T.desc)], T.iva && [`IVA (${q.iva} %)`, $(T.iva)]].filter(Boolean);
    o.cabe(f.length * 18 + 50);
    if (f.length > 1) for (const [k, v] of f) { o.t(k, W - M - 210, o.y + 4, { c: SUAVE }); o.t(v, W - M - 12, o.y + 4, { al: 'right' }); o.y += 18; }
    o.d.setFillColor('#651EF7'); o.d.roundedRect(W - M - 224, o.y - 4, 224, 34, 10, 10, 'F'); o.t('Total', W - M - 210, o.y + 18, { tam: 12, b: 1, c: '#FFFFFF' }); o.t($(T.total), W - M - 12, o.y + 18, { tam: 14, b: 1, c: '#FFFFFF', al: 'right' }); o.y += 56;
    o.parrafo('Notas', q.notas); o.parrafo('Condiciones', q.condiciones); o.parrafo('Forma de pago', emp.pago);
    return o.fin(true);
  }

  async function recibo(p, c) {
    const emp = RF.empresa(p), o = await nuevo('Recibo de pago', c.recibo, fL(c.pagado), emp);
    partes(o, emp, p.clientes[c.cliente] || {});
    o.d.setFillColor('#F1EEFB'); o.d.roundedRect(M, o.y, W - 2 * M, 76, 14, 14, 'F'); o.t('Recibimos', M + 20, o.y + 26, { tam: 10, c: SUAVE }); o.t(plata(c.monto, c.moneda), M + 20, o.y + 55, { tam: 25, b: 1, c: VIO }); o.t('Pagado', W - M - 20, o.y + 46, { tam: 14, b: 1, c: '#0B7A57', al: 'right' }); o.y += 100;
    o.tabla([['Detalle', 150], ['', 366]], [['Concepto', c.concepto], ['Fecha de pago', fL(c.pagado)], ['Correspondiente a', c.repite === 'mensual' ? fecha(c.fecha, { month: 'long', year: 'numeric' }) : fL(c.fecha)], c.metodo && ['Forma de pago', c.metodo], c.notas && ['Notas', c.notas]].filter(Boolean));
    o.y += 14; o.parrafo('Gracias por su pago', 'Conserve este recibo como comprobante. Si tiene alguna consulta, escríbanos y con gusto le ayudamos.');
    return o.fin(true);
  }

  async function reporte(p, mes) {
    const emp = RF.empresa(p), r = RF.reporte(p, mes), nm = fecha(mes + '-01', { month: 'long', year: 'numeric' }), o = await nuevo('Reporte mensual', nm, 'Generado el ' + fL(RF.hoy()).toLowerCase(), emp);
    o.y -= 14; o.sub('Cobros'); o.dato('Recibido', dinero(r.recibido), '#0B7A57'); o.dato('Por cobrar de este mes', dinero(r.pendiente)); o.dato('De eso, ya vencido', dinero(r.vencido), Object.keys(r.vencido).length ? '#C21F40' : ''); o.y += 12;
    if (r.recibidos.length) { o.sub('Pagos recibidos'); o.tabla([['Fecha', 90], ['Cliente', 156], ['Concepto', 170], ['Monto', 100, 'right']], r.recibidos.map(c => [fecha(c.pagado, { day: 'numeric', month: 'short' }), c.nombre, c.concepto, plata(c.monto, c.moneda)])); }
    if (r.pendientes.length) { o.sub('Pendientes de pago'); o.tabla([['Fecha', 90], ['Cliente', 156], ['Concepto', 170], ['Monto', 100, 'right']], r.pendientes.map(c => [fecha(c.fecha, { day: 'numeric', month: 'short' }), c.nombre, c.concepto, plata(c.monto, c.moneda)])); }
    o.sub('Avance del equipo'); o.tabla([['Persona', 216], ['Tareas del mes', 110, 'right'], ['Terminadas', 100, 'right'], ['Avance', 90, 'right']], Object.values(r.equipo).map(e => [e.nombre, String(e.total), String(e.hechas), e.pct === null ? 'Sin tareas' : e.pct + ' %']));
    if (r.proyectos.length) { o.sub('Proyectos con entrega este mes'); o.tabla([['Proyecto', 230], ['Cliente', 176], ['Estado', 110]], r.proyectos.map(x => [x.nombre, x.cliente, x.estado])); }
    o.sub('El negocio'); o.dato('Clientes nuevos', r.clientesNuevos.join(', ').length < 60 && r.clientesNuevos.length ? r.clientesNuevos.join(', ') : String(r.clientesNuevos.length)); o.dato('Cotizaciones hechas', String(r.cotizaciones.hechas)); o.dato('Cotizaciones aceptadas', r.cotizaciones.aceptadas ? `${r.cotizaciones.aceptadas} (${dinero(r.cotizaciones.total)})` : '0');
    return o.fin(false);
  }
  return { cotizacion, recibo, reporte };
})();
