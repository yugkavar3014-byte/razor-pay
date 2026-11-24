import React, { useMemo } from 'react';
import {
  Search,
  SlidersHorizontal,
  Flame,
  Pizza,
  Coffee,
  Sandwich,
  Utensils,
  Sparkles,
  X,
} from 'lucide-react';
import { CATEGORIES, CategoryName, ProductItem } from '../data/products.ts';
import { ProductCard } from './ProductCard.tsx';
import { useFood } from '../context/FoodContext.tsx';

export const MenuSection: React.FC = () => {
  const {
    products,
    selectedCategory,
    setSelectedCategory,
    searchQuery,
    setSearchQuery,
  } = useFood();

  // Filter products by category & search query
  const filteredProducts = useMemo(() => {
    return products.filter((item) => {
      // Category match
      const categoryMatch =
        selectedCategory === 'All Items' || item.category === selectedCategory;

      // Search match
      const searchLower = searchQuery.toLowerCase().trim();
      const searchMatch =
        !searchLower ||
        item.name.toLowerCase().includes(searchLower) ||
        item.description.toLowerCase().includes(searchLower) ||
        item.category.toLowerCase().includes(searchLower);

      return categoryMatch && searchMatch;
    });
  }, [products, selectedCategory, searchQuery]);

  return (
    <section id="menu" className="py-16 bg-slate-50/70 border-t border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-sky-100 text-sky-800 uppercase tracking-wider mb-2">
            <Sparkles className="w-3.5 h-3.5 text-sky-600" />
            <span>Pure Delights • Fresh Everyday</span>
          </div>
          <h2 className="font-heading font-black text-3xl sm:text-4xl text-slate-900 tracking-tight">
            Explore Our Food Menu
          </h2>
          <p className="mt-2 text-slate-600 text-sm sm:text-base">
            Handcrafted with authentic spices, premium ingredients, and served piping hot.
            All prices in Indian Rupees (₹).
          </p>
        </div>

        {/* Search Bar & Category Navigation */}
        <div className="mb-10 space-y-4">
          {/* Search Input Bar */}
          <div className="max-w-xl mx-auto relative">
            <div className="relative">
              <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search samosas, pizzas, burgers, momos, nachos..."
                className="w-full bg-white pl-12 pr-10 py-3.5 rounded-full border border-slate-200 focus:border-red-500 focus:ring-2 focus:ring-red-100 outline-none text-sm font-medium text-slate-800 shadow-xs transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 rounded-full cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Category Tabs Pill Bar */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none justify-start sm:justify-center">
            {CATEGORIES.map((category) => {
              const isActive = selectedCategory === category;
              return (
                <button
                  key={category}
                  onClick={() => setSelectedCategory(category)}
                  className={`px-4 sm:px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold whitespace-nowrap transition-all duration-200 cursor-pointer shadow-2xs ${
                    isActive
                      ? 'bg-red-600 text-white shadow-md shadow-red-500/25 scale-105'
                      : 'bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-900 border border-slate-200/80'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        {/* Dedicated Pizza Sizing Comparison Banner when Pizza is selected or visible */}
        {(selectedCategory === 'Pizza' || selectedCategory === 'All Items') && !searchQuery && (
          <div className="mb-10 bg-gradient-to-r from-rose-50 via-white to-sky-50 rounded-3xl p-5 sm:p-6 border border-rose-100 shadow-sm">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="p-2 bg-red-600 text-white rounded-xl shadow-xs">
                    <Pizza className="w-5 h-5" />
                  </span>
                  <div>
                    <h3 className="font-heading font-extrabold text-lg text-slate-900">
                      Signature Pizza Sizes & Pricing
                    </h3>
                    <p className="text-xs text-slate-500">
                      All sizes baked fresh with 100% mozzarella cheese & secret herb sauce
                    </p>
                  </div>
                </div>
              </div>

              {/* Quick Size Badge Row */}
              <div className="grid grid-cols-3 gap-2 w-full sm:w-auto">
                <div className="bg-white p-2.5 rounded-2xl border border-slate-200 text-center shadow-xs">
                  <span className="block text-xs font-bold text-slate-600">Small (6")</span>
                  <span className="text-xs font-black text-red-600">₹60</span>
                  <span className="text-[10px] text-slate-400 block">4 slices</span>
                </div>
                <div className="bg-white p-2.5 rounded-2xl border-2 border-red-500 text-center shadow-xs">
                  <span className="block text-xs font-bold text-slate-900">Medium (8")</span>
                  <span className="text-xs font-black text-red-600">₹100</span>
                  <span className="text-[10px] text-red-500 font-bold block">Popular</span>
                </div>
                <div className="bg-white p-2.5 rounded-2xl border border-slate-200 text-center shadow-xs">
                  <span className="block text-xs font-bold text-slate-600">Large (10")</span>
                  <span className="text-xs font-black text-red-600">₹120</span>
                  <span className="text-[10px] text-slate-400 block">8 slices</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Products Grid */}
        {filteredProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-3xl p-12 text-center max-w-md mx-auto border border-slate-200 shadow-sm">
            <div className="w-16 h-16 rounded-full bg-red-50 text-red-500 flex items-center justify-center mx-auto mb-4">
              <Search className="w-8 h-8" />
            </div>
            <h3 className="font-heading font-bold text-lg text-slate-900 mb-1">
              No Food Items Found
            </h3>
            <p className="text-sm text-slate-500 mb-6">
              We couldn't find any dishes matching "{searchQuery}". Try searching for samosas, pizzas, or burgers.
            </p>
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All Items');
              }}
              className="bg-red-600 text-white font-bold text-xs uppercase tracking-wider px-5 py-2.5 rounded-full hover:bg-red-700 transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
