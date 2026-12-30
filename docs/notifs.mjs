// Notifications du matin : l'abonnement de cet appareil et ses choix, envoyés à la base.
import { appeler } from './base.mjs';

// Publique par nature ; la clé privée qui va avec reste dans le coffre de la base.
const CLE_ENVOI = 'BAXoCBinDQ00QFExh3KaOrdJ91Qzh0TussZOWKvVE1nep6hzplxVxFRBXnXmo4CWgu1HjzxBlfvsJPWOAEeY0WE';

// L'édition est écrite à partir de 7 h : pas d'heure plus tôt que 7 h 30.
export const HEURES = ['07:30', '08:00', '08:30', '09:00', '09:30', '10:00', '11:00', '12:00'];
export const TYPES = ['infos', 'classement', 'recap'];
export const PAR_DEFAUT = { heure: '08:00', types: TYPES };

// Rend null pour des choix absents ou abîmés : les notifications sont alors coupées.
export function lireNotifs(n) {
  const types = Array.isArray(n?.types) ? TYPES.filter((x) => n.types.includes(x)) : [];
  return HEURES.includes(n?.heure) && types.length ? { heure: n.heure, types } : null;
}

export const possibles = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

const enOctets = (base64) => Uint8Array.from(atob(base64.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));

const abonnementActuel = async () => (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();

// Abonne l'appareil s'il ne l'est pas encore, puis enregistre ses choix.
export async function activer(jeton, { heure, types }, langue) {
  const { pushManager } = await navigator.serviceWorker.ready;
  const abonnement = (await pushManager.getSubscription()) ?? (await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: enOctets(CLE_ENVOI) }));
  const { endpoint, keys } = abonnement.toJSON();
  await appeler('regler_notifications', { p_jeton: jeton, p_endpoint: endpoint, p_p256dh: keys.p256dh, p_auth: keys.auth, p_heure: heure, p_types: types, p_langue: langue });
}

// L'appareil se désabonne d'abord : même sans réseau vers la base, plus rien n'arrive.
export async function couper(jeton) {
  const abonnement = await abonnementActuel();
  if (!abonnement) return;
  const { endpoint } = abonnement;
  await abonnement.unsubscribe();
  if (jeton) await appeler('couper_notifications', { p_jeton: jeton, p_endpoint: endpoint }).catch((erreur) => console.warn('Base injoignable', erreur));
}
