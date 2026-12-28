import { formatNaira } from '../lib/format';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Product, Size } from '../types';
import { useCart } from '../context/CartContext';

interface Props {
  product: Product;
}

export function ProductCard({ product }: Props) {
  const { addItem } = useCart();
  const [hovered, setHovered] = useState(false);
  const [selectedSize, setSelectedSize] = useState<Size | null>(null);
  const [showSizes, setShowSizes] = useState(false);

  const primaryImage = product.images[0];
  const secondaryImage = product.images[1] || product.images[0];

  const handleQuickAdd = (size: Size) => {
    const color = product.colors[0];
    addItem({
      productId: product.id,
      name: product.name,
      price: product.price,
      size,
      color: color.name,
      colorHex: color.hex,
      image: primaryImage,
    });
    setShowSizes(false);
    setSelectedSize(null);
  };

  return (
    <div
      className="group relative"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false);
        setShowSizes(false);
      }}
    >
      <Link to={`/product/${product.slug}`} className="block">
        <div className="relative aspect-[3/4] bg-[#F5F5F5] overflow-hidden rounded-sm">
          <img
            src={hovered ? secondaryImage : primaryImage}
            alt={product.name}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            loading="lazy"
          />
          {product.isNew && (
            <span className="absolute top-3 left-3 bg-white text-[10px] font-medium tracking-widest uppercase px-2 py-1">
              New
            </span>
          )}
          {/* Quick add overlay - desktop */}
          <div
            className={`absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/50 to-transparent transition-opacity duration-200 ${
              hovered ? 'opacity-100' : 'opacity-0 pointer-events-none'
            } hidden sm:block`}
          >
            {!showSizes ? (
              <button
                onClick={(e) => {
                  e.preventDefault();
                  setShowSizes(true);
                }}
                className="w-full bg-white text-[#111111] text-xs font-medium tracking-wide py-2.5 hover:bg-[#111111] hover:text-white transition-colors"
              >
                Quick Add
              </button>
            ) : (
              <div className="flex flex-wrap gap-1.5 justify-center" onClick={(e) => e.preventDefault()}>
                {product.sizes.map((size) => (
                  <button
                    key={size}
                    onClick={() => handleQuickAdd(size)}
                    className={`min-w-[36px] h-9 px-2 text-xs font-medium border transition-colors ${
                      selectedSize === size
                        ? 'bg-[#111111] text-white border-[#111111]'
                        : 'bg-white text-[#111111] border-white hover:border-[#111111]'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </Link>

      <div className="mt-3 space-y-1">
        <Link to={`/product/${product.slug}`} className="block">
          <h3 className="text-sm font-medium tracking-tight group-hover:text-[#C2410C] transition-colors">
            {product.name}
          </h3>
        </Link>
        <div className="flex items-center justify-between">
          <p className="text-sm text-[#6B7280]">{formatNaira(product.price)}</p>
          <div className="flex gap-1">
            {product.colors.slice(0, 3).map((c) => (
              <span
                key={c.name}
                className="w-3 h-3 rounded-full border border-[#E5E7EB]"
                style={{ backgroundColor: c.hex }}
                title={c.name}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
