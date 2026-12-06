// Los parámetros de la URL son texto no confiable: se limpian y acotan antes de usarlos.
// Nunca se renderizan como HTML; solo se muestran como texto de React y se pasan
// al calendario por query string (URLSearchParams los codifica).

const MAX_INSTITUCION = 120;
const MAX_EMAIL = 254;
const EMAIL_RE = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/;
// Caracteres de control y de formato (incluye direccionales y zero-width).
const INVISIBLES = /[\p{Cc}\p{Cf}]/gu;

const limpiar = (valor, max) =>
  String(valor ?? '')
    .replace(INVISIBLES, ' ')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);

export const sanitizeInstitucion = (valor) => limpiar(valor, MAX_INSTITUCION);

/** Devuelve el email limpio o '' si no tiene un formato razonable. */
export const sanitizeEmail = (valor) => {
  const email = limpiar(valor, MAX_EMAIL);
  return EMAIL_RE.test(email) ? email : '';
};
