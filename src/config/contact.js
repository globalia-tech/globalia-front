// Fuente única de los datos de contacto de AegaTech.
// Para cambiar el número de WhatsApp (p. ej. al número institucional), editá solo WHATSAPP_NUMBER.

// Formato internacional, solo dígitos (sin "+", espacios ni guiones).
export const WHATSAPP_NUMBER = '5491124926505';

// Cómo se muestra el número en pantalla (header y footer). Actualizarlo junto con el de arriba.
export const WHATSAPP_DISPLAY = '+54 9 11 2492 6505';

/** Arma el enlace de WhatsApp; `message` es opcional y se codifica para URL. */
export const getWhatsAppUrl = (message) => {
  const base = `https://wa.me/${WHATSAPP_NUMBER}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
};

// Tema del calendario de Cal.com: 'light' | 'dark' | 'auto'.
// 'auto' no envía nada y Cal.com decide (según Appearance en su cuenta o el sistema del visitante).
// Se puede pisar por URL con ?theme=light|dark (cualquier otro valor se ignora).
export const CAL_THEME = 'light';
export const CAL_THEMES = ['light', 'dark', 'auto'];

// Correo de contacto público de AegaTech (header, footer y página de desarrollo web).
export const CONTACT_EMAIL = 'info@aega-tech.com';
