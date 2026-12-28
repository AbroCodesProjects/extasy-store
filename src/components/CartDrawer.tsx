import { X, Minus, Plus, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { formatNaira } from '../lib/format';
import { DELIVERY_FEE } from '../lib/shipping';

export function CartDrawer() {
  const { items, isOpen, closeCart, updateQuantity, removeItem, subtotal, itemCount } = useCart();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={closeCart} />
      <div className="absolute right-0 top-0 bottom-0 w-full max-w-md bg-white shadow-2xl flex flex-col animate-[slideIn_0.3s_ease-out]">
        <style>{`
          @keyframes slideIn {
            from { transform: translateX(100%); }
            to { transform: translateX(0); }
          }
        `}</style>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E5E7EB]">
          <h2 className="text-sm font-semibold tracking-widest uppercase">
            Cart ({itemCount})
          </h2>
          <button onClick={closeCart} className="p-1.5 hover:bg-[#F5F5F5] rounded" aria-label="Close cart">
            <X size={20} strokeWidth={1.5} />
          </button>
        </div>

        {/* Delivery fee */}
        <div className="px-5 py-3 border-b border-[#E5E7EB] bg-[#FAFAFA]">
          <p className="text-xs text-[#6B7280]">Nationwide delivery: <span className="font-medium text-[#111111]">{formatNaira(DELIVERY_FEE)}</span></p>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center py-12">
              <p className="text-[#6B7280] mb-4">Your cart is empty</p>
              <button
                onClick={closeCart}
                className="text-sm font-medium underline underline-offset-4 hover:text-[#C2410C]"
              >
                Continue shopping
              </button>
            </div>
          ) : (
            <ul className="space-y-5">
              {items.map((item) => (
                <li key={`${item.productId}-${item.size}-${item.color}`} className="flex gap-4">
                  <div className="w-20 h-24 bg-[#F5F5F5] rounded overflow-hidden flex-shrink-0">
                    <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between gap-2">
                      <h3 className="text-sm font-medium truncate">{item.name}</h3>
                      <button
                        onClick={() => removeItem(item.productId, item.size, item.color)}
                        className="text-[#6B7280] hover:text-[#111111] flex-shrink-0"
                        aria-label="Remove"
                      >
                        <Trash2 size={14} strokeWidth={1.5} />
                      </button>
                    </div>
                    <p className="text-xs text-[#6B7280] mt-0.5">
                      {item.color} / {item.size}
                    </p>
                    <p className="text-sm mt-1">{formatNaira(item.price)}</p>
                    <div className="flex items-center gap-3 mt-2">
                      <button
                        onClick={() => updateQuantity(item.productId, item.size, item.color, item.quantity - 1)}
                        className="w-7 h-7 border border-[#E5E7EB] rounded flex items-center justify-center hover:border-[#111111]"
                        aria-label="Decrease"
                      >
                        <Minus size={12} />
                      </button>
                      <span className="text-sm w-6 text-center">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.productId, item.size, item.color, item.quantity + 1)}
                        className="w-7 h-7 border border-[#E5E7EB] rounded flex items-center justify-center hover:border-[#111111]"
                        aria-label="Increase"
                      >
                        <Plus size={12} />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-[#E5E7EB] px-5 py-4 space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-[#6B7280]">Subtotal</span>
              <span className="font-medium">{formatNaira(subtotal)}</span>
            </div>
            <p className="text-xs text-[#6B7280]">Shipping & taxes calculated at checkout</p>
            <Link
              to="/checkout"
              onClick={closeCart}
              className="block w-full bg-[#111111] text-white text-center text-sm font-medium tracking-wide py-3.5 rounded hover:bg-[#C2410C] transition-colors"
            >
              Proceed to Checkout
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
