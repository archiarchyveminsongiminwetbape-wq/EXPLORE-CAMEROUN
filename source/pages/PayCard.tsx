import * as React from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import PaymentButton from '@/components/PaymentButton';
import { useI18n } from '@/crochets/utiliser-i18n';
import { useLocation } from 'react-router-dom';
import { getCheckoutPaymentState } from '@/lib/paymentCheckout';

export default function PayCard() {
  const { t } = useI18n();
  const { state } = useLocation();
  const checkoutPayment = getCheckoutPaymentState(state);
  const [amount, setAmount] = React.useState(() => checkoutPayment ? String(checkoutPayment.amountXaf) : '');
  const [email, setEmail] = React.useState(() => checkoutPayment?.email ?? '');
  const [paymentError, setPaymentError] = React.useState('');

  const parsedAmount = Number(amount);
  const isFormValid = emailValid(email) && Number.isFinite(parsedAmount) && parsedAmount >= 100;

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="container mx-auto px-4 py-8 flex-1">
        <div className="max-w-md mx-auto">
          <h1 className="text-2xl font-semibold mb-4">{t('pay_card_title')}</h1>
          <div className="mb-6">
            <img src="/assets/carte.jpeg" alt="" aria-hidden="true" className="h-16 w-auto object-contain" />
          </div>
          <p className="mb-5 text-sm text-gray-600">{t('pay_card_security_note')}</p>
          <form onSubmit={(event) => event.preventDefault()} className="space-y-4 max-w-md">
            <div>
              <label htmlFor="card-payment-email" className="block text-sm mb-1">{t('label_email')}</label>
              <input
                id="card-payment-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder={t('placeholder_email')}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label htmlFor="card-payment-amount" className="block text-sm mb-1">{t('label_amount_xaf')}</label>
              <input
                id="card-payment-amount"
                type="number"
                min="100"
                step="1"
                required
                readOnly={Boolean(checkoutPayment)}
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder="10000"
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <PaymentButton
              type="submit"
              amount={parsedAmount}
              currency="XAF"
              email={email}
              description="Paiement par carte bancaire"
              disabled={!isFormValid}
              onError={setPaymentError}
              className="w-full rounded-md bg-blue-600 px-4 py-3 font-medium text-white transition-colors hover:bg-blue-700"
            >
              {t('common_pay')}
            </PaymentButton>
          </form>
          {paymentError && <p role="alert" className="mt-4 text-sm text-red-700">{paymentError}</p>}
        </div>
      </main>
      <Footer />
    </div>
  );
}

function emailValid(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}
