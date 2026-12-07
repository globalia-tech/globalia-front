const ENDPOINT =
    'https://script.google.com/macros/s/AKfycbxduCLmtJXsyNmeZgu6uA27zBykzc9K7zDyP8nb1XFdQz1x2sIKzN4tJKHhSYmcS_OuFw/exec';

const TIMEOUT_MS = 30000;
const MENSAJE_ERROR =
    'No pudimos enviar tu mensaje. Inténtalo de nuevo o escríbenos por WhatsApp.';

export class ContactService {
    static async submitContactForm(formData) {
        // Honeypot: si un bot rellenó el campo oculto, se simula éxito sin enviar nada.
        if (formData.website) {
            return { success: true, message: 'Mensaje enviado correctamente' };
        }

        const payload = {
            Nombre: formData.nombre.trim(),
            Negocio: formData.negocio.trim(),
            Telefono: formData.codigoPais + formData.numeroTelefonico,
            Email: formData.email.trim(),
            TipoServicio: formData.tipoServicio,
            Motivo: formData.motivo.trim(),
            Website: ''
        };

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

        try {
            // text/plain evita el preflight CORS; Apps Script lee el JSON desde postData.
            // Sin 'no-cors' podemos leer la respuesta y saber si realmente se guardó.
            const response = await fetch(ENDPOINT, {
                method: 'POST',
                headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                body: JSON.stringify(payload),
                signal: controller.signal
            });

            if (!response.ok) {
                return { success: false, message: MENSAJE_ERROR };
            }

            const result = await response.json();
            if (result.status === 'success') {
                return { success: true, message: 'Mensaje enviado correctamente' };
            }
            return { success: false, message: result.message || MENSAJE_ERROR };
        } catch (error) {
            console.error('Error al enviar el formulario:', error);
            return { success: false, message: MENSAJE_ERROR };
        } finally {
            clearTimeout(timer);
        }
    }
}
