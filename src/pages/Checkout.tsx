import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { api } from '../lib/api';
import { formatNaira } from '../lib/format';
import { DELIVERY_FEE } from '../lib/shipping';
import { ArrowLeft, Lock } from 'lucide-react';

export function Checkout() {
  const { items, subtotal } = useCart();
  const [params] = useSearchParams();
  const cancelled = params.get('cancelled') === '1';

  const [form, setForm] = useState({
    email: '',
    firstName: '',
    lastName: '',
    address: '',
    city: '',
    state: '',
    phone: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const shipping = DELIVERY_FEE;
  const total = subtotal + shipping;

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.createCheckout({
        email: form.email,
        name: `${form.firstName} ${form.lastName}`.trim(),
        phone: form.phone,
        address: {
          line1: form.address,
          city: form.city,
          state: form.state,
        },
        items: items.map((i) => ({
          productId: i.productId,
          name: i.name,
          size: i.size,
          color: i.color,
          quantity: i.quantity,
          price: i.price,
        })),
      });

      if (!res.checkoutUrl) {
        throw new Error('Payment session could not be created. Check Bachs API key.');
      }

      // Redirect to Bachs hosted checkout — success only after webhook confirms
      window.location.href = res.checkoutUrl;
    } catch (err: any) {
      setError(err.message || 'Unable to start payment');
      setLoading(false);
    }
  };

  if (items.length === 0 && !cancelled) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-semibold mb-4">Your cart is empty</h1>
        <Link to="/shop" className="text-sm underline">Continue shopping</Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      <Link to="/shop" className="inline-flex items-center gap-1 text-sm text-[#6B7280] hover:text-[#111111] mb-8">
        <ArrowLeft size={14} /> Continue shopping
      </Link>

      <h1 className="text-2xl md:text-3xl font-semibold tracking-tight mb-2">Checkout</h1>
      <p className="text-sm text-[#6B7280] mb-8 flex items-center gap-1.5">
        <Lock size={14} /> Secure payment powered by Bachs · Naira (₦)
      </p>

      {cancelled && (
        <div className="mb-6 p-4 bg-amber-50 text-amber-900 text-sm border border-amber-200">
          Payment was cancelled. You can try again when ready.
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid lg:grid-cols-5 gap-10">
        <div className="lg:col-span-3 space-y-8">
          <section>
            <h2 className="text-sm font-semibold tracking-widest uppercase mb-4">Contact</h2>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="Email"
              required
              className="w-full border border-[#E5E7EB] px-4 py-3 text-sm focus:outline-none focus:border-[#111111]"
            />
          </section>

          <section>
            <h2 className="text-sm font-semibold tracking-widest uppercase mb-4">Shipping Address</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              <input name="firstName" value={form.firstName} onChange={handleChange} placeholder="First name" required className="border border-[#E5E7EB] px-4 py-3 text-sm focus:outline-none focus:border-[#111111]" />
              <input name="lastName" value={form.lastName} onChange={handleChange} placeholder="Last name" required className="border border-[#E5E7EB] px-4 py-3 text-sm focus:outline-none focus:border-[#111111]" />
              <input name="address" value={form.address} onChange={handleChange} placeholder="Street address" required className="sm:col-span-2 border border-[#E5E7EB] px-4 py-3 text-sm focus:outline-none focus:border-[#111111]" />
              <input name="city" value={form.city} onChange={handleChange} placeholder="City" required className="border border-[#E5E7EB] px-4 py-3 text-sm focus:outline-none focus:border-[#111111]" />
              <input name="state" value={form.state} onChange={handleChange} placeholder="State" required className="border border-[#E5E7EB] px-4 py-3 text-sm focus:outline-none focus:border-[#111111]" />
              <input name="phone" value={form.phone} onChange={handleChange} placeholder="Phone" required className="sm:col-span-2 border border-[#E5E7EB] px-4 py-3 text-sm focus:outline-none focus:border-[#111111]" />
            </div>
          </section>

          <section>
            <h2 className="text-sm font-semibold tracking-widest uppercase mb-4">Delivery</h2>
            <div className="flex items-center justify-between border border-[#111111] p-4">
              <div>
                <p className="text-sm font-medium">Nationwide delivery</p>
                <p className="text-xs text-[#6B7280]">Flat delivery fee for all states</p>
              </div>
              <span className="text-sm">{formatNaira(DELIVERY_FEE)}</span>
            </div>
          </section>

          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>

        <div className="lg:col-span-2">
          <div className="border border-[#E5E7EB] p-6 sticky top-28">
            <h2 className="text-sm font-semibold tracking-widest uppercase mb-4">Order Summary</h2>
            <ul className="space-y-4 mb-6 max-h-64 overflow-y-auto">
              {items.map((item) => (
                <li key={`${item.productId}-${item.size}-${item.color}`} className="flex gap-3">
                  <div className="w-14 h-16 bg-[#F5F5F5] overflow-hidden flex-shrink-0">
                    <img src={item.image} alt="" className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0 text-sm">
                    <p className="font-medium truncate">{item.name}</p>
                    <p className="text-xs text-[#6B7280]">{item.color} / {item.size} × {item.quantity}</p>
                    <p className="mt-0.5">{formatNaira(item.price * item.quantity)}</p>
                  </div>
                </li>
              ))}
            </ul>
            <div className="space-y-2 text-sm border-t border-[#E5E7EB] pt-4">
              <div className="flex justify-between"><span className="text-[#6B7280]">Subtotal</span><span>{formatNaira(subtotal)}</span></div>
              <div className="flex justify-between"><span className="text-[#6B7280]">Shipping</span><span>{formatNaira(shipping)}</span></div>
              <div className="flex justify-between font-medium text-base pt-2 border-t border-[#E5E7EB]">
                <span>Total</span><span>{formatNaira(total)}</span>
              </div>
            </div>
            <button
              type="submit"
              disabled={loading || items.length === 0}
              className="mt-6 w-full bg-[#111111] text-white py-3.5 text-sm font-medium tracking-wide hover:bg-[#C2410C] transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
            >
              <Lock size={14} />
              {loading ? 'Redirecting to secure payment…' : `Pay ${formatNaira(total)}`}
            </button>
            <p className="mt-3 text-[11px] text-[#6B7280] text-center">
              You will be redirected to Bachs to complete payment. Success is confirmed only after payment clears.
            </p>
          </div>
        </div>
      </form>
    </div>
  );
}
