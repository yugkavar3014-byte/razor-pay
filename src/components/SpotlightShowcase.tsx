import React, { useState } from 'react';
import { Plus, Check, Star, Sparkles, Flame, Clock } from 'lucide-react';
import { useFood } from '../context/FoodContext.tsx';
import { PAIRINGS, PRODUCTS } from '../data/products.ts';

export const SpotlightShowcase: React.FC = () => {
  const { addToCart, showNotification } = useFood();

  // Signature spotlight dish (can toggle between Pasta or Loaded Nachos)
  const [selectedDishId, setSelectedDishId] = useState<'pasta' | 'loaded-nachos'>('pasta');
  const [selectedSize, setSelectedSize] = useState<'Regular' | 'Large' | 'Supreme'>('Regular');
  const [selectedAddons, setSelectedAddons] = useState<string[]>(['extra-cheese']);
  const [quantity, setQuantity] = useState<number>(1);

  const dish = PRODUCTS.find((p) => p.id === selectedDishId) || PRODUCTS[10];

  // Pricing based on size modifier
  const sizeMultiplier = selectedSize === 'Regular' ? 1 : selectedSize === 'Large' ? 1.4 : 1.8;
  const basePrice = Math.round(dish.price * sizeMultiplier);

  // Available addons for the spotlight dish
  const spotlightAddons = selectedDishId === 'pasta'
    ? [
        { id: 'extra-cheese', name: 'Grated Mozzarella', price: 20, icon: '🧀' },
        { id: 'fresh-herbs', name: 'Fresh Italian Basil', price: 10, icon: '🌿' },
        { id: 'garlic-bread', name: 'Garlic Crust (2 pcs)', price: 35, icon: '🥖' },
      ]
    : [
        { id: 'cheese-dip', name: 'Warm Cheese Dip', price: 30, icon: '🧀' },
        { id: 'jalapenos', name: 'Pickled Jalapeños', price: 15, icon: '🌶️' },
        { id: 'fresh-salsa', name: 'Pico De Gallo Salsa', price: 25, icon: '🍅' },
      ];

  const addonsTotal = selectedAddons.reduce((sum, addonId) => {
    const found = spotlightAddons.find((a) => a.id === addonId);
    return sum + (found ? found.price : 0);
  }, 0);

  const totalCalculated = (basePrice + addonsTotal) * quantity;

  const toggleAddon = (id: string) => {
    setSelectedAddons((prev) =>
      prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]
    );
  };

  const handleAddSpotlightToOrder = () => {
    const chosenAddons = spotlightAddons
      .filter((a) => selectedAddons.includes(a.id))
      .map((a) => ({ name: a.name, price: a.price }));

    addToCart(
      {
        id: `${dish.id}-spotlight`,
        name: dish.name,
        price: basePrice,
        image: dish.image,
      },
      quantity,
      selectedSize,
      chosenAddons
    );
    showNotification(`Added ${dish.name} (${selectedSize}) to your order!`);
  };

  return (
    <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-xl shadow-slate-200/50 border border-slate-100 relative overflow-hidden">
      {/* Background soft ambient glow */}
      <div className="absolute top-0 right-0 w-72 h-72 bg-sky-100/40 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
      <div className="absolute bottom-0 left-0 w-60 h-60 bg-red-100/30 rounded-full blur-3xl pointer-events-none -ml-20 -mb-20" />

      {/* Top switch tabs between Chef's Spotlight */}
      <div className="flex items-center justify-between gap-4 mb-6 relative z-10">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-red-50 text-red-600 border border-red-100">
            <Flame className="w-3.5 h-3.5 text-red-500 fill-red-500" />
            Chef's Spotlight
          </span>
          <span className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
            <Clock className="w-3.5 h-3.5 text-slate-400" /> Freshly made to order
          </span>
        </div>

        <div className="flex bg-slate-100 p-1 rounded-full text-xs font-bold">
          <button
            onClick={() => setSelectedDishId('pasta')}
            className={`px-3 py-1 rounded-full transition-all cursor-pointer ${
              selectedDishId === 'pasta'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Pasta Bowl
          </button>
          <button
            onClick={() => setSelectedDishId('loaded-nachos')}
            className={`px-3 py-1 rounded-full transition-all cursor-pointer ${
              selectedDishId === 'loaded-nachos'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Loaded Nachos
          </button>
        </div>
      </div>

      {/* Main Showcase Layout (matches the attached reference visual structure) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
        {/* Left: Food Photography Plate in Round Frame with herbs */}
        <div className="lg:col-span-5 flex justify-center items-center">
          <div className="relative group w-64 h-64 sm:w-76 sm:h-76 md:w-80 md:h-80">
            <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-sky-200/50 via-rose-100/40 to-transparent blur-xl group-hover:scale-105 transition-transform duration-500" />
            <img
              src={dish.image}
              alt={dish.name}
              className="w-full h-full object-cover rounded-full shadow-2xl border-4 border-white group-hover:rotate-3 transition-transform duration-500"
            />
            <div className="absolute top-2 right-2 bg-white/95 backdrop-blur-md px-3 py-1.5 rounded-full shadow-md flex items-center gap-1.5 text-xs font-bold text-slate-800">
              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
              <span>4.9 (350+ reviews)</span>
            </div>
            <div className="absolute bottom-2 left-2 bg-red-600 text-white px-3 py-1 rounded-full text-xs font-black shadow-md">
              100% VEG
            </div>
          </div>
        </div>

        {/* Right: Dish Details, Size Selector, Ingredients & Add to Order */}
        <div className="lg:col-span-7 space-y-5">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-xs font-bold text-sky-600 uppercase tracking-wider">
                {dish.category} Special
              </span>
              <span className="text-slate-300">•</span>
              <span className="text-xs text-slate-500">{dish.portion}</span>
            </div>
            <h2 className="font-heading font-extrabold text-2xl sm:text-3xl text-slate-900 tracking-tight">
              {dish.name}
            </h2>
            <p className="text-slate-600 text-sm mt-2 leading-relaxed">
              {dish.description}
            </p>
          </div>

          {/* Size Pill Selectors */}
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
              Select Portion Size
            </label>
            <div className="flex items-center gap-2 sm:gap-3">
              {(['Regular', 'Large', 'Supreme'] as const).map((size) => (
                <button
                  key={size}
                  onClick={() => setSelectedSize(size)}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                    selectedSize === size
                      ? 'bg-slate-900 text-white shadow-md'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {size} {size === 'Regular' ? '• 350g' : size === 'Large' ? '• 480g' : '• 600g'}
                </button>
              ))}
            </div>
          </div>

          {/* Build Your Meal / Addon Toppings (Reflects reference UI checkboxes) */}
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
              Build Your Meal (Add Toppings & Sides)
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {spotlightAddons.map((addon) => {
                const isSelected = selectedAddons.includes(addon.id);
                return (
                  <button
                    key={addon.id}
                    onClick={() => toggleAddon(addon.id)}
                    className={`p-2.5 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center justify-between gap-1.5 ${
                      isSelected
                        ? 'border-sky-500 bg-sky-50/60 shadow-xs'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <span className="text-xl">{addon.icon}</span>
                    <span className="text-[11px] font-semibold text-slate-800 line-clamp-1">
                      {addon.name}
                    </span>
                    <span className="text-[11px] font-bold text-red-600">+₹{addon.price}</span>
                    <div
                      className={`w-4 h-4 rounded-full flex items-center justify-center transition-colors ${
                        isSelected ? 'bg-sky-500 text-white' : 'border border-slate-300'
                      }`}
                    >
                      {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity and Add to Order Button */}
          <div className="pt-2 flex flex-wrap items-center gap-4">
            {/* Quantity Stepper */}
            <div className="flex items-center bg-slate-100 rounded-full p-1 border border-slate-200">
              <button
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="w-8 h-8 rounded-full bg-white text-slate-700 hover:text-red-600 flex items-center justify-center font-bold text-base shadow-xs cursor-pointer active:scale-95"
              >
                -
              </button>
              <span className="w-10 text-center font-extrabold text-sm text-slate-900">
                {quantity}
              </span>
              <button
                onClick={() => setQuantity((q) => q + 1)}
                aria-label="Increase quantity"
                className="w-8 h-8 rounded-full bg-white text-slate-700 hover:text-red-600 flex items-center justify-center font-bold text-base shadow-xs cursor-pointer active:scale-95"
              >
                +
              </button>
            </div>

            {/* Price Pill & Add to Order Button */}
            <button
              onClick={handleAddSpotlightToOrder}
              className="flex-1 min-w-[200px] flex items-center justify-between bg-red-600 hover:bg-red-700 text-white px-6 py-3.5 rounded-full font-extrabold text-sm shadow-lg shadow-red-500/30 hover:shadow-red-500/40 transition-all duration-200 cursor-pointer active:scale-98"
            >
              <span>Add to Order</span>
              <span className="bg-red-700/80 px-3 py-1 rounded-full text-xs font-black tracking-wide">
                ₹{totalCalculated}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Section: RECOMMENDED PAIRINGS (Exactly matching the reference image layout) */}
      <div className="mt-8 pt-6 border-t border-slate-100 relative z-10">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-black tracking-wider uppercase text-slate-400">
              Recommended Pairings
            </span>
            <span className="text-xs text-sky-600 font-bold hidden sm:inline">
              (Order together for the ultimate combo)
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {PAIRINGS.map((pairing) => (
            <div
              key={pairing.id}
              className="flex items-center justify-between p-3 rounded-2xl bg-slate-50/80 hover:bg-slate-50 border border-slate-100 transition-all group"
            >
              <div className="flex items-center gap-3">
                <img
                  src={pairing.image}
                  alt={pairing.name}
                  className="w-12 h-12 rounded-xl object-cover shadow-xs border border-white group-hover:scale-105 transition-transform"
                />
                <div>
                  <h4 className="text-xs font-bold text-slate-800 line-clamp-1">{pairing.name}</h4>
                  <p className="text-[11px] text-slate-400">{pairing.tag}</p>
                  <span className="text-xs font-black text-red-600">₹{pairing.price}</span>
                </div>
              </div>

              <button
                onClick={() => {
                  addToCart({
                    id: pairing.id,
                    name: pairing.name,
                    price: pairing.price,
                    image: pairing.image,
                  });
                }}
                aria-label={`Add ${pairing.name}`}
                className="w-8 h-8 rounded-full bg-slate-900 hover:bg-red-600 text-white flex items-center justify-center transition-colors shadow-xs cursor-pointer active:scale-95"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
