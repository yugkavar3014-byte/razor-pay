import React from 'react';
import {
  UtensilsCrossed,
  BadgePercent,
  Flame,
  Zap,
  Smile,
  ShieldCheck,
} from 'lucide-react';

export const WhyChooseUsSection: React.FC = () => {
  const reasons = [
    {
      icon: UtensilsCrossed,
      title: 'Delicious Food',
      desc: 'Authentic Indian spice blends and premium melted cheeses crafted to give every bite an explosion of flavour.',
      color: 'bg-red-50 text-red-600',
    },
    {
      icon: BadgePercent,
      title: 'Affordable Prices',
      desc: 'Quality food at prices everyone can enjoy. Samosas from ₹60, fresh puffs at ₹30, and cutting chai at ₹20.',
      color: 'bg-sky-50 text-sky-600',
    },
    {
      icon: Flame,
      title: 'Freshly Prepared Items',
      desc: 'We never serve pre-cooked reheated food. Every snack, pizza, burger, and momo is prepared hot upon your order.',
      color: 'bg-amber-50 text-amber-600',
    },
    {
      icon: Zap,
      title: 'Quick Ordering',
      desc: 'Simple, lightning-fast ordering interface with live kitchen status and real-time delivery updates.',
      color: 'bg-emerald-50 text-emerald-600',
    },
    {
      icon: Smile,
      title: 'Customer Satisfaction',
      desc: 'Your happiness is our greatest priority. We ensure warm, attentive service whether for delivery or takeout.',
      color: 'bg-rose-50 text-rose-600',
    },
  ];

  return (
    <section className="py-16 bg-white border-t border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-extrabold uppercase tracking-widest text-sky-600 bg-sky-50 px-3 py-1 rounded-full border border-sky-100">
            Why Foodies Love Us
          </span>
          <h2 className="font-heading font-black text-3xl sm:text-4xl text-slate-900 tracking-tight mt-2.5">
            Why Choose Fresh Bites?
          </h2>
          <p className="mt-2 text-slate-600 text-sm sm:text-base">
            Every dish we prepare reflects our passion for fresh ingredients, honest street pricing, and culinary care.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
          {reasons.map((reason, idx) => {
            const Icon = reason.icon;
            return (
              <div
                key={idx}
                className="p-6 bg-slate-50/70 hover:bg-white rounded-3xl border border-slate-200/80 hover:border-slate-300 hover:shadow-lg hover:-translate-y-1 transition-all duration-300 group"
              >
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-4 transition-transform group-hover:scale-110 ${reason.color}`}
                >
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="font-heading font-extrabold text-lg text-slate-900 mb-2">
                  {reason.title}
                </h3>
                <p className="text-slate-600 text-sm leading-relaxed">
                  {reason.desc}
                </p>
              </div>
            );
          })}

          {/* 6th Box: Free Delivery Feature Callout */}
          <div className="p-6 bg-gradient-to-br from-red-600 to-rose-600 rounded-3xl text-white shadow-md flex flex-col justify-between">
            <div>
              <span className="text-[11px] font-black uppercase tracking-wider text-rose-200 block mb-1">
                Special Perk
              </span>
              <h3 className="font-heading font-extrabold text-xl mb-2 text-white">
                FREE Delivery Over ₹200
              </h3>
              <p className="text-xs text-rose-100 leading-relaxed">
                Enjoy zero delivery fees anywhere along the CG Road and SG Highway delivery corridors when your cart hits ₹200!
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-rose-500/60 text-xs font-semibold text-rose-100 flex items-center gap-1.5">
              <span>Standard delivery fee: ₹35 below ₹200</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
