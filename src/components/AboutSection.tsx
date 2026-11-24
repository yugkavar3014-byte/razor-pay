import React from 'react';
import {
  HeartHandshake,
  Utensils,
  Award,
  Sparkles,
  MapPin,
  Clock,
  CheckCircle,
} from 'lucide-react';

export const AboutSection: React.FC = () => {
  return (
    <section id="about" className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Column: Visual collage */}
          <div className="lg:col-span-6 relative">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-4">
                <img
                  src="https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=600&q=80"
                  alt="Fresh Samosas"
                  className="rounded-3xl shadow-lg object-cover h-56 w-full"
                />
                <div className="bg-gradient-to-br from-red-600 to-rose-600 text-white p-6 rounded-3xl shadow-lg">
                  <span className="font-heading font-black text-3xl sm:text-4xl block mb-1">
                    100%
                  </span>
                  <span className="text-xs font-bold uppercase tracking-wider text-rose-200 block">
                    Fresh & Authentic Flavours
                  </span>
                  <p className="text-xs text-rose-100 mt-2">
                    Prepared daily using whole spices and fresh local produce in Ahmedabad.
                  </p>
                </div>
              </div>

              <div className="space-y-4 pt-8">
                <div className="bg-sky-50 border border-sky-100 p-6 rounded-3xl">
                  <span className="font-heading font-black text-3xl sm:text-4xl text-sky-800 block mb-1">
                    2,500+
                  </span>
                  <span className="text-xs font-bold uppercase tracking-wider text-sky-600 block">
                    Happy Foodies Served
                  </span>
                  <p className="text-xs text-slate-600 mt-2">
                    Loved across Navrangpura, CG Road, and SG Highway corridors.
                  </p>
                </div>

                <img
                  src="https://images.unsplash.com/photo-1513456852971-30c0b8199d4d?auto=format&fit=crop&w=600&q=80"
                  alt="Loaded Nachos"
                  className="rounded-3xl shadow-lg object-cover h-56 w-full"
                />
              </div>
            </div>
          </div>

          {/* Right Column: Story & Commitments */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-50 text-red-600 uppercase tracking-wider mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Our Story</span>
              </div>
              <h2 className="font-heading font-black text-3xl sm:text-4xl text-slate-900 tracking-tight leading-tight">
                Crafting Irresistible Food Experiences in Ahmedabad
              </h2>
            </div>

            <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
              At <strong className="text-slate-900 font-bold">Fresh Bites</strong>, we believe great food shouldn't be complicated or overpriced. Born right in the vibrant heart of Ahmedabad along CG Road and SG Highway, we set out to combine the timeless warmth of Indian street snacks with modern, cheesy comfort cravings.
            </p>

            <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
              Whether you're stopping by for a hot cup of ginger-cardamom cutting chai with a crispy potato puff, sharing a platter of warm Loaded Nachos smothered in creamy cheese dip, or indulging in freshly baked artisanal pizzas, every bite is cooked fresh to order with zero shortcuts.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
              <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-2xl border border-slate-100">
                <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
                <span className="text-xs font-bold text-slate-800">Fresh Ingredients Daily</span>
              </div>
              <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-2xl border border-slate-100">
                <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
                <span className="text-xs font-bold text-slate-800">Pure Veg & Hygienic Prep</span>
              </div>
              <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-2xl border border-slate-100">
                <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
                <span className="text-xs font-bold text-slate-800">Piping Hot Delivery</span>
              </div>
              <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-2xl border border-slate-100">
                <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
                <span className="text-xs font-bold text-slate-800">Affordable Street Pricing</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
