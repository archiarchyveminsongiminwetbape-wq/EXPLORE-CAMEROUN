import * as React from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Pied de page';
import { useCart } from '@/crochets/utiliser-panier';
import { useCurrency } from '@/crochets/utiliser-devise';
import { useI18n } from '@/crochets/utiliser-i18n';
import { Button } from '@/components/interface utilisateur/button';
import { Input } from '@/components/interface utilisateur/input';
import { useNavigate } from 'react-router-dom';
import { formatAmount } from '@/lib/currency';

type PaymentMethod = 'mtn' | 'orange' | 'card';

export default function Checkout() {
  const { items, totalXaf, totalFormatted } = useCart();
  const { currency, setCurrency } = useCurrency();
  const { t } = useI18n();
  const [method, setMethod] = React.useState<PaymentMethod>('mtn');
  const [email, setEmail] = React.useState('');
  const [zone, setZone] = React.useState('CM'); // code pays par défaut Cameroun
  const navigate = useNavigate();

  // Ajout de la gestion devise dynamique
  React.useEffect(() => {
    if (zone === 'CM' || zone === 'AF') {
      setCurrency('XAF');
    } else if (zone === 'EU') {
      setCurrency('EUR');
    } else if (zone === 'US') {
      setCurrency('USD');
    }
  }, [zone, setCurrency]);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0 || !Number.isFinite(totalXaf) || totalXaf <= 0) return;
    const target = method === 'mtn' ? '/pay/mtn' : method === 'orange' ? '/pay/orange' : '/pay/card';
    navigate(target, { state: { amountXaf: totalXaf, email: email.trim() } });
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="container mx-auto px-4 py-8 flex-1">
        <div className="mb-4">
          <label htmlFor="checkout-zone" className="block mb-1">{t('checkout_origin_label')}</label>
          <select id="checkout-zone" className="border rounded p-2" value={zone} onChange={e => setZone(e.target.value)}>
            <option value="CM">🇨🇲 {t('zone_cameroon')}</option>
            <option value="AF">🌍 {t('zone_other_africa')}</option>
            <option value="EU">🇪🇺 {t('zone_europe')}</option>
            <option value="US">🇺🇸 {t('zone_us_canada')}</option>
          </select>
        </div>
        <h1 className="text-2xl font-semibold mb-4">{t('checkout_payment_title')}</h1>
        {items.length === 0 ? (
          <section className="rounded-lg border bg-white p-6 text-center">
            <p className="mb-4">{t('checkout_empty_cart')}</p>
            <Button type="button" onClick={() => navigate('/destinations')}>
              {t('cta_explore')}
            </Button>
          </section>
        ) : (
        <div className="grid md:grid-cols-2 gap-8">
          <section>
            <h2 className="text-lg font-medium mb-2">{t('checkout_recap')}</h2>
            <ul className="divide-y border rounded-md">
              {items.map((i) => (
                <li key={i.id} className="p-3 flex justify-between">
                  <span>
                    {i.title} × {i.quantity}
                  </span>
                  <span className="font-medium">{formatAmount(i.priceXaf * i.quantity, currency)}</span>
                </li>
              ))}
            </ul>
            <div className="text-right mt-3 text-xl font-bold">{t('checkout_total')}: {totalFormatted(currency)}</div>
            <p className="mt-2 text-sm text-gray-600">{t('checkout_payment_xaf')}</p>
            {totalXaf < 100 && (
              <p role="alert" className="mt-2 text-sm text-red-700">{t('checkout_minimum_amount')}</p>
            )}
            <p className="text-sm text-gray-500 mt-2">{t('checkout_contact')}: 657029080 | minsongipaul@icloud.com</p>
          </section>
          <section>
            <h2 className="text-lg font-medium mb-2">{t('checkout_details_title')}</h2>
            <form onSubmit={onSubmit} className="space-y-4">
              <div>
                <label className="block text-sm mb-1">{t('checkout_email_confirmation')}</label>
                <Input id="checkout-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t('placeholder_email')} autoComplete="email" />
              </div>
              <div>
                <label className="block text-sm mb-2">{t('checkout_pay_method')}</label>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3">
                  <button type="button" aria-pressed={method === 'mtn'} onClick={() => setMethod('mtn')} className={`border rounded p-3 flex items-center gap-3 text-left hover:shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-500 sm:flex-col sm:text-center ${method==='mtn' ? 'ring-2 ring-yellow-500' : ''}`}>
                    <img src="/assets/mtn.svg" alt="MTN Mobile Money" className="w-10 h-10" />
                    <span className="text-xs mt-2 text-center">{t('pay_mtn')}</span>
                  </button>
                  <button type="button" aria-pressed={method === 'orange'} onClick={() => setMethod('orange')} className={`border rounded p-3 flex items-center gap-3 text-left hover:shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 sm:flex-col sm:text-center ${method==='orange' ? 'ring-2 ring-orange-500' : ''}`}>
                    <img src="/assets/orange.svg" alt="Orange Money" className="w-10 h-10" />
                    <span className="text-xs mt-2 text-center">{t('pay_orange')}</span>
                  </button>
                  <button type="button" aria-pressed={method === 'card'} onClick={() => setMethod('card')} className={`border rounded p-3 flex items-center gap-3 text-left hover:shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 sm:flex-col sm:text-center ${method==='card' ? 'ring-2 ring-blue-600' : ''}`}>
                    <img src="/assets/card.svg" alt="Carte bancaire" className="w-10 h-10" />
                    <span className="text-xs mt-2 text-center">{t('pay_card')}</span>
                  </button>
                </div>
              </div>
              <Button type="submit" className="bg-green-600 hover:bg-green-700" disabled={!email.trim() || !Number.isFinite(totalXaf) || totalXaf < 100}>
                {t('common_pay')}
              </Button>
            </form>
          </section>
        </div>
        )}
      </main>
      <Footer />
    </div>
  );
}



