/**
 * MIS CUENTAS · Respaldo en Google Sheets
 * Pega este código en Extensiones > Apps Script de tu hoja de cálculo,
 * (opcional) pon una CLAVE y publícalo como "Aplicación web"
 * (Ejecutar como: yo · Quién tiene acceso: cualquier usuario).
 */
const CLAVE = '';             // vacía = sin clave (la URL secreta protege los datos)
const TROZO = 45000;          // Sheets admite ~50.000 caracteres por celda
const COPIAS = 7;             // copias diarias que se conservan

function doGet(e) {
  const p = e.parameter || {};
  if (CLAVE && p.clave !== CLAVE) return salida({ ok: false, error: 'Clave incorrecta' });
  if (p.accion === 'copias') {
    const h = hoja('Copias'), n = h.getLastRow();
    const filas = n > 1 ? h.getRange(2, 1, n - 1, h.getLastColumn()).getValues() : [];
    return salida({ ok: true, copias: filas.map(f => ({ fecha: texto(f[0]), estado: unir(f.slice(1)) })) });
  }
  const h = hoja('Datos'), n = h.getLastRow();
  const estado = n > 1 ? unir(h.getRange(2, 1, n - 1, 1).getValues().map(r => r[0])) : null;
  return salida({ ok: true, estado: estado });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const body = JSON.parse(e.postData.contents);
    if (CLAVE && body.clave !== CLAVE) return salida({ ok: false, error: 'Clave incorrecta' });
    const estado = body.estado;
    if (!estado || typeof estado.data !== 'object') return salida({ ok: false, error: 'Datos inválidos' });
    const json = JSON.stringify(estado);
    const hoy = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');

    // 1) copia del día (estado anterior, la primera vez que se guarda cada día)
    const hd = hoja('Datos'), n = hd.getLastRow();
    const previo = n > 1 ? hd.getRange(2, 1, n - 1, 1).getValues().map(r => r[0]).join('') : '';
    const hc = hoja('Copias', ['Fecha', 'Datos']);
    const ultima = hc.getLastRow() > 1 ? texto(hc.getRange(2, 1).getValue()) : '';
    if (previo && ultima !== hoy) {
      hc.insertRowBefore(2);
      const partes = partir(previo);
      hc.getRange(2, 1, 1, partes.length + 1).setValues([[hoy].concat(partes)]);
      if (hc.getLastRow() > COPIAS + 1) hc.deleteRows(COPIAS + 2, hc.getLastRow() - COPIAS - 1);
    }

    // 2) datos completos
    hd.clear();
    hd.getRange(1, 1).setValue('Respaldo completo (no editar) · ' + new Date());
    const partes = partir(json);
    hd.getRange(2, 1, partes.length, 1).setValues(partes.map(x => [x]));

    // 3) tablas legibles
    const ing = [], eg = [], res = [];
    Object.keys(estado.data).sort().forEach(mes => {
      const m = estado.data[mes] || {};
      let ti = 0, te = 0;
      Object.keys(m.ingresos || {}).sort((a, b) => a - b).forEach(d => {
        const v = m.ingresos[d], val = typeof v === 'object' && v ? Number(v.v) || 0 : Number(v) || 0;
        ti += val; ing.push([mes, Number(d), val, typeof v === 'object' && v ? v.n || '' : '']);
      });
      (m.egresos || []).forEach(x => { const val = Number(x.valor) || 0; te += val; eg.push([mes, x.dia || '', x.desc || '', val]); });
      res.push([mes, ti, te, ti - te]);
    });
    tabla('Resumen', ['Mes', 'Ingresos', 'Egresos', 'Balance'], res, [2, 3, 4]);
    tabla('Ingresos', ['Mes', 'Día', 'Valor', 'Nota'], ing, [3]);
    tabla('Egresos', ['Mes', 'Día', 'Descripción', 'Valor'], eg, [4]);
    return salida({ ok: true, guardado: new Date().toISOString() });
  } catch (err) {
    return salida({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function hoja(nombre, encabezado) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let h = ss.getSheetByName(nombre);
  if (!h) { h = ss.insertSheet(nombre); if (encabezado) h.getRange(1, 1, 1, encabezado.length).setValues([encabezado]).setFontWeight('bold'); }
  return h;
}
function tabla(nombre, cab, filas, colsDinero) {
  const h = hoja(nombre);
  h.clear();
  h.getRange(1, 1, 1, cab.length).setValues([cab]).setFontWeight('bold').setBackground('#0077b6').setFontColor('#ffffff');
  if (filas.length) {
    h.getRange(2, 1, filas.length, cab.length).setValues(filas);
    colsDinero.forEach(c => h.getRange(2, c, filas.length, 1).setNumberFormat('$#,##0'));
  }
  h.setFrozenRows(1);
}
function partir(s) { const r = []; for (let i = 0; i < s.length; i += TROZO) r.push(s.slice(i, i + TROZO)); return r.length ? r : ['']; }
function unir(arr) { const s = arr.filter(String).join(''); try { return s ? JSON.parse(s) : null; } catch (e) { return null; } }
function texto(v) { return v instanceof Date ? Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd') : String(v); }
function salida(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
