/* Configuración de DEPURAZAPA
 *
 * mail: correo que RECIBE los avisos (inscripciones de zapaterías, mensajes de
 *       contacto/soporte). Se envían mediante FormSubmit.co, un servicio gratuito
 *       sin cuenta: la primera vez, FormSubmit manda un correo de activación a
 *       esa dirección y hay que pulsar el enlace una sola vez.
 *
 * backend: 'local'     -> las fichas se guardan solo en el navegador de quien
 *                         las crea (el correo te avisa y TÚ las publicas, ver
 *                         js/shops-data.js).
 * backend: 'supabase'  -> base de datos compartida opcional (backend/LEEME-BACKEND.txt).
 */
window.DZ_CONFIG = {
  mail: { user: 'depurazapa', domain: 'gmail.com' },
  backend: 'local',
  supabase: { url: '', anonKey: '' }
};
