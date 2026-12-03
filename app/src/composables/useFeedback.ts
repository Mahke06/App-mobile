import { alertController, toastController } from '@ionic/vue';

type Couleur = 'danger' | 'success' | 'medium' | 'dark';

/** Retours courts (toast) et confirmations bloquantes (alert) au même endroit. */
export function useFeedback() {
  async function toast(message: string, color: Couleur = 'medium') {
    const element = await toastController.create({ message, duration: 2400, color, position: 'bottom' });
    await element.present();
  }

  async function confirmer(message: string, entete = 'Confirmer', action = 'Supprimer') {
    const element = await alertController.create({
      header: entete,
      message,
      buttons: [
        { text: 'Annuler', role: 'cancel' },
        { text: action, role: 'confirm', cssClass: 'mw-alert-danger' },
      ],
    });
    await element.present();
    const { role } = await element.onDidDismiss();
    return role === 'confirm';
  }

  return { toast, confirmer };
}
