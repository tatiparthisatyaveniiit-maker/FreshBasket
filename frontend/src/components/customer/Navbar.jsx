import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Search, ShoppingBasket, Menu, X, Leaf } from 'lucide-react';
import { useCart } from '../../context/CartContext';

export function BrandLogo({ dark = false }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className={`flex h-10 w-10 items-center justify-center rounded-2xl shadow-soft ${
          dark ? 'bg-sun-300 text-fresh-950' : 'bg-fresh-600 text-white'
        }`}
      >
        <Leaf className="h-5 w-5 fill-current" />
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={`font-display text-xl font-bold tracking-tight ${
            dark ? 'text-white' : 'text-fresh-900'
          }`}
        >
          Fresh<span className={dark ? 'text-sun-300' : 'text-fresh-600'}>Basket</span>
        </span>
        <span
          className={`text-[10px] font-semibold uppercase tracking-[0.18em] ${
            dark ? 'text-fresh-200/80' : 'text-slate-500'
          }`}
        >
          Orchard Fresh
        </span>
      </span>
    </span>
  );
}

const navLinks = [
  { to: '/home', label: 'Home' },
  { to: '/shop', label: 'Shop' },
  { to: '/shop?section=snacks', label: 'Snacks' },
  { to: '/my-orders', label: 'My Orders' },
];

export default function Navbar() {
  const { itemCount, setDrawerOpen } = useCart();
  const [searchText, setSearchText] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchText.trim();
    navigate(q ? `/shop?search=${encodeURIComponent(q)}` : '/shop');
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-fresh-100 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <Link to="/home" className="shrink-0" onClick={() => setMobileOpen(false)}>
          <BrandLogo />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 lg:flex">
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/home'}
              className={({ isActive }) =>
                `rounded-full px-3.5 py-2 text-sm font-semibold transition ${
                  isActive
                    ? 'bg-fresh-50 text-fresh-700'
                    : 'text-slate-600 hover:bg-fresh-50/70 hover:text-fresh-800'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        {/* Search + Cart */}
        <div className="flex items-center gap-2.5">
          <form onSubmit={handleSearch} className="relative hidden md:block">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search fruits, snacks..."
              className="w-48 rounded-full border border-fresh-100 bg-cream-100 py-2 pl-10 pr-4 text-sm text-slate-800 placeholder:text-slate-400 transition focus:w-60 focus:border-fresh-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-fresh-100 lg:w-56"
            />
          </form>

          {/* Cart Button */}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="relative inline-flex items-center gap-2 rounded-full border border-fresh-200 bg-fresh-50 px-3.5 py-2 text-sm font-semibold text-fresh-800 transition hover:bg-fresh-100"
            aria-label="Open shopping cart"
          >
            <ShoppingBasket className="h-4 w-4" />
            <span className="hidden sm:inline">Cart</span>
            {itemCount > 0 && (
              <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-fresh-600 px-1 text-[11px] font-bold text-white">
                {itemCount}
              </span>
            )}
          </button>

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="rounded-full border border-slate-200 p-2 text-slate-700 lg:hidden"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-fresh-100 bg-white px-4 pb-5 pt-3 lg:hidden">
          <form onSubmit={handleSearch} className="relative mb-3">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search fruits & snacks..."
              className="input-field rounded-full pl-10"
            />
          </form>
          <div className="flex flex-col gap-1">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/home'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                    isActive ? 'bg-fresh-50 text-fresh-700' : 'text-slate-700 hover:bg-slate-50'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
