import { Link } from 'react-router-dom';
import { Instagram, Twitter } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-[#E5E7EB] bg-white mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-12">
          <div className="col-span-2 md:col-span-1">
            <Link to="/" className="inline-block mb-4">
              <img src="/logo.svg" alt="Extasy" className="h-8 w-auto max-w-[160px]" />
            </Link>
            <p className="text-sm text-[#6B7280] leading-relaxed max-w-xs">
              Somewhere between chaos and euphoria. Designed in the city, made to last.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold tracking-widest uppercase mb-4">Shop</h4>
            <ul className="space-y-2.5 text-sm text-[#6B7280]">
              <li><Link to="/shop" className="hover:text-[#111111] transition-colors">All Products</Link></li>
              <li><Link to="/shop?filter=new" className="hover:text-[#111111] transition-colors">New Arrivals</Link></li>
              <li><Link to="/shop?category=tees" className="hover:text-[#111111] transition-colors">Tees</Link></li>
              <li><Link to="/shop?category=hoodies" className="hover:text-[#111111] transition-colors">Hoodies</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold tracking-widest uppercase mb-4">Help</h4>
            <ul className="space-y-2.5 text-sm text-[#6B7280]">
              <li><a href="#" className="hover:text-[#111111] transition-colors">Shipping Info</a></li>
              <li><a href="#" className="hover:text-[#111111] transition-colors">Returns & Exchanges</a></li>
              <li><a href="#" className="hover:text-[#111111] transition-colors">Size Guide</a></li>
              <li><a href="#" className="hover:text-[#111111] transition-colors">Contact</a></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold tracking-widest uppercase mb-4">Follow</h4>
            <div className="flex gap-3">
              <a href="#" className="p-2 border border-[#E5E7EB] rounded-full hover:border-[#111111] transition-colors" aria-label="Instagram">
                <Instagram size={16} strokeWidth={1.5} />
              </a>
              <a href="#" className="p-2 border border-[#E5E7EB] rounded-full hover:border-[#111111] transition-colors" aria-label="Twitter / X">
                <Twitter size={16} strokeWidth={1.5} />
              </a>
            </div>
            <p className="mt-6 text-xs text-[#6B7280]">
              © {new Date().getFullYear()} Extasy. All rights reserved.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
