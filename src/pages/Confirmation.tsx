import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle, Loader2, XCircle } from 'lucide-react';
import { api } from '../lib/api';
import { formatNaira } from '../lib/format';
import { useCart } from '../context/CartContext';

export function Confirmation() {
  const [params] = useSearchParams();
  const orderNumber = params.get('order') || '';
  const { clearCart } = useCart();
  const [status, setStatus] = useState<'loading' | 'paid' | 'pending' | 'failed'>('loading');
  const [total, setTotal] = useState<number | null>(null);

  useEffect(() => {
    if (!orderNumber) {
      setStatus('failed');
      return;
    }

    let attempts = 0;
    const maxAttempts = 12;

    const check = async () => {
      try {
        const res = await api.getOrderStatus(orderNumber);
        setTotal(res.total);
        if (res.paid) {
          setStatus('paid');
          clearCart();
          return true;
        }
        setStatus('pending');
        return false;
      } catch {
        setStatus('failed');
        return true;
      }
    };

    check();
    const id = setInterval(async () => {
      attempts += 1;
      const done = await check();
      if (done || attempts >= maxAttempts) clearInterval(id);
    }, 2500);

    return () => clearInterval(id);
  }, [orderNumber, clearCart]);

  if (status === 'loading') {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 md:py-28 text-center">
        <Loader2 size={40} className="mx-auto animate-spin text-[#6B7280] mb-6" />
        <h1 className="text-xl font-semibold tracking-tight mb-2">Confirming payment…</h1>
        <p className="text-sm text-[#6B7280]">Please wait while we verify your payment with Bachs.</p>
      </div>
    );
  }

  if (status === 'paid') {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 md:py-28 text-center">
        <CheckCircle size={48} strokeWidth={1.5} className="mx-auto text-green-600 mb-6" />
        <h1 className="text-2xl md:text-3xl font-semibold tracking-tight mb-3">Payment confirmed</h1>
        <p className="text-[#6B7280] mb-2">Thank you for your order.</p>
        <p className="text-sm mb-1">
          Reference: <span className="font-medium text-[#111111]">{orderNumber}</span>
        </p>
        {total !== null && (
          <p className="text-sm text-[#6B7280] mb-8">Amount paid: {formatNaira(total)}</p>
        )}
        <p className="text-sm text-[#6B7280] mb-10 leading-relaxed">
          A confirmation will be sent to your email. We only show this screen after Bachs confirms the payment.
        </p>
        <Link
          to="/shop"
          className="inline-block bg-[#111111] text-white text-sm font-medium tracking-wide px-8 py-3.5 hover:bg-[#C2410C] transition-colors"
        >
          Continue Shopping
        </Link>
      </div>
    );
  }

  if (status === 'pending') {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 md:py-28 text-center">
        <Loader2 size={40} className="mx-auto animate-spin text-[#C2410C] mb-6" />
        <h1 className="text-xl font-semibold tracking-tight mb-2">Payment pending</h1>
        <p className="text-sm text-[#6B7280] mb-2">
          Order <span className="font-medium text-[#111111]">{orderNumber}</span> is waiting for confirmation.
        </p>
        <p className="text-sm text-[#6B7280] mb-8">
          If you completed payment on Bachs, this page will update automatically. Do not close this window.
        </p>
        <Link to="/shop" className="text-sm underline text-[#6B7280]">Return to shop</Link>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto px-4 py-20 md:py-28 text-center">
      <XCircle size={48} strokeWidth={1.5} className="mx-auto text-red-500 mb-6" />
      <h1 className="text-xl font-semibold tracking-tight mb-3">Unable to confirm payment</h1>
      <p className="text-sm text-[#6B7280] mb-8">
        We could not verify this order. If money was deducted, contact support with your reference.
      </p>
      <Link to="/checkout" className="text-sm underline">Back to checkout</Link>
    </div>
  );
}
