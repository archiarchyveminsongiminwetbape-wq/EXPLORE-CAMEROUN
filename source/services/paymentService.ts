import { PAYMENT_CONFIG, PaymentData, PaymentResponse } from '@/config/payment';

class PaymentService {
  private apiBase = PAYMENT_CONFIG.API_BASE;

  async initiateLygosPayment(data: PaymentData): Promise<PaymentResponse> {
    try {
      const response = await fetch(`${this.apiBase}/api/pay/lygos/init`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...data,
          currency: data.currency || 'XAF',
          callback_url: PAYMENT_CONFIG.CALLBACK_URL,
          success_url: PAYMENT_CONFIG.SUCCESS_URL,
          cancel_url: PAYMENT_CONFIG.CANCEL_URL,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.ok) {
        throw new Error(result.error || 'Erreur lors de l\'initialisation du paiement');
      }

      const paymentUrl = typeof result.link === 'string' && result.link
        ? result.link
        : undefined;

      if (!paymentUrl) {
        throw new Error('Le prestataire n’a pas fourni de lien de paiement');
      }

      return {
        success: true,
        paymentUrl,
        tx_ref: result.tx_ref || result.order_id,
        message: result.message,
      };
    } catch (error) {
      console.error('Erreur initiation paiement:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Erreur inconnue',
      };
    }
  }

  async verifyPayment(txRef: string): Promise<unknown> {
    try {
      const response = await fetch(`${this.apiBase}/api/pay/lygos/verify?order_id=${encodeURIComponent(txRef)}`);
      const result = await response.json();

      if (!response.ok || !result.ok) {
        throw new Error(result.error || 'Erreur lors de la vérification');
      }

      return result.data;
    } catch (error) {
      console.error('Erreur vérification paiement:', error);
      throw error;
    }
  }

  redirectToPayment(paymentUrl: string): void {
    window.location.assign(paymentUrl);
  }
}

export const paymentService = new PaymentService();
