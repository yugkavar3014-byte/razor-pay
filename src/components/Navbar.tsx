import React, { useState, useEffect } from 'react';
import {
  UtensilsCrossed,
  Search,
  Heart,
  ShoppingBag,
  Menu,
  Phone,
  Flame,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';
import { useFood } from '../context/FoodContext.tsx';

interface NavbarProps {
  onOpenSearch: () => void;
  onOpenCheckout: () => void;
  onOpenOrders: () => void;
  onOpenManager: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenSearch,
  onOpenOrders,
  onOpenManager,
}) => {
  const {
    cart,
    favorites,
    pricing,
    setIsCartOpen,
    setIsWishlistOpen,
    setIsMenuDrawerOpen,
    setSelectedCategory,
  } = useFood();

  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const totalCartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <>
      {/* Top micro-announcement banner */}
      <div className="bg-gradient-to-r from-red-600 via-rose-500 to-red-600 text-white text-xs font-semibold py-1.5 px-4 text-center tracking-wide flex flex-wrap items-center justify-center gap-2 sm:gap-3">
        <span className="flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-sky-200" />
          <span>FREE Delivery on orders above ₹200!</span>
        </span>
        <span className="hidden sm:inline opacity-60">•</span>
        <span className="hidden sm:flex items-center gap-1 text-sky-100">
          <Phone className="w-3 h-3" /> Call: 9879840008 (CG Road & SG Highway, Ahmedabad)
        </span>
      </div>

      {/* Main Sticky Header */}
      <header
        className={`sticky top-0 z-40 transition-all duration-300 ${
          isScrolled
            ? 'bg-white/95 backdrop-blur-md shadow-md py-2.5'
            : 'bg-white shadow-xs py-3.5'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          {/* Brand Logo & Name */}
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2.5 group cursor-pointer"
          >
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-red-600 to-rose-500 flex items-center justify-center text-white shadow-sm shadow-red-500/30 group-hover:scale-105 transition-transform duration-200">
              <UtensilsCrossed className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-heading font-extrabold text-xl tracking-tight text-[#000000] border-[#0f1e2b] group-hover:text-red-600 transition-colors">
                  FRESH<span className="text-red-600">BITES</span>
                </span>
                <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-sky-100 text-sky-700">
                  EST. 2024
                </span>
              </div>
              <p className="text-[11px] font-medium text-slate-500 hidden sm:block">
                Delicious Delights & Street Bites
              </p>
            </div>
          </a>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-8">
            <button
              onClick={() => scrollToSection('home')}
              className="text-sm font-semibold text-slate-700 hover:text-red-600 transition-colors cursor-pointer"
            >
              Home
            </button>
            <button
              onClick={() => {
                setSelectedCategory('All Items');
                scrollToSection('menu');
              }}
              className="text-sm font-semibold text-slate-700 hover:text-red-600 transition-colors cursor-pointer"
            >
              Menu
            </button>
            <button
              onClick={() => scrollToSection('about')}
              className="text-sm font-semibold text-slate-700 hover:text-red-600 transition-colors cursor-pointer"
            >
              About Us
            </button>
            <button
              onClick={() => scrollToSection('contact')}
              className="text-sm font-semibold text-slate-700 hover:text-red-600 transition-colors cursor-pointer"
            >
              Contact
            </button>
            <button
              onClick={onOpenOrders}
              className="text-sm font-semibold text-slate-700 hover:text-red-600 transition-colors cursor-pointer"
            >
              Track Order
            </button>
            <button
              onClick={onOpenManager}
              data-testid="navbar-manager-btn"
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-800 hover:text-red-600 bg-slate-100 hover:bg-red-50 px-3 py-1.5 rounded-full border border-slate-200 hover:border-red-200 transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-red-600" />
              <span>Store Manager</span>
            </button>
          </nav>

          {/* Action Icons & Cart */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Search Icon */}
            <button
              onClick={onOpenSearch}
              aria-label="Search food items"
              className="p-2 sm:p-2.5 rounded-full text-slate-700 hover:text-red-600 hover:bg-sky-50 transition-colors duration-150 cursor-pointer"
            >
              <Search className="w-5 h-5" />
            </button>

            {/* Favourites / Wishlist Icon with badge */}
            <button
              onClick={() => setIsWishlistOpen(true)}
              aria-label="View favourites"
              className="relative p-2 sm:p-2.5 rounded-full text-slate-700 hover:text-red-600 hover:bg-rose-50 transition-colors duration-150 cursor-pointer"
            >
              <Heart
                className={`w-5 h-5 transition-transform active:scale-125 ${
                  favorites.length > 0 ? 'text-red-600 fill-red-600' : ''
                }`}
              />
              {favorites.length > 0 && (
                <span className="absolute top-0 right-0 sm:top-1 sm:right-1 w-4 h-4 bg-red-600 text-white rounded-full text-[10px] font-bold flex items-center justify-center shadow-xs">
                  {favorites.length}
                </span>
              )}
            </button>

            {/* Shopping Cart Pill Button (Reference UI Style) */}
            <button
              onClick={() => setIsCartOpen(true)}
              aria-label={`Shopping cart with ${totalCartCount} items`}
              className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-3.5 sm:px-4 py-2 rounded-full font-bold text-sm shadow-sm shadow-red-500/25 hover:shadow-red-500/40 transition-all duration-200 cursor-pointer active:scale-95"
            >
              <ShoppingBag className="w-4 h-4 text-white" />
              <span className="hidden sm:inline">Cart</span>
              <span className="bg-white text-red-600 text-xs font-black px-1.5 py-0.5 rounded-full min-w-[20px] text-center">
                {totalCartCount}
              </span>
              {pricing.subtotal > 0 && (
                <span className="hidden lg:inline text-xs font-bold text-red-100 border-l border-red-500/60 pl-2">
                  ₹{pricing.subtotal}
                </span>
              )}
            </button>

            {/* Hamburger Menu Button */}
            <button
              onClick={() => setIsMenuDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="p-2 sm:p-2.5 rounded-xl text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <Menu className="w-6 h-6" />
            </button>
          </div>
        </div>
      </header>
    </>
  );
};
