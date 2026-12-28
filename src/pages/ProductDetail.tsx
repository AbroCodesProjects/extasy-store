import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../lib/api';
import { mapApiProduct } from '../lib/products';
import { useCart } from '../context/CartContext';
import type { Product, Size } from '../types';
import { ChevronDown, Check } from 'lucide-react';
import { formatNaira } from '../lib/format';
import { DELIVERY_FEE } from '../lib/shipping';

export function ProductDetail() {
  const { slug } = useParams<{ slug: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { addItem } = useCart();

  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedColor, setSelectedColor] = useState(0);
  const [selectedSize, setSelectedSize] = useState<Size | null>(null);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [openAccordion, setOpenAccordion] = useState<string | null>('fabric');
  const [added, setAdded] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api.getProductBySlug(slug || '')
      .then((row) => {
        if (active) {
          setProduct(mapApiProduct(row));
          setSelectedImage(0);
          setSelectedColor(0);
        }
      })
      .catch((e: Error) => {
        if (active) {
          setProduct(null);
          setError(e.message);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return <div className="max-w-7xl mx-auto px-4 py-20 text-center">Loading product…</div>;
  }

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-semibold mb-4">{error || 'Product not found'}</h1>
        <Link to="/shop" className="text-sm underline">
          Back to shop
        </Link>
      </div>
    );
  }

  const color = product.colors[selectedColor] || { name: 'Default', hex: '#111111' };

  const handleAdd = () => {
    if (!selectedSize) return;
    addItem({
      productId: product.id,
      name: product.name,
      price: product.price,
      size: selectedSize,
      color: color.name,
      colorHex: color.hex,
      image: product.images[0],
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const toggleAccordion = (id: string) => {
    setOpenAccordion((prev) => (prev === id ? null : id));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      {/* Breadcrumb */}
      <nav className="text-xs text-[#6B7280] mb-6">
        <Link to="/" className="hover:text-[#111111]">Home</Link>
        <span className="mx-2">/</span>
        <Link to="/shop" className="hover:text-[#111111]">Shop</Link>
        <span className="mx-2">/</span>
        <span className="text-[#111111]">{product.name}</span>
      </nav>

      <div className="grid md:grid-cols-2 gap-8 lg:gap-16">
        {/* Gallery */}
        <div>
          <div className="aspect-[3/4] bg-[#F5F5F5] overflow-hidden mb-3">
            <img
              src={product.images[selectedImage]}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex gap-2 overflow-x-auto scrollbar-hide">
            {product.images.map((img, i) => (
              <button
                key={i}
                onClick={() => setSelectedImage(i)}
                className={`flex-shrink-0 w-16 h-20 border-2 overflow-hidden ${
                  selectedImage === i ? 'border-[#111111]' : 'border-transparent'
                }`}
              >
                <img src={img} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        {/* Info */}
        <div>
          {product.isNew && (
            <span className="inline-block text-[10px] font-medium tracking-widest uppercase bg-[#111111] text-white px-2 py-1 mb-3">
              New
            </span>
          )}
          <h1 className="text-2xl md:text-3xl font-semibold tracking-tight">{product.name}</h1>
          <p className="text-lg mt-2">{formatNaira(product.price)}</p>
          <p className="text-sm text-[#6B7280] mt-4 leading-relaxed">{product.shortDescription}</p>

          {/* Stock */}
          <div className="mt-4 flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${product.inStock ? 'bg-green-500' : 'bg-red-500'}`}
            />
            <span className="text-xs text-[#6B7280]">
              {product.inStock ? 'In stock' : 'Out of stock'}
            </span>
          </div>

          {/* Color */}
          <div className="mt-8">
            <p className="text-xs font-medium tracking-wide mb-3">
              Color: <span className="font-normal text-[#6B7280]">{color.name}</span>
            </p>
            <div className="flex gap-2">
              {product.colors.map((c, i) => (
                <button
                  key={c.name}
                  onClick={() => setSelectedColor(i)}
                  className={`w-9 h-9 rounded-full border-2 transition-all ${
                    selectedColor === i ? 'border-[#111111] scale-110' : 'border-[#E5E7EB]'
                  }`}
                  style={{ backgroundColor: c.hex }}
                  title={c.name}
                  aria-label={c.name}
                />
              ))}
            </div>
          </div>

          {/* Size */}
          <div className="mt-6">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-medium tracking-wide">Size</p>
              <button
                onClick={() => setSizeGuideOpen(true)}
                className="text-xs text-[#6B7280] underline underline-offset-2 hover:text-[#111111]"
              >
                Size Guide
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {product.sizes.map((size) => (
                <button
                  key={size}
                  onClick={() => setSelectedSize(size)}
                  className={`min-w-[48px] h-11 px-3 text-sm border transition-colors ${
                    selectedSize === size
                      ? 'bg-[#111111] text-white border-[#111111]'
                      : 'border-[#E5E7EB] hover:border-[#111111]'
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          {/* Add to cart */}
          <button
            onClick={handleAdd}
            disabled={!selectedSize || !product.inStock}
            className={`mt-8 w-full py-4 text-sm font-medium tracking-wide transition-colors flex items-center justify-center gap-2 ${
              !selectedSize || !product.inStock
                ? 'bg-[#E5E7EB] text-[#6B7280] cursor-not-allowed'
                : added
                ? 'bg-green-700 text-white'
                : 'bg-[#111111] text-white hover:bg-[#C2410C]'
            }`}
          >
            {added ? (
              <>
                <Check size={16} /> Added to Cart
              </>
            ) : !selectedSize ? (
              'Select a Size'
            ) : (
              'Add to Cart'
            )}
          </button>

          {/* Accordions */}
          <div className="mt-10 border-t border-[#E5E7EB]">
            {[
              { id: 'fabric', title: 'Fabric & Care', content: `${product.fabric}. ${product.care}` },
              { id: 'fit', title: 'Fit Notes', content: product.fitNotes },
              {
                id: 'shipping',
                title: 'Shipping & Returns',
                content: `Nationwide delivery is ${formatNaira(DELIVERY_FEE)}. Returns accepted within 30 days of delivery in original condition. See our full policy for details.`,
              },
            ].map((acc) => (
              <div key={acc.id} className="border-b border-[#E5E7EB]">
                <button
                  onClick={() => toggleAccordion(acc.id)}
                  className="w-full flex items-center justify-between py-4 text-sm font-medium text-left"
                >
                  {acc.title}
                  <ChevronDown
                    size={16}
                    className={`transition-transform ${openAccordion === acc.id ? 'rotate-180' : ''}`}
                  />
                </button>
                {openAccordion === acc.id && (
                  <p className="pb-4 text-sm text-[#6B7280] leading-relaxed">{acc.content}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Size Guide Modal */}
      {sizeGuideOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setSizeGuideOpen(false)} />
          <div className="relative bg-white max-w-md w-full p-6 md:p-8 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold mb-4">Size Guide</h3>
            <p className="text-sm text-[#6B7280] mb-4">
              Measurements in inches. For a relaxed fit, size up. For a closer fit, size down.
            </p>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E5E7EB] text-left">
                  <th className="py-2 font-medium">Size</th>
                  <th className="py-2 font-medium">Chest</th>
                  <th className="py-2 font-medium">Length</th>
                </tr>
              </thead>
              <tbody className="text-[#6B7280]">
                {[
                  ['S', '36–38', '27'],
                  ['M', '38–40', '28'],
                  ['L', '40–42', '29'],
                  ['XL', '42–44', '30'],
                  ['XXL', '44–46', '31'],
                ].map(([size, chest, length]) => (
                  <tr key={size} className="border-b border-[#E5E7EB]">
                    <td className="py-2.5 text-[#111111] font-medium">{size}</td>
                    <td className="py-2.5">{chest}</td>
                    <td className="py-2.5">{length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button
              onClick={() => setSizeGuideOpen(false)}
              className="mt-6 w-full border border-[#111111] py-3 text-sm font-medium hover:bg-[#111111] hover:text-white transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
