import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { categories } from '../data/products';
import { ProductCard } from '../components/ProductCard';
import { ArrowRight } from 'lucide-react';
import { api } from '../lib/api';
import { mapApiProduct } from '../lib/products';
import type { Product } from '../types';

export function Home() {
  const [newArrivals, setNewArrivals] = useState<Product[]>([]);
  const [productsError, setProductsError] = useState('');
  useEffect(() => {
    let active = true;
    api.getProducts({ limit: '6' })
      .then((rows) => {
        if (active) setNewArrivals(rows.map(mapApiProduct));
      })
      .catch((e: Error) => {
        if (active) setProductsError(e.message);
      });
    return () => {
      active = false;
    };
  }, []);
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: FormEvent) => {
    e.preventDefault();
    if (email) {
      setSubscribed(true);
      setEmail('');
    }
  };

  return (
    <div>
      {/* Hero */}
      <section className="relative h-[70vh] min-h-[480px] max-h-[720px] bg-[#111111] overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?w=1600&q=80"
          alt="Extasy campaign"
          className="absolute inset-0 w-full h-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
        <div className="relative h-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col justify-end pb-16 md:pb-24">
          <p className="text-white/80 text-xs tracking-[0.2em] uppercase mb-3">AW26 Drop 01</p>
          <h1 className="text-white text-4xl sm:text-5xl md:text-6xl font-semibold tracking-tight max-w-xl leading-[1.1]">
            Somewhere between chaos and euphoria
          </h1>
          <Link
            to="/shop"
            className="mt-8 inline-flex items-center gap-2 bg-white text-[#111111] text-sm font-medium tracking-wide px-6 py-3.5 hover:bg-[#C2410C] hover:text-white transition-colors w-fit"
          >
            Shop the Drop
            <ArrowRight size={16} strokeWidth={1.5} />
          </Link>
        </div>
      </section>

      {/* New Arrivals */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
        <div className="flex items-end justify-between mb-8">
          <div>
            <h2 className="text-2xl md:text-3xl font-semibold tracking-tight">New Arrivals</h2>
            <p className="text-sm text-[#6B7280] mt-1">Just landed — limited quantities</p>
          </div>
          <Link
            to="/shop?filter=new"
            className="hidden sm:inline-flex items-center gap-1 text-sm font-medium hover:text-[#C2410C] transition-colors"
          >
            View all <ArrowRight size={14} />
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
          {newArrivals.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
        {productsError && <p className="mt-4 text-sm text-red-700">{productsError}</p>}
        <div className="mt-8 text-center sm:hidden">
          <Link to="/shop?filter=new" className="text-sm font-medium underline underline-offset-4">
            View all new arrivals
          </Link>
        </div>
      </section>

      {/* Categories */}
      <section className="bg-white border-y border-[#E5E7EB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-20">
          <h2 className="text-2xl md:text-3xl font-semibold tracking-tight mb-10">Shop by Category</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/shop?category=${cat.id}`}
                className="group relative aspect-[3/4] bg-[#F5F5F5] overflow-hidden"
              >
                <img
                  src={
                    cat.id === 'tees'
                      ? 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600&q=80'
                      : cat.id === 'hoodies'
                      ? 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=600&q=80'
                      : cat.id === 'bottoms'
                      ? 'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?w=600&q=80'
                      : cat.id === 'outerwear'
                      ? 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=600&q=80'
                      : 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=600&q=80'
                  }
                  alt={cat.name}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-black/30 group-hover:bg-black/40 transition-colors" />
                <div className="absolute inset-0 flex flex-col items-center justify-center text-white text-center p-4">
                  <span className="text-lg font-semibold tracking-tight">{cat.name}</span>
                  <span className="text-xs opacity-80 mt-1">{cat.description}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Lookbook / Story */}
      <section id="lookbook" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
        <div className="grid md:grid-cols-2 gap-10 md:gap-16 items-center">
          <div className="aspect-[4/5] bg-[#F5F5F5] overflow-hidden">
            <img
              src="https://images.unsplash.com/photo-1503341504253-dff4815485f1?w=900&q=80"
              alt="Lookbook"
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <p className="text-xs tracking-[0.2em] uppercase text-[#6B7280] mb-3">The Standard</p>
            <h2 className="text-3xl md:text-4xl font-semibold tracking-tight leading-tight mb-6">
              Built for the long run, not the season
            </h2>
            <p className="text-[#6B7280] leading-relaxed mb-6">
              We design pieces that earn their place in your rotation. Heavyweight fabrics, considered
              proportions, and construction that holds up to daily wear. No logos screaming for
              attention — just quiet quality.
            </p>
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 text-sm font-medium border-b border-[#111111] pb-0.5 hover:text-[#C2410C] hover:border-[#C2410C] transition-colors"
            >
              Explore the collection <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      {/* Newsletter */}
      <section className="bg-[#111111] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-16">
          <div className="max-w-xl mx-auto text-center">
            <h2 className="text-2xl font-semibold tracking-tight mb-2">Stay in the loop</h2>
            <p className="text-sm text-white/70 mb-6">
              Early access to drops, restocks, and the occasional story from the studio.
            </p>
            {subscribed ? (
              <p className="text-sm text-[#C2410C]">Thanks — you're on the list.</p>
            ) : (
              <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-3">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Your email"
                  required
                  className="flex-1 bg-transparent border border-white/30 px-4 py-3 text-sm placeholder:text-white/50 focus:outline-none focus:border-white"
                />
                <button
                  type="submit"
                  className="bg-white text-[#111111] text-sm font-medium tracking-wide px-6 py-3 hover:bg-[#C2410C] hover:text-white transition-colors"
                >
                  Subscribe
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
