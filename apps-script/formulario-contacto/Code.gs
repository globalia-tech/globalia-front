/**
 * Backend del formulario de contacto de AegaTech (Google Apps Script).
 *
 * Se pega en el proyecto de Apps Script y se despliega como "Aplicación web"
 *   - Ejecutar como: yo
 *   - Quién tiene acceso: cualquier usuario
 *
 * Propiedades del script (Configuración del proyecto > Propiedades del script):
 *   NOTIFY_EMAIL  (opcional)  correo que recibe un aviso por cada contacto nuevo
 *   SHEET_ID      (opcional)  solo si el script NO está vinculado a la hoja
 */

var SHEET_NAME = 'Contactos';
var HEADERS = ['Fecha', 'Nombre', 'Negocio', 'Telefono', 'Email', 'TipoServicio', 'Motivo'];
var DEDUPE_SECONDS = 120; // ignora el mismo email+telefono reenviado dentro de este tiempo

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return json_({ status: 'error', message: 'Solicitud vacía' });
    }

    var data;
    try {
      data = JSON.parse(e.postData.contents);
    } catch (parseError) {
      return json_({ status: 'error', message: 'Formato inválido' });
    }

    // Honeypot: un bot rellenó el campo oculto. Se responde "ok" sin guardar.
    if (data.Website) {
      return json_({ status: 'success', message: 'Datos guardados' });
    }

    var clean = validate_(data);
    if (clean.error) {
      return json_({ status: 'error', message: clean.error });
    }

    // Anti-duplicados (doble clic, reintentos tras un timeout).
    var cache = CacheService.getScriptCache();
    var key = 'c_' + Utilities.base64EncodeWebSafe(
      Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, clean.email + '|' + clean.telefono)
    );
    if (cache.get(key)) {
      return json_({ status: 'success', message: 'Datos guardados' });
    }

    lock.waitLock(10000);
    appendRow_([new Date(), safe_(clean.nombre), safe_(clean.negocio), clean.telefono, safe_(clean.email), clean.tipoServicio, safe_(clean.motivo)]);
    cache.put(key, '1', DEDUPE_SECONDS);
    notify_(clean);

    return json_({ status: 'success', message: 'Datos guardados' });
  } catch (err) {
    console.error(err);
    return json_({ status: 'error', message: 'No se pudo guardar el mensaje' });
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}

function validate_(d) {
  var nombre = str_(d.Nombre, 100);
  var negocio = str_(d.Negocio, 100);
  var telefono = str_(d.Telefono, 25);
  var email = str_(d.Email, 254);
  var tipo = str_(d.TipoServicio, 40);
  var motivo = str_(d.Motivo, 2000);

  if (!nombre) return { error: 'El nombre es requerido' };
  if (!negocio) return { error: 'El nombre del negocio es requerido' };
  if (!/^\+\d{8,19}$/.test(telefono)) return { error: 'Teléfono inválido' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'Correo inválido' };
  if (!/^[a-z0-9-]{1,40}$/.test(tipo)) return { error: 'Tipo de servicio inválido' };
  if (!motivo) return { error: 'El motivo es requerido' };

  return { nombre: nombre, negocio: negocio, telefono: telefono, email: email, tipoServicio: tipo, motivo: motivo };
}

/**
 * Sheets evalúa como fórmula todo texto que empiece por = + - @ al escribir con setValues,
 * incluso si la celda tiene formato de texto. Un espacio inicial lo deja como texto plano.
 */
function safe_(value) {
  return /^[=+\-@]/.test(value) ? ' ' + value : value;
}

/** Convierte a texto, quita caracteres de control y recorta. */
function str_(value, max) {
  return String(value == null ? '' : value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, max);
}

function getSheet_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('SHEET_ID');
  var ss = id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
  }
  return sheet;
}

function appendRow_(values) {
  var sheet = getSheet_();
  var row = sheet.getLastRow() + 1;
  var range = sheet.getRange(row, 1, 1, values.length);
  // Formato texto en todas las columnas menos la fecha: evita que los teléfonos se
  // conviertan en número / notación científica. Las fórmulas se neutralizan con safe_().
  sheet.getRange(row, 2, 1, values.length - 1).setNumberFormat('@');
  range.setValues([values]);
  sheet.getRange(row, 1).setNumberFormat('yyyy-mm-dd hh:mm:ss');
}

function notify_(c) {
  var to = PropertiesService.getScriptProperties().getProperty('NOTIFY_EMAIL');
  if (!to) return;
  try {
    MailApp.sendEmail({
      to: to,
      replyTo: c.email,
      subject: 'Nuevo contacto web: ' + c.nombre.replace(/[\r\n]+/g, ' ').slice(0, 60),
      body: [
        'Nombre: ' + c.nombre,
        'Negocio: ' + c.negocio,
        'Teléfono: ' + c.telefono,
        'Email: ' + c.email,
        'Servicio: ' + c.tipoServicio,
        '',
        c.motivo
      ].join('\n')
    });
  } catch (mailError) {
    console.error(mailError); // un fallo de correo no debe impedir guardar el contacto
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** Prueba manual desde el editor: Ejecutar > probarGuardado. Crea una fila de PRUEBA. */
function probarGuardado() {
  var res = doPost({
    postData: {
      contents: JSON.stringify({
        Nombre: 'PRUEBA borrar',
        Negocio: 'Prueba SA',
        Telefono: '+541100000000',
        Email: 'prueba@example.com',
        TipoServicio: 'desarrollo-web',
        Motivo: '=1+1 (debe quedar como texto)',
        Website: ''
      })
    }
  });
  console.log(res.getContent());
}
