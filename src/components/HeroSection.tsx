import React from 'react';
import {
  ArrowRight,
  Flame,
  Star,
  Clock,
  ShieldCheck,
  Sparkles,
  MapPin,
  Utensils,
} from 'lucide-react';
import { SpotlightShowcase } from './SpotlightShowcase.tsx';

interface HeroSectionProps {
  onOrderNow: () => void;
  onExploreMenu: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onOrderNow,
  onExploreMenu,
}) => {
  return (
    <section id="home" className="relative pt-6 pb-16 overflow-hidden">
      {/* Decorative subtle ambient backdrop elements */}
      <div className="absolute top-10 left-1/2 -translate-x-1/2 w-full max-w-7xl h-96 bg-gradient-to-b from-sky-50/70 via-rose-50/30 to-transparent -z-10 rounded-3xl blur-2xl" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Hero Banner */}
        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-12">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-sky-200/80 shadow-xs mb-5 animate-fade-in">
            <span className="flex h-2 w-2 rounded-full bg-red-600 animate-pulse" />
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
              Ahmedabad’s Favourite Street & Fast Food
            </span>
            <span className="text-slate-300">•</span>
            <span className="text-xs font-bold text-sky-600 flex items-center gap-1">
              <MapPin className="w-3 h-3" /> CG Road & SG Highway
            </span>
          </div>

          {/* Master Headline */}
          <h1 className="font-heading font-black text-4xl sm:text-5xl md:text-6xl text-slate-900 tracking-tight leading-[1.1]">
            Fresh Bites, <br className="hidden sm:inline" />
            <span className="bg-gradient-to-r from-red-600 via-rose-500 to-red-600 bg-clip-text text-transparent">
              Delicious Delights!
            </span>
          </h1>

          {/* Master Supporting Sentence */}
          <p className="mt-4 sm:mt-5 text-base sm:text-lg md:text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed">
            From crispy samosas to cheesy pizzas, discover your favourite food at one place.
            Handcrafted with love, served hot, and delivered fresh across Ahmedabad.
          </p>

          {/* Action Buttons */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-4">
            <button
              onClick={onOrderNow}
              className="bg-red-600 hover:bg-red-700 text-white font-extrabold px-8 py-3.5 rounded-full text-base shadow-lg shadow-red-500/30 hover:shadow-red-500/40 hover:-translate-y-0.5 transition-all duration-200 flex items-center gap-2 cursor-pointer"
            >
              <span>Order Now</span>
              <ArrowRight className="w-5 h-5" />
            </button>
            <button
              onClick={onExploreMenu}
              className="bg-white hover:bg-sky-50 text-slate-800 hover:text-sky-700 font-bold px-7 py-3.5 rounded-full text-base border border-slate-200 hover:border-sky-300 shadow-xs transition-all duration-200 flex items-center gap-2 cursor-pointer"
            >
              <Utensils className="w-4 h-4 text-sky-600" />
              <span>Explore Menu</span>
            </button>
          </div>

          {/* 4 Feature Badges */}
          <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-2xl mx-auto">
            <div className="bg-white/80 backdrop-blur-xs border border-slate-100 rounded-2xl p-2.5 text-center shadow-xs">
              <span className="block text-xs font-black text-slate-900">100% Fresh Daily</span>
              <span className="text-[11px] text-slate-500">Made to order</span>
            </div>
            <div className="bg-white/80 backdrop-blur-xs border border-slate-100 rounded-2xl p-2.5 text-center shadow-xs">
              <span className="block text-xs font-black text-slate-900">FREE Delivery</span>
              <span className="text-[11px] text-red-600 font-semibold">Above ₹200</span>
            </div>
            <div className="bg-white/80 backdrop-blur-xs border border-slate-100 rounded-2xl p-2.5 text-center shadow-xs">
              <span className="block text-xs font-black text-slate-900">4.9 ★ Rated</span>
              <span className="text-[11px] text-slate-500">Over 2,400 orders</span>
            </div>
            <div className="bg-white/80 backdrop-blur-xs border border-slate-100 rounded-2xl p-2.5 text-center shadow-xs">
              <span className="block text-xs font-black text-slate-900">25-35 Mins</span>
              <span className="text-[11px] text-slate-500">Express delivery</span>
            </div>
          </div>
        </div>

        {/* 4 Hero Food Cards Quick Preview */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mb-10">
          <div className="group bg-white rounded-2xl p-3 border border-slate-100 shadow-sm hover:shadow-md transition-all">
            <div className="aspect-4/3 rounded-xl overflow-hidden mb-2 bg-slate-100 relative">
              <img
                src="https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=500&q=80"
                alt="Golden Samosas"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <span className="absolute bottom-1.5 left-1.5 bg-slate-900/80 text-white text-[10px] font-bold px-2 py-0.5 rounded-md backdrop-blur-xs">
                ₹60 / plate
              </span>
            </div>
            <h3 className="font-heading font-bold text-xs sm:text-sm text-slate-900">Crispy Samosa</h3>
            <p className="text-[11px] text-slate-500">With tangy chutneys</p>
          </div>

          <div className="group bg-white rounded-2xl p-3 border border-slate-100 shadow-sm hover:shadow-md transition-all">
            <div className="aspect-4/3 rounded-xl overflow-hidden mb-2 bg-slate-100 relative">
              <img
                src="https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=500&q=80"
                alt="Cheesy Pizza"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <span className="absolute bottom-1.5 left-1.5 bg-slate-900/80 text-white text-[10px] font-bold px-2 py-0.5 rounded-md backdrop-blur-xs">
                From ₹60
              </span>
            </div>
            <h3 className="font-heading font-bold text-xs sm:text-sm text-slate-900">Cheesy Pizza</h3>
            <p className="text-[11px] text-slate-500">Small, Med & Large</p>
          </div>

          <div className="group bg-white rounded-2xl p-3 border border-slate-100 shadow-sm hover:shadow-md transition-all">
            <div className="aspect-4/3 rounded-xl overflow-hidden mb-2 bg-slate-100 relative">
              <img
                src="https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=500&q=80"
                alt="Fresh Burgers"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <span className="absolute bottom-1.5 left-1.5 bg-slate-900/80 text-white text-[10px] font-bold px-2 py-0.5 rounded-md backdrop-blur-xs">
                From ₹40
              </span>
            </div>
            <h3 className="font-heading font-bold text-xs sm:text-sm text-slate-900">Gourmet Burgers</h3>
            <p className="text-[11px] text-slate-500">Veg & Paneer Tikka</p>
          </div>

          <div className="group bg-white rounded-2xl p-3 border border-slate-100 shadow-sm hover:shadow-md transition-all">
            <div className="aspect-4/3 rounded-xl overflow-hidden mb-2 bg-slate-100 relative">
              <img
                src="https://images.unsplash.com/photo-1496116218417-1a781b1c416c?auto=format&fit=crop&w=500&q=80"
                alt="Steamed Momos"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <span className="absolute bottom-1.5 left-1.5 bg-slate-900/80 text-white text-[10px] font-bold px-2 py-0.5 rounded-md backdrop-blur-xs">
                ₹50 (6 pcs)
              </span>
            </div>
            <h3 className="font-heading font-bold text-xs sm:text-sm text-slate-900">Steamed Momos</h3>
            <p className="text-[11px] text-slate-500">With spicy red dip</p>
          </div>
        </div>

        {/* Embedded Interactive Spotlight Dish Showcase */}
        <div className="mt-6">
          <SpotlightShowcase />
        </div>
      </div>
    </section>
  );
};
