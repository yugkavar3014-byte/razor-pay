import React from 'react';
import {
  X,
  Home,
  UtensilsCrossed,
  Layers,
  Clock,
  Heart,
  ShoppingBag,
  Info,
  MapPin,
  Headphones,
  PhoneCall,
  Sparkles,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';
import { useFood } from '../context/FoodContext.tsx';
import { CATEGORIES } from '../data/products.ts';

interface SideNavDrawerProps {
  onOpenOrders: () => void;
  onOpenSupport: () => void;
  onOpenManager: () => void;
}

export const SideNavDrawer: React.FC<SideNavDrawerProps> = ({
  onOpenOrders,
  onOpenSupport,
  onOpenManager,
}) => {
  const {
    isMenuDrawerOpen,
    setIsMenuDrawerOpen,
    setIsCartOpen,
    setIsWishlistOpen,
    setSelectedCategory,
    cart,
    favorites,
  } = useFood();

  if (!isMenuDrawerOpen) return null;

  const navigateTo = (action: () => void) => {
    setIsMenuDrawerOpen(false);
    action();
  };

  const scrollTo = (id: string) => {
    setIsMenuDrawerOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const totalCartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        onClick={() => setIsMenuDrawerOpen(false)}
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity duration-300"
      />

      {/* Drawer */}
      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col">
          {/* Header */}
          <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-red-50/50 via-white to-sky-50/50">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-red-600 flex items-center justify-center text-white shadow-xs">
                <UtensilsCrossed className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-heading font-extrabold text-lg text-slate-900 tracking-tight">
                  FRESH<span className="text-red-600">BITES</span>
                </h3>
                <p className="text-xs text-slate-500">Ahmedabad • Quick Food Delivery</p>
              </div>
            </div>
            <button
              onClick={() => setIsMenuDrawerOpen(false)}
              aria-label="Close menu"
              className="p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Quick highlight banner */}
          <div className="px-5 py-3 bg-sky-50 border-b border-sky-100 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sky-800 text-xs font-semibold">
              <Sparkles className="w-4 h-4 text-sky-600" />
              <span>Free delivery on orders above ₹200</span>
            </div>
            <span className="text-[11px] font-bold text-sky-700 bg-sky-200/70 px-2 py-0.5 rounded-full">
              AUTO-APPLIED
            </span>
          </div>

          {/* Menu Items List */}
          <div className="flex-1 overflow-y-auto py-4 px-4 space-y-1">
            {/* 1. Home */}
            <button
              onClick={() => scrollTo('home')}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl text-left text-sm font-semibold text-slate-700 hover:text-red-600 hover:bg-red-50/60 transition-colors cursor-pointer group"
            >
              <div className="flex items-center gap-3.5">
                <Home className="w-5 h-5 text-slate-400 group-hover:text-red-600 transition-colors" />
                <span>Home</span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-red-600 transition-colors" />
            </button>

            {/* 2. All Food Items */}
            <button
              onClick={() => {
                setSelectedCategory('All Items');
                scrollTo('menu');
              }}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl text-left text-sm font-semibold text-slate-700 hover:text-red-600 hover:bg-red-50/60 transition-colors cursor-pointer group"
            >
              <div className="flex items-center gap-3.5">
                <UtensilsCrossed className="w-5 h-5 text-slate-400 group-hover:text-red-600 transition-colors" />
                <span>All Food Items</span>
              </div>
              <span className="text-xs font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md">
                13 items
              </span>
            </button>

            {/* 3. Categories Expansion */}
            <div className="px-4 pt-3 pb-1">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                <Layers className="w-3.5 h-3.5" />
                <span>Categories</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 pl-2">
                {CATEGORIES.filter((c) => c !== 'All Items').map((cat) => (
                  <button
                    key={cat}
                    onClick={() => {
                      setSelectedCategory(cat);
                      scrollTo('menu');
                    }}
                    className="text-left text-xs font-medium text-slate-600 hover:text-red-600 hover:bg-slate-50 py-1.5 px-2.5 rounded-lg transition-colors cursor-pointer"
                  >
                    • {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="my-2 border-t border-slate-100" />

            {/* 4. My Orders */}
            <button
              onClick={() => navigateTo(onOpenOrders)}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl text-left text-sm font-semibold text-slate-700 hover:text-red-600 hover:bg-red-50/60 transition-colors cursor-pointer group"
            >
              <div className="flex items-center gap-3.5">
                <Clock className="w-5 h-5 text-slate-400 group-hover:text-red-600 transition-colors" />
                <span>My Orders</span>
              </div>
              <span className="text-xs font-semibold text-sky-600 bg-sky-50 px-2 py-0.5 rounded-md">
                Track Live
              </span>
            </button>

            {/* 5. My Favourites */}
            <button
              onClick={() => {
                setIsMenuDrawerOpen(false);
                setIsWishlistOpen(true);
              }}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl text-left text-sm font-semibold text-slate-700 hover:text-red-600 hover:bg-red-50/60 transition-colors cursor-pointer group"
            >
              <div className="flex items-center gap-3.5">
                <Heart className="w-5 h-5 text-slate-400 group-hover:text-red-600 transition-colors" />
                <span>My Favourites</span>
              </div>
              {favorites.length > 0 && (
                <span className="text-xs font-bold text-red-600 bg-rose-50 px-2 py-0.5 rounded-md">
                  {favorites.length} saved
                </span>
              )}
            </button>

            {/* 6. Shopping Cart */}
            <button
              onClick={() => {
                setIsMenuDrawerOpen(false);
                setIsCartOpen(true);
              }}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl text-left text-sm font-semibold text-slate-700 hover:text-red-600 hover:bg-red-50/60 transition-colors cursor-pointer group"
            >
              <div className="flex items-center gap-3.5">
                <ShoppingBag className="w-5 h-5 text-slate-400 group-hover:text-red-600 transition-colors" />
                <span>Shopping Cart</span>
              </div>
              <span className="text-xs font-bold text-white bg-red-600 px-2 py-0.5 rounded-full">
                {totalCartCount} items
              </span>
            </button>

            <div className="my-2 border-t border-slate-100" />

            {/* 7. About Us */}
            <button
              onClick={() => scrollTo('about')}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl text-left text-sm font-semibold text-slate-700 hover:text-red-600 hover:bg-red-50/60 transition-colors cursor-pointer group"
            >
              <div className="flex items-center gap-3.5">
                <Info className="w-5 h-5 text-slate-400 group-hover:text-red-600 transition-colors" />
                <span>About Us</span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-red-600 transition-colors" />
            </button>

            {/* 8. Contact Us */}
            <button
              onClick={() => scrollTo('contact')}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl text-left text-sm font-semibold text-slate-700 hover:text-red-600 hover:bg-red-50/60 transition-colors cursor-pointer group"
            >
              <div className="flex items-center gap-3.5">
                <MapPin className="w-5 h-5 text-slate-400 group-hover:text-red-600 transition-colors" />
                <span>Contact Us</span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-red-600 transition-colors" />
            </button>

            {/* 9. Customer Support */}
            <button
              onClick={() => navigateTo(onOpenSupport)}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl text-left text-sm font-semibold text-slate-700 hover:text-red-600 hover:bg-red-50/60 transition-colors cursor-pointer group"
            >
              <div className="flex items-center gap-3.5">
                <Headphones className="w-5 h-5 text-slate-400 group-hover:text-red-600 transition-colors" />
                <span>Customer Support</span>
              </div>
              <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                10 AM - 10 PM
              </span>
            </button>

            <div className="my-2 border-t border-slate-100" />

            {/* 10. Store Manager Portal (Restricted to Head of Store) */}
            <button
              onClick={() => navigateTo(onOpenManager)}
              data-testid="sidenav-manager-btn"
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl text-left text-sm font-extrabold text-slate-900 bg-slate-50 hover:bg-red-50/80 border border-slate-200/80 hover:border-red-200 transition-colors cursor-pointer group"
            >
              <div className="flex items-center gap-3.5">
                <ShieldCheck className="w-5 h-5 text-red-600" />
                <span>Store Manager Portal</span>
              </div>
              <span className="text-[10px] font-black uppercase tracking-wider text-red-600 bg-red-100/80 px-2 py-0.5 rounded-md">
                Owner Only
              </span>
            </button>
          </div>

          {/* Footer Call Box */}
          <div className="p-4 bg-slate-50 border-t border-slate-100">
            <a
              href="tel:9879840008"
              className="flex items-center justify-center gap-2.5 w-full bg-slate-900 hover:bg-red-600 text-white py-3 rounded-xl font-bold text-sm transition-colors cursor-pointer shadow-xs"
            >
              <PhoneCall className="w-4 h-4 text-red-400" />
              <span>Call Us: +91 9879840008</span>
            </a>
            <p className="text-[11px] text-center text-slate-400 mt-2">
              Fresh Bites, CG Road & SG Highway, Ahmedabad
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
