/* Plantilla de los correos de RF Panel. La usan la vista previa de la app y el envío automático. */
'use strict';
const RFCorreo = (() => {
  const URL_APP = 'https://andygu444.github.io/rf_panel/';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fecha = (s, o = { weekday: 'long', day: 'numeric', month: 'long' }) => { const [a, m, d] = s.split('-').map(Number), t = new Intl.DateTimeFormat('es-CR', o).format(new Date(a, m - 1, d)); return t.charAt(0).toUpperCase() + t.slice(1); };
  const plata = (n, m) => (m === 'USD' ? '$' : '₡') + new Intl.NumberFormat('es-CR', { maximumFractionDigits: 2, minimumFractionDigits: n % 1 ? 2 : 0 }).format(n).replace(/\u202f/g, '\u00a0');
  const dinero = o => Object.entries(o).map(([m, n]) => plata(n, m)).join(' y ') || '₡0';
  const F = "font-family:Montserrat,'Segoe UI',Helvetica,Arial,sans-serif;";

  // Barras de avance hechas con una tabla, para que se vean igual en Gmail, Outlook y Apple Mail.
  const COL = ['#4A3CFF', '#5B3AFA', '#6D38F5', '#7E36EF', '#9033E8', '#A630E0', '#BD42B6', '#D3548D', '#E96765', '#FF7A44'];
  const barras = pct => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>${COL.map((c, i) => `<td width="10%" height="12" bgcolor="${pct >= (i + 1) * 10 - 5 ? c : '#E4E2EE'}" style="height:12px;line-height:12px;font-size:1px;border-right:3px solid #ffffff">&nbsp;</td>`).join('')}</tr></table>`;

  function marco({ asunto, previo, saludo, titulo, cuerpo, boton, ir, logo }) {
    return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(asunto)}</title></head>
<body style="margin:0;padding:0;background:#EFEDF6;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(previo)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#EFEDF6"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:580px;background:#ffffff;border-radius:20px;overflow:hidden">
<tr><td align="center" bgcolor="#05060B" style="background:#05060B;padding:22px 24px 18px"><img src="${esc(logo)}" width="150" height="95" alt="RF Creative Studio" style="display:block;border:0;width:150px;height:95px;color:#ffffff;${F}font-size:18px"></td></tr>
<tr><td height="5" bgcolor="#651EF7" style="height:5px;line-height:5px;font-size:1px;background:#651EF7;background-image:linear-gradient(90deg,#4A3CFF,#A630E0,#FF7A44)">&nbsp;</td></tr>
<tr><td style="padding:30px 28px 8px;${F}color:#17152A">
<p style="margin:0 0 6px;font-size:15px;line-height:22px;color:#5D5975">${esc(saludo)}</p>
<h1 style="margin:0;font-size:24px;line-height:31px;font-weight:700;color:#17152A">${esc(titulo)}</h1></td></tr>
<tr><td style="padding:14px 28px 8px;${F}color:#17152A;font-size:15px;line-height:23px">${cuerpo}</td></tr>
<tr><td align="center" style="padding:20px 28px 32px"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="#651EF7" style="border-radius:999px;background:#651EF7"><a href="${URL_APP}${ir}" style="display:inline-block;padding:14px 30px;${F}font-size:15px;font-weight:700;color:#ffffff;text-decoration:none">${esc(boton)}</a></td></tr></table></td></tr>
<tr><td style="padding:18px 28px 24px;border-top:1px solid #E4E2EE;${F}font-size:12px;line-height:19px;color:#6B6783">Te llega porque pusiste este correo en tu perfil de RF Panel. Puedes elegir cuáles recibir en <a href="${URL_APP}#ajustes/avisos" style="color:#5514DB">Ajustes, Avisos</a>.<br>Hecho por <a href="https://rfcreativestudio.com/" style="color:#5514DB;font-weight:700;text-decoration:none">RF Creative Studio</a></td></tr>
</table></td></tr></table></body></html>`;
  }

  const fila = x => `<tr><td width="18" valign="top" style="padding:14px 0 13px"><div style="width:12px;height:12px;margin-top:5px;border-radius:3px;background:${x.atrasado ? '#D92C4E' : '#651EF7'};font-size:1px;line-height:12px">&nbsp;</div></td><td style="padding:12px 0;border-bottom:1px solid #EBE9F3;${F}"><div style="font-size:16px;line-height:22px;font-weight:600;color:#17152A">${esc(x.titulo)}</div>${x.detalle || x.atrasado ? `<div style="font-size:13px;line-height:19px;color:#6B6783">${[x.detalle && esc(x.detalle), x.atrasado && '<span style="color:#C21F40;font-weight:600">atrasado</span>'].filter(Boolean).join(', ')}</div>` : ''}</td><td align="right" valign="top" style="padding:14px 0;border-bottom:1px solid #EBE9F3;${F}font-size:13px;line-height:20px;font-weight:600;color:#5514DB;white-space:nowrap">${esc(x.pct !== undefined ? x.pct + ' %' : x.hora)}</td></tr>`;
  const lista = l => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${l.slice(0, 15).map(fila).join('')}</table>${l.length > 15 ? `<p style="margin:12px 0 0;color:#6B6783;font-size:14px">Y ${l.length - 15} más en la app.</p>` : ''}`;
  const avance = (n, pct) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 14px"><tr><td style="${F}font-size:14px;font-weight:600;padding-bottom:6px;color:#17152A">${esc(n)}</td><td align="right" style="${F}font-size:20px;font-weight:700;padding-bottom:6px;color:#5514DB">${pct} %</td></tr><tr><td colspan="2">${barras(pct)}</td></tr></table>`;
  const enTexto = l => l.map(x => `- ${x.titulo}${x.detalle ? ` (${x.detalle})` : ''}${x.hora ? `, ${x.hora}` : ''}${x.atrasado ? ', atrasado' : ''}`).join('\n');

  // r viene de RF.resumen()
  function diario(nombre, r, logo) {
    const n = r.items.length, f = fecha(r.fecha), uno = n === 1, saludo = `Hola, ${nombre}`;
    const T = {
      v: [uno ? `Mañana: ${r.items[0].titulo}` : `Mañana tienes ${n} pendientes`, uno ? 'Recuerda: mañana tienes un pendiente' : `Recuerda: mañana tienes ${n} pendientes`, 'Ver mis recordatorios', '#recordatorios'],
      m: [uno ? `Hoy: ${r.items[0].titulo}` : `Hoy tienes ${n} pendientes`, uno ? 'Hoy tienes un pendiente' : `Hoy tienes ${n} pendientes`, 'Empezar el día', '#recordatorios'],
      c: [`Llevas ${r.pct} % de tu jornada`, uno ? 'Te falta una tarea para terminar tu jornada' : `Te faltan ${n} tareas para terminar tu jornada`, 'Marcar mi avance', '#tareas']
    }[r.tipo];
    const av = r.tipo === 'c' ? avance('Tu avance de hoy', r.pct) + (r.otro.pct === null ? '' : avance('Avance de ' + r.otro.nombre, r.otro.pct)) : '';
    const html = marco({ asunto: T[0], previo: r.items.slice(0, 3).map(x => x.titulo).join(', '), saludo, titulo: T[1], cuerpo: `<p style="margin:0 0 14px;color:#6B6783;font-size:14px">${esc(f)}</p>${av}${lista(r.items)}`, boton: T[2], ir: T[3], logo });
    return { asunto: T[0], html, texto: `${saludo}\n\n${T[1]} (${f})\n${r.tipo === 'c' ? `Llevas ${r.pct} %.\n` : ''}\n${enTexto(r.items)}\n\nAbrir RF Panel: ${URL_APP}${T[3]}` };
  }

  // r viene de RF.reporte()
  function mensual(nombre, r, logo) {
    const mes = fecha(r.mes + '-01', { month: 'long', year: 'numeric' }), k = (t, v, c = '#17152A') => `<tr><td style="padding:11px 0;border-bottom:1px solid #EBE9F3;${F}font-size:14px;color:#5D5975">${t}</td><td align="right" style="padding:11px 0;border-bottom:1px solid #EBE9F3;${F}font-size:16px;font-weight:700;color:${c}">${esc(v)}</td></tr>`;
    const sub = t => `<h2 style="margin:26px 0 6px;font-size:16px;line-height:22px;font-weight:700;color:#17152A">${t}</h2>`, asunto = `Reporte de ${mes.toLowerCase()}`, eq = Object.values(r.equipo);
    const cuerpo = `${sub('Cobros').replace('26px', '0')}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${k('Recibido', dinero(r.recibido), '#0B7A57')}${k('Quedó por cobrar', dinero(r.pendiente), Object.keys(r.pendiente).length ? '#C21F40' : '#17152A')}</table>
${sub('Avance del equipo')}<div style="height:8px;line-height:8px;font-size:1px">&nbsp;</div>${eq.map(e => e.pct === null ? `<p style="margin:0 0 12px;font-size:14px;color:#6B6783">${esc(e.nombre)}: sin tareas con fecha este mes.</p>` : avance(`${e.nombre}: ${e.hechas} de ${e.total} ${e.total === 1 ? 'tarea' : 'tareas'}`, e.pct)).join('')}
${sub('El negocio')}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${k('Clientes nuevos', String(r.clientesNuevos.length))}${k('Cotizaciones hechas', String(r.cotizaciones.hechas))}${k('Cotizaciones aceptadas', r.cotizaciones.aceptadas ? `${r.cotizaciones.aceptadas} (${dinero(r.cotizaciones.total)})` : '0')}</table>`;
    return { asunto, html: marco({ asunto, previo: `Recibido: ${dinero(r.recibido)}. Por cobrar: ${dinero(r.pendiente)}.`, saludo: `Hola, ${nombre}`, titulo: `Así cerró ${mes.toLowerCase()}`, cuerpo, boton: 'Ver el reporte completo', ir: '#reportes', logo }),
      texto: `Hola, ${nombre}\n\n${asunto}\n\nRecibido: ${dinero(r.recibido)}\nQuedó por cobrar: ${dinero(r.pendiente)}\n${eq.map(e => `${e.nombre}: ${e.pct === null ? 'sin tareas' : `${e.pct} %, ${e.hechas} de ${e.total} tareas`}`).join('\n')}\nClientes nuevos: ${r.clientesNuevos.length}\nCotizaciones aceptadas: ${r.cotizaciones.aceptadas} de ${r.cotizaciones.hechas}\n\nAbrir RF Panel: ${URL_APP}#reportes` };
  }
  return { diario, mensual, plata, dinero, fecha };
})();
if (typeof module !== 'undefined') module.exports = RFCorreo;
