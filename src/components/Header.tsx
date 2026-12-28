import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Search, ShoppingBag, Menu, X, User, LogOut, LayoutDashboard } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { formatNaira } from '../lib/format';
import { DELIVERY_FEE } from '../lib/shipping';

const navLinks = [
  { to: '/shop', label: 'Shop' },
  { to: '/shop?filter=new', label: 'New Arrivals' },
  { to: '/shop', label: 'Collections' },
  { to: '/#lookbook', label: 'Lookbook' },
];

export function Header() {
  const { itemCount, openCart } = useCart();
  const { user, logout, isAdmin } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenu, setUserMenu] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <>
      <div className="bg-[#111111] text-white text-center text-xs tracking-widest uppercase py-2.5 px-4">
        Nationwide delivery · {formatNaira(DELIVERY_FEE)} · Somewhere between chaos and euphoria
      </div>

      <header className="sticky top-0 z-40 bg-[#FAFAFA]/95 backdrop-blur-md border-b border-[#E5E7EB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative flex items-center justify-between h-16 md:h-20">
            <button
              className="md:hidden p-2 -ml-2 text-[#111111] z-10"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={22} strokeWidth={1.5} />
            </button>

            <nav className="hidden md:flex items-center gap-8 z-10">
              {navLinks.slice(0, 2).map((link) => (
                <Link
                  key={link.label}
                  to={link.to}
                  className={`text-sm tracking-wide hover:text-[#C2410C] transition-colors ${
                    location.pathname === '/shop' && link.label === 'Shop' ? 'font-medium' : ''
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </nav>

            {/* Centered logo */}
            <Link
              to="/"
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
            >
              <img
                src="/logo.svg"
                alt="Extasy"
                className="h-9 md:h-11 w-auto max-w-[160px] md:max-w-[200px] object-contain"
              />
            </Link>

            <div className="flex items-center gap-1 sm:gap-2 ml-auto z-10">
              <nav className="hidden md:flex items-center gap-8 mr-2">
                {navLinks.slice(2).map((link) => (
                  <Link
                    key={link.label}
                    to={link.to}
                    className="text-sm tracking-wide hover:text-[#C2410C] transition-colors"
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>

              <button className="p-2 text-[#111111] hover:text-[#C2410C] transition-colors" aria-label="Search">
                <Search size={20} strokeWidth={1.5} />
              </button>

              <div className="relative">
                <button
                  onClick={() => (user ? setUserMenu(!userMenu) : navigate('/login'))}
                  className="p-2 text-[#111111] hover:text-[#C2410C] transition-colors"
                  aria-label="Account"
                >
                  <User size={20} strokeWidth={1.5} />
                </button>
                {user && userMenu && (
                  <div className="absolute right-0 mt-2 w-48 bg-white border border-[#E5E7EB] shadow-lg py-2 z-50">
                    <div className="px-4 py-2 text-xs text-[#6B7280] border-b border-[#E5E7EB]">{user.name}</div>
                    {isAdmin && (
                      <Link to="/admin" onClick={() => setUserMenu(false)} className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-[#F5F5F5]">
                        <LayoutDashboard size={14} /> Dashboard
                      </Link>
                    )}
                    <button
                      onClick={() => { logout(); setUserMenu(false); navigate('/'); }}
                      className="flex items-center gap-2 w-full px-4 py-2 text-sm hover:bg-[#F5F5F5] text-left"
                    >
                      <LogOut size={14} /> Log out
                    </button>
                  </div>
                )}
              </div>

              <button onClick={openCart} className="relative p-2 text-[#111111] hover:text-[#C2410C] transition-colors" aria-label="Open cart">
                <ShoppingBag size={20} strokeWidth={1.5} />
                {itemCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 bg-[#C2410C] text-white text-[10px] font-medium min-w-[18px] h-[18px] rounded-full flex items-center justify-center leading-none">
                    {itemCount > 9 ? '9+' : itemCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <div className="absolute left-0 top-0 bottom-0 w-[80%] max-w-xs bg-white shadow-xl flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-[#E5E7EB]">
              <img src="/logo.svg" alt="Extasy" className="h-8 w-auto max-w-[140px]" />
              <button onClick={() => setMobileOpen(false)} aria-label="Close menu"><X size={22} strokeWidth={1.5} /></button>
            </div>
            <nav className="flex flex-col p-4 gap-1">
              {navLinks.map((link) => (
                <Link key={link.label} to={link.to} onClick={() => setMobileOpen(false)} className="py-3 px-2 text-base tracking-wide hover:bg-[#F5F5F5] rounded">
                  {link.label}
                </Link>
              ))}
              {isAdmin && (
                <Link to="/admin" onClick={() => setMobileOpen(false)} className="py-3 px-2 text-base tracking-wide hover:bg-[#F5F5F5] rounded">Admin Dashboard</Link>
              )}
              {!user && (
                <Link to="/login" onClick={() => setMobileOpen(false)} className="py-3 px-2 text-base tracking-wide hover:bg-[#F5F5F5] rounded">Log in</Link>
              )}
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
